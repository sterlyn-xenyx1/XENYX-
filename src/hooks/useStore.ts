import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DIGITAL_PRODUCTS,
  INITIAL_COMMUNITY_POSTS,
  PARTNER_VENDORS,
  PHYSICAL_PRODUCTS,
  VIP_TIERS,
} from '../data/catalog';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSite';
import { getLanguageMeta } from '../data/i18n';
import type {
  CartItem,
  CommunityPost,
  CurrencyCode,
  DigitalProduct,
  LanguageCode,
  NotificationItem,
  OrderRecord,
  PageId,
  PartnerVendor,
  PaymentMethodId,
  Product,
  ShippingAddress,
  SiteContentConfig,
  UserProfile,
  VipTierId,
  VipTierRecord,
} from '../types';
import { calculateCartTotals, generateOrderId } from '../utils/commerce';

const STORAGE_KEY = 'xenyx_infinyx_prime_prefs_v2';

interface PersistedPrefs {
  language: LanguageCode;
  currency: CurrencyCode;
  cart: CartItem[];
  wishlist: string[];
  addresses: ShippingAddress[];
}

const DEFAULT_PREFS: PersistedPrefs = {
  language: 'fr',
  currency: 'USD',
  cart: [],
  wishlist: [],
  addresses: [],
};

