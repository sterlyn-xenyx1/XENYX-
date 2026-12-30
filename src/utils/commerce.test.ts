import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  convertUsdToCurrency,
  filterProducts,
  validateEmail,
  validateShippingAddress,
} from './commerce';
import type { CartItem, Product } from '../types';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Veste Monolith Obsidian',
    category: 'clothing',
    priceUsd: 420,
    image: '',
    gallery: [],
    description: 'Veste structurée en soie technique',
    sizes: ['S', 'M', 'L'],
    colors: ['Obsidienne', 'Or'],
    stock: 8,
    featured: true,
    vendorName: 'Atelier XENYX',
    material: 'Soie technique',
  },
  {
    id: 'p2',
    name: 'Sneaker Chronos',
    category: 'shoes',
    priceUsd: 180,
    image: '',
    gallery: [],
    description: 'Chaussure futuriste à bulle lumineuse',
    sizes: ['41', '42', '43'],
    colors: ['Bleu électrique'],
    stock: 12,
    featured: false,
    vendorName: 'XENYX Lab',
    material: 'Carbone',
  },
];

test('convertUsdToCurrency accurately converts USD to EUR and HTG', () => {
  assert.equal(convertUsdToCurrency(100, 'USD'), 100);
  assert.equal(convertUsdToCurrency(100, 'EUR'), 92);
  assert.equal(convertUsdToCurrency(100, 'HTG'), 13250);
});

test('calculateCartTotals applies VIP tier discounts and free shipping threshold', () => {
  const digitalOnly: CartItem[] = [
    {
      key: 'd1',
      itemId: 'd1',
      type: 'digital',
      name: 'Pack Wallpaper',
      priceUsd: 50,
      quantity: 1,
    },
  ];
  const digitalTotals = calculateCartTotals(digitalOnly, 'SILVER');
  assert.equal(digitalTotals.shippingUsd, 0);
  assert.equal(digitalTotals.discountUsd, 2.5);
  assert.equal(digitalTotals.totalUsd, 47.5);

  const physicalUnderThreshold: CartItem[] = [
    {
      key: 'p2-42',
      itemId: 'p2',
      type: 'physical',
      name: 'Sneaker Chronos',
      priceUsd: 180,
      quantity: 1,
    },
  ];
  const underTotals = calculateCartTotals(physicalUnderThreshold, 'GOLD');
  assert.equal(underTotals.discountUsd, 21.6);
  assert.equal(underTotals.shippingUsd, 24);
  assert.equal(underTotals.totalUsd, 182.4);

  const physicalOverThreshold: CartItem[] = [
    {
      key: 'p1-M',
      itemId: 'p1',
      type: 'physical',
      name: 'Veste Monolith',
      priceUsd: 420,
      quantity: 1,
    },
  ];
  const overTotals = calculateCartTotals(physicalOverThreshold, 'INFINITY');
  assert.equal(overTotals.discountUsd, 84);
  assert.equal(overTotals.shippingUsd, 0);
  assert.equal(overTotals.totalUsd, 336);
});

test('filterProducts filters by category, price, size, color, and search query', () => {
  assert.equal(
    filterProducts(SAMPLE_PRODUCTS, {
      category: 'shoes',
      query: '',
      maxPriceUsd: 500,
      size: 'all',
      color: 'all',
      sortBy: 'featured',
    }).length,
    1
  );

  assert.equal(
    filterProducts(SAMPLE_PRODUCTS, {
      category: 'all',
      query: 'monolith',
      maxPriceUsd: 500,
      size: 'M',
      color: 'Or',
      sortBy: 'price-desc',
    })[0]?.id,
    'p1'
  );

  assert.equal(
    filterProducts(SAMPLE_PRODUCTS, {
      category: 'all',
      query: '',
      maxPriceUsd: 150,
      size: 'all',
      color: 'all',
      sortBy: 'price-asc',
    }).length,
    0
  );
});

test('validateShippingAddress and validateEmail enforce required inputs', () => {
  assert.equal(validateEmail('client@xenyx.test'), true);
  assert.equal(validateEmail('invalide'), false);

  assert.equal(
    validateShippingAddress({ fullName: 'A', phone: '', street: '', city: '', country: '' }).valid,
    false
  );
  assert.equal(
    validateShippingAddress({
      fullName: 'Jean Baptiste',
      phone: '+509 0000 0000',
      street: '14 Avenue Pétion-Ville',
      city: 'Port-au-Prince',
      country: 'Haïti',
      postalCode: 'HT6110',
    }).valid,
    true
  );
});
