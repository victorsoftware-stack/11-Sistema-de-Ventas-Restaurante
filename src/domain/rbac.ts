import type { UserRole } from '@/infrastructure/db/schema';

export type Permission =
  | 'pos:order:create'
  | 'pos:order:pay'
  | 'pos:order:cancel'
  | 'kitchen:view'
  | 'kitchen:update_status'
  | 'tables:view'
  | 'tables:manage'
  | 'menu:view'
  | 'menu:manage'
  | 'history:view'
  | 'reports:view'
  | 'users:manage'
  | 'audit:view';

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  ADMIN: [
    'pos:order:create',
    'pos:order:pay',
    'pos:order:cancel',
    'kitchen:view',
    'kitchen:update_status',
    'tables:view',
    'tables:manage',
    'menu:view',
    'menu:manage',
    'history:view',
    'reports:view',
    'users:manage',
    'audit:view',
  ],
  CASHIER: [
    'pos:order:create',
    'pos:order:pay',
    'pos:order:cancel',
    'kitchen:view',
    'kitchen:update_status',
    'tables:view',
    'tables:manage',
    'menu:view',
    'history:view',
    'reports:view',
  ],
  WAITER: [
    'pos:order:create',
    'kitchen:view',
    'kitchen:update_status',
    'tables:view',
    'tables:manage',
    'menu:view',
    'history:view',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getPermissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  CASHIER: 'Cajero',
  WAITER: 'Mesero',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: 'Control total: POS, caja, menú, usuarios, reportes y auditoría',
  CASHIER: 'Toma de pedidos, cobro en caja, cierre de mesas y reportes',
  WAITER: 'Toma de comandas en mesa, envío a cocina y estado de mesas',
};