function loadPrefs(): PersistedPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
    return {
      language: parsed.language ?? DEFAULT_PREFS.language,
      currency: parsed.currency ?? DEFAULT_PREFS.currency,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function getInitialPageFromUrl(): PageId {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/mes-cadeaux' || path === '/mes-cadeaux/') return 'gifts';
  return 'home';
}

export interface StoreContextValue {
  activePage: PageId;
  navigate: (page: PageId) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  currency: CurrencyCode;
  setCurrency: (curr: CurrencyCode) => void;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  updateCartQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  user: UserProfile | null;
  customerToken: string | null;
  signInLocal: (payload: { name: string; email: string; country?: string }) => void;
  loginCustomer: (payload: { email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  registerCustomer: (payload: {
    name: string;
    email: string;
    password: string;
    country?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setVipTierIntent: (tier: VipTierId) => void;
  signOutLocal: () => void;
  addresses: ShippingAddress[];
  addAddress: (address: Omit<ShippingAddress, 'id'>) => void;
  removeAddress: (id: string) => void;
  orders: OrderRecord[];
  createOrderDraft: (params: {
    email: string;
    paymentMethod: PaymentMethodId;
    address?: ShippingAddress;
    notes?: string;
  }) => OrderRecord;
  posts: CommunityPost[];
  addPost: (payload: {
    title: string;
    body: string;
    topic: CommunityPost['topic'];
  }) => void;
  togglePostLike: (postId: string) => void;
  addComment: (postId: string, content: string) => void;
  reportPost: (postId: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  products: Product[];
  digitalProducts: DigitalProduct[];
  vendors: PartnerVendor[];
  vipTiers: VipTierRecord[];
  siteConfig: SiteContentConfig;
  refreshPublicSite: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  activeVipTier: VipTierId;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<PersistedPrefs>(loadPrefs);
  const [activePage, setActivePage] = useState<PageId>(getInitialPageFromUrl);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live data synchronized from server DB
  const [siteConfig, setSiteConfig] = useState<SiteContentConfig>(DEFAULT_SITE_CONFIG);
  const [products, setProducts] = useState<Product[]>(PHYSICAL_PRODUCTS);
  const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>(DIGITAL_PRODUCTS);
  const [vendors, setVendors] = useState<PartnerVendor[]>(PARTNER_VENDORS);
  const [vipTiers, setVipTiers] = useState<VipTierRecord[]>(VIP_TIERS);
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_COMMUNITY_POSTS);

  // Customer session kept strictly in React memory (no tokens in localStorage)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = customerToken;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    const meta = getLanguageMeta(prefs.language);
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
  }, [prefs.language]);

  // Real browser history sync for /admin vs /
  useEffect(() => {
    const handlePop = () => {
      setActivePage(getInitialPageFromUrl());
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const refreshPublicSite = useCallback(async () => {
    try {
      const res = await fetch('/api/public/site', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.site) {
        setSiteConfig(data.site);
        const root = document.documentElement;
        if (data.site.theme) {
          root.style.setProperty('--color-obsidian', data.site.theme.obsidian);
          root.style.setProperty('--color-neon-violet', data.site.theme.violet);
          root.style.setProperty('--color-electric-blue', data.site.theme.blue);
          root.style.setProperty('--color-luminous-gold', data.site.theme.gold);
        }
      }
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
      if (Array.isArray(data.vendors)) setVendors(data.vendors);
      if (Array.isArray(data.vipTiers)) setVipTiers(data.vipTiers);
      if (Array.isArray(data.posts)) setPosts(data.posts);
    } catch {
      // Keep bundled defaults if API unreachable
    }
  }, []);

  useEffect(() => {
    refreshPublicSite();
  }, [refreshPublicSite]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const desiredPath =
        page === 'admin' ? '/admin' : page === 'gifts' ? '/mes-cadeaux' : '/';
      if (window.location.pathname !== desiredPath) {
        window.history.pushState({ page }, '', desiredPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const setLanguage = useCallback((language: LanguageCode) => {
    setPrefs((prev) => ({ ...prev, language }));
  }, []);

  const setCurrency = useCallback((currency: CurrencyCode) => {
    setPrefs((prev) => ({ ...prev, currency }));
  }, []);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
      const qty = Math.max(1, item.quantity ?? 1);
      setPrefs((prev) => {
        const existing = prev.cart.find((c) => c.key === item.key);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.key === item.key ? { ...c, quantity: c.quantity + qty } : c
            )
          : [...prev.cart, { ...item, quantity: qty }];
        return { ...prev, cart: nextCart };
      });
      showToast(`« ${item.name} » ajouté au panier.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setPrefs((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setPrefs((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.key !== key),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setPrefs((prev) => ({ ...prev, cart: [] }));
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setPrefs((prev) => {
        const exists = prev.wishlist.includes(productId);
        return {
          ...prev,
          wishlist: exists
            ? prev.wishlist.filter((id) => id !== productId)
            : [...prev.wishlist, productId],
        };
      });
      showToast('Liste de favoris mise à jour.');
    },
    [showToast]
  );

  const loginCustomer = useCallback(
    async (payload: { email: string; password: string }) => {
      try {
        const res = await fetch('/api/public/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Connexion refusée.' };
        }
        setCustomerToken(data.token);
        setUser(data.user);
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        showToast(`Bienvenue, ${data.user.name}.`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Serveur inaccessible.' };
      }
    },
    [showToast]
  );

  const registerCustomer = useCallback(
    async (payload: { name: string; email: string; password: string; country?: string }) => {
      try {
        const res = await fetch('/api/public/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Inscription impossible.' };
        }
        setCustomerToken(data.token);
        setUser(data.user);
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setOrders([]);
        showToast(`Compte créé pour ${data.user.name}.`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Serveur inaccessible.' };
      }
    },
    [showToast]
  );

  const signInLocal = useCallback(
    (payload: { name: string; email: string; country?: string }) => {
      setUser({
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: '',
        country: payload.country?.trim() || 'Haïti',
        vipTier: 'SILVER',
        rewardPoints: 0,
        memberSince: new Date().toISOString().slice(0, 10),
      });
    },
    []
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setUser((prev) => (prev ? { ...prev, ...patch } : prev));
      showToast('Profil mis à jour.');
    },
    [showToast]
  );

  const setVipTierIntent = useCallback(
    (tier: VipTierId) => {
      setUser((prev) => (prev ? { ...prev, vipTier: tier } : prev));
      setNotifications((prev) => [
        {
          id: `notif-vip-${Date.now()}`,
          title: `Intérêt enregistré : ${tier}`,
          message: `Votre demande pour le niveau ${tier} a été notée (activation définitive après validation paiement).`,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);
      showToast(`Niveau ${tier} sélectionné.`);
    },
    [showToast]
  );

  const signOutLocal = useCallback(() => {
    setCustomerToken(null);
    setUser(null);
    setOrders([]);
    showToast('Session client fermée.');
  }, [showToast]);

  const addAddress = useCallback(
    (address: Omit<ShippingAddress, 'id'>) => {
      const nextAddr: ShippingAddress = { ...address, id: `addr-${Date.now()}` };
      setPrefs((prev) => ({ ...prev, addresses: [nextAddr, ...prev.addresses] }));
      showToast('Adresse de livraison enregistrée.');
    },
    [showToast]
  );

  const removeAddress = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      addresses: prev.addresses.filter((a) => a.id !== id),
    }));
  }, []);

  const activeVipTier: VipTierId = user?.vipTier ?? 'SILVER';

  const createOrderDraft = useCallback(
    (params: {
      email: string;
      paymentMethod: PaymentMethodId;
      address?: ShippingAddress;
      notes?: string;
    }): OrderRecord => {
      const totals = calculateCartTotals(prefs.cart, activeVipTier);
      const optimisticOrder: OrderRecord = {
        id: generateOrderId(),
        createdAt: new Date().toISOString(),
        items: prefs.cart,
        subtotalUsd: totals.subtotalUsd,
        discountUsd: totals.discountUsd,
        shippingUsd: totals.shippingUsd,
        totalUsd: totals.totalUsd,
        currency: prefs.currency,
        paymentMethod: params.paymentMethod,
        paymentStatus:
          params.paymentMethod === 'cod' ? 'cod_pending_confirmation' : 'pending_provider',
        orderStatus: 'En attente',
        address: params.address,
        email: params.email.trim(),
        notes: params.notes?.trim(),
      };

      const cartSnapshot = prefs.cart;
      setPrefs((prev) => ({ ...prev, cart: [] }));
      setOrders((prev) => [optimisticOrder, ...prev]);

      // Persist order to real server DB so Admin dashboard & stats update live
      fetch('/api/public/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
        },
        body: JSON.stringify({
          items: cartSnapshot,
          email: params.email.trim(),
          paymentMethod: params.paymentMethod,
          currency: prefs.currency,
          address: params.address,
          notes: params.notes,
        }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = await res.json();
          if (data.order) {
            setOrders((prev) =>
              prev.map((o) => (o.id === optimisticOrder.id ? data.order : o))
            );
          }
        })
        .catch(() => {
          // keep optimistic record
        });

      return optimisticOrder;
    },
    [activeVipTier, prefs.cart, prefs.currency]
  );

  const addPost = useCallback(
    (payload: { title: string; body: string; topic: CommunityPost['topic'] }) => {
      fetch('/api/public/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
        },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = await res.json();
          if (data.post) {
            setPosts((prev) => [data.post, ...prev]);
            showToast('Publication enregistrée.');
          }
        })
        .catch(() => showToast('Impossible de publier pour le moment.'));
    },
    [showToast]
  );

  const togglePostLike = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextLiked = !p.likedByMe;
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  }, []);

  const addComment = useCallback((postId: string, content: string) => {
    const clean = content.trim();
    if (!clean) return;
    fetch(`/api/public/posts/${encodeURIComponent(postId)}/comment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
      },
      body: JSON.stringify({ content: clean }),
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (data.comment) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p
            )
          );
        }
      })
      .catch(() => {});
  }, []);

  const reportPost = useCallback(
    (postId: string) => {
      fetch(`/api/public/posts/${encodeURIComponent(postId)}/report`, {
        method: 'POST',
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = await res.json();
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, reports: data.reports ?? p.reports + 1, reportedByMe: true }
                : p
            )
          );
          showToast('Signalement transmis à l’équipe de modération.');
        })
        .catch(() => {});
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      activePage,
      navigate,
      language: prefs.language,
      setLanguage,
      currency: prefs.currency,
      setCurrency,
      cart: prefs.cart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      cartOpen,
      setCartOpen,
      wishlist: prefs.wishlist,
      toggleWishlist,
      user,
      customerToken,
      signInLocal,
      loginCustomer,
      registerCustomer,
      updateProfile,
      setVipTierIntent,
      signOutLocal,
      addresses: prefs.addresses,
      addAddress,
      removeAddress,
      orders,
      createOrderDraft,
      posts,
      addPost,
      togglePostLike,
      addComment,
      reportPost,
      notifications,
      markAllNotificationsRead,
      products,
      digitalProducts,
      vendors,
      vipTiers,
      siteConfig,
      refreshPublicSite,
      toastMessage,
      showToast,
      activeVipTier,
    }),
    [
      activePage,
      activeVipTier,
      addAddress,
      addComment,
      addPost,
      addToCart,
      cartOpen,
      clearCart,
      createOrderDraft,
      customerToken,
      digitalProducts,
      loginCustomer,
      markAllNotificationsRead,
      navigate,
      notifications,
      orders,
      posts,
      prefs,
      products,
      refreshPublicSite,
      registerCustomer,
      removeAddress,
      removeFromCart,
      reportPost,
      setCurrency,
      setLanguage,
      setVipTierIntent,
      showToast,
      signInLocal,
      signOutLocal,
      siteConfig,
      toastMessage,
      togglePostLike,
      toggleWishlist,
      updateCartQty,
      updateProfile,
      user,
      vendors,
      vipTiers,
    ]
  );

  return createElement(StoreContext.Provider, { value }, children);
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
