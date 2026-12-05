export const PERMISSIONS = {
  ADMIN: ['txn:read', 'txn:export', 'txn:refund'],
  SUPPORT: ['txn:read'],
};

export const can = (role, permission) => PERMISSIONS[role]?.includes(permission) ?? false;