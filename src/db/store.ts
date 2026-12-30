import crypto from 'node:crypto';
import { asc, desc, eq } from 'drizzle-orm';
import {
  DIGITAL_PRODUCTS,
  INITIAL_COMMUNITY_POSTS,
  PARTNER_VENDORS,
  PHYSICAL_PRODUCTS,
  VIP_TIERS,
} from '../data/catalog.ts';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSite.ts';
import type {
  AuditLogEntry,
  CommunityPost,
  DigitalProduct,
  NotificationItem,
  OrderRecord,
  PartnerVendor,
  Product,
  SiteContentConfig,
  VipTierId,
  VipTierRecord,
} from '../types.ts';
import type { AdminRole } from '../utils/adminRbac.ts';
import { db } from './index.ts';
import {
  admins,
  appSessions,
  auditLogs,
  customers,
  digitalFiles,
  digitalProducts,
  giftSpins,
  orders,
  posts,
  products,
  siteState,
  users,
  vendors,
  vipTiers,
} from './schema.ts';

export interface StoredAdmin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface StoredCustomer {
  id: string;
  firebaseUid?: string | null;
  name: string;
  email: string;
  phone: string;
  country: string;
  vipTier: VipTierId;
  rewardPoints: number;
  active: boolean;
  passwordHash: string;
  memberSince: string;
  notifications: NotificationItem[];
}

export interface StoredDigitalFile {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ActiveSession {
  tokenHash: string;
  kind: 'admin' | 'customer';
  subjectId: string;
  expiresAt: number;
}

const GENERIC_DB_ERROR = 'Erreur de base de données. Veuillez réessayer ultérieurement.';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error(GENERIC_DB_ERROR, { cause: error });
}

function hashBootstrapPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

let seedPromise: Promise<void> | null = null;
let seededDone = false;

export async function ensureSeeded(options?: {
  superAdminEmail?: string;
  superAdminBootstrapPassword?: string;
}): Promise<void> {
  if (seededDone) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const existingSite = await db
          .select({ key: siteState.key })
          .from(siteState)
          .limit(1);

        if (existingSite.length === 0) {
          const site = structuredClone(DEFAULT_SITE_CONFIG);
          await db
            .insert(siteState)
            .values([
              { key: 'draft', config: site },
              { key: 'published', config: structuredClone(site) },
            ])
            .onConflictDoNothing();

          if (PHYSICAL_PRODUCTS.length > 0) {
            await db
              .insert(products)
              .values(
                PHYSICAL_PRODUCTS.map((p, idx) => ({
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  priceUsd: p.priceUsd,
                  image: p.image,
                  gallery: p.gallery,
                  description: p.description,
                  sizes: p.sizes,
                  colors: p.colors,
                  stock: p.stock,
                  featured: Boolean(p.featured),
                  published: true,
                  edition: p.edition ?? null,
                  vendorName: p.vendorName,
                  material: p.material,
                  sortOrder: idx,
                })),
              )
              .onConflictDoNothing();
          }

          if (DIGITAL_PRODUCTS.length > 0) {
            await db
              .insert(digitalProducts)
              .values(
                DIGITAL_PRODUCTS.map((d, idx) => ({
                  id: d.id,
                  title: d.title,
                  category: d.category,
                  priceUsd: d.priceUsd,
                  format: d.format,
                  fileSize: d.fileSize,
                  license: d.license,
                  description: d.description,
                  accent: d.accent,
                  coverImage: d.coverImage ?? null,
                  fileId: d.fileId ?? null,
                  fileName: d.fileName ?? null,
                  published: true,
                  highlights: d.highlights,
                  featured: Boolean(d.featured),
                  sortOrder: idx,
                })),
              )
              .onConflictDoNothing();
          }

          if (PARTNER_VENDORS.length > 0) {
            await db
              .insert(vendors)
              .values(
                PARTNER_VENDORS.map((v) => ({
                  id: v.id,
                  name: v.name,
                  specialty: v.specialty,
                  origin: v.origin,
                  status: v.status,
                  productCount: v.productCount,
                  commissionModel: v.commissionModel,
                })),
              )
              .onConflictDoNothing();
          }

          if (VIP_TIERS.length > 0) {
            await db
              .insert(vipTiers)
              .values(
                VIP_TIERS.map((t, idx) => ({
                  id: t.id,
                  name: t.name,
                  discountPercent: t.discountPercent,
                  monthlyFeeUsd: t.monthlyFeeUsd,
                  accent: t.accent,
                  tagline: t.tagline,
                  perks: t.perks,
                  exclusiveNote: 'exclusiveNote' in t && typeof t.exclusiveNote === 'string' ? t.exclusiveNote : null,
                  sortOrder: idx,
                })),
              )
              .onConflictDoNothing();
          }

          if (INITIAL_COMMUNITY_POSTS.length > 0) {
            await db
              .insert(posts)
              .values(
                INITIAL_COMMUNITY_POSTS.map((p) => ({
                  id: p.id,
                  author: p.author,
                  tier: p.tier,
                  topic: p.topic,
                  title: p.title,
                  body: p.body,
                  createdAt: p.createdAt,
                  likes: p.likes,
                  reports: p.reports,
                  comments: p.comments,
                })),
              )
              .onConflictDoNothing();
          }
        }

        const bootPwd = options?.superAdminBootstrapPassword ?? '';
        const bootEmail = options?.superAdminEmail ?? '';
        if (bootEmail && bootPwd.length >= 8) {
          const existingAdmins = await db
            .select({ id: admins.id })
            .from(admins)
            .limit(1);
          if (existingAdmins.length === 0) {
            await db
              .insert(admins)
              .values({
                id: `adm-${crypto.randomUUID().slice(0, 8)}`,
                name: 'Super Administrateur',
                email: bootEmail,
                role: 'SUPER_ADMIN',
                active: true,
                passwordHash: hashBootstrapPassword(bootPwd),
                createdAt: new Date().toISOString(),
                lastLoginAt: null,
              })
              .onConflictDoNothing();
          }
        }

        seededDone = true;
      } catch (error) {
        seedPromise = null;
        wrapDbError('ensureSeeded', error);
      }
    })();
  }
  await seedPromise;
}

