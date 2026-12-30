import { useCallback, useEffect, useState } from 'react';
import {
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { AdminCommunityTab, AdminAuditTab, AdminSettingsTab } from '../components/admin/AdminCommunityVendorsTab';
import { AdminDigitalTab, AdminPremiumTab } from '../components/admin/AdminDigitalTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import {
  AdminToastBanner,
  XenyxCrownLogo,
} from '../components/admin/AdminUiPrimitives';
import type { AdminToast } from '../components/admin/AdminUiPrimitives';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';
import { AdminVisualEditorTab } from '../components/admin/AdminVisualEditorTab';
import { useStore } from '../hooks/useStore';
import type {
  AdminAccountView,
  AdminDashboardStats,
  AuditLogEntry,
  CommunityPost,
  CustomerAccountView,
  DigitalProduct,
  OrderRecord,
  Product,
  PublicPageId,
  SiteContentConfig,
  VipTierRecord,
} from '../types';
import { adminFetch } from '../utils/adminApi';
import type { ApiError } from '../utils/adminApi';
import { ADMIN_ROLE_LABELS, hasPermission } from '../utils/adminRbac';
import type { AdminPermission } from '../utils/adminRbac';

type AdminTabId =
  | 'overview'
  | 'site'
  | 'editor'
  | 'products'
  | 'orders'
  | 'users'
  | 'premium'
  | 'digital'
  | 'community'
  | 'audit'
  | 'settings';

interface NavItem {
  id: AdminTabId;
  label: string;
  icon: typeof LayoutDashboard;
  permission: AdminPermission;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard, permission: 'overview:view' },
  { id: 'site', label: 'Gestion du site', icon: Globe, permission: 'site:edit' },
  { id: 'editor', label: 'Éditeur visuel', icon: Wand2, permission: 'site:edit' },
  { id: 'products', label: 'Produits', icon: Package, permission: 'products:manage' },
  { id: 'orders', label: 'Commandes', icon: ShoppingBag, permission: 'orders:view' },
  { id: 'users', label: 'Utilisateurs & Admins', icon: Users, permission: 'users:view' },
  { id: 'premium', label: 'Programme Premium', icon: Crown, permission: 'premium:manage' },
  { id: 'digital', label: 'Digital Store', icon: FileCode2, permission: 'digital:manage' },
  { id: 'community', label: 'Communauté', icon: MessageSquare, permission: 'community:moderate' },
  { id: 'audit', label: 'Journal d’activités', icon: History, permission: 'audit:view' },
  { id: 'settings', label: 'Paramètres & Sécurité', icon: Settings, permission: 'site:edit' },
];

