import path from 'path'
import type { CollectionConfig } from 'payload'
import { publicRead, tenantWrite } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../revalidate'
import { hasSharp } from '../sharp'

/** Photos and logos. Files live in MEDIA_DIR (outside the build folder on the server). */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  access: { read: publicRead, create: tenantWrite, update: tenantWrite, delete: tenantWrite },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [{ name: 'alt', label: 'Description (for screen readers and SEO)', type: 'text', required: true }],
  upload: {
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/*'],
    // Resizing needs sharp (see src/sharp.ts). Without it photos are kept as uploaded.
    ...(hasSharp
      ? {
          // Keep originals reasonable: nothing on the site is shown wider than 2880px.
          // Originals keep their format (an SVG logo stays a crisp SVG); the sizes below are WebP.
          resizeOptions: { width: 2880, height: 2880, fit: 'inside' as const, withoutEnlargement: true },
          imageSizes: [
            { name: 'card', width: 1200, formatOptions: { format: 'webp' as const, options: { quality: 80 } } },
            { name: 'thumb', width: 480, formatOptions: { format: 'webp' as const, options: { quality: 78 } } },
          ],
          adminThumbnail: 'thumb',
          focalPoint: true,
          crop: true,
        }
      : { focalPoint: false, crop: false }),
  },
}
