import type {
  CommunityPost,
  DigitalCategory,
  DigitalProduct,
  OrderRecord,
  OrderStatus,
  PartnerVendor,
  Product,
  ProductCategory,
} from '../types';

export interface AdminMetrics {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  estimatedRevenueUsd: number;
  physicalCount: number;
  lowStockCount: number;
  digitalCount: number;
  postCount: number;
  reportedPostCount: number;
  totalReports: number;
  vendorCount: number;
  pendingVendorCount: number;
}

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  clothing: 'Vêtements',
  shoes: 'Chaussures',
  accessories: 'Accessoires',
  premium: 'Produits Premium',
  digital: 'Digital Store',
};

export const ORDER_STATUSES: OrderStatus[] = [
  'En attente',
  'Confirmée',
  'En préparation',
  'Expédiée',
  'Livrée',
  'Annulée',
];

export const REVENUE_ORDER_STATUSES: OrderStatus[] = [
  'Confirmée',
  'En préparation',
  'Expédiée',
  'Livrée',
];

export function computeAdminMetrics(input: {
  orders: OrderRecord[];
  products: Product[];
  digitalProducts: DigitalProduct[];
  posts: CommunityPost[];
  vendors: PartnerVendor[];
}): AdminMetrics {
  const { orders, products, digitalProducts, posts, vendors } = input;
  const estimatedRevenueUsd = Math.round(
    orders
      .filter((o) => REVENUE_ORDER_STATUSES.includes(o.orderStatus))
      .reduce((sum, o) => sum + (Number.isFinite(o.totalUsd) ? o.totalUsd : 0), 0) * 100
  ) / 100;

  return {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.orderStatus === 'En attente').length,
    deliveredOrders: orders.filter((o) => o.orderStatus === 'Livrée').length,
    estimatedRevenueUsd,
    physicalCount: products.length,
    lowStockCount: products.filter((p) => p.stock <= 5).length,
    digitalCount: digitalProducts.length,
    postCount: posts.length,
    reportedPostCount: posts.filter((p) => p.reports > 0).length,
    totalReports: posts.reduce((sum, p) => sum + Math.max(0, p.reports), 0),
    vendorCount: vendors.length,
    pendingVendorCount: vendors.filter((v) => v.status === 'Vérification prévue').length,
  };
}

export interface ProductDraftInput {
  name: string;
  category: ProductCategory;
  priceUsd: number;
  stock: number;
  vendorName: string;
  material: string;
  description: string;
  edition?: string;
  sizesRaw: string;
  colorsRaw: string;
}

export function validateProductDraft(
  draft: ProductDraftInput
): { valid: boolean; error?: string } {
  if (!draft.name.trim() || draft.name.trim().length < 2) {
    return { valid: false, error: 'Le nom du produit doit contenir au moins 2 caractères.' };
  }
  if (!Number.isFinite(draft.priceUsd) || draft.priceUsd <= 0) {
    return { valid: false, error: 'Le prix en USD doit être supérieur à 0.' };
  }
  if (!Number.isInteger(draft.stock) || draft.stock < 0) {
    return { valid: false, error: 'Le stock doit être un nombre entier positif ou nul.' };
  }
  if (!draft.vendorName.trim()) {
    return { valid: false, error: 'Veuillez indiquer la maison ou le vendeur.' };
  }
  if (!draft.description.trim() || draft.description.trim().length < 8) {
    return { valid: false, error: 'Veuillez saisir une description d’au moins 8 caractères.' };
  }
  return { valid: true };
}

export interface DigitalDraftInput {
  title: string;
  category: DigitalCategory;
  priceUsd: number;
  format: string;
  fileSize: string;
  license: string;
  description: string;
}

export function validateDigitalDraft(
  draft: DigitalDraftInput
): { valid: boolean; error?: string } {
  if (!draft.title.trim() || draft.title.trim().length < 2) {
    return { valid: false, error: 'Le titre numérique doit contenir au moins 2 caractères.' };
  }
  if (!Number.isFinite(draft.priceUsd) || draft.priceUsd <= 0) {
    return { valid: false, error: 'Le prix en USD doit être supérieur à 0.' };
  }
  if (!draft.format.trim()) {
    return { valid: false, error: 'Veuillez préciser le format du fichier.' };
  }
  if (!draft.description.trim() || draft.description.trim().length < 8) {
    return { valid: false, error: 'Veuillez saisir une description d’au moins 8 caractères.' };
  }
  return { valid: true };
}

export function parseCsvList(raw: string, fallback: string[]): string[] {
  const parsed = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : fallback;
}

export function slugifyId(prefix: string, label: string): string {
  const clean = label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${prefix}-${clean || 'item'}-${Date.now().toString(36).slice(-4)}`;
}