// --- Firebase Auth users sync (atomic upsert) ---

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

// --- Mapping helpers ---

function rowToProduct(r: typeof products.$inferSelect): Product {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    priceUsd: r.priceUsd,
    image: r.image,
    gallery: Array.isArray(r.gallery) ? r.gallery : [],
    description: r.description,
    sizes: Array.isArray(r.sizes) ? r.sizes : ['Unique'],
    colors: Array.isArray(r.colors) ? r.colors : ['Obsidienne'],
    stock: r.stock,
    featured: r.featured,
    published: r.published,
    edition: r.edition ?? undefined,
    vendorName: r.vendorName,
    material: r.material,
  };
}

function rowToDigital(r: typeof digitalProducts.$inferSelect): DigitalProduct {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    priceUsd: r.priceUsd,
    format: r.format,
    fileSize: r.fileSize,
    license: r.license,
    description: r.description,
    accent: r.accent,
    coverImage: r.coverImage ?? undefined,
    fileId: r.fileId ?? undefined,
    fileName: r.fileName ?? undefined,
    published: r.published,
    highlights: Array.isArray(r.highlights) ? r.highlights : [],
    featured: r.featured,
  };
}

function rowToOrder(r: typeof orders.$inferSelect): OrderRecord {
  return {
    id: r.id,
    createdAt: r.createdAt,
    items: Array.isArray(r.items) ? r.items : [],
    subtotalUsd: r.subtotalUsd,
    discountUsd: r.discountUsd,
    shippingUsd: r.shippingUsd,
    totalUsd: r.totalUsd,
    currency: r.currency as OrderRecord['currency'],
    paymentMethod: r.paymentMethod as OrderRecord['paymentMethod'],
    paymentStatus: r.paymentStatus as OrderRecord['paymentStatus'],
    orderStatus: r.orderStatus as OrderRecord['orderStatus'],
    customerId: r.customerId ?? undefined,
    customerName: r.customerName ?? undefined,
    address: r.address ?? undefined,
    email: r.email,
    notes: r.notes ?? undefined,
  };
}

function rowToVipTier(r: typeof vipTiers.$inferSelect): VipTierRecord {
  return {
    id: r.id,
    name: r.name,
    discountPercent: r.discountPercent,
    monthlyFeeUsd: r.monthlyFeeUsd,
    accent: r.accent,
    tagline: r.tagline,
    perks: Array.isArray(r.perks) ? r.perks : [],
    exclusiveNote: r.exclusiveNote ?? undefined,
  };
}

