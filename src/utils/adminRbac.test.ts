import test from 'node:test';
import assert from 'node:assert/strict';
import { hasPermission, isValidHexColor, isValidSafeUrl } from './adminRbac';

test('SUPER_ADMIN has every permission including admins:manage and backups:export', () => {
  assert.equal(hasPermission('SUPER_ADMIN', 'admins:manage'), true);
  assert.equal(hasPermission('SUPER_ADMIN', 'backups:export'), true);
  assert.equal(hasPermission('SUPER_ADMIN', 'site:publish'), true);
  assert.equal(hasPermission('SUPER_ADMIN', 'settings:manage'), true);
});

test('Least-privilege roles are properly restricted', () => {
  assert.equal(hasPermission('PRODUCT_MANAGER', 'products:manage'), true);
  assert.equal(hasPermission('PRODUCT_MANAGER', 'admins:manage'), false);
  assert.equal(hasPermission('PRODUCT_MANAGER', 'orders:manage'), false);

  assert.equal(hasPermission('ORDER_MANAGER', 'orders:manage'), true);
  assert.equal(hasPermission('ORDER_MANAGER', 'products:manage'), false);

  assert.equal(hasPermission('MODERATOR', 'community:moderate'), true);
  assert.equal(hasPermission('MODERATOR', 'site:publish'), false);

  assert.equal(hasPermission('SUPPORT', 'orders:view'), true);
  assert.equal(hasPermission('SUPPORT', 'orders:manage'), false);
});

test('isValidSafeUrl blocks javascript: and data: schemes while permitting relative/https URLs', () => {
  assert.equal(isValidSafeUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isValidSafeUrl('/uploads/abc123.webp'), true);
  assert.equal(isValidSafeUrl('https://example.com/img.png'), true);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidSafeUrl('//evil.com/x.png'), false);
});

test('isValidHexColor validates CSS hex color codes', () => {
  assert.equal(isValidHexColor('#050510'), true);
  assert.equal(isValidHexColor('#A100FF'), true);
  assert.equal(isValidHexColor('#ffd700'), true);
  assert.equal(isValidHexColor('red; background:url(x)'), false);
});
