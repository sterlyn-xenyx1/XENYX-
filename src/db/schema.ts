import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  CartItem,
  CommunityComment,
  NotificationItem,
  ShippingAddress,
  SiteContentConfig,
} from '../types.ts';
import type { AdminRole } from '../utils/adminRbac.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const admins = pgTable('admins', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').$type<AdminRole>().notNull(),
  active: boolean('active').notNull().default(true),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
  lastLoginAt: text('last_login_at'),
});

export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  firebaseUid: text('firebase_uid').unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  country: text('country').notNull().default('Haïti'),
  vipTier: text('vip_tier').$type<'SILVER' | 'GOLD' | 'INFINITY'>().notNull().default('SILVER'),
  rewardPoints: integer('reward_points').notNull().default(0),
  active: boolean('active').notNull().default(true),
  passwordHash: text('password_hash').notNull(),
  memberSince: text('member_since').notNull(),
  notifications: jsonb('notifications').$type<NotificationItem[]>().notNull().default([]),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category')
    .$type<'clothing' | 'shoes' | 'accessories' | 'premium' | 'digital'>()
    .notNull(),
  priceUsd: doublePrecision('price_usd').notNull(),
  image: text('image').notNull(),
  gallery: jsonb('gallery').$type<string[]>().notNull().default([]),
  description: text('description').notNull().default(''),
  sizes: jsonb('sizes').$type<string[]>().notNull().default(['Unique']),
  colors: jsonb('colors').$type<string[]>().notNull().default(['Obsidienne']),
  stock: integer('stock').notNull().default(0),
  featured: boolean('featured').notNull().default(false),
  published: boolean('published').notNull().default(true),
  edition: text('edition'),
  vendorName: text('vendor_name').notNull().default('Maison XENYX Haïti'),
  material: text('material').notNull().default('Matière signature'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const digitalProducts = pgTable('digital_products', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category')
    .$type<'ebooks' | 'guides' | 'templates' | 'wallpapers' | 'designs'>()
    .notNull(),
  priceUsd: doublePrecision('price_usd').notNull(),
  format: text('format').notNull().default('PDF'),
  fileSize: text('file_size').notNull().default('—'),
  license: text('license').notNull().default('Usage personnel'),
  description: text('description').notNull().default(''),
  accent: text('accent').$type<'violet' | 'blue' | 'gold'>().notNull().default('violet'),
  coverImage: text('cover_image'),
  fileId: text('file_id'),
  fileName: text('file_name'),
  published: boolean('published').notNull().default(true),
  highlights: jsonb('highlights').$type<string[]>().notNull().default([]),
  featured: boolean('featured').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const digitalFiles = pgTable('digital_files', {
  id: text('id').primaryKey(),
  originalName: text('original_name').notNull(),
  storedName: text('stored_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  uploadedAt: text('uploaded_at').notNull(),
});

export const vendors = pgTable('vendors', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  specialty: text('specialty').notNull(),
  origin: text('origin').notNull(),
  status: text('status').$type<'Approuvé' | 'Vérification prévue'>().notNull(),
  productCount: integer('product_count').notNull().default(0),
  commissionModel: text('commission_model').notNull(),
});

export const vipTiers = pgTable('vip_tiers', {
  id: text('id').$type<'SILVER' | 'GOLD' | 'INFINITY'>().primaryKey(),
  name: text('name').notNull(),
  discountPercent: doublePrecision('discount_percent').notNull(),
  monthlyFeeUsd: doublePrecision('monthly_fee_usd').notNull(),
  accent: text('accent').$type<'blue' | 'gold' | 'violet'>().notNull(),
  tagline: text('tagline').notNull(),
  perks: jsonb('perks').$type<string[]>().notNull().default([]),
  exclusiveNote: text('exclusive_note'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  createdAt: text('created_at').notNull(),
  items: jsonb('items').$type<CartItem[]>().notNull().default([]),
  subtotalUsd: doublePrecision('subtotal_usd').notNull(),
  discountUsd: doublePrecision('discount_usd').notNull(),
  shippingUsd: doublePrecision('shipping_usd').notNull(),
  totalUsd: doublePrecision('total_usd').notNull(),
  currency: text('currency').notNull().default('USD'),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull(),
  orderStatus: text('order_status').notNull(),
  customerId: text('customer_id'),
  customerName: text('customer_name'),
  address: jsonb('address').$type<ShippingAddress | null>(),
  email: text('email').notNull(),
  notes: text('notes'),
});

export const posts = pgTable('posts', {
  id: text('id').primaryKey(),
  author: text('author').notNull(),
  tier: text('tier').$type<'SILVER' | 'GOLD' | 'INFINITY'>().notNull().default('SILVER'),
  topic: text('topic').$type<'Style' | 'Idées' | 'Expériences' | 'Nouveautés'>().notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  createdAt: text('created_at').notNull(),
  likes: integer('likes').notNull().default(0),
  reports: integer('reports').notNull().default(0),
  comments: jsonb('comments').$type<CommunityComment[]>().notNull().default([]),
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  at: text('at').notNull(),
  actorId: text('actor_id').notNull(),
  actorName: text('actor_name').notNull(),
  actorRole: text('actor_role').$type<AdminRole>().notNull(),
  action: text('action').notNull(),
  target: text('target').notNull(),
  details: text('details').notNull(),
});

export const siteState = pgTable('site_state', {
  key: text('key').primaryKey(),
  config: jsonb('config').$type<SiteContentConfig>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const appSessions = pgTable('app_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  kind: text('kind').$type<'admin' | 'customer'>().notNull(),
  subjectId: text('subject_id').notNull(),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
});

export const giftSpins = pgTable('gift_spins', {
  id: text('id').primaryKey(),
  ownerKey: text('owner_key').notNull(),
  customerId: text('customer_id'),
  email: text('email'),
  priceUsd: doublePrecision('price_usd').notNull(),
  prizeId: text('prize_id').notNull(),
  prizeLabel: text('prize_label').notNull(),
  prizeKind: text('prize_kind').notNull(),
  prizeValue: text('prize_value').notNull(),
  rewardCode: text('reward_code').notNull().unique(),
  paymentStatus: text('payment_status')
    .$type<'pending_provider' | 'confirmed'>()
    .notNull()
    .default('pending_provider'),
  redeemed: boolean('redeemed').notNull().default(false),
  createdAt: text('created_at').notNull(),
});

