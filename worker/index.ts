import {
  DIGITAL_PRODUCTS,
  INITIAL_COMMUNITY_POSTS,
  PARTNER_VENDORS,
  PHYSICAL_PRODUCTS,
  VIP_TIERS,
} from '../src/data/catalog.ts';
import { DEFAULT_SITE_CONFIG } from '../src/data/defaultSite.ts';
import type {
  AdminAccountView,
  AuditLogEntry,
  CommunityPost,
  CustomerAccountView,
  DigitalProduct,
  NotificationItem,
  OrderRecord,
  OrderStatus,
  PartnerVendor,
  Product,
  SiteContentConfig,
  VipTierId,
  VipTierRecord,
} from '../src/types.ts';
import {
  hasPermission,
  isValidHexColor,
  isValidSafeUrl,
} from '../src/utils/adminRbac.ts';
import type { AdminPermission, AdminRole } from '../src/utils/adminRbac.ts';
import {
  calculateCartTotals,
  generateOrderId,
  validateEmail,
} from '../src/utils/commerce.ts';
import {
  GIFT_PRIZES,
  SPIN_PRICE_USD,
  SPIN_TICKET_ITEM_ID,
  formatRewardCode,
  pickWeightedPrizeIndex,
} from '../src/utils/spinWheel.ts';

// Minimal ambient Cloudflare Workers interfaces (avoids needing @cloudflare/workers-types installed)
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}
interface R2ObjectBody {
  body: ReadableStream | null;
  httpMetadata?: { contentType?: string };
}
interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
  ): Promise<unknown>;
}
interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET?: R2Bucket;
  ASSETS: AssetsFetcher;
  SESSION_SECRET?: string;
  ADMIN_ACCESS_KEY?: string;
  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_PASSWORD?: string;
}

interface AdminRow {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: number;
  password_hash: string;
  created_at: string;
  last_login_at: string | null;
}

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  vip_tier: VipTierId;
  reward_points: number;
  active: number;
  password_hash: string;
  member_since: string;
  notifications_json: string;
}

interface DigitalFileRow {
  id: string;
  original_name: string;
  r2_key: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const ALLOWED_ROLES: AdminRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'PRODUCT_MANAGER',
  'ORDER_MANAGER',
  'MODERATOR',
  'SUPPORT',
];
const ORDER_STATUSES: OrderStatus[] = [
  'En attente',
  'Confirmée',
  'En préparation',
  'Expédiée',
  'Livrée',
  'Annulée',
];
const REVENUE_STATUSES: OrderStatus[] = ['Confirmée', 'En préparation', 'Expédiée', 'Livrée'];

// ======================== WEB CRYPTO HELPERS ========================

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(Math.floor(hex.length / 2));
  const out = new Uint8Array(buffer);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2:${toHex(salt)}:${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const salt = fromHex(parts[1]);
  const expectedHex = parts[2];
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return constantTimeEqual(toHex(new Uint8Array(bits)), expectedHex);
}

async function hashToken(rawToken: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawToken));
  return toHex(new Uint8Array(sig));
}

function randomTokenHex(byteLen = 32): string {
  return toHex(crypto.getRandomValues(new Uint8Array(byteLen)));
}

function detectImageExtension(buf: Uint8Array): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  const riff = String.fromCharCode(buf[0], buf[1], buf[2], buf[3]);
  const webp = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const val = await req.json();
    return val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const tok = auth.slice(7).trim();
  return tok || null;
}

function getSuperAdminEmail(env: Env): string {
  return (env.SUPER_ADMIN_EMAIL || 'wyxlxstore@gmail.com').trim().toLowerCase();
}

function getSessionSecret(env: Env): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length >= 16) {
    return env.SESSION_SECRET.trim();
  }
  return `${getSuperAdminEmail(env)}::xenyx-edge-fallback-change-secret`;
}

// ======================== D1 SEED & HELPERS ========================

let seedPromise: Promise<void> | null = null;

async function ensureSeeded(env: Env): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existingSite = await env.DB.prepare('SELECT key FROM site_state WHERE key = ?1')
      .bind('published')
      .first();
    if (!existingSite) {
      const siteJson = JSON.stringify(DEFAULT_SITE_CONFIG);
      const stmts: D1PreparedStatement[] = [
        env.DB.prepare('INSERT OR IGNORE INTO site_state (key, data_json) VALUES (?1, ?2)').bind(
          'draft',
          siteJson
        ),
        env.DB.prepare('INSERT OR IGNORE INTO site_state (key, data_json) VALUES (?1, ?2)').bind(
          'published',
          siteJson
        ),
      ];
      PHYSICAL_PRODUCTS.forEach((p, idx) => {
        stmts.push(
          env.DB.prepare(
            'INSERT OR IGNORE INTO products (id, published, sort_order, data_json) VALUES (?1, 1, ?2, ?3)'
          ).bind(p.id, idx, JSON.stringify({ ...p, published: true }))
        );
      });
      DIGITAL_PRODUCTS.forEach((d, idx) => {
        stmts.push(
          env.DB.prepare(
            'INSERT OR IGNORE INTO digital_products (id, published, sort_order, data_json) VALUES (?1, 1, ?2, ?3)'
          ).bind(d.id, idx, JSON.stringify({ ...d, published: true }))
        );
      });
      PARTNER_VENDORS.forEach((v) => {
        stmts.push(
          env.DB.prepare('INSERT OR IGNORE INTO vendors (id, data_json) VALUES (?1, ?2)').bind(
            v.id,
            JSON.stringify(v)
          )
        );
      });
      VIP_TIERS.forEach((t) => {
        stmts.push(
          env.DB.prepare('INSERT OR IGNORE INTO vip_tiers (id, data_json) VALUES (?1, ?2)').bind(
            t.id,
            JSON.stringify(t)
          )
        );
      });
      INITIAL_COMMUNITY_POSTS.forEach((post) => {
        stmts.push(
          env.DB.prepare(
            'INSERT OR IGNORE INTO posts (id, created_at, reports, data_json) VALUES (?1, ?2, ?3, ?4)'
          ).bind(post.id, post.createdAt, post.reports, JSON.stringify(post))
        );
      });
      await env.DB.batch(stmts);
    }

    // Optional env-based initial Super Admin bootstrap (never hardcoded password)
    const bootstrapPw = (env.SUPER_ADMIN_PASSWORD || '').trim();
    if (bootstrapPw.length >= 8) {
      const cnt = await env.DB.prepare('SELECT COUNT(*) as c FROM admins').first<{ c: number }>();
      if (!cnt || cnt.c === 0) {
        const email = getSuperAdminEmail(env);
        await env.DB.prepare(
          'INSERT OR IGNORE INTO admins (id, name, email, role, active, password_hash, created_at, last_login_at) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, NULL)'
        )
          .bind(
            `adm-${crypto.randomUUID().slice(0, 8)}`,
            'Super Administrateur',
            email,
            'SUPER_ADMIN',
            await hashPassword(bootstrapPw),
            new Date().toISOString()
          )
          .run();
      }
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

function toAdminView(row: AdminRow): AdminAccountView {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active === 1,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

async function listOrders(env: Env): Promise<OrderRecord[]> {
  const { results } = await env.DB.prepare(
    'SELECT data_json FROM orders ORDER BY created_at DESC LIMIT 300'
  ).all<{ data_json: string }>();
  return results.map((r) => JSON.parse(r.data_json) as OrderRecord);
}

function toCustomerView(row: CustomerRow, orders: OrderRecord[]): CustomerAccountView {
  const emailLower = row.email.toLowerCase();
  const cOrders = orders.filter(
    (o) => o.customerId === row.id || o.email.toLowerCase() === emailLower
  );
  const totalSpentUsd =
    Math.round(
      cOrders
        .filter((o) => o.orderStatus !== 'Annulée')
        .reduce((sum, o) => sum + o.totalUsd, 0) * 100
    ) / 100;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    vipTier: row.vip_tier,
    rewardPoints: row.reward_points,
    active: row.active === 1,
    memberSince: row.member_since,
    ordersCount: cOrders.length,
    totalSpentUsd,
  };
}

async function getSiteConfig(env: Env, key: 'draft' | 'published'): Promise<SiteContentConfig> {
  const row = await env.DB.prepare('SELECT data_json FROM site_state WHERE key = ?1')
    .bind(key)
    .first<{ data_json: string }>();
  return row ? (JSON.parse(row.data_json) as SiteContentConfig) : structuredClone(DEFAULT_SITE_CONFIG);
}

async function hasUnpublishedChanges(env: Env): Promise<boolean> {
  const [draft, published] = await Promise.all([
    getSiteConfig(env, 'draft'),
    getSiteConfig(env, 'published'),
  ]);
  const { updatedAt: _u1, publishedVersion: _v1, maintenanceMode: _m1, maintenanceMessage: _mm1, ...d } = draft;
  const { updatedAt: _u2, publishedVersion: _v2, maintenanceMode: _m2, maintenanceMessage: _mm2, ...p } = published;
  return JSON.stringify(d) !== JSON.stringify(p);
}

async function logActivity(
  env: Env,
  actor: { id: string; name: string; role: AdminRole },
  action: string,
  target: string,
  details: string
): Promise<void> {
  const entry: AuditLogEntry = {
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    at: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    target,
    details,
  };
  await env.DB.prepare('INSERT INTO audit_logs (id, at, data_json) VALUES (?1, ?2, ?3)')
    .bind(entry.id, entry.at, JSON.stringify(entry))
    .run();
}

async function issueSession(env: Env, kind: 'admin' | 'customer', subjectId: string): Promise<string> {
  const raw = randomTokenHex(32);
  const hash = await hashToken(raw, getSessionSecret(env));
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, kind, subject_id, expires_at) VALUES (?1, ?2, ?3, ?4)'
  )
    .bind(hash, kind, subjectId, Date.now() + SESSION_TTL_MS)
    .run();
  return raw;
}

