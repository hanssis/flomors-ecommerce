import type { CollectionConfig } from 'payload'
import { isSuperAdmin } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Settings' },
  auth: true,
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => isSuperAdmin(user as never),
    update: ({ req: { user }, id }) => isSuperAdmin(user as never) || user?.id === id,
    delete: ({ req: { user } }) => isSuperAdmin(user as never),
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['editor'],
      options: [
        { label: 'Super admin (all sites)', value: 'super-admin' },
        { label: 'Editor (assigned sites only)', value: 'editor' },
      ],
      access: { update: ({ req: { user } }) => isSuperAdmin(user as never) },
      saveToJWT: true,
    },
  ],
}
