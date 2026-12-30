import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdminMetrics,
  ORDER_STATUSES,
  parseCsvList,
  slugifyId,
  validateDigitalDraft,
  validateProductDraft,
} from './admin';

test('ORDER_STATUSES contains the 6 required official statuses', () => {
  assert.deepEqual(ORDER_STATUSES, [
    'En attente',
    'Confirmée',
    'En préparation',
    'Expédiée',
    'Livrée',
    'Annulée',
  ]);
});

test('computeAdminMetrics counts revenue only from confirmed/fulfilled orders', () => {
  const metrics = computeAdminMetrics({
    orders: [
      {
        id: 'XIP-1',
        createdAt: '2026-12-18T10:00:00Z',
        items: [],
        subtotalUsd: 100,
        discountUsd: 0,
        shippingUsd: 24,
        totalUsd: 124,
        currency: 'USD',
        paymentMethod: 'cod',
        paymentStatus: 'cod_pending_confirmation',
        orderStatus: 'En attente',
        email: 'a@test.com',
      },
      {
        id: 'XIP-2',
        createdAt: '2026-12-18T12:00:00Z',
        items: [],
        subtotalUsd: 300,
        discountUsd: 0,
        shippingUsd: 0,
        totalUsd: 300.5,
        currency: 'USD',
        paymentMethod: 'card',
        paymentStatus: 'confirmed',
        orderStatus: 'Livrée',
        email: 'b@test.com',
      },
      {
        id: 'XIP-3',
        createdAt: '2026-12-18T13:00:00Z',
        items: [],
        subtotalUsd: 500,
        discountUsd: 0,
        shippingUsd: 0,
        totalUsd: 500,
        currency: 'USD',
        paymentMethod: 'card',
        paymentStatus: 'pending_provider',
        orderStatus: 'Annulée',
        email: 'c@test.com',
      },
    ],
    products: [
      {
        id: 'p1',
        name: 'Veste',
        category: 'clothing',
        priceUsd: 400,
        image: '',
        gallery: [],
        description: 'Desc',
        sizes: ['M'],
        colors: ['Noir'],
        stock: 3,
        vendorName: 'Maison',
        material: 'Soie',
      },
      {
        id: 'p2',
        name: 'Sneaker',
        category: 'shoes',
        priceUsd: 300,
        image: '',
        gallery: [],
        description: 'Desc',
        sizes: ['42'],
        colors: ['Noir'],
        stock: 12,
        vendorName: 'Lab',
        material: 'Carbone',
      },
    ],
    digitalProducts: [
      {
        id: 'd1',
        title: 'Guide',
        category: 'guides',
        priceUsd: 19,
        format: 'PDF',
        fileSize: '12 Mo',
        license: 'Perso',
        description: 'Desc',
        accent: 'blue',
        highlights: [],
      },
    ],
    posts: [
      {
        id: 'post1',
        author: 'A',
        tier: 'GOLD',
        topic: 'Idées',
        title: 'T',
        body: 'B',
        createdAt: '2026-12-18T00:00:00Z',
        likes: 2,
        reports: 3,
        comments: [],
      },
    ],
    vendors: [
      {
        id: 'v1',
        name: 'Maison',
        specialty: 'Couture',
        origin: 'HT',
        status: 'Approuvé',
        productCount: 1,
        commissionModel: 'Interne',
      },
    ],
  });

  assert.equal(metrics.totalOrders, 3);
  assert.equal(metrics.pendingOrders, 1);
  assert.equal(metrics.deliveredOrders, 1);
  assert.equal(metrics.estimatedRevenueUsd, 300.5);
  assert.equal(metrics.physicalCount, 2);
  assert.equal(metrics.lowStockCount, 1);
  assert.equal(metrics.digitalCount, 1);
  assert.equal(metrics.postCount, 1);
  assert.equal(metrics.reportedPostCount, 1);
  assert.equal(metrics.totalReports, 3);
});

test('validateProductDraft enforces fields and supports premium/digital categories', () => {
  assert.equal(
    validateProductDraft({
      name: 'Edition Or',
      category: 'premium',
      priceUsd: 1200,
      stock: 2,
      vendorName: 'Maison XENYX',
      material: 'Titane & or',
      description: 'Pièce prestige en édition numérotée.',
      sizesRaw: 'Unique',
      colorsRaw: 'Or',
    }).valid,
    true
  );
  assert.equal(
    validateProductDraft({
      name: 'A',
      category: 'clothing',
      priceUsd: 100,
      stock: 5,
      vendorName: 'XENYX',
      material: 'Soie',
      description: 'Description valide',
      sizesRaw: 'S, M',
      colorsRaw: 'Noir',
    }).valid,
    false
  );
});

test('validateDigitalDraft enforces title, price, format and description', () => {
  assert.equal(
    validateDigitalDraft({
      title: 'Pack 8K',
      category: 'wallpapers',
      priceUsd: -5,
      format: 'PNG',
      fileSize: '50 Mo',
      license: 'Perso',
      description: 'Pack complet de fonds 8K.',
    }).valid,
    false
  );
  assert.equal(
    validateDigitalDraft({
      title: 'Pack 8K',
      category: 'wallpapers',
      priceUsd: 15,
      format: 'PNG 8K',
      fileSize: '50 Mo',
      license: 'Perso',
      description: 'Pack complet de fonds 8K.',
    }).valid,
    true
  );
});

test('parseCsvList trims values and slugifyId normalizes IDs', () => {
  assert.deepEqual(parseCsvList(' XS, S , , M ', ['Unique']), ['XS', 'S', 'M']);
  assert.match(slugifyId('xenyx', 'Montre Éclipse Prime!'), /^xenyx-montre-eclipse-prime-[a-z0-9]{4}$/);
});
