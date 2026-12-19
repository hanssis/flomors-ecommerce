import type { CollectionConfig } from 'payload'
import { ownSites, superAdminOnly } from '../access'

/** One document per storefront (brand). The multi-tenant plugin scopes everything else to a site. */
export const Sites: CollectionConfig = {
  slug: 'sites',
  labels: { singular: 'Site', plural: 'Sites' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'key', 'storefrontUrl'], group: 'Settings' },
  access: { read: () => true, create: superAdminOnly, update: ownSites, delete: superAdminOnly },
  fields: [
    { name: 'name', type: 'text', required: true, admin: { description: 'Shown in this admin only.' } },
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Matches the storefront BRAND setting (e.g. flomors). Do not change once live.' },
    },
    {
      name: 'storefrontUrl',
      label: 'Storefront URL',
      type: 'text',
      admin: { description: 'e.g. https://shop.hmdigital.us — refreshed automatically when content is saved.' },
    },
  ],
}
