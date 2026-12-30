export const SPIN_PRICE_USD = 5.99;
export const SPIN_TICKET_ITEM_ID = 'xenyx-spin-599';

export type GiftPrizeKind =
  | 'discount'
  | 'gift_card'
  | 'points'
  | 'free_shipping'
  | 'digital'
  | 'free_spin';

export interface GiftPrize {
  id: string;
  label: string;
  shortLabel: string;
  valueLabel: string;
  description: string;
  kind: GiftPrizeKind;
  weight: number;
  fill: string;
  textColor: string;
  accent: 'gold' | 'violet' | 'blue';
}

export const GIFT_PRIZES: GiftPrize[] = [
  {
    id: 'discount-10',
    label: 'Réduction -10 %',
    shortLabel: '-10 %',
    valueLabel: '-10 %',
    description: 'Valable sur votre prochaine commande boutique.',
    kind: 'discount',
    weight: 24,
    fill: '#130c2b',
    textColor: '#f1f5f9',
    accent: 'violet',
  },
  {
    id: 'gift-10',
    label: 'Bon d’achat $10',
    shortLabel: '$10',
    valueLabel: '$10.00',
    description: 'Crédit exclusif applicable sur le catalogue.',
    kind: 'gift_card',
    weight: 14,
    fill: '#1c1608',
    textColor: '#FFD700',
    accent: 'gold',
  },
  {
    id: 'points-150',
    label: '+150 points VIP',
    shortLabel: '150 pts',
    valueLabel: '150 pts',
    description: 'Points de fidélité crédités sur votre profil.',
    kind: 'points',
    weight: 22,
    fill: '#08172e',
    textColor: '#93c5fd',
    accent: 'blue',
  },
  {
    id: 'free-shipping',
    label: 'Livraison offerte',
    shortLabel: 'Livraison',
    valueLabel: 'Gratuite',
    description: 'Frais de livraison internationale offerts sur 1 commande.',
    kind: 'free_shipping',
    weight: 12,
    fill: '#0c1229',
    textColor: '#e2e8f0',
    accent: 'blue',
  },
  {
    id: 'discount-20',
    label: 'Réduction -20 %',
    shortLabel: '-20 %',
    valueLabel: '-20 %',
    description: 'Remise privilège sur une pièce signature.',
    kind: 'discount',
    weight: 8,
    fill: '#230d3d',
    textColor: '#e9d5ff',
    accent: 'violet',
  },
  {
    id: 'digital-gift',
    label: 'Création digitale',
    shortLabel: 'Digital',
    valueLabel: '1 article',
    description: 'Un article du Digital Store offert au choix.',
    kind: 'digital',
    weight: 10,
    fill: '#1a1426',
    textColor: '#FFD700',
    accent: 'gold',
  },
  {
    id: 'gift-25',
    label: 'Bon d’achat $25',
    shortLabel: '$25',
    valueLabel: '$25.00',
    description: 'Grand lot XENYX applicable sur tout le site.',
    kind: 'gift_card',
    weight: 3,
    fill: '#281d05',
    textColor: '#ffe45c',
    accent: 'gold',
  },
  {
    id: 'bonus-spin',
    label: '1 Spin Bonus',
    shortLabel: 'Bonus',
    valueLabel: '1 Spin',
    description: 'Une nouvelle tentative offerte sur la roue.',
    kind: 'free_spin',
    weight: 7,
    fill: '#0d1533',
    textColor: '#60a5fa',
    accent: 'blue',
  },
];

export function getTotalPrizeWeight(prizes: GiftPrize[] = GIFT_PRIZES): number {
  return prizes.reduce((sum, p) => sum + Math.max(0, p.weight), 0);
}

/**
 * Selects a prize index deterministically from a normalized value in [0, 1).
 */
export function pickWeightedPrizeIndex(
  normalizedUnit: number,
  prizes: GiftPrize[] = GIFT_PRIZES,
): number {
  if (prizes.length === 0) return 0;
  const total = getTotalPrizeWeight(prizes);
  if (total <= 0) return 0;
  const clamped = Math.min(Math.max(normalizedUnit, 0), 0.999999999);
  let cursor = clamped * total;
  for (let i = 0; i < prizes.length; i += 1) {
    cursor -= Math.max(0, prizes[i].weight);
    if (cursor < 0) return i;
  }
  return prizes.length - 1;
}

/**
 * Computes the absolute clockwise rotation (degrees) so the center of `prizeIndex`
 * lands directly beneath the stationary top pointer (12 o'clock / 0 deg).
 */
export function computeTargetRotationDeg(
  currentDeg: number,
  prizeIndex: number,
  segmentCount: number = GIFT_PRIZES.length,
  fullTurns = 6,
): number {
  const safeCount = Math.max(1, segmentCount);
  const segAngle = 360 / safeCount;
  const safeIndex = ((prizeIndex % safeCount) + safeCount) % safeCount;
  // Slice i occupies [i * segAngle, (i+1) * segAngle] clockwise from top.
  // Its center is at (i + 0.5) * segAngle; rotating clockwise by (360 - center) aligns it with 0 deg.
  const sliceCenter = (safeIndex + 0.5) * segAngle;
  const desiredMod = (360 - (sliceCenter % 360)) % 360;
  const currentMod = ((currentDeg % 360) + 360) % 360;
  const deltaToAlign = (desiredMod - currentMod + 360) % 360;
  const turns = Math.max(1, Math.floor(fullTurns));
  return currentDeg + turns * 360 + deltaToAlign;
}

/**
 * Returns which prize index is currently directly under the top pointer for any rotation angle.
 */
export function getPrizeIndexAtRotation(
  rotationDeg: number,
  segmentCount: number = GIFT_PRIZES.length,
): number {
  const safeCount = Math.max(1, segmentCount);
  const segAngle = 360 / safeCount;
  const norm = ((rotationDeg % 360) + 360) % 360;
  const pointerAngleOnWheel = (360 - norm) % 360;
  return Math.floor(pointerAngleOnWheel / segAngle) % safeCount;
}

export function getPrizeChancePercent(
  prize: GiftPrize,
  prizes: GiftPrize[] = GIFT_PRIZES,
): number {
  const total = getTotalPrizeWeight(prizes);
  if (total <= 0) return 0;
  return Math.round((prize.weight / total) * 1000) / 10;
}

export function formatRewardCode(randomHex: string): string {
  const clean = randomHex.replace(/[^a-fA-F0-9]/g, '').toUpperCase().slice(0, 8).padEnd(8, '0');
  return `XNYX-${clean.slice(0, 4)}-${clean.slice(4, 8)}`;
}