// --- Site state ---

export async function getSiteConfigs(): Promise<{
  draft: SiteContentConfig;
  published: SiteContentConfig;
}> {
  try {
    const rows = await db.select().from(siteState);
    const fallback = structuredClone(DEFAULT_SITE_CONFIG);
    const draft = rows.find((r) => r.key === 'draft')?.config ?? fallback;
    const published = rows.find((r) => r.key === 'published')?.config ?? structuredClone(fallback);
    return { draft, published };
  } catch (error) {
    wrapDbError('getSiteConfigs', error);
  }
}

export async function saveSiteConfig(key: 'draft' | 'published', config: SiteContentConfig): Promise<void> {
  try {
    await db
      .insert(siteState)
      .values({ key, config, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteState.key,
        set: { config, updatedAt: new Date() },
      });
  } catch (error) {
    wrapDbError(`saveSiteConfig:${key}`, error);
  }
}

// --- Sessions ---

export async function createSessionRow(session: ActiveSession): Promise<void> {
  try {
    await db.insert(appSessions).values(session).onConflictDoUpdate({
      target: appSessions.tokenHash,
      set: {
        kind: session.kind,
        subjectId: session.subjectId,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error) {
    wrapDbError('createSessionRow', error);
  }
}

export async function getSessionRow(tokenHash: string): Promise<ActiveSession | null> {
  try {
    const rows = await db
      .select()
      .from(appSessions)
      .where(eq(appSessions.tokenHash, tokenHash))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getSessionRow', error);
  }
}

export async function deleteSessionRow(tokenHash: string): Promise<void> {
  try {
    await db.delete(appSessions).where(eq(appSessions.tokenHash, tokenHash));
  } catch (error) {
    wrapDbError('deleteSessionRow', error);
  }
}

export async function revokeSubjectSessionRows(kind: 'admin' | 'customer', subjectId: string): Promise<void> {
  try {
    const rows = await db
      .select()
      .from(appSessions)
      .where(eq(appSessions.subjectId, subjectId));
    for (const row of rows) {
      if (row.kind === kind) {
        await db.delete(appSessions).where(eq(appSessions.tokenHash, row.tokenHash));
      }
    }
  } catch (error) {
    wrapDbError('revokeSubjectSessionRows', error);
  }
}

// --- Admins ---

export async function listAdmins(): Promise<StoredAdmin[]> {
  try {
    return await db.select().from(admins).orderBy(asc(admins.createdAt));
  } catch (error) {
    wrapDbError('listAdmins', error);
  }
}

export async function countAdmins(): Promise<number> {
  try {
    const rows = await db.select({ id: admins.id }).from(admins);
    return rows.length;
  } catch (error) {
    wrapDbError('countAdmins', error);
  }
}

export async function findAdminById(id: string): Promise<StoredAdmin | null> {
  try {
    const rows = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findAdminById', error);
  }
}

export async function findAdminByEmail(email: string): Promise<StoredAdmin | null> {
  try {
    const rows = await db
      .select()
      .from(admins)
      .where(eq(admins.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findAdminByEmail', error);
  }
}

export async function insertAdmin(admin: StoredAdmin): Promise<void> {
  try {
    await db.insert(admins).values({
      ...admin,
      email: admin.email.toLowerCase(),
    });
  } catch (error) {
    wrapDbError('insertAdmin', error);
  }
}

export async function updateAdmin(id: string, patch: Partial<Pick<StoredAdmin, 'active' | 'role' | 'lastLoginAt'>>): Promise<StoredAdmin | null> {
  try {
    const rows = await db
      .update(admins)
      .set(patch)
      .where(eq(admins.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateAdmin', error);
  }
}

// --- Customers ---

export async function listCustomers(): Promise<StoredCustomer[]> {
  try {
    return await db.select().from(customers).orderBy(desc(customers.memberSince));
  } catch (error) {
    wrapDbError('listCustomers', error);
  }
}

export async function findCustomerById(id: string): Promise<StoredCustomer | null> {
  try {
    const rows = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findCustomerById', error);
  }
}

export async function findCustomerByEmail(email: string): Promise<StoredCustomer | null> {
  try {
    const rows = await db
      .select()
      .from(customers)
      .where(eq(customers.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findCustomerByEmail', error);
  }
}

export async function findCustomerByFirebaseUid(uid: string): Promise<StoredCustomer | null> {
  try {
    const rows = await db
      .select()
      .from(customers)
      .where(eq(customers.firebaseUid, uid))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findCustomerByFirebaseUid', error);
  }
}

export async function insertCustomer(customer: StoredCustomer): Promise<void> {
  try {
    await db.insert(customers).values({
      ...customer,
      email: customer.email.toLowerCase(),
      firebaseUid: customer.firebaseUid ?? null,
    });
  } catch (error) {
    wrapDbError('insertCustomer', error);
  }
}

export async function updateCustomer(
  id: string,
  patch: Partial<
    Pick<
      StoredCustomer,
      'active' | 'vipTier' | 'rewardPoints' | 'notifications' | 'firebaseUid' | 'name'
    >
  >,
): Promise<StoredCustomer | null> {
  try {
    const rows = await db
      .update(customers)
      .set(patch)
      .where(eq(customers.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updateCustomer', error);
  }
}

// --- Products ---

export async function listProducts(publishedOnly = false): Promise<Product[]> {
  try {
    const rows = publishedOnly
      ? await db
          .select()
          .from(products)
          .where(eq(products.published, true))
          .orderBy(asc(products.sortOrder), desc(products.createdAt))
      : await db
          .select()
          .from(products)
          .orderBy(asc(products.sortOrder), desc(products.createdAt));
    return rows.map(rowToProduct);
  } catch (error) {
    wrapDbError('listProducts', error);
  }
}

export async function findProductById(id: string): Promise<Product | null> {
  try {
    const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return rows[0] ? rowToProduct(rows[0]) : null;
  } catch (error) {
    wrapDbError('findProductById', error);
  }
}

export async function insertProduct(product: Product): Promise<Product> {
  try {
    const rows = await db
      .insert(products)
      .values({
        id: product.id,
        name: product.name,
        category: product.category,
        priceUsd: product.priceUsd,
        image: product.image,
        gallery: product.gallery,
        description: product.description,
        sizes: product.sizes,
        colors: product.colors,
        stock: product.stock,
        featured: Boolean(product.featured),
        published: product.published !== false,
        edition: product.edition ?? null,
        vendorName: product.vendorName,
        material: product.material,
        sortOrder: -Math.floor(Date.now() / 1000),
      })
      .returning();
    return rowToProduct(rows[0]);
  } catch (error) {
    wrapDbError('insertProduct', error);
  }
}

export async function updateProduct(id: string, product: Product): Promise<Product | null> {
  try {
    const rows = await db
      .update(products)
      .set({
        name: product.name,
        category: product.category,
        priceUsd: product.priceUsd,
        image: product.image,
        gallery: product.gallery,
        description: product.description,
        sizes: product.sizes,
        colors: product.colors,
        stock: product.stock,
        featured: Boolean(product.featured),
        published: product.published !== false,
        edition: product.edition ?? null,
        vendorName: product.vendorName,
        material: product.material,
      })
      .where(eq(products.id, id))
      .returning();
    return rows[0] ? rowToProduct(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateProduct', error);
  }
}

export async function deleteProduct(id: string): Promise<Product | null> {
  try {
    const rows = await db.delete(products).where(eq(products.id, id)).returning();
    return rows[0] ? rowToProduct(rows[0]) : null;
  } catch (error) {
    wrapDbError('deleteProduct', error);
  }
}

// --- Digital Products & Files ---

export async function listDigitalProducts(publishedOnly = false): Promise<DigitalProduct[]> {
  try {
    const rows = publishedOnly
      ? await db
          .select()
          .from(digitalProducts)
          .where(eq(digitalProducts.published, true))
          .orderBy(asc(digitalProducts.sortOrder), desc(digitalProducts.createdAt))
      : await db
          .select()
          .from(digitalProducts)
          .orderBy(asc(digitalProducts.sortOrder), desc(digitalProducts.createdAt));
    return rows.map(rowToDigital);
  } catch (error) {
    wrapDbError('listDigitalProducts', error);
  }
}

export async function findDigitalProductById(id: string): Promise<DigitalProduct | null> {
  try {
    const rows = await db
      .select()
      .from(digitalProducts)
      .where(eq(digitalProducts.id, id))
      .limit(1);
    return rows[0] ? rowToDigital(rows[0]) : null;
  } catch (error) {
    wrapDbError('findDigitalProductById', error);
  }
}

export async function insertDigitalProduct(item: DigitalProduct): Promise<DigitalProduct> {
  try {
    const rows = await db
      .insert(digitalProducts)
      .values({
        id: item.id,
        title: item.title,
        category: item.category,
        priceUsd: item.priceUsd,
        format: item.format,
        fileSize: item.fileSize,
        license: item.license,
        description: item.description,
        accent: item.accent,
        coverImage: item.coverImage ?? null,
        fileId: item.fileId ?? null,
        fileName: item.fileName ?? null,
        published: item.published !== false,
        highlights: item.highlights,
        featured: Boolean(item.featured),
        sortOrder: -Math.floor(Date.now() / 1000),
      })
      .returning();
    return rowToDigital(rows[0]);
  } catch (error) {
    wrapDbError('insertDigitalProduct', error);
  }
}

export async function updateDigitalProduct(id: string, item: DigitalProduct): Promise<DigitalProduct | null> {
  try {
    const rows = await db
      .update(digitalProducts)
      .set({
        title: item.title,
        category: item.category,
        priceUsd: item.priceUsd,
        format: item.format,
        fileSize: item.fileSize,
        license: item.license,
        description: item.description,
        accent: item.accent,
        coverImage: item.coverImage ?? null,
        fileId: item.fileId ?? null,
        fileName: item.fileName ?? null,
        published: item.published !== false,
        highlights: item.highlights,
        featured: Boolean(item.featured),
      })
      .where(eq(digitalProducts.id, id))
      .returning();
    return rows[0] ? rowToDigital(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateDigitalProduct', error);
  }
}

export async function deleteDigitalProduct(id: string): Promise<DigitalProduct | null> {
  try {
    const rows = await db.delete(digitalProducts).where(eq(digitalProducts.id, id)).returning();
    return rows[0] ? rowToDigital(rows[0]) : null;
  } catch (error) {
    wrapDbError('deleteDigitalProduct', error);
  }
}

export async function listDigitalFiles(): Promise<StoredDigitalFile[]> {
  try {
    return await db.select().from(digitalFiles).orderBy(desc(digitalFiles.uploadedAt));
  } catch (error) {
    wrapDbError('listDigitalFiles', error);
  }
}

export async function findDigitalFileById(id: string): Promise<StoredDigitalFile | null> {
  try {
    const rows = await db.select().from(digitalFiles).where(eq(digitalFiles.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findDigitalFileById', error);
  }
}

export async function insertDigitalFile(file: StoredDigitalFile): Promise<void> {
  try {
    await db.insert(digitalFiles).values(file);
  } catch (error) {
    wrapDbError('insertDigitalFile', error);
  }
}

// --- Vendors & VIP Tiers ---

export async function listVendors(): Promise<PartnerVendor[]> {
  try {
    return await db.select().from(vendors);
  } catch (error) {
    wrapDbError('listVendors', error);
  }
}

export async function listVipTiers(): Promise<VipTierRecord[]> {
  try {
    const rows = await db.select().from(vipTiers).orderBy(asc(vipTiers.sortOrder));
    return rows.map(rowToVipTier);
  } catch (error) {
    wrapDbError('listVipTiers', error);
  }
}

export async function findVipTierById(id: VipTierId): Promise<VipTierRecord | null> {
  try {
    const rows = await db.select().from(vipTiers).where(eq(vipTiers.id, id)).limit(1);
    return rows[0] ? rowToVipTier(rows[0]) : null;
  } catch (error) {
    wrapDbError('findVipTierById', error);
  }
}

export async function updateVipTier(tier: VipTierRecord): Promise<VipTierRecord | null> {
  try {
    const rows = await db
      .update(vipTiers)
      .set({
        discountPercent: tier.discountPercent,
        monthlyFeeUsd: tier.monthlyFeeUsd,
        tagline: tier.tagline,
        perks: tier.perks,
        exclusiveNote: tier.exclusiveNote ?? null,
      })
      .where(eq(vipTiers.id, tier.id))
      .returning();
    return rows[0] ? rowToVipTier(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateVipTier', error);
  }
}

// --- Orders ---

export async function listOrders(): Promise<OrderRecord[]> {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    return rows.map(rowToOrder);
  } catch (error) {
    wrapDbError('listOrders', error);
  }
}

export async function findOrderById(id: string): Promise<OrderRecord | null> {
  try {
    const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    return rows[0] ? rowToOrder(rows[0]) : null;
  } catch (error) {
    wrapDbError('findOrderById', error);
  }
}

export async function insertOrder(order: OrderRecord): Promise<OrderRecord> {
  try {
    const rows = await db
      .insert(orders)
      .values({
        id: order.id,
        createdAt: order.createdAt,
        items: order.items,
        subtotalUsd: order.subtotalUsd,
        discountUsd: order.discountUsd,
        shippingUsd: order.shippingUsd,
        totalUsd: order.totalUsd,
        currency: order.currency,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        customerId: order.customerId ?? null,
        customerName: order.customerName ?? null,
        address: order.address ?? null,
        email: order.email.toLowerCase(),
        notes: order.notes ?? null,
      })
      .returning();
    return rowToOrder(rows[0]);
  } catch (error) {
    wrapDbError('insertOrder', error);
  }
}

export async function updateOrderStatus(
  id: string,
  orderStatus: OrderRecord['orderStatus'],
  paymentStatus: OrderRecord['paymentStatus'],
): Promise<OrderRecord | null> {
  try {
    const rows = await db
      .update(orders)
      .set({ orderStatus, paymentStatus })
      .where(eq(orders.id, id))
      .returning();
    return rows[0] ? rowToOrder(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateOrderStatus', error);
  }
}

// --- Community Posts ---

export async function listPosts(): Promise<CommunityPost[]> {
  try {
    return await db.select().from(posts).orderBy(desc(posts.createdAt));
  } catch (error) {
    wrapDbError('listPosts', error);
  }
}

export async function findPostById(id: string): Promise<CommunityPost | null> {
  try {
    const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('findPostById', error);
  }
}

export async function insertPost(post: CommunityPost): Promise<CommunityPost> {
  try {
    const rows = await db
      .insert(posts)
      .values({
        id: post.id,
        author: post.author,
        tier: post.tier,
        topic: post.topic,
        title: post.title,
        body: post.body,
        createdAt: post.createdAt,
        likes: post.likes,
        reports: post.reports,
        comments: post.comments,
      })
      .returning();
    return rows[0];
  } catch (error) {
    wrapDbError('insertPost', error);
  }
}

export async function updatePost(
  id: string,
  patch: Partial<Pick<CommunityPost, 'reports' | 'comments' | 'likes'>>,
): Promise<CommunityPost | null> {
  try {
    const rows = await db
      .update(posts)
      .set(patch)
      .where(eq(posts.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('updatePost', error);
  }
}

export async function deletePost(id: string): Promise<CommunityPost | null> {
  try {
    const rows = await db.delete(posts).where(eq(posts.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('deletePost', error);
  }
}

// --- Audit Logs ---

export async function listAuditLogs(limit = 300): Promise<AuditLogEntry[]> {
  try {
    return await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.at))
      .limit(limit);
  } catch (error) {
    wrapDbError('listAuditLogs', error);
  }
}

export async function insertAuditLog(entry: AuditLogEntry): Promise<void> {
  try {
    await db.insert(auditLogs).values(entry);
  } catch (error) {
    wrapDbError('insertAuditLog', error);
  }
}

// --- Gift Spins ("Mes cadeaux") ---

export interface StoredGiftSpin {
  id: string;
  ownerKey: string;
  customerId: string | null;
  email: string | null;
  priceUsd: number;
  prizeId: string;
  prizeLabel: string;
  prizeKind: string;
  prizeValue: string;
  rewardCode: string;
  paymentStatus: 'pending_provider' | 'confirmed';
  redeemed: boolean;
  createdAt: string;
}

export async function listGiftSpinsByOwner(ownerKey: string, limit = 50): Promise<StoredGiftSpin[]> {
  try {
    return await db
      .select()
      .from(giftSpins)
      .where(eq(giftSpins.ownerKey, ownerKey))
      .orderBy(desc(giftSpins.createdAt))
      .limit(limit);
  } catch (error) {
    wrapDbError('listGiftSpinsByOwner', error);
  }
}

export async function insertGiftSpin(spin: StoredGiftSpin): Promise<StoredGiftSpin> {
  try {
    const rows = await db.insert(giftSpins).values(spin).returning();
    return rows[0];
  } catch (error) {
    wrapDbError('insertGiftSpin', error);
  }
}