export function AdminPage() {
  const { navigate, refreshPublicSite } = useStore();

  // Token strictly in React memory — NEVER persisted to localStorage/sessionStorage
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccountView | null>(null);

  // Auth Gate state
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresAccessKey, setRequiresAccessKey] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authAccessKey, setAuthAccessKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Navigation & UI
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<AdminToast | null>(null);

  // Real DB states
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [siteDraft, setSiteDraft] = useState<SiteContentConfig | null>(null);
  const [sitePublished, setSitePublished] = useState<SiteContentConfig | null>(null);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerAccountView[]>([]);
  const [admins, setAdmins] = useState<AdminAccountView[]>([]);
  const [vipTiers, setVipTiers] = useState<VipTierRecord[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const showToast = useCallback((kind: AdminToast['kind'], text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const checkAuthStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status', { cache: 'no-store' });
      const data = await res.json();
      setNeedsSetup(Boolean(data.needsSetup));
      setRequiresAccessKey(Boolean(data.requiresAccessKey));
      if (typeof data.superAdminEmail === 'string' && data.superAdminEmail) {
        setAuthEmail((prev) => prev || data.superAdminEmail);
      }
    } catch {
      setAuthError('Serveur d’administration temporairement inaccessible.');
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminToken) {
      checkAuthStatus();
    }
  }, [adminToken, checkAuthStatus]);

  const handleSessionExpired = useCallback(() => {
    setAdminToken(null);
    setCurrentAdmin(null);
    setAuthError('Votre session a expiré. Veuillez vous reconnecter.');
  }, []);

  const loadAllAllowedData = useCallback(
    async (tok: string, admin: AdminAccountView) => {
      setLoadingData(true);
      try {
        const requests: Array<Promise<void>> = [];

        if (hasPermission(admin.role, 'overview:view')) {
          requests.push(
            adminFetch<AdminDashboardStats>('/api/admin/stats', tok).then((res) => {
              setStats(res);
              setHasUnpublishedChanges(res.hasUnpublishedChanges);
            })
          );
          requests.push(
            adminFetch<{
              draft: SiteContentConfig;
              published: SiteContentConfig;
              hasUnpublishedChanges: boolean;
            }>('/api/admin/site', tok).then((res) => {
              setSiteDraft(res.draft);
              setSitePublished(res.published);
              setHasUnpublishedChanges(res.hasUnpublishedChanges);
            })
          );
          requests.push(
            adminFetch<{ products: Product[] }>('/api/admin/products', tok).then((res) =>
              setProducts(res.products)
            )
          );
          requests.push(
            adminFetch<{ digitalProducts: DigitalProduct[] }>('/api/admin/digital', tok).then((res) =>
              setDigitalProducts(res.digitalProducts)
            )
          );
          requests.push(
            adminFetch<{ vipTiers: VipTierRecord[]; vipMembers: CustomerAccountView[] }>(
              '/api/admin/premium',
              tok
            ).then((res) => {
              setVipTiers(res.vipTiers);
              if (!hasPermission(admin.role, 'users:view')) {
                setCustomers(res.vipMembers);
              }
            })
          );
        }

        if (hasPermission(admin.role, 'orders:view')) {
          requests.push(
            adminFetch<{ orders: OrderRecord[] }>('/api/admin/orders', tok).then((res) =>
              setOrders(res.orders)
            )
          );
        }

        if (hasPermission(admin.role, 'users:view')) {
          requests.push(
            adminFetch<{ customers: CustomerAccountView[]; admins: AdminAccountView[] }>(
              '/api/admin/users',
              tok
            ).then((res) => {
              setCustomers(res.customers);
              setAdmins(res.admins);
            })
          );
        }

        if (hasPermission(admin.role, 'community:moderate')) {
          requests.push(
            adminFetch<{ posts: CommunityPost[] }>('/api/admin/community', tok).then((res) =>
              setPosts(res.posts)
            )
          );
        }

        if (hasPermission(admin.role, 'audit:view')) {
          requests.push(
            adminFetch<{ auditLogs: AuditLogEntry[] }>('/api/admin/audit', tok).then((res) =>
              setAuditLogs(res.auditLogs)
            )
          );
        }

        await Promise.all(requests);
      } catch (err) {
        const apiErr = err as ApiError;
        if (apiErr.status === 401 || apiErr.status === 403) {
          if (apiErr.status === 401) {
            handleSessionExpired();
            return;
          }
        }
        showToast('error', apiErr.message || 'Erreur lors du chargement des données.');
      } finally {
        setLoadingData(false);
      }
    },
    [handleSessionExpired, showToast]
  );

  const refreshData = useCallback(async () => {
    if (!adminToken || !currentAdmin) return;
    await loadAllAllowedData(adminToken, currentAdmin);
    await refreshPublicSite();
  }, [adminToken, currentAdmin, loadAllAllowedData, refreshPublicSite]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const body = needsSetup
        ? {
            name: authName.trim(),
            email: authEmail.trim(),
            password: authPassword,
            ...(requiresAccessKey ? { accessKey: authAccessKey.trim() } : {}),
          }
        : {
            email: authEmail.trim(),
            password: authPassword,
            ...(requiresAccessKey ? { accessKey: authAccessKey.trim() } : {}),
          };
      const res = await adminFetch<{ token: string; admin: AdminAccountView }>(endpoint, null, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAuthPassword('');
      setAuthAccessKey('');
      setAdminToken(res.token);
      setCurrentAdmin(res.admin);
      setActiveTab('overview');
      await loadAllAllowedData(res.token, res.admin);
      showToast(
        'success',
        needsSetup
          ? 'Compte Super administrateur configuré avec succès.'
          : `Bienvenue, ${res.admin.name}.`
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentification refusée.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      try {
        await adminFetch('/api/admin/auth/logout', adminToken, { method: 'POST' });
      } catch {
        // ignore network error on logout
      }
    }
    setAdminToken(null);
    setCurrentAdmin(null);
    setMobileMenuOpen(false);
    setStats(null);
    await checkAuthStatus();
  };

  const openPublicPage = async (page: PublicPageId) => {
    await refreshPublicSite();
    navigate(page);
  };

  // ======================== AUTH GATE ========================
  if (!adminToken || !currentAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050510] px-4 py-10 text-white">
        {/* Ambient neon glows */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#A100FF]/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#007BFF]/20 blur-[120px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFD700]/10 blur-[100px]" />

        <div className="relative w-full max-w-md rounded-3xl border border-[#A100FF]/40 bg-[#0a0c20]/90 p-7 shadow-[0_0_60px_rgba(161,0,255,0.22)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <XenyxCrownLogo subtitle={needsSetup ? 'INITIALISATION' : 'ADMINISTRATION'} />
            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#FFD700]/35 bg-[#FFD700]/10 px-3 py-1 text-[11px] font-medium text-[#FFD700]">
              <Lock className="h-3 w-3" />
              {needsSetup ? 'Première configuration sécurisée' : 'Espace administrateur protégé'}
            </div>
            <h1 className="mt-3 font-['Orbitron'] text-lg font-bold tracking-wider text-white">
              {needsSetup ? 'Créer le Super administrateur' : 'Connexion sécurisée'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              {needsSetup
                ? 'Aucun compte administrateur n’existe encore. Créez votre accès principal chiffré côté serveur.'
                : 'Authentification requise pour accéder au centre de contrôle XENYX INFINYX PRIME.'}
            </p>
          </div>

          {authStatusLoading ? (
            <div className="py-10 text-center text-xs text-slate-400">Vérification du serveur…</div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
              {authError && (
                <div className="rounded-xl border border-red-500/45 bg-red-950/60 px-3.5 py-2.5 text-red-200">
                  {authError}
                </div>
              )}

              {needsSetup && (
                <label className="block">
                  <span className="text-slate-300">Nom complet du Super administrateur</span>
                  <input
                    required
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Ex: Directeur XENYX"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#050510] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#A100FF] focus:outline-none focus:ring-1 focus:ring-[#A100FF]"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-slate-300">Adresse e-mail administrateur</span>
                <input
                  required
                  type="email"
                  autoComplete="username"
                  readOnly={needsSetup}
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="wyxlxstore@gmail.com"
                  className={`mt-1.5 w-full rounded-xl border border-white/15 bg-[#050510] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#A100FF] focus:outline-none focus:ring-1 focus:ring-[#A100FF] ${
                    needsSetup ? 'cursor-not-allowed opacity-85 border-[#FFD700]/40 text-[#FFD700]' : ''
                  }`}
                />
                {needsSetup && (
                  <span className="mt-1 block text-[11px] text-[#FFD700]/80">
                    Compte principal réservé à {authEmail || 'wyxlxstore@gmail.com'} — définissez votre mot de passe secret (sans Supabase).
                  </span>
                )}
              </label>

              <label className="block">
                <span className="text-slate-300">
                  Mot de passe {needsSetup ? '(minimum 8 caractères)' : ''}
                </span>
                <div className="relative mt-1.5">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    minLength={needsSetup ? 8 : 1}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full rounded-xl border border-white/15 bg-[#050510] py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#A100FF] focus:outline-none focus:ring-1 focus:ring-[#A100FF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {requiresAccessKey && (
                <label className="block">
                  <span className="text-slate-300">Clé d’accès serveur</span>
                  <input
                    required
                    type="password"
                    value={authAccessKey}
                    onChange={(e) => setAuthAccessKey(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#FFD700]/40 bg-[#050510] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD700] focus:outline-none"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-gradient-to-r from-[#A100FF] via-[#007BFF] to-[#FFD700] py-3 font-['Orbitron'] text-xs font-bold tracking-[0.14em] text-white shadow-[0_0_26px_rgba(161,0,255,0.4)] transition hover:opacity-95 disabled:opacity-50"
              >
                {authBusy
                  ? 'VÉRIFICATION…'
                  : needsSetup
                  ? 'ACTIVER MON ESPACE ADMIN'
                  : 'ACCÉDER AU CENTRE DE CONTRÔLE'}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Chiffrement serveur actif
            </span>
            <button
              type="button"
              onClick={() => openPublicPage('home')}
              className="text-[#7cc0ff] hover:underline"
            >
              ← Site public
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== AUTHENTICATED SHELL ========================
  const allowedNav = NAV_ITEMS.filter((item) => hasPermission(currentAdmin.role, item.permission));
  const activeMeta = allowedNav.find((n) => n.id === activeTab) || allowedNav[0];
  const currentTab: AdminTabId = activeMeta?.id ?? 'overview';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#070918]">
      <div className="flex h-20 items-center justify-between border-b border-[#A100FF]/25 px-5">
        <XenyxCrownLogo />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigation administration">
        {allowedNav.map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium transition ${
                active
                  ? 'border border-[#A100FF]/55 bg-gradient-to-r from-[#A100FF]/28 via-[#007BFF]/20 to-transparent text-white shadow-[0_0_20px_rgba(161,0,255,0.22)]'
                  : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFD700]' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
              {item.id === 'editor' && hasUnpublishedChanges && (
                <span className="ml-auto h-2 w-2 rounded-full bg-[#FFD700]" title="Brouillon non publié" />
              )}
              {item.id === 'orders' && (stats?.pendingOrders ?? 0) > 0 && (
                <span className="ml-auto rounded-md bg-[#007BFF]/25 px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] text-[#7cc0ff]">
                  {stats?.pendingOrders}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl border border-[#FFD700]/25 bg-[#050510]/70 p-3 text-xs">
          <p className="truncate font-semibold text-white">{currentAdmin.name}</p>
          <p className="truncate text-[10px] text-[#FFD700]">
            {ADMIN_ROLE_LABELS[currentAdmin.role]}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 py-2 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#050510] text-white">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-[#A100FF]/25 lg:sticky lg:top-0 lg:block lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#A100FF]/35 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header (also keeps XENYX logo visible as requested) */}
        <header className="sticky top-0 z-40 flex h-20 items-center justify-between gap-3 border-b border-[#A100FF]/25 bg-[#070918]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <XenyxCrownLogo compact />
            </div>
            <div className="min-w-0">
              <p className="truncate font-['Orbitron'] text-xs font-bold tracking-[0.12em] text-white sm:text-sm">
                {activeMeta?.label ?? 'Tableau de bord'}
              </p>
              <p className="truncate text-[10px] tracking-[0.18em] text-[#FFD700]/80">
                XENYX INFINYX PRIME · /ADMIN
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={refreshData}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-[#A100FF]/50 hover:text-white disabled:opacity-50"
              title="Actualiser les données"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>

            <button
              type="button"
              onClick={() => openPublicPage('home')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#007BFF]/45 bg-[#007BFF]/15 px-3 py-2 text-xs font-medium text-sky-200 transition hover:bg-[#007BFF]/25"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Voir le site</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="relative flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-7">
          {currentTab === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              loading={loadingData}
              onNavigateTab={(t) => setActiveTab(t as AdminTabId)}
              onOpenPublicSite={() => openPublicPage('home')}
            />
          )}

          {(currentTab === 'editor' || currentTab === 'site') && (
            <AdminVisualEditorTab
              token={adminToken}
              mode={currentTab}
              draft={siteDraft}
              hasUnpublishedChanges={hasUnpublishedChanges}
              canEdit={hasPermission(currentAdmin.role, 'site:edit')}
              canPublish={hasPermission(currentAdmin.role, 'site:publish')}
              onDraftChange={(next, dirty) => {
                setSiteDraft(next);
                setHasUnpublishedChanges(dirty);
              }}
              onPublished={(pub, dr) => {
                setSitePublished(pub);
                setSiteDraft(dr);
                setHasUnpublishedChanges(false);
                refreshPublicSite();
                refreshData();
              }}
              onOpenPublicPage={openPublicPage}
              onToast={showToast}
            />
          )}

          {currentTab === 'products' && (
            <AdminProductsTab
              token={adminToken}
              products={products}
              canManage={hasPermission(currentAdmin.role, 'products:manage')}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'orders' && (
            <AdminOrdersTab
              token={adminToken}
              orders={orders}
              canManage={hasPermission(currentAdmin.role, 'orders:manage')}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'users' && (
            <AdminUsersTab
              token={adminToken}
              currentAdminId={currentAdmin.id}
              customers={customers}
              admins={admins}
              canManageUsers={hasPermission(currentAdmin.role, 'users:manage')}
              canManageAdmins={hasPermission(currentAdmin.role, 'admins:manage')}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'premium' && (
            <AdminPremiumTab
              token={adminToken}
              tiers={vipTiers}
              members={customers}
              canManage={hasPermission(currentAdmin.role, 'premium:manage')}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'digital' && (
            <AdminDigitalTab
              token={adminToken}
              items={digitalProducts}
              orders={orders}
              canManage={hasPermission(currentAdmin.role, 'digital:manage')}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'community' && (
            <AdminCommunityTab
              token={adminToken}
              posts={posts}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {currentTab === 'audit' && <AdminAuditTab logs={auditLogs} />}

          {currentTab === 'settings' && (
            <AdminSettingsTab
              token={adminToken}
              draft={siteDraft}
              published={sitePublished}
              canEditSite={hasPermission(currentAdmin.role, 'site:edit')}
              canPublish={hasPermission(currentAdmin.role, 'site:publish')}
              canToggleMaintenance={hasPermission(currentAdmin.role, 'maintenance:toggle')}
              canExportBackup={hasPermission(currentAdmin.role, 'backups:export')}
              onDraftChange={(next, dirty) => {
                setSiteDraft(next);
                setHasUnpublishedChanges(dirty);
              }}
              onMaintenanceUpdated={(pub, dr) => {
                setSitePublished(pub);
                setSiteDraft(dr);
                refreshPublicSite();
                refreshData();
              }}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <AdminToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
