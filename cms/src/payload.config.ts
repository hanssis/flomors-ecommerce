import { postgresAdapter } from '@payloadcms/db-postgres'
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { sharp } from './sharp'

import { isSuperAdmin } from './access'
import { HomePage } from './collections/HomePage'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Sites } from './collections/Sites'
import { SiteSettings } from './collections/SiteSettings'
import { Users } from './collections/Users'
import type { Config } from './payload-types'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3100',
  cors: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · Content' },
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Sites, SiteSettings, HomePage, Pages, Media, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Schema changes ship as migrations in production (npm run payload migrate).
    push: process.env.NODE_ENV !== 'production',
  }),
  sharp,
  plugins: [
    multiTenantPlugin<Config>({
      tenantsSlug: 'sites',
      tenantSelectorLabel: 'Site',
      collections: {
        'site-settings': { isGlobal: true, useTenantAccess: false },
        'home-page': { isGlobal: true, useTenantAccess: false },
        pages: { useTenantAccess: false },
        media: { useTenantAccess: false },
      },
      userHasAccessToAllTenants: (user) => isSuperAdmin(user as never),
    }),
  ],
})
