export type AdminRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'PRODUCT_MANAGER'
  | 'ORDER_MANAGER'
  | 'MODERATOR'
  | 'SUPPORT';

export type AdminPermission =
  | 'overview:view'
  | 'site:edit'
  | 'site:publish'
  | 'products:manage'
  | 'digital:manage'
  | 'orders:view'
  | 'orders:manage'
  | 'users:view'
  | 'users:manage'
  | 'admins:manage'
  | 'premium:manage'
  | 'community:moderate'
  | 'audit:view'
  | 'settings:manage'
  | 'backups:export'
  | 'maintenance:toggle';

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super administrateur',
  ADMIN: 'Administrateur',
  PRODUCT_MANAGER: 'Gestionnaire de produits',
  ORDER_MANAGER: 'Gestionnaire des commandes',
  MODERATOR: 'Modérateur',
  SUPPORT: 'Support client',
};

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: [
    'overview:view',
    'site:edit',
    'site:publish',
    'products:manage',
    'digital:manage',
    'orders:view',
    'orders:manage',
    'users:view',
    'users:manage',
    'admins:manage',
    'premium:manage',
    'community:moderate',
    'audit:view',
    'settings:manage',
    'backups:export',
    'maintenance:toggle',
  ],
  ADMIN: [
    'overview:view',
    'site:edit',
    'site:publish',
    'products:manage',
    'digital:manage',
    'orders:view',
    'orders:manage',
    'users:view',
    'users:manage',
    'premium:manage',
    'community:moderate',
    'audit:view',
    'maintenance:toggle',
  ],
  PRODUCT_MANAGER: [
    'overview:view',
    'products:manage',
    'digital:manage',
  ],
  ORDER_MANAGER: [
    'overview:view',
    'orders:view',
    'orders:manage',
    'users:view',
  ],
  MODERATOR: [
    'overview:view',
    'community:moderate',
  ],
  SUPPORT: [
    'overview:view',
    'orders:view',
    'users:view',
  ],
};

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  const list = ROLE_PERMISSIONS[role];
  return Array.isArray(list) && list.includes(permission);
}

export function isValidSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidHexColor(color: string): boolean {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(color.trim());
}