async function revokeSubjectSessions(env: Env, kind: 'admin' | 'customer', subjectId: string): Promise<void> {
  await env.DB.prepare('DELETE FROM sessions WHERE kind = ?1 AND subject_id = ?2')
    .bind(kind, subjectId)
    .run();
}

async function authenticateAdmin(
  req: Request,
  env: Env,
  permission?: AdminPermission
): Promise<{ admin: AdminRow; tokenHash: string } | { error: Response }> {
  const rawToken = getBearerToken(req);
  if (!rawToken) {
    return { error: jsonResponse({ error: 'Authentification administrateur requise.' }, 401) };
  }
  const tokenHash = await hashToken(rawToken, getSessionSecret(env));
  const session = await env.DB.prepare(
    'SELECT token_hash, kind, subject_id, expires_at FROM sessions WHERE token_hash = ?1'
  )
    .bind(tokenHash)
    .first<{ token_hash: string; kind: string; subject_id: string; expires_at: number }>();
  if (!session || session.kind !== 'admin' || session.expires_at < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(tokenHash).run();
    return { error: jsonResponse({ error: 'Session expirée ou invalide.' }, 401) };
  }
  const admin = await env.DB.prepare('SELECT * FROM admins WHERE id = ?1')
    .bind(session.subject_id)
    .first<AdminRow>();
  if (!admin || admin.active !== 1) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(tokenHash).run();
    return { error: jsonResponse({ error: 'Compte administrateur désactivé.' }, 403) };
  }
  if (permission && !hasPermission(admin.role, permission)) {
    return { error: jsonResponse({ error: 'Permissions insuffisantes pour cette action.' }, 403) };
  }
  return { admin, tokenHash };
}

async function optionalCustomer(req: Request, env: Env): Promise<CustomerRow | null> {
  const raw = getBearerToken(req);
  if (!raw) return null;
  const hash = await hashToken(raw, getSessionSecret(env));
  const session = await env.DB.prepare(
    'SELECT kind, subject_id, expires_at FROM sessions WHERE token_hash = ?1'
  )
    .bind(hash)
    .first<{ kind: string; subject_id: string; expires_at: number }>();
  if (!session || session.kind !== 'customer' || session.expires_at < Date.now()) return null;
  const row = await env.DB.prepare('SELECT * FROM customers WHERE id = ?1 AND active = 1')
    .bind(session.subject_id)
    .first<CustomerRow>();
  return row ?? null;
}

function sanitizeSiteConfig(
  incoming: Record<string, unknown>,
  current: SiteContentConfig
): SiteContentConfig {
  const rawTheme = (incoming.theme as Record<string, string> | undefined) || {};
  const nextTheme = {
    obsidian: rawTheme.obsidian && isValidHexColor(rawTheme.obsidian) ? rawTheme.obsidian : current.theme.obsidian,
    violet: rawTheme.violet && isValidHexColor(rawTheme.violet) ? rawTheme.violet : current.theme.violet,
    blue: rawTheme.blue && isValidHexColor(rawTheme.blue) ? rawTheme.blue : current.theme.blue,
    gold: rawTheme.gold && isValidHexColor(rawTheme.gold) ? rawTheme.gold : current.theme.gold,
  };
  const str = (val: unknown, fallback: string, maxLen = 600): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback;
  const url = (val: unknown, fallback: string): string => {
    if (typeof val !== 'string') return fallback;
    const t = val.trim();
    if (!t) return '';
    return isValidSafeUrl(t) ? t : fallback;
  };
  const allowedBuiltins = ['hero', 'about', 'featured', 'mission', 'posters', 'ecosystem', 'cta'];
  const sectionOrder = Array.isArray(incoming.sectionOrder)
    ? (incoming.sectionOrder as string[]).filter((id) => allowedBuiltins.includes(id))
    : [...current.sectionOrder];
  for (const id of allowedBuiltins) {
    if (!sectionOrder.includes(id)) sectionOrder.push(id);
  }
  const hiddenSections = Array.isArray(incoming.hiddenSections)
    ? (incoming.hiddenSections as string[]).filter((id) => allowedBuiltins.includes(id) && id !== 'hero')
    : current.hiddenSections;
  const customSections = Array.isArray(incoming.customSections)
    ? (incoming.customSections as Array<Record<string, unknown>>).slice(0, 12).map((s) => ({
        id: str(s.id, `sec-${crypto.randomUUID().slice(0, 6)}`, 40),
        kicker: str(s.kicker, 'Section', 60),
        title: str(s.title, 'Nouvelle section', 120),
        body: str(s.body, '', 600),
        buttonLabel: str(s.buttonLabel, 'Découvrir', 50),
        buttonTarget: (
          ['home', 'shop', 'premium', 'platform', 'community', 'digital', 'gifts', 'account', 'contact'].includes(
            String(s.buttonTarget || '')
          )
            ? s.buttonTarget
            : 'shop'
        ) as SiteContentConfig['customSections'][number]['buttonTarget'],
        image: typeof s.image === 'string' && isValidSafeUrl(s.image) ? s.image.trim() : undefined,
        visible: Boolean(s.visible),
      }))
    : current.customSections;

  return {
    ...current,
    siteName: str(incoming.siteName, current.siteName, 80) || current.siteName,
    logoText: str(incoming.logoText, current.logoText, 80) || current.logoText,
    logoUrl: url(incoming.logoUrl, current.logoUrl),
    sloganMain: str(incoming.sloganMain, current.sloganMain, 140),
    heroBadge: str(incoming.heroBadge, current.heroBadge, 80),
    heroLine1: str(incoming.heroLine1, current.heroLine1, 80),
    heroLine2: str(incoming.heroLine2, current.heroLine2, 80),
    heroSubtitle: str(incoming.heroSubtitle, current.heroSubtitle, 400),
    heroRotatingSlogan: str(incoming.heroRotatingSlogan, current.heroRotatingSlogan, 160),
    heroPrimaryCta: str(incoming.heroPrimaryCta, current.heroPrimaryCta, 50),
    heroSecondaryCta: str(incoming.heroSecondaryCta, current.heroSecondaryCta, 50),
    heroBgImage: url(incoming.heroBgImage, current.heroBgImage) || current.heroBgImage,
    aboutKicker: str(incoming.aboutKicker, current.aboutKicker, 60),
    aboutTitle: str(incoming.aboutTitle, current.aboutTitle, 100),
    aboutAccent: str(incoming.aboutAccent, current.aboutAccent, 100),
    aboutSubtitle: str(incoming.aboutSubtitle, current.aboutSubtitle, 260),
    aboutCardTitle: str(incoming.aboutCardTitle, current.aboutCardTitle, 100),
    aboutBody1: str(incoming.aboutBody1, current.aboutBody1, 600),
    aboutBody2: str(incoming.aboutBody2, current.aboutBody2, 600),
    featuredKicker: str(incoming.featuredKicker, current.featuredKicker, 60),
    featuredTitle: str(incoming.featuredTitle, current.featuredTitle, 100),
    featuredAccent: str(incoming.featuredAccent, current.featuredAccent, 100),
    featuredSubtitle: str(incoming.featuredSubtitle, current.featuredSubtitle, 260),
    missionKicker: str(incoming.missionKicker, current.missionKicker, 60),
    missionTitle: str(incoming.missionTitle, current.missionTitle, 120),
    missionAccent: str(incoming.missionAccent, current.missionAccent, 120),
    missionBody: str(incoming.missionBody, current.missionBody, 400),
    missionCta: str(incoming.missionCta, current.missionCta, 50),
    missionBgImage: url(incoming.missionBgImage, current.missionBgImage) || current.missionBgImage,
    postersKicker: str(incoming.postersKicker, current.postersKicker, 60),
    postersTitle: str(incoming.postersTitle, current.postersTitle, 100),
    postersAccent: str(incoming.postersAccent, current.postersAccent, 100),
    postersSubtitle: str(incoming.postersSubtitle, current.postersSubtitle, 260),
    ecosystemKicker: str(incoming.ecosystemKicker, current.ecosystemKicker, 60),
    ecosystemTitle: str(incoming.ecosystemTitle, current.ecosystemTitle, 100),
    ecosystemAccent: str(incoming.ecosystemAccent, current.ecosystemAccent, 100),
    ecosystemSubtitle: str(incoming.ecosystemSubtitle, current.ecosystemSubtitle, 260),
    ctaKicker: str(incoming.ctaKicker, current.ctaKicker, 60),
    ctaTitle: str(incoming.ctaTitle, current.ctaTitle, 100),
    ctaAccent: str(incoming.ctaAccent, current.ctaAccent, 100),
    ctaBody: str(incoming.ctaBody, current.ctaBody, 280),
    ctaPrimary: str(incoming.ctaPrimary, current.ctaPrimary, 50),
    ctaSecondary: str(incoming.ctaSecondary, current.ctaSecondary, 50),
    theme: nextTheme,
    sectionOrder: sectionOrder as SiteContentConfig['sectionOrder'],
    hiddenSections: hiddenSections as SiteContentConfig['hiddenSections'],
    customSections,
    enabledLanguages:
      Array.isArray(incoming.enabledLanguages) && incoming.enabledLanguages.length > 0
        ? (incoming.enabledLanguages as SiteContentConfig['enabledLanguages'])
        : current.enabledLanguages,
    enabledCurrencies:
      Array.isArray(incoming.enabledCurrencies) && incoming.enabledCurrencies.length > 0
        ? (incoming.enabledCurrencies as SiteContentConfig['enabledCurrencies'])
        : current.enabledCurrencies,
    paymentsNote: str(incoming.paymentsNote, current.paymentsNote, 360),
    maintenanceMode:
      typeof incoming.maintenanceMode === 'boolean' ? incoming.maintenanceMode : current.maintenanceMode,
    maintenanceMessage: str(incoming.maintenanceMessage, current.maintenanceMessage, 320),
    updatedAt: new Date().toISOString(),
  };
}

