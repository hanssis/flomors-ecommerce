import type { Access, Where } from 'payload'
import { getTenantAccess, getUserTenantIDs } from '@payloadcms/plugin-multi-tenant/utilities'

type U = { roles?: string[] | null; tenants?: { tenant: unknown }[] | null } | null | undefined

export const isSuperAdmin = (user: U) => Boolean(user?.roles?.includes('super-admin'))

/** Anyone may read: storefronts fetch content without logging in. */
export const publicRead: Access = () => true

/** Writers: super-admins everywhere, editors only inside their own sites. */
export const tenantWrite: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user as U)) return true
  return getTenantAccess({ fieldName: 'tenant', user: user as never }) as Where
}

export const superAdminOnly: Access = ({ req: { user } }) => isSuperAdmin(user as U)

/** Sites a user may see in the admin (the tenant list itself). */
export const ownSites: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user as U)) return true
  return { id: { in: getUserTenantIDs(user as never) } }
}
