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
      // The storefront finds its content by this key, so it is fixed after the site is created.
      access: { update: () => false },
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9-]+$/.test(value)
          ? true
          : 'Use lowercase letters, numbers and dashes only (e.g. flomors).',
      admin: {
        description:
          'Technical ID the storefront uses to find this site (e.g. flomors). Fixed after creation — to rename the shop, change Name or the brand name in Site settings.',
      },
    },
    {
      name: 'storefrontUrl',
      label: 'Storefront URL',
      type: 'text',
      admin: { description: 'e.g. https://shop.hmdigital.us — refreshed automatically when content is saved.' },
    },
  ],
}
