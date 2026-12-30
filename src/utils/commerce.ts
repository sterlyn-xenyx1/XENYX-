import type {
  CartItem,
  CurrencyCode,
  Product,
  ProductCategory,
  ShippingAddress,
  VipTierId,
} from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromUsd: number;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', name: 'Dollar US', rateFromUsd: 1, decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92, decimals: 2 },
  HTG: { code: 'HTG', symbol: 'G', name: 'Gourde haïtienne', rateFromUsd: 132.5, decimals: 0 },
  GBP: { code: 'GBP', symbol: '£', name: 'Livre sterling', rateFromUsd: 0.79, decimals: 2 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Dollar canadien', rateFromUsd: 1.38, decimals: 2 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Franc suisse', rateFromUsd: 0.88, decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Yen japonais', rateFromUsd: 152, decimals: 0 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Réal brésilien', rateFromUsd: 5.75, decimals: 2 },
};

export const VIP_DISCOUNT_RATES: Record<VipTierId, number> = {
  SILVER: 0.05,
  GOLD: 0.12,
  INFINITY: 0.2,
};

export const FREE_SHIPPING_THRESHOLD_USD = 250;
export const FLAT_INTERNATIONAL_SHIPPING_USD = 24;

export function convertUsdToCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, CurrencyConfig> = CURRENCIES
): number {
  const cfg = rates[currency] ?? rates.USD;
  const factor = Math.pow(10, cfg.decimals);
  return Math.round(amountUsd * cfg.rateFromUsd * factor) / factor;
}

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode,
  locale = 'fr-FR'
): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.USD;
  const value = convertUsdToCurrency(amountUsd, currency);
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(value);
  if (cfg.code === 'USD' || cfg.code === 'GBP' || cfg.code === 'CAD' || cfg.code === 'JPY' || cfg.code === 'BRL') {
    return `${cfg.symbol}${formatted}`;
  }
  return `${formatted} ${cfg.symbol}`;
}

export interface CartTotals {
  itemCount: number;
  subtotalUsd: number;
  discountUsd: number;
  shippingUsd: number;
  totalUsd: number;
  hasPhysical: boolean;
  rewardPointsEarned: number;
}

export function calculateCartTotals(
  items: CartItem[],
  vipTier: VipTierId
): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const subtotalUsd = Math.round(
    items.reduce((sum, item) => sum + item.priceUsd * Math.max(0, item.quantity), 0) * 100
  ) / 100;
  const discountRate = VIP_DISCOUNT_RATES[vipTier] ?? 0;
  const discountUsd = Math.round(subtotalUsd * discountRate * 100) / 100;
  const hasPhysical = items.some((item) => item.type === 'physical' && item.quantity > 0);
  const afterDiscount = subtotalUsd - discountUsd;
  const shippingUsd =
    !hasPhysical || afterDiscount <= 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD_USD
      ? 0
      : FLAT_INTERNATIONAL_SHIPPING_USD;
  const totalUsd = Math.round((Math.max(0, afterDiscount) + shippingUsd) * 100) / 100;
  const rewardPointsEarned = Math.floor(totalUsd);

  return {
    itemCount,
    subtotalUsd,
    discountUsd,
    shippingUsd,
    totalUsd,
    hasPhysical,
    rewardPointsEarned,
  };
}

export interface ProductFilterOptions {
  category: 'all' | ProductCategory;
  query: string;
  maxPriceUsd: number;
  size: string;
  color: string;
  sortBy: 'featured' | 'price-asc' | 'price-desc';
}

export function filterProducts(
  products: Product[],
  options: ProductFilterOptions
): Product[] {
  const q = options.query.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (options.category !== 'all' && p.category !== options.category) return false;
    if (p.priceUsd > options.maxPriceUsd) return false;
    if (options.size !== 'all' && !p.sizes.includes(options.size)) return false;
    if (options.color !== 'all' && !p.colors.includes(options.color)) return false;
    if (q) {
      const hay = `${p.name} ${p.description} ${p.material} ${p.vendorName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (options.sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => a.priceUsd - b.priceUsd);
  }
  if (options.sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => b.priceUsd - a.priceUsd);
  }
  return [...filtered].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
}

export function validateShippingAddress(
  address: Partial<ShippingAddress>
): { valid: boolean; error?: string } {
  if (!address.fullName?.trim() || address.fullName.trim().length < 2) {
    return { valid: false, error: 'Veuillez renseigner votre nom complet.' };
  }
  if (!address.phone?.trim() || address.phone.trim().length < 6) {
    return { valid: false, error: 'Veuillez indiquer un numéro de téléphone valide.' };
  }
  if (!address.street?.trim() || address.street.trim().length < 4) {
    return { valid: false, error: 'Veuillez indiquer votre adresse de livraison.' };
  }
  if (!address.city?.trim() || address.city.trim().length < 2) {
    return { valid: false, error: 'Veuillez préciser votre ville.' };
  }
  if (!address.country?.trim() || address.country.trim().length < 2) {
    return { valid: false, error: 'Veuillez préciser votre pays.' };
  }
  return { valid: true };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function generateOrderId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `XIP-${num}`;
}