// ======================== WORKER ROUTER ========================

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    // Serve static frontend & SPA routes (/ and /admin) via Cloudflare Assets
    if (!pathname.startsWith('/api/') && !pathname.startsWith('/uploads/')) {
      return env.ASSETS.fetch(request);
    }

    await ensureSeeded(env);

    // ---- R2 uploaded public images ----
    if (method === 'GET' && pathname.startsWith('/uploads/')) {
      const filename = pathname.slice('/uploads/'.length);
      if (!/^[a-f0-9-]{8,64}\.(png|jpg|webp)$/i.test(filename)) {
        return jsonResponse({ error: 'Nom de fichier invalide.' }, 400);
      }
      if (!env.MEDIA_BUCKET) {
        return jsonResponse({ error: 'Stockage R2 non configuré.' }, 503);
      }
      const obj = await env.MEDIA_BUCKET.get(`uploads/${filename}`);
      if (!obj || !obj.body) return jsonResponse({ error: 'Image introuvable.' }, 404);
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'public, max-age=604800',
        },
      });
    }

    // ======================== PUBLIC API ========================
    if (method === 'GET' && pathname === '/api/public/site') {
      const [site, prodRows, digRows, venRows, vipRows, postRows] = await Promise.all([
        getSiteConfig(env, 'published'),
        env.DB.prepare('SELECT data_json FROM products WHERE published = 1 ORDER BY sort_order ASC').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM digital_products WHERE published = 1 ORDER BY sort_order ASC').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM vendors').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM vip_tiers').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM posts ORDER BY created_at DESC LIMIT 100').all<{ data_json: string }>(),
      ]);
      return jsonResponse({
        site,
        products: prodRows.results.map((r) => JSON.parse(r.data_json) as Product),
        digitalProducts: digRows.results.map((r) => JSON.parse(r.data_json) as DigitalProduct),
        vendors: venRows.results.map((r) => JSON.parse(r.data_json) as PartnerVendor),
        vipTiers: vipRows.results.map((r) => JSON.parse(r.data_json) as VipTierRecord),
        posts: postRows.results.map((r) => JSON.parse(r.data_json) as CommunityPost),
      });
    }

    if (method === 'POST' && pathname === '/api/public/auth/register') {
      const b = await readJson(request);
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const country = String(b.country || 'Haïti').trim().slice(0, 60);
      if (name.length < 2) return jsonResponse({ error: 'Le nom complet doit contenir au moins 2 caractères.' }, 400);
      if (!validateEmail(email)) return jsonResponse({ error: 'Adresse e-mail invalide.' }, 400);
      if (password.length < 6) return jsonResponse({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, 400);
      const exists = await env.DB.prepare('SELECT id FROM customers WHERE lower(email) = ?1').bind(email).first();
      if (exists) return jsonResponse({ error: 'Un compte client existe déjà avec cette adresse e-mail.' }, 409);

      const id = `cust-${crypto.randomUUID().slice(0, 10)}`;
      const memberSince = new Date().toISOString().slice(0, 10);
      const notifications: NotificationItem[] = [
        {
          id: `notif-${Date.now()}`,
          title: 'Bienvenue sur XENYX INFINYX PRIME',
          message: 'Votre compte client sécurisé est enregistré.',
          createdAt: new Date().toISOString(),
          read: false,
        },
      ];
      await env.DB.prepare(
        'INSERT INTO customers (id, name, email, phone, country, vip_tier, reward_points, active, password_hash, member_since, notifications_json) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 1, ?7, ?8, ?9)'
      )
        .bind(id, name.slice(0, 80), email, '', country, 'SILVER', await hashPassword(password), memberSince, JSON.stringify(notifications))
        .run();
      const token = await issueSession(env, 'customer', id);
      return jsonResponse(
        {
          token,
          user: { id, name: name.slice(0, 80), email, phone: '', country, vipTier: 'SILVER', rewardPoints: 0, memberSince },
          notifications,
        },
        201
      );
    }

    if (method === 'POST' && pathname === '/api/public/auth/login') {
      const b = await readJson(request);
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const cust = await env.DB.prepare('SELECT * FROM customers WHERE lower(email) = ?1').bind(email).first<CustomerRow>();
      if (!cust || !(await verifyPassword(password, cust.password_hash))) {
        return jsonResponse({ error: 'E-mail ou mot de passe incorrect.' }, 401);
      }
      if (cust.active !== 1) return jsonResponse({ error: 'Ce compte client a été désactivé.' }, 403);
      const token = await issueSession(env, 'customer', cust.id);
      const orders = (await listOrders(env)).filter(
        (o) => o.customerId === cust.id || o.email.toLowerCase() === cust.email.toLowerCase()
      );
      return jsonResponse({
        token,
        user: {
          id: cust.id,
          name: cust.name,
          email: cust.email,
          phone: cust.phone,
          country: cust.country,
          vipTier: cust.vip_tier,
          rewardPoints: cust.reward_points,
          memberSince: cust.member_since,
        },
        notifications: JSON.parse(cust.notifications_json) as NotificationItem[],
        orders,
      });
    }

    if (method === 'POST' && pathname === '/api/public/orders') {
      const cust = await optionalCustomer(request, env);
      const b = await readJson(request);
      const rawItems = Array.isArray(b.items) ? (b.items as Array<Record<string, unknown>>) : [];
      const email = String(b.email || cust?.email || '').trim().toLowerCase();
      const methodRaw = String(b.paymentMethod || 'cod');
      if (rawItems.length === 0) return jsonResponse({ error: 'Votre panier est vide.' }, 400);
      if (!validateEmail(email)) return jsonResponse({ error: 'Adresse e-mail de commande invalide.' }, 400);

      const verifiedItems = [];
      for (const raw of rawItems) {
        const qty = Math.max(1, Math.min(99, Math.floor(Number(raw.quantity) || 1)));
        if (raw.itemId === SPIN_TICKET_ITEM_ID) {
          verifiedItems.push({
            key: SPIN_TICKET_ITEM_ID,
            itemId: SPIN_TICKET_ITEM_ID,
            type: 'digital' as const,
            name: 'Ticket Spin — Mes cadeaux',
            priceUsd: SPIN_PRICE_USD,
            accent: 'gold' as const,
            quantity: qty,
          });
        } else if (raw.type === 'digital') {
          const row = await env.DB.prepare('SELECT data_json FROM digital_products WHERE id = ?1 AND published = 1')
            .bind(String(raw.itemId || ''))
            .first<{ data_json: string }>();
          if (!row) continue;
          const dig = JSON.parse(row.data_json) as DigitalProduct;
          verifiedItems.push({
            key: dig.id,
            itemId: dig.id,
            type: 'digital' as const,
            name: dig.title,
            priceUsd: dig.priceUsd,
            image: dig.coverImage,
            accent: dig.accent,
            quantity: qty,
          });
        } else {
          const row = await env.DB.prepare('SELECT data_json FROM products WHERE id = ?1 AND published = 1')
            .bind(String(raw.itemId || ''))
            .first<{ data_json: string }>();
          if (!row) continue;
          const prod = JSON.parse(row.data_json) as Product;
          verifiedItems.push({
            key: String(raw.key || prod.id),
            itemId: prod.id,
            type: 'physical' as const,
            name: prod.name,
            priceUsd: prod.priceUsd,
            image: prod.image,
            size: raw.size ? String(raw.size).slice(0, 20) : undefined,
            color: raw.color ? String(raw.color).slice(0, 30) : undefined,
            quantity: qty,
          });
        }
      }
      if (verifiedItems.length === 0) return jsonResponse({ error: 'Aucun article disponible trouvé.' }, 400);

      const totals = calculateCartTotals(verifiedItems, cust?.vip_tier ?? 'SILVER');
      const pm = ['moncash', 'natcash', 'cod', 'card', 'paypal'].includes(methodRaw) ? methodRaw : 'cod';
      const order: OrderRecord = {
        id: generateOrderId(),
        createdAt: new Date().toISOString(),
        items: verifiedItems,
        subtotalUsd: totals.subtotalUsd,
        discountUsd: totals.discountUsd,
        shippingUsd: totals.shippingUsd,
        totalUsd: totals.totalUsd,
        currency: (b.currency as OrderRecord['currency']) || 'USD',
        paymentMethod: pm as OrderRecord['paymentMethod'],
        paymentStatus: pm === 'cod' ? 'cod_pending_confirmation' : 'pending_provider',
        orderStatus: 'En attente',
        customerId: cust?.id,
        customerName: cust?.name || (b.address as { fullName?: string } | undefined)?.fullName || email.split('@')[0],
        address: b.address as OrderRecord['address'],
        email,
        notes: b.notes ? String(b.notes).slice(0, 400) : undefined,
      };
      await env.DB.prepare(
        'INSERT INTO orders (id, customer_id, email, order_status, payment_status, total_usd, created_at, data_json) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
      )
        .bind(order.id, order.customerId ?? null, order.email, order.orderStatus, order.paymentStatus, order.totalUsd, order.createdAt, JSON.stringify(order))
        .run();
      if (cust) {
        const notifs = JSON.parse(cust.notifications_json) as NotificationItem[];
        notifs.unshift({
          id: `notif-ord-${Date.now()}`,
          title: `Commande ${order.id} enregistrée`,
          message: 'Votre commande a été enregistrée et sera vérifiée par notre équipe.',
          createdAt: new Date().toISOString(),
          read: false,
        });
        await env.DB.prepare('UPDATE customers SET reward_points = reward_points + ?1, notifications_json = ?2 WHERE id = ?3')
          .bind(totals.rewardPointsEarned, JSON.stringify(notifs), cust.id)
          .run();
      }
      return jsonResponse({ order }, 201);
    }

    // ---- Mes cadeaux (Spin $5.99) ----
    if (method === 'GET' && pathname === '/api/public/spins') {
      const cust = await optionalCustomer(request, env);
      const vid = (url.searchParams.get('visitorId') || '').trim();
      const ownerKey = cust
        ? `cust:${cust.id}`
        : /^[a-zA-Z0-9_-]{8,64}$/.test(vid)
        ? `vis:${vid}`
        : null;
      if (!ownerKey) return jsonResponse({ spins: [] });
      const rows = await env.DB.prepare(
        'SELECT id, price_usd, prize_id, prize_label, prize_kind, prize_value, reward_code, payment_status, redeemed, created_at FROM gift_spins WHERE owner_key = ?1 ORDER BY created_at DESC LIMIT 50'
      )
        .bind(ownerKey)
        .all<{
          id: string;
          price_usd: number;
          prize_id: string;
          prize_label: string;
          prize_kind: string;
          prize_value: string;
          reward_code: string;
          payment_status: 'pending_provider' | 'confirmed';
          redeemed: number;
          created_at: string;
        }>();
      return jsonResponse({
        spins: rows.results.map((r) => ({
          id: r.id,
          priceUsd: r.price_usd,
          prizeId: r.prize_id,
          prizeLabel: r.prize_label,
          prizeKind: r.prize_kind,
          prizeValue: r.prize_value,
          rewardCode: r.reward_code,
          paymentStatus: r.payment_status,
          redeemed: r.redeemed === 1,
          createdAt: r.created_at,
        })),
      });
    }

    if (method === 'POST' && pathname === '/api/public/spins') {
      const cust = await optionalCustomer(request, env);
      const b = await readJson(request);
      const vid = String(b.visitorId || '').trim();
      const ownerKey = cust
        ? `cust:${cust.id}`
        : /^[a-zA-Z0-9_-]{8,64}$/.test(vid)
        ? `vis:${vid}`
        : null;
      if (!ownerKey) {
        return jsonResponse({ error: 'Identifiant visiteur requis pour enregistrer le cadeau.' }, 400);
      }
      const randWords = new Uint32Array(1);
      crypto.getRandomValues(randWords);
      const unit = randWords[0] / 0x100000000;
      const prizeIndex = pickWeightedPrizeIndex(unit, GIFT_PRIZES);
      const prize = GIFT_PRIZES[prizeIndex];
      const codeBytes = new Uint8Array(4);
      crypto.getRandomValues(codeBytes);
      const codeHex = Array.from(codeBytes)
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('');
      const rewardCode = formatRewardCode(codeHex);
      const id = `spin-${crypto.randomUUID().slice(0, 10)}`;
      const createdAt = new Date().toISOString();

      await env.DB.prepare(
        'INSERT INTO gift_spins (id, owner_key, customer_id, email, price_usd, prize_id, prize_label, prize_kind, prize_value, reward_code, payment_status, redeemed, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 0, ?12)'
      )
        .bind(
          id,
          ownerKey,
          cust?.id ?? null,
          cust?.email ?? null,
          SPIN_PRICE_USD,
          prize.id,
          prize.label,
          prize.kind,
          prize.valueLabel,
          rewardCode,
          'pending_provider',
          createdAt
        )
        .run();

      return jsonResponse(
        {
          spin: {
            id,
            priceUsd: SPIN_PRICE_USD,
            prizeId: prize.id,
            prizeLabel: prize.label,
            prizeKind: prize.kind,
            prizeValue: prize.valueLabel,
            rewardCode,
            paymentStatus: 'pending_provider' as const,
            redeemed: false,
            createdAt,
          },
          prizeIndex,
        },
        201
      );
    }

    if (method === 'POST' && pathname === '/api/public/posts') {
      const cust = await optionalCustomer(request, env);
      const b = await readJson(request);
      const title = String(b.title || '').trim().slice(0, 120);
      const body = String(b.body || '').trim().slice(0, 1200);
      const topic = ['Style', 'Idées', 'Expériences', 'Nouveautés'].includes(String(b.topic))
        ? (b.topic as CommunityPost['topic'])
        : 'Style';
      if (title.length < 3 || body.length < 6) return jsonResponse({ error: 'Titre et message requis.' }, 400);
      const post: CommunityPost = {
        id: `post-${crypto.randomUUID().slice(0, 8)}`,
        author: cust?.name || 'Membre Invité',
        tier: cust?.vip_tier || 'SILVER',
        topic,
        title,
        body,
        createdAt: new Date().toISOString(),
        likes: 0,
        reports: 0,
        comments: [],
      };
      await env.DB.prepare('INSERT INTO posts (id, created_at, reports, data_json) VALUES (?1, ?2, 0, ?3)')
        .bind(post.id, post.createdAt, JSON.stringify(post))
        .run();
      return jsonResponse({ post }, 201);
    }

    const reportMatch = pathname.match(/^\/api\/public\/posts\/([^/]+)\/report$/);
    if (method === 'POST' && reportMatch) {
      const postId = decodeURIComponent(reportMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM posts WHERE id = ?1').bind(postId).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Publication introuvable.' }, 404);
      const post = JSON.parse(row.data_json) as CommunityPost;
      post.reports += 1;
      await env.DB.prepare('UPDATE posts SET reports = ?1, data_json = ?2 WHERE id = ?3')
        .bind(post.reports, JSON.stringify(post), postId)
        .run();
      return jsonResponse({ ok: true, reports: post.reports });
    }

    const commentMatch = pathname.match(/^\/api\/public\/posts\/([^/]+)\/comment$/);
    if (method === 'POST' && commentMatch) {
      const postId = decodeURIComponent(commentMatch[1]);
      const cust = await optionalCustomer(request, env);
      const b = await readJson(request);
      const content = String(b.content || '').trim().slice(0, 600);
      if (!content) return jsonResponse({ error: 'Commentaire vide.' }, 400);
      const row = await env.DB.prepare('SELECT data_json FROM posts WHERE id = ?1').bind(postId).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Publication introuvable.' }, 404);
      const post = JSON.parse(row.data_json) as CommunityPost;
      const comment = {
        id: `c-${crypto.randomUUID().slice(0, 8)}`,
        author: cust?.name || 'Membre Invité',
        content,
        createdAt: new Date().toISOString(),
      };
      post.comments.push(comment);
      await env.DB.prepare('UPDATE posts SET data_json = ?1 WHERE id = ?2').bind(JSON.stringify(post), postId).run();
      return jsonResponse({ comment }, 201);
    }

    // ---- Secure Digital Download ----
    const dlMatch = pathname.match(/^\/api\/digital\/download\/([^/]+)$/);
    if (method === 'GET' && dlMatch) {
      const id = decodeURIComponent(dlMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM digital_products WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Produit numérique introuvable.' }, 404);
      const item = JSON.parse(row.data_json) as DigitalProduct;
      if (!item.fileId) return jsonResponse({ error: 'Aucun fichier numérique attaché.' }, 404);

      const rawToken = getBearerToken(request);
      if (!rawToken) return jsonResponse({ error: 'Authentification requise.' }, 401);
      const hash = await hashToken(rawToken, getSessionSecret(env));
      const session = await env.DB.prepare('SELECT kind, subject_id, expires_at FROM sessions WHERE token_hash = ?1')
        .bind(hash)
        .first<{ kind: string; subject_id: string; expires_at: number }>();
      if (!session || session.expires_at < Date.now()) return jsonResponse({ error: 'Session invalide.' }, 401);

      let allowed = false;
      if (session.kind === 'admin') {
        const adm = await env.DB.prepare('SELECT role, active FROM admins WHERE id = ?1')
          .bind(session.subject_id)
          .first<{ role: AdminRole; active: number }>();
        allowed = Boolean(adm && adm.active === 1 && (hasPermission(adm.role, 'digital:manage') || hasPermission(adm.role, 'orders:view')));
      } else {
        const cust = await env.DB.prepare('SELECT id, email, active FROM customers WHERE id = ?1')
          .bind(session.subject_id)
          .first<{ id: string; email: string; active: number }>();
        if (cust && cust.active === 1) {
          const orders = await listOrders(env);
          allowed = orders.some(
            (o) =>
              (o.customerId === cust.id || o.email.toLowerCase() === cust.email.toLowerCase()) &&
              (o.paymentStatus === 'confirmed' || o.orderStatus === 'Livrée') &&
              o.items.some((it) => it.itemId === item.id)
          );
        }
      }
      if (!allowed) return jsonResponse({ error: 'Accès refusé : paiement confirmé requis.' }, 403);
      if (!env.MEDIA_BUCKET) return jsonResponse({ error: 'Stockage R2 non configuré.' }, 503);

      const meta = await env.DB.prepare('SELECT * FROM digital_files WHERE id = ?1')
        .bind(item.fileId)
        .first<DigitalFileRow>();
      if (!meta) return jsonResponse({ error: 'Fichier introuvable.' }, 404);
      const obj = await env.MEDIA_BUCKET.get(meta.r2_key);
      if (!obj || !obj.body) return jsonResponse({ error: 'Fichier absent sur R2.' }, 404);
      return new Response(obj.body, {
        headers: {
          'Content-Type': meta.mime_type || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${meta.original_name.replace(/"/g, '')}"`,
        },
      });
    }

    // ======================== ADMIN AUTH ========================
    const superAdminEmail = getSuperAdminEmail(env);

    if (method === 'GET' && pathname === '/api/admin/auth/status') {
      const cnt = await env.DB.prepare('SELECT COUNT(*) as c FROM admins').first<{ c: number }>();
      return jsonResponse({
        needsSetup: !cnt || cnt.c === 0,
        requiresAccessKey: Boolean((env.ADMIN_ACCESS_KEY || '').trim()),
        superAdminEmail,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/auth/setup') {
      const cnt = await env.DB.prepare('SELECT COUNT(*) as c FROM admins').first<{ c: number }>();
      if (cnt && cnt.c > 0) return jsonResponse({ error: 'Le compte Super administrateur est déjà configuré.' }, 409);
      const b = await readJson(request);
      const accessKey = (env.ADMIN_ACCESS_KEY || '').trim();
      if (accessKey && !constantTimeEqual(String(b.accessKey || '').trim(), accessKey)) {
        return jsonResponse({ error: 'Clé d’accès serveur invalide.' }, 403);
      }
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      if (name.length < 2) return jsonResponse({ error: 'Veuillez saisir un nom d’au moins 2 caractères.' }, 400);
      if (email !== superAdminEmail) {
        return jsonResponse({ error: `La configuration initiale est réservée au compte officiel ${superAdminEmail}.` }, 403);
      }
      if (password.length < 8) return jsonResponse({ error: 'Le mot de passe doit contenir au moins 8 caractères.' }, 400);

      const now = new Date().toISOString();
      const admin: AdminRow = {
        id: `adm-${crypto.randomUUID().slice(0, 8)}`,
        name: name.slice(0, 80),
        email,
        role: 'SUPER_ADMIN',
        active: 1,
        password_hash: await hashPassword(password),
        created_at: now,
        last_login_at: now,
      };
      await env.DB.prepare(
        'INSERT INTO admins (id, name, email, role, active, password_hash, created_at, last_login_at) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?7)'
      )
        .bind(admin.id, admin.name, admin.email, admin.role, admin.password_hash, admin.created_at, admin.last_login_at)
        .run();
      await logActivity(env, admin, 'CONFIGURATION INITIALE', 'Super administrateur', `Compte initial créé : ${admin.email}`);
      const token = await issueSession(env, 'admin', admin.id);
      return jsonResponse({ token, admin: toAdminView(admin) }, 201);
    }

    if (method === 'POST' && pathname === '/api/admin/auth/login') {
      const b = await readJson(request);
      const accessKey = (env.ADMIN_ACCESS_KEY || '').trim();
      if (accessKey && !constantTimeEqual(String(b.accessKey || '').trim(), accessKey)) {
        return jsonResponse({ error: 'Clé d’accès serveur invalide.' }, 403);
      }
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const admin = await env.DB.prepare('SELECT * FROM admins WHERE lower(email) = ?1').bind(email).first<AdminRow>();
      if (!admin || !(await verifyPassword(password, admin.password_hash))) {
        return jsonResponse({ error: 'Identifiants administrateur incorrects.' }, 401);
      }
      if (admin.active !== 1) return jsonResponse({ error: 'Ce compte administrateur est désactivé.' }, 403);
      admin.last_login_at = new Date().toISOString();
      await env.DB.prepare('UPDATE admins SET last_login_at = ?1 WHERE id = ?2').bind(admin.last_login_at, admin.id).run();
      await logActivity(env, admin, 'CONNEXION', 'Console Admin', 'Nouvelle session ouverte');
      const token = await issueSession(env, 'admin', admin.id);
      return jsonResponse({ token, admin: toAdminView(admin) });
    }

    if (method === 'GET' && pathname === '/api/admin/auth/me') {
      const auth = await authenticateAdmin(request, env);
      if ('error' in auth) return auth.error;
      return jsonResponse({ admin: toAdminView(auth.admin) });
    }

    if (method === 'POST' && pathname === '/api/admin/auth/logout') {
      const auth = await authenticateAdmin(request, env);
      if ('error' in auth) return auth.error;
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(auth.tokenHash).run();
      await logActivity(env, auth.admin, 'DÉCONNEXION', 'Console Admin', 'Session fermée');
      return jsonResponse({ ok: true });
    }

    // ======================== ADMIN PROTECTED ROUTES ========================
    if (method === 'GET' && pathname === '/api/admin/stats') {
      const auth = await authenticateAdmin(request, env, 'overview:view');
      if ('error' in auth) return auth.error;
      const [orders, custRows, prodRows, digCnt, repCnt, logRows, pubSite, unpublished] = await Promise.all([
        listOrders(env),
        env.DB.prepare('SELECT * FROM customers ORDER BY member_since DESC').all<CustomerRow>(),
        env.DB.prepare('SELECT published FROM products').all<{ published: number }>(),
        env.DB.prepare('SELECT COUNT(*) as c FROM digital_products').first<{ c: number }>(),
        env.DB.prepare('SELECT COUNT(*) as c FROM posts WHERE reports > 0').first<{ c: number }>(),
        env.DB.prepare('SELECT data_json FROM audit_logs ORDER BY at DESC LIMIT 10').all<{ data_json: string }>(),
        getSiteConfig(env, 'published'),
        hasUnpublishedChanges(env),
      ]);
      const revenueOrders = orders.filter((o) => REVENUE_STATUSES.includes(o.orderStatus));
      const totalSalesUsd = Math.round(revenueOrders.reduce((s, o) => s + o.totalUsd, 0) * 100) / 100;
      const byDate = new Map<string, { amountUsd: number; ordersCount: number }>();
      for (const ord of revenueOrders) {
        const day = ord.createdAt.slice(0, 10);
        const prev = byDate.get(day) || { amountUsd: 0, ordersCount: 0 };
        byDate.set(day, { amountUsd: Math.round((prev.amountUsd + ord.totalUsd) * 100) / 100, ordersCount: prev.ordersCount + 1 });
      }
      const salesSeries = Array.from(byDate.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-14)
        .map(([date, val]) => ({ date, ...val }));
      return jsonResponse({
        totalSalesUsd,
        registeredUsers: custRows.results.length,
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.orderStatus === 'En attente').length,
        premiumMembers: custRows.results.filter((c) => ['SILVER', 'GOLD', 'INFINITY'].includes(c.vip_tier)).length,
        publishedProducts: prodRows.results.filter((p) => p.published === 1).length,
        totalProducts: prodRows.results.length,
        digitalProductsCount: digCnt?.c ?? 0,
        reportedPostsCount: repCnt?.c ?? 0,
        salesSeries,
        recentOrders: orders.slice(0, 6),
        recentMembers: custRows.results.slice(0, 6).map((c) => toCustomerView(c, orders)),
        recentActivities: logRows.results.map((r) => JSON.parse(r.data_json) as AuditLogEntry),
        maintenanceMode: pubSite.maintenanceMode,
        hasUnpublishedChanges: unpublished,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/upload-image') {
      const auth = await authenticateAdmin(request, env);
      if ('error' in auth) return auth.error;
      const allowed =
        hasPermission(auth.admin.role, 'products:manage') ||
        hasPermission(auth.admin.role, 'site:edit') ||
        hasPermission(auth.admin.role, 'digital:manage');
      if (!allowed) return jsonResponse({ error: 'Permission refusée.' }, 403);
      if (!env.MEDIA_BUCKET) return jsonResponse({ error: 'Stockage R2 non configuré.' }, 503);
      const b = await readJson(request);
      const match = String(b.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) return jsonResponse({ error: 'Format image invalide (PNG, JPG ou WebP).' }, 400);
      const bytes = base64ToBytes(match[2]);
      if (bytes.byteLength > 5 * 1024 * 1024) return jsonResponse({ error: 'Image > 5 Mo.' }, 413);
      const det = detectImageExtension(bytes);
      if (!det) return jsonResponse({ error: 'Signature image invalide.' }, 400);
      const filename = `${crypto.randomUUID()}.${det.ext}`;
      await env.MEDIA_BUCKET.put(`uploads/${filename}`, bytes, {
        httpMetadata: { contentType: det.mime, cacheControl: 'public, max-age=604800' },
      });
      await logActivity(env, auth.admin, 'UPLOAD IMAGE', filename, `${Math.round(bytes.byteLength / 1024)} Ko`);
      return jsonResponse({ url: `/uploads/${filename}`, sizeBytes: bytes.byteLength }, 201);
    }

    if (method === 'POST' && pathname === '/api/admin/upload-digital') {
      const auth = await authenticateAdmin(request, env, 'digital:manage');
      if ('error' in auth) return auth.error;
      if (!env.MEDIA_BUCKET) return jsonResponse({ error: 'Stockage R2 non configuré.' }, 503);
      const b = await readJson(request);
      const rawB64 = String(b.dataBase64 || '');
      if (!rawB64) return jsonResponse({ error: 'Contenu manquant.' }, 400);
      const clean = rawB64.includes(',') ? rawB64.split(',')[1] : rawB64;
      const bytes = base64ToBytes(clean);
      if (bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) {
        return jsonResponse({ error: 'Taille invalide (max 10 Mo).' }, 413);
      }
      const originalName = String(b.fileName || 'fichier.bin').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const mimeType = String(b.mimeType || 'application/octet-stream').slice(0, 80);
      const id = `df-${crypto.randomUUID().slice(0, 10)}`;
      const r2Key = `digital/${id}-${originalName}`;
      await env.MEDIA_BUCKET.put(r2Key, bytes, { httpMetadata: { contentType: mimeType } });
      const uploadedAt = new Date().toISOString();
      await env.DB.prepare(
        'INSERT INTO digital_files (id, original_name, r2_key, mime_type, size_bytes, uploaded_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
      )
        .bind(id, originalName, r2Key, mimeType, bytes.byteLength, uploadedAt)
        .run();
      await logActivity(env, auth.admin, 'UPLOAD DIGITAL', originalName, `${Math.round(bytes.byteLength / 1024)} Ko`);
      return jsonResponse({ file: { id, originalName, mimeType, sizeBytes: bytes.byteLength, uploadedAt } }, 201);
    }

    if (method === 'GET' && pathname === '/api/admin/site') {
      const auth = await authenticateAdmin(request, env, 'overview:view');
      if ('error' in auth) return auth.error;
      const [draft, published, unpublished] = await Promise.all([
        getSiteConfig(env, 'draft'),
        getSiteConfig(env, 'published'),
        hasUnpublishedChanges(env),
      ]);
      return jsonResponse({ draft, published, hasUnpublishedChanges: unpublished });
    }

    if (method === 'PUT' && pathname === '/api/admin/site/draft') {
      const auth = await authenticateAdmin(request, env, 'site:edit');
      if ('error' in auth) return auth.error;
      const current = await getSiteConfig(env, 'draft');
      const next = sanitizeSiteConfig(await readJson(request), current);
      await env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(next), 'draft').run();
      await logActivity(env, auth.admin, 'BROUILLON SITE', 'Éditeur visuel', 'Brouillon sauvegardé');
      return jsonResponse({ draft: next, hasUnpublishedChanges: await hasUnpublishedChanges(env) });
    }

    if (method === 'POST' && pathname === '/api/admin/site/publish') {
      const auth = await authenticateAdmin(request, env, 'site:publish');
      if ('error' in auth) return auth.error;
      const [draft, pub] = await Promise.all([getSiteConfig(env, 'draft'), getSiteConfig(env, 'published')]);
      const nextVer = (pub.publishedVersion || 1) + 1;
      const nextPub: SiteContentConfig = {
        ...draft,
        publishedVersion: nextVer,
        updatedAt: new Date().toISOString(),
        maintenanceMode: pub.maintenanceMode,
        maintenanceMessage: draft.maintenanceMessage,
      };
      const nextDraft: SiteContentConfig = { ...draft, publishedVersion: nextVer };
      await env.DB.batch([
        env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(nextPub), 'published'),
        env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(nextDraft), 'draft'),
      ]);
      await logActivity(env, auth.admin, 'PUBLICATION SITE', `Version v${nextVer}`, 'Publié en direct');
      return jsonResponse({ draft: nextDraft, published: nextPub, hasUnpublishedChanges: false });
    }

    if (method === 'POST' && pathname === '/api/admin/site/discard-draft') {
      const auth = await authenticateAdmin(request, env, 'site:edit');
      if ('error' in auth) return auth.error;
      const pub = await getSiteConfig(env, 'published');
      await env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(pub), 'draft').run();
      await logActivity(env, auth.admin, 'ANNULATION BROUILLON', 'Éditeur visuel', 'Restauré sur publié');
      return jsonResponse({ draft: pub, hasUnpublishedChanges: false });
    }

    if (method === 'PUT' && pathname === '/api/admin/site/maintenance') {
      const auth = await authenticateAdmin(request, env, 'maintenance:toggle');
      if ('error' in auth) return auth.error;
      const b = await readJson(request);
      const [draft, pub] = await Promise.all([getSiteConfig(env, 'draft'), getSiteConfig(env, 'published')]);
      const enabled = Boolean(b.maintenanceMode);
      const msg = String(b.maintenanceMessage || pub.maintenanceMessage).trim().slice(0, 320);
      pub.maintenanceMode = enabled;
      pub.maintenanceMessage = msg;
      draft.maintenanceMode = enabled;
      draft.maintenanceMessage = msg;
      await env.DB.batch([
        env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(pub), 'published'),
        env.DB.prepare('UPDATE site_state SET data_json = ?1 WHERE key = ?2').bind(JSON.stringify(draft), 'draft'),
      ]);
      await logActivity(env, auth.admin, enabled ? 'MAINTENANCE ON' : 'MAINTENANCE OFF', 'Statut du site', msg);
      return jsonResponse({ published: pub, draft });
    }

    // ---- Products CRUD ----
    if (method === 'GET' && pathname === '/api/admin/products') {
      const auth = await authenticateAdmin(request, env, 'overview:view');
      if ('error' in auth) return auth.error;
      const { results } = await env.DB.prepare('SELECT data_json FROM products ORDER BY sort_order ASC').all<{ data_json: string }>();
      return jsonResponse({ products: results.map((r) => JSON.parse(r.data_json) as Product) });
    }

    if (method === 'POST' && pathname === '/api/admin/products') {
      const auth = await authenticateAdmin(request, env, 'products:manage');
      if ('error' in auth) return auth.error;
      const b = await readJson(request);
      const allowedCats = ['clothing', 'shoes', 'accessories', 'premium', 'digital'];
      const name = String(b.name || '').trim().slice(0, 120);
      const priceUsd = Number(b.priceUsd);
      if (name.length < 2 || !Number.isFinite(priceUsd) || priceUsd <= 0) {
        return jsonResponse({ error: 'Nom et prix positif requis.' }, 400);
      }
      const gallery = Array.isArray(b.gallery)
        ? (b.gallery as string[]).filter((u) => typeof u === 'string' && isValidSafeUrl(u)).slice(0, 10)
        : [];
      const mainImg =
        typeof b.image === 'string' && isValidSafeUrl(b.image)
          ? b.image
          : gallery[0] || '/favicon.svg';
      const product: Product = {
        id: `xenyx-${crypto.randomUUID().slice(0, 8)}`,
        name,
        category: (allowedCats.includes(String(b.category)) ? b.category : 'accessories') as Product['category'],
        priceUsd: Math.round(priceUsd * 100) / 100,
        stock: Math.max(0, Math.floor(Number(b.stock) || 0)),
        image: mainImg,
        gallery: gallery.length > 0 ? gallery : [mainImg],
        description: String(b.description || '').trim().slice(0, 1200),
        sizes: Array.isArray(b.sizes) && b.sizes.length > 0 ? b.sizes.map(String) : ['Unique'],
        colors: Array.isArray(b.colors) && b.colors.length > 0 ? b.colors.map(String) : ['Obsidienne'],
        featured: Boolean(b.featured),
        published: b.published !== false,
        edition: b.edition ? String(b.edition).trim().slice(0, 60) : undefined,
        vendorName: String(b.vendorName || 'Maison XENYX Haïti').trim().slice(0, 80),
        material: String(b.material || 'Matière signature').trim().slice(0, 100),
      };
      await env.DB.prepare('INSERT INTO products (id, published, sort_order, data_json) VALUES (?1, ?2, ?3, ?4)')
        .bind(product.id, product.published ? 1 : 0, -Date.now(), JSON.stringify(product))
        .run();
      await logActivity(env, auth.admin, 'AJOUT PRODUIT', product.name, `${product.priceUsd} USD`);
      return jsonResponse({ product }, 201);
    }

    const prodMatch = pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
    if (prodMatch && method === 'PUT') {
      const auth = await authenticateAdmin(request, env, 'products:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(prodMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM products WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Produit introuvable.' }, 404);
      const ex = JSON.parse(row.data_json) as Product;
      const b = await readJson(request);
      const allowedCats = ['clothing', 'shoes', 'accessories', 'premium', 'digital'];
      const gallery = Array.isArray(b.gallery)
        ? (b.gallery as string[]).filter((u) => typeof u === 'string' && isValidSafeUrl(u)).slice(0, 10)
        : ex.gallery;
      const updated: Product = {
        ...ex,
        name: typeof b.name === 'string' ? b.name.trim().slice(0, 120) || ex.name : ex.name,
        category: (allowedCats.includes(String(b.category)) ? b.category : ex.category) as Product['category'],
        priceUsd: b.priceUsd !== undefined && Number(b.priceUsd) > 0 ? Math.round(Number(b.priceUsd) * 100) / 100 : ex.priceUsd,
        stock: b.stock !== undefined && Number.isFinite(Number(b.stock)) ? Math.max(0, Math.floor(Number(b.stock))) : ex.stock,
        image: typeof b.image === 'string' && isValidSafeUrl(b.image) ? b.image : gallery[0] || ex.image,
        gallery: gallery.length > 0 ? gallery : ex.gallery,
        description: typeof b.description === 'string' ? b.description.trim().slice(0, 1200) : ex.description,
        sizes: Array.isArray(b.sizes) && b.sizes.length > 0 ? b.sizes.map(String) : ex.sizes,
        colors: Array.isArray(b.colors) && b.colors.length > 0 ? b.colors.map(String) : ex.colors,
        featured: typeof b.featured === 'boolean' ? b.featured : ex.featured,
        published: typeof b.published === 'boolean' ? b.published : ex.published,
        edition: typeof b.edition === 'string' ? b.edition.trim().slice(0, 60) || undefined : ex.edition,
        vendorName: typeof b.vendorName === 'string' ? b.vendorName.trim().slice(0, 80) || ex.vendorName : ex.vendorName,
        material: typeof b.material === 'string' ? b.material.trim().slice(0, 100) : ex.material,
      };
      await env.DB.prepare('UPDATE products SET published = ?1, data_json = ?2 WHERE id = ?3')
        .bind(updated.published !== false ? 1 : 0, JSON.stringify(updated), id)
        .run();
      await logActivity(env, auth.admin, 'MODIFICATION PRODUIT', updated.name, `Publié: ${updated.published !== false ? 'Oui' : 'Non'}`);
      return jsonResponse({ product: updated });
    }
    if (prodMatch && method === 'DELETE') {
      const auth = await authenticateAdmin(request, env, 'products:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(prodMatch[1]);
      await env.DB.prepare('DELETE FROM products WHERE id = ?1').bind(id).run();
      await logActivity(env, auth.admin, 'SUPPRESSION PRODUIT', id, 'Retiré du catalogue');
      return jsonResponse({ ok: true });
    }

    // ---- Digital Store CRUD ----
    if (method === 'GET' && pathname === '/api/admin/digital') {
      const auth = await authenticateAdmin(request, env, 'overview:view');
      if ('error' in auth) return auth.error;
      const [items, files] = await Promise.all([
        env.DB.prepare('SELECT data_json FROM digital_products ORDER BY sort_order ASC').all<{ data_json: string }>(),
        env.DB.prepare('SELECT id, original_name, mime_type, size_bytes, uploaded_at FROM digital_files ORDER BY uploaded_at DESC').all<Record<string, unknown>>(),
      ]);
      return jsonResponse({
        digitalProducts: items.results.map((r) => JSON.parse(r.data_json) as DigitalProduct),
        digitalFiles: files.results,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/digital') {
      const auth = await authenticateAdmin(request, env, 'digital:manage');
      if ('error' in auth) return auth.error;
      const b = await readJson(request);
      const title = String(b.title || '').trim().slice(0, 120);
      const priceUsd = Number(b.priceUsd);
      if (title.length < 2 || !Number.isFinite(priceUsd) || priceUsd <= 0) {
        return jsonResponse({ error: 'Titre et prix positif requis.' }, 400);
      }
      const item: DigitalProduct = {
        id: `dig-${crypto.randomUUID().slice(0, 8)}`,
        title,
        category: (['ebooks', 'guides', 'templates', 'wallpapers', 'designs'].includes(String(b.category)) ? b.category : 'templates') as DigitalProduct['category'],
        priceUsd: Math.round(priceUsd * 100) / 100,
        format: String(b.format || 'PDF').trim().slice(0, 60),
        fileSize: String(b.fileSize || '—').trim().slice(0, 30),
        license: String(b.license || 'Usage personnel').trim().slice(0, 80),
        description: String(b.description || '').trim().slice(0, 1000),
        accent: (['violet', 'blue', 'gold'].includes(String(b.accent)) ? b.accent : 'violet') as DigitalProduct['accent'],
        fileId: typeof b.fileId === 'string' && b.fileId ? b.fileId : undefined,
        fileName: typeof b.fileName === 'string' && b.fileName ? b.fileName : undefined,
        published: b.published !== false,
        highlights: Array.isArray(b.highlights) ? b.highlights.map(String).slice(0, 6) : [],
      };
      await env.DB.prepare('INSERT INTO digital_products (id, published, sort_order, data_json) VALUES (?1, ?2, ?3, ?4)')
        .bind(item.id, item.published ? 1 : 0, -Date.now(), JSON.stringify(item))
        .run();
      await logActivity(env, auth.admin, 'AJOUT DIGITAL', item.title, `${item.priceUsd} USD`);
      return jsonResponse({ item }, 201);
    }

    const digMatch = pathname.match(/^\/api\/admin\/digital\/([^/]+)$/);
    if (digMatch && method === 'PUT') {
      const auth = await authenticateAdmin(request, env, 'digital:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(digMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM digital_products WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Introuvable.' }, 404);
      const ex = JSON.parse(row.data_json) as DigitalProduct;
      const b = await readJson(request);
      const updated: DigitalProduct = {
        ...ex,
        title: typeof b.title === 'string' ? b.title.trim().slice(0, 120) || ex.title : ex.title,
        priceUsd: b.priceUsd !== undefined && Number(b.priceUsd) > 0 ? Math.round(Number(b.priceUsd) * 100) / 100 : ex.priceUsd,
        category: (['ebooks', 'guides', 'templates', 'wallpapers', 'designs'].includes(String(b.category)) ? b.category : ex.category) as DigitalProduct['category'],
        format: typeof b.format === 'string' ? b.format.trim().slice(0, 60) : ex.format,
        fileSize: typeof b.fileSize === 'string' ? b.fileSize.trim().slice(0, 30) : ex.fileSize,
        license: typeof b.license === 'string' ? b.license.trim().slice(0, 80) : ex.license,
        description: typeof b.description === 'string' ? b.description.trim().slice(0, 1000) : ex.description,
        fileId: typeof b.fileId === 'string' ? b.fileId || undefined : ex.fileId,
        fileName: typeof b.fileName === 'string' ? b.fileName || undefined : ex.fileName,
        published: typeof b.published === 'boolean' ? b.published : ex.published,
      };
      await env.DB.prepare('UPDATE digital_products SET published = ?1, data_json = ?2 WHERE id = ?3')
        .bind(updated.published !== false ? 1 : 0, JSON.stringify(updated), id)
        .run();
      await logActivity(env, auth.admin, 'MODIFICATION DIGITAL', updated.title, `${updated.priceUsd} USD`);
      return jsonResponse({ item: updated });
    }
    if (digMatch && method === 'DELETE') {
      const auth = await authenticateAdmin(request, env, 'digital:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(digMatch[1]);
      await env.DB.prepare('DELETE FROM digital_products WHERE id = ?1').bind(id).run();
      await logActivity(env, auth.admin, 'SUPPRESSION DIGITAL', id, 'Retiré du Digital Store');
      return jsonResponse({ ok: true });
    }

    // ---- Orders ----
    if (method === 'GET' && pathname === '/api/admin/orders') {
      const auth = await authenticateAdmin(request, env, 'orders:view');
      if ('error' in auth) return auth.error;
      return jsonResponse({ orders: await listOrders(env) });
    }

    const ordStatusMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
    if (method === 'PUT' && ordStatusMatch) {
      const auth = await authenticateAdmin(request, env, 'orders:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(ordStatusMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM orders WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Commande introuvable.' }, 404);
      const b = await readJson(request);
      const nextStatus = String(b.orderStatus || '') as OrderStatus;
      if (!ORDER_STATUSES.includes(nextStatus)) return jsonResponse({ error: 'Statut invalide.' }, 400);
      const ord = JSON.parse(row.data_json) as OrderRecord;
      ord.orderStatus = nextStatus;
      if (b.paymentStatus === 'confirmed' || nextStatus === 'Confirmée' || nextStatus === 'Livrée') {
        ord.paymentStatus = 'confirmed';
      }
      await env.DB.prepare('UPDATE orders SET order_status = ?1, payment_status = ?2, data_json = ?3 WHERE id = ?4')
        .bind(ord.orderStatus, ord.paymentStatus, JSON.stringify(ord), id)
        .run();
      await logActivity(env, auth.admin, 'STATUT COMMANDE', id, `Nouveau statut : ${nextStatus}`);
      return jsonResponse({ order: ord });
    }

    // ---- Users & Admins RBAC ----
    if (method === 'GET' && pathname === '/api/admin/users') {
      const auth = await authenticateAdmin(request, env, 'users:view');
      if ('error' in auth) return auth.error;
      const orders = await listOrders(env);
      const custRows = await env.DB.prepare('SELECT * FROM customers ORDER BY member_since DESC').all<CustomerRow>();
      const canAdmins = hasPermission(auth.admin.role, 'admins:manage');
      const admRows = canAdmins
        ? await env.DB.prepare('SELECT * FROM admins ORDER BY created_at ASC').all<AdminRow>()
        : { results: [] as AdminRow[] };
      return jsonResponse({
        customers: custRows.results.map((c) => toCustomerView(c, orders)),
        admins: admRows.results.map(toAdminView),
      });
    }

    const custMatch = pathname.match(/^\/api\/admin\/customers\/([^/]+)$/);
    if (method === 'PUT' && custMatch) {
      const auth = await authenticateAdmin(request, env, 'users:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(custMatch[1]);
      const cust = await env.DB.prepare('SELECT * FROM customers WHERE id = ?1').bind(id).first<CustomerRow>();
      if (!cust) return jsonResponse({ error: 'Client introuvable.' }, 404);
      const b = await readJson(request);
      const nextActive = typeof b.active === 'boolean' ? (b.active ? 1 : 0) : cust.active;
      const nextTier = ['SILVER', 'GOLD', 'INFINITY'].includes(String(b.vipTier)) ? (b.vipTier as VipTierId) : cust.vip_tier;
      const nextPts = b.rewardPoints !== undefined && Number.isFinite(Number(b.rewardPoints)) ? Math.max(0, Math.floor(Number(b.rewardPoints))) : cust.reward_points;
      await env.DB.prepare('UPDATE customers SET active = ?1, vip_tier = ?2, reward_points = ?3 WHERE id = ?4')
        .bind(nextActive, nextTier, nextPts, id)
        .run();
      if (nextActive === 0) await revokeSubjectSessions(env, 'customer', id);
      const orders = await listOrders(env);
      await logActivity(env, auth.admin, 'MISE À JOUR CLIENT', cust.email, `VIP: ${nextTier} · Actif: ${nextActive ? 'Oui' : 'Non'}`);
      return jsonResponse({ customer: toCustomerView({ ...cust, active: nextActive, vip_tier: nextTier, reward_points: nextPts }, orders) });
    }

    if (method === 'POST' && pathname === '/api/admin/admins') {
      const auth = await authenticateAdmin(request, env, 'admins:manage');
      if ('error' in auth) return auth.error;
      const b = await readJson(request);
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const role = String(b.role || 'MODERATOR') as AdminRole;
      if (name.length < 2 || !validateEmail(email) || password.length < 8) {
        return jsonResponse({ error: 'Nom, e-mail valide et mot de passe (min. 8 car.) requis.' }, 400);
      }
      if (!ALLOWED_ROLES.includes(role)) return jsonResponse({ error: 'Rôle invalide.' }, 400);
      const exists = await env.DB.prepare('SELECT id FROM admins WHERE lower(email) = ?1').bind(email).first();
      if (exists) return jsonResponse({ error: 'Cet administrateur existe déjà.' }, 409);
      const row: AdminRow = {
        id: `adm-${crypto.randomUUID().slice(0, 8)}`,
        name: name.slice(0, 80),
        email,
        role,
        active: 1,
        password_hash: await hashPassword(password),
        created_at: new Date().toISOString(),
        last_login_at: null,
      };
      await env.DB.prepare(
        'INSERT INTO admins (id, name, email, role, active, password_hash, created_at, last_login_at) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, NULL)'
      )
        .bind(row.id, row.name, row.email, row.role, row.password_hash, row.created_at)
        .run();
      await logActivity(env, auth.admin, 'NOUVEL ADMIN', email, `Rôle : ${role}`);
      return jsonResponse({ admin: toAdminView(row) }, 201);
    }

    const admRevokeMatch = pathname.match(/^\/api\/admin\/admins\/([^/]+)\/revoke$/);
    if (method === 'POST' && admRevokeMatch) {
      const auth = await authenticateAdmin(request, env, 'admins:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(admRevokeMatch[1]);
      await revokeSubjectSessions(env, 'admin', id);
      await logActivity(env, auth.admin, 'RÉVOCATION SESSIONS', id, 'Sessions révoquées');
      return jsonResponse({ ok: true });
    }

    const admMatch = pathname.match(/^\/api\/admin\/admins\/([^/]+)$/);
    if (method === 'PUT' && admMatch) {
      const auth = await authenticateAdmin(request, env, 'admins:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(admMatch[1]);
      const target = await env.DB.prepare('SELECT * FROM admins WHERE id = ?1').bind(id).first<AdminRow>();
      if (!target) return jsonResponse({ error: 'Administrateur introuvable.' }, 404);
      const b = await readJson(request);
      let nextActive = target.active;
      let nextRole = target.role;
      if (typeof b.active === 'boolean') {
        if (target.id === auth.admin.id && !b.active) return jsonResponse({ error: 'Impossible de désactiver votre propre compte.' }, 400);
        nextActive = b.active ? 1 : 0;
        if (nextActive === 0) await revokeSubjectSessions(env, 'admin', target.id);
      }
      if (ALLOWED_ROLES.includes(String(b.role) as AdminRole)) {
        if (target.id === auth.admin.id && b.role !== 'SUPER_ADMIN') {
          return jsonResponse({ error: 'Impossible de retirer votre propre rôle Super administrateur.' }, 400);
        }
        nextRole = b.role as AdminRole;
        await revokeSubjectSessions(env, 'admin', target.id);
      }
      await env.DB.prepare('UPDATE admins SET active = ?1, role = ?2 WHERE id = ?3').bind(nextActive, nextRole, id).run();
      await logActivity(env, auth.admin, 'MODIFICATION ADMIN', target.email, `Rôle: ${nextRole} · Actif: ${nextActive ? 'Oui' : 'Non'}`);
      return jsonResponse({ admin: toAdminView({ ...target, active: nextActive, role: nextRole }) });
    }

    // ---- Premium ----
    if (method === 'GET' && pathname === '/api/admin/premium') {
      const auth = await authenticateAdmin(request, env, 'overview:view');
      if ('error' in auth) return auth.error;
      const [vipRows, custRows, orders] = await Promise.all([
        env.DB.prepare('SELECT data_json FROM vip_tiers').all<{ data_json: string }>(),
        env.DB.prepare('SELECT * FROM customers').all<CustomerRow>(),
        listOrders(env),
      ]);
      return jsonResponse({
        vipTiers: vipRows.results.map((r) => JSON.parse(r.data_json) as VipTierRecord),
        vipMembers: custRows.results.map((c) => toCustomerView(c, orders)),
      });
    }

    const vipMatch = pathname.match(/^\/api\/admin\/premium\/([^/]+)$/);
    if (method === 'PUT' && vipMatch) {
      const auth = await authenticateAdmin(request, env, 'premium:manage');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(vipMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM vip_tiers WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Niveau VIP introuvable.' }, 404);
      const tier = JSON.parse(row.data_json) as VipTierRecord;
      const b = await readJson(request);
      if (b.discountPercent !== undefined) tier.discountPercent = Math.max(0, Math.min(80, Number(b.discountPercent)));
      if (b.monthlyFeeUsd !== undefined) tier.monthlyFeeUsd = Math.max(0, Number(b.monthlyFeeUsd));
      if (typeof b.tagline === 'string') tier.tagline = b.tagline.trim().slice(0, 180);
      if (typeof b.exclusiveNote === 'string') tier.exclusiveNote = b.exclusiveNote.trim().slice(0, 240);
      if (Array.isArray(b.perks)) tier.perks = b.perks.map((p) => String(p).trim()).filter(Boolean).slice(0, 10);
      await env.DB.prepare('UPDATE vip_tiers SET data_json = ?1 WHERE id = ?2').bind(JSON.stringify(tier), id).run();
      await logActivity(env, auth.admin, 'PROGRAMME PREMIUM', id, `Remise ${tier.discountPercent}%`);
      return jsonResponse({ tier });
    }

    // ---- Community ----
    if (method === 'GET' && pathname === '/api/admin/community') {
      const auth = await authenticateAdmin(request, env, 'community:moderate');
      if ('error' in auth) return auth.error;
      const { results } = await env.DB.prepare('SELECT data_json FROM posts ORDER BY created_at DESC').all<{ data_json: string }>();
      return jsonResponse({ posts: results.map((r) => JSON.parse(r.data_json) as CommunityPost) });
    }

    const clearRepMatch = pathname.match(/^\/api\/admin\/community\/([^/]+)\/clear-reports$/);
    if (method === 'POST' && clearRepMatch) {
      const auth = await authenticateAdmin(request, env, 'community:moderate');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(clearRepMatch[1]);
      const row = await env.DB.prepare('SELECT data_json FROM posts WHERE id = ?1').bind(id).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Publication introuvable.' }, 404);
      const post = JSON.parse(row.data_json) as CommunityPost;
      post.reports = 0;
      await env.DB.prepare('UPDATE posts SET reports = 0, data_json = ?1 WHERE id = ?2').bind(JSON.stringify(post), id).run();
      await logActivity(env, auth.admin, 'SIGNALEMENTS LEVÉS', post.title, 'Validé');
      return jsonResponse({ post });
    }

    const delCommentMatch = pathname.match(/^\/api\/admin\/community\/([^/]+)\/comments\/([^/]+)$/);
    if (method === 'DELETE' && delCommentMatch) {
      const auth = await authenticateAdmin(request, env, 'community:moderate');
      if ('error' in auth) return auth.error;
      const postId = decodeURIComponent(delCommentMatch[1]);
      const commentId = decodeURIComponent(delCommentMatch[2]);
      const row = await env.DB.prepare('SELECT data_json FROM posts WHERE id = ?1').bind(postId).first<{ data_json: string }>();
      if (!row) return jsonResponse({ error: 'Publication introuvable.' }, 404);
      const post = JSON.parse(row.data_json) as CommunityPost;
      post.comments = post.comments.filter((c) => c.id !== commentId);
      await env.DB.prepare('UPDATE posts SET data_json = ?1 WHERE id = ?2').bind(JSON.stringify(post), postId).run();
      return jsonResponse({ post });
    }

    const delPostMatch = pathname.match(/^\/api\/admin\/community\/([^/]+)$/);
    if (method === 'DELETE' && delPostMatch) {
      const auth = await authenticateAdmin(request, env, 'community:moderate');
      if ('error' in auth) return auth.error;
      const id = decodeURIComponent(delPostMatch[1]);
      await env.DB.prepare('DELETE FROM posts WHERE id = ?1').bind(id).run();
      await logActivity(env, auth.admin, 'SUPPRESSION POST', id, 'Publication retirée');
      return jsonResponse({ ok: true });
    }

    // ---- Audit & Backup ----
    if (method === 'GET' && pathname === '/api/admin/audit') {
      const auth = await authenticateAdmin(request, env, 'audit:view');
      if ('error' in auth) return auth.error;
      const { results } = await env.DB.prepare('SELECT data_json FROM audit_logs ORDER BY at DESC LIMIT 300').all<{ data_json: string }>();
      return jsonResponse({ auditLogs: results.map((r) => JSON.parse(r.data_json) as AuditLogEntry) });
    }

    if (method === 'GET' && pathname === '/api/admin/backup') {
      const auth = await authenticateAdmin(request, env, 'backups:export');
      if ('error' in auth) return auth.error;
      await logActivity(env, auth.admin, 'EXPORT SAUVEGARDE', 'D1 JSON', 'Sauvegarde sans mots de passe');
      const orders = await listOrders(env);
      const [admRows, custRows, prodRows, digRows, venRows, vipRows, postRows, logRows, draft, published] = await Promise.all([
        env.DB.prepare('SELECT * FROM admins').all<AdminRow>(),
        env.DB.prepare('SELECT * FROM customers').all<CustomerRow>(),
        env.DB.prepare('SELECT data_json FROM products').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM digital_products').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM vendors').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM vip_tiers').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM posts').all<{ data_json: string }>(),
        env.DB.prepare('SELECT data_json FROM audit_logs ORDER BY at DESC').all<{ data_json: string }>(),
        getSiteConfig(env, 'draft'),
        getSiteConfig(env, 'published'),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'XENYX INFINYX PRIME',
        admins: admRows.results.map(toAdminView),
        customers: custRows.results.map((c) => toCustomerView(c, orders)),
        products: prodRows.results.map((r) => JSON.parse(r.data_json)),
        digitalProducts: digRows.results.map((r) => JSON.parse(r.data_json)),
        vendors: venRows.results.map((r) => JSON.parse(r.data_json)),
        vipTiers: vipRows.results.map((r) => JSON.parse(r.data_json)),
        orders,
        posts: postRows.results.map((r) => JSON.parse(r.data_json)),
        siteDraft: draft,
        sitePublished: published,
        auditLogs: logRows.results.map((r) => JSON.parse(r.data_json)),
      };
      return new Response(JSON.stringify(payload, null, 2), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="xenyx-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        },
      });
    }

    return jsonResponse({ error: 'Route API introuvable.' }, 404);
  },
};
