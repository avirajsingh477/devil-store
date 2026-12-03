import type { AdminScope, Role } from '@prisma/client'

export type AdminRole = 'MAIN_OWNER' | 'SECOND_OWNER' | 'CO_OWNER'

export const ADMIN_ROLES: AdminRole[] = ['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER']
export const OWNER_ROLES: AdminRole[] = ['MAIN_OWNER', 'SECOND_OWNER']
export const INVITABLE_ROLES: AdminRole[] = ['SECOND_OWNER', 'CO_OWNER']

export function isAdminRole(role: Role | string): role is AdminRole {
  return role === 'MAIN_OWNER' || role === 'SECOND_OWNER' || role === 'CO_OWNER'
}

export type PermissionDefinition = {
  id: string
  module: 'STORE'
  label: string
  description: string
}

export const STORE_PERMISSIONS: PermissionDefinition[] = [
  { id: 'store.dashboard', module: 'STORE', label: 'View dashboard', description: 'Store overview and fulfilment summary.' },
  { id: 'store.analytics', module: 'STORE', label: 'View analytics', description: 'Revenue, orders and product performance reports.' },
  { id: 'store.products', module: 'STORE', label: 'Manage products', description: 'Create, edit, publish and archive products and inventory.' },
  { id: 'store.categories', module: 'STORE', label: 'Manage categories', description: 'Create and organise catalogue categories.' },
  { id: 'store.orders', module: 'STORE', label: 'Manage orders', description: 'View orders, mark paid and fulfil deliveries.' },
  { id: 'store.customers', module: 'STORE', label: 'Manage customers', description: 'View customer records and suspend or reactivate accounts.' },
  { id: 'store.coupons', module: 'STORE', label: 'Manage coupons', description: 'Create and manage discount codes.' },
  { id: 'store.reviews', module: 'STORE', label: 'Manage reviews', description: 'Approve, reject and moderate product reviews.' },
  { id: 'store.support', module: 'STORE', label: 'Manage support', description: 'Read and reply to customer support tickets.' },
  { id: 'store.faqs', module: 'STORE', label: 'Manage FAQs', description: 'Manage the public FAQ content.' },
  { id: 'store.settings', module: 'STORE', label: 'Store configuration', description: 'Change store settings, branding and policies.' },
  { id: 'store.audit', module: 'STORE', label: 'View audit logs', description: 'Read the store administration audit trail.' },
]


export const ALL_PERMISSIONS = [...STORE_PERMISSIONS]

/** Permissions a Main Owner or Second Owner can grant to a Co-Owner. */
export const CO_OWNER_GRANTABLE = new Set([
  'store.dashboard',
  'store.analytics',
  'store.products',
  'store.categories',
  'store.orders',
  'store.customers',
  'store.coupons',
  'store.reviews',
  'store.support',
])

export type PermissionCarrier = {
  role: Role | string
  adminScope: AdminScope | string | null
  permissions: string[]
}

export function permissionsForAdmin(input: {
  role: Role | string
  adminScope: AdminScope | string | null
  stored: string[]
}): string[] {
  if (!isAdminRole(input.role)) return []
  if (input.role === 'MAIN_OWNER' || input.role === 'SECOND_OWNER') {
    return ALL_PERMISSIONS.map((permission) => permission.id)
  }

  const allowed = new Set(input.stored)
  const scope = input.adminScope
  return ALL_PERMISSIONS.map((permission) => permission.id).filter((id) => {
    if (!allowed.has(id)) return false
    if (scope === 'STORE') return id.startsWith('store.')
    return true
  })
}

export function canUseStore(input: PermissionCarrier): boolean {
  if (!isAdminRole(input.role)) return false
  if (input.adminScope === null || input.role === 'MAIN_OWNER' || input.role === 'SECOND_OWNER') return true
  return input.adminScope === 'STORE'
}


export function hasPermission(input: PermissionCarrier, permission: string): boolean {
  if (!isAdminRole(input.role)) return false
  if (input.role === 'MAIN_OWNER' || input.role === 'SECOND_OWNER') return true
  return input.permissions.includes(permission)
}

export function canManageAdministrators(input: PermissionCarrier): boolean {
  return input.role === 'MAIN_OWNER' || input.role === 'SECOND_OWNER'
}

/** Validate that the supplied ids exist and belong to the selected scope. */
export function normaliseCoOwnerPermissions(scope: AdminScope | string, requested: string[]): string[] {
  const unique = [...new Set(requested)]
  const invalid = unique.filter((id) => !CO_OWNER_GRANTABLE.has(id))
  if (invalid.length > 0) {
    throw new Error(`These permissions cannot be granted to a Co-Owner: ${invalid.join(', ')}`)
  }
  return unique.filter((id) => {
    if (scope === 'STORE') return id.startsWith('store.')
    return true
  })
}

