import type { AdminRole } from './utils/adminRbac';

export type PageId =
  | 'home'
  | 'shop'
  | 'premium'
  | 'platform'
  | 'community'
  | 'digital'
  | 'gifts'
  | 'account'
  | 'contact'
  | 'admin';

export type PublicPageId = Exclude<PageId, 'admin'>;

export type ProductCategory =
  | 'clothing'
  | 'shoes'
  | 'accessories'
  | 'premium'
  | 'digital';

export type DigitalCategory =
  | 'ebooks'
  | 'guides'
  | 'templates'
  | 'wallpapers'
  | 'designs';

export type VipTierId = 'SILVER' | 'GOLD' | 'INFINITY';

export type LanguageCode =
  | 'fr'
  | 'en'
  | 'es'
  | 'pt'
  | 'de'
  | 'it'
  | 'nl'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'ru';

export type CurrencyCode = 'USD' | 'EUR' | 'HTG' | 'GBP' | 'CAD' | 'CHF' | 'JPY' | 'BRL';

export type PaymentMethodId =
  | 'moncash'
  | 'natcash'
  | 'cod'
  | 'card'
  | 'paypal';

export type OrderStatus =
  | 'En attente'
  | 'Confirmée'
  | 'En préparation'
  | 'Expédiée'
  | 'Livrée'
  | 'Annulée';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  priceUsd: number;
  image: string;
  gallery: string[];
  description: string;
  sizes: string[];
  colors: string[];
  stock: number;
  featured?: boolean;
  published?: boolean;
  edition?: string;
  vendorName: string;
  material: string;
}

export interface DigitalProduct {
  id: string;
  title: string;
  category: DigitalCategory;
  priceUsd: number;
  format: string;
  fileSize: string;
  license: string;
  description: string;
  accent: 'violet' | 'blue' | 'gold';
  coverImage?: string;
  fileId?: string;
  fileName?: string;
  published?: boolean;
  highlights: string[];
  featured?: boolean;
}

export interface CartItem {
  key: string;
  itemId: string;
  type: 'physical' | 'digital';
  name: string;
  priceUsd: number;
  image?: string;
  accent?: 'violet' | 'blue' | 'gold';
  size?: string;
  color?: string;
  quantity: number;
}

export interface ShippingAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  country: string;
  postalCode: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  items: CartItem[];
  subtotalUsd: number;
  discountUsd: number;
  shippingUsd: number;
  totalUsd: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethodId;
  paymentStatus: 'pending_provider' | 'cod_pending_confirmation' | 'confirmed';
  orderStatus: OrderStatus;
  customerId?: string;
  customerName?: string;
  address?: ShippingAddress;
  email: string;
  notes?: string;
}

export interface CommunityComment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  tier: VipTierId;
  topic: 'Style' | 'Idées' | 'Expériences' | 'Nouveautés';
  title: string;
  body: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  reports: number;
  reportedByMe?: boolean;
  comments: CommunityComment[];
}

export interface PartnerVendor {
  id: string;
  name: string;
  specialty: string;
  origin: string;
  status: 'Approuvé' | 'Vérification prévue';
  productCount: number;
  commissionModel: string;
}

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  vipTier: VipTierId;
  rewardPoints: number;
  memberSince: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface VipTierRecord {
  id: VipTierId;
  name: string;
  discountPercent: number;
  monthlyFeeUsd: number;
  accent: 'blue' | 'gold' | 'violet';
  tagline: string;
  perks: string[];
  exclusiveNote?: string;
}

export interface CustomSiteSection {
  id: string;
  kicker: string;
  title: string;
  body: string;
  buttonLabel: string;
  buttonTarget: PublicPageId;
  image?: string;
  visible: boolean;
}

export interface SiteThemeSettings {
  obsidian: string;
  violet: string;
  blue: string;
  gold: string;
}

export type BuiltinSectionId =
  | 'hero'
  | 'about'
  | 'featured'
  | 'mission'
  | 'posters'
  | 'ecosystem'
  | 'cta';

export interface SiteContentConfig {
  siteName: string;
  logoText: string;
  logoUrl: string;
  sloganMain: string;
  heroBadge: string;
  heroLine1: string;
  heroLine2: string;
  heroSubtitle: string;
  heroRotatingSlogan: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroBgImage: string;
  aboutKicker: string;
  aboutTitle: string;
  aboutAccent: string;
  aboutSubtitle: string;
  aboutCardTitle: string;
  aboutBody1: string;
  aboutBody2: string;
  featuredKicker: string;
  featuredTitle: string;
  featuredAccent: string;
  featuredSubtitle: string;
  missionKicker: string;
  missionTitle: string;
  missionAccent: string;
  missionBody: string;
  missionCta: string;
  missionBgImage: string;
  postersKicker: string;
  postersTitle: string;
  postersAccent: string;
  postersSubtitle: string;
  ecosystemKicker: string;
  ecosystemTitle: string;
  ecosystemAccent: string;
  ecosystemSubtitle: string;
  ctaKicker: string;
  ctaTitle: string;
  ctaAccent: string;
  ctaBody: string;
  ctaPrimary: string;
  ctaSecondary: string;
  theme: SiteThemeSettings;
  sectionOrder: BuiltinSectionId[];
  hiddenSections: BuiltinSectionId[];
  customSections: CustomSiteSection[];
  enabledLanguages: LanguageCode[];
  enabledCurrencies: CurrencyCode[];
  paymentsNote: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedAt: string;
  publishedVersion: number;
}

export interface AdminAccountView {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CustomerAccountView {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  vipTier: VipTierId;
  rewardPoints: number;
  active: boolean;
  memberSince: string;
  ordersCount: number;
  totalSpentUsd: number;
}

export interface AuditLogEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  target: string;
  details: string;
}

export interface SalesPoint {
  date: string;
  amountUsd: number;
  ordersCount: number;
}

export interface AdminDashboardStats {
  totalSalesUsd: number;
  registeredUsers: number;
  totalOrders: number;
  pendingOrders: number;
  premiumMembers: number;
  publishedProducts: number;
  totalProducts: number;
  digitalProductsCount: number;
  reportedPostsCount: number;
  salesSeries: SalesPoint[];
  recentOrders: OrderRecord[];
  recentMembers: CustomerAccountView[];
  recentActivities: AuditLogEntry[];
  maintenanceMode: boolean;
  hasUnpublishedChanges: boolean;
}
