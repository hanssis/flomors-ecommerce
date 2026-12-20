import type { CollectionConfig, Field } from 'payload'
import { publicRead, tenantWrite } from '../access'
import { caption, image, link, tone } from '../fields'
import { revalidateAfterChange } from '../revalidate'

const block = (extra: Field[] = []): Field[] => [
  { type: 'row', fields: [{ name: 'kicker', label: 'Small heading', type: 'text' }, { name: 'title', type: 'text', required: true }] },
  ...extra,
  { type: 'row', fields: [{ name: 'cta', label: 'Button text', type: 'text' }, link()] },
  { type: 'row', fields: [tone, caption] },
]

/** Homepage sections, top to bottom. One per site. */
export const HomePage: CollectionConfig = {
  slug: 'home-page',
  labels: { singular: 'Homepage', plural: 'Homepage' },
  admin: { group: 'Content' },
  access: { read: publicRead, create: tenantWrite, update: tenantWrite, delete: tenantWrite },
  hooks: { afterChange: [revalidateAfterChange] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          description: 'Full-screen slides at the top. Desktop 2880×1620 (16:9), mobile 1170×2080 (9:16).',
          fields: [
            {
              name: 'hero',
              type: 'array',
              minRows: 1,
              labels: { singular: 'Slide', plural: 'Slides' },
              fields: block([{ type: 'row', fields: [image('image', 'Desktop photo'), image('imageMobile', 'Mobile photo')] }]),
            },
          ],
        },
        {
          label: 'Promo',
          description: 'Split banner below the first product rail. Photo 2880×1800 (16:10).',
          fields: [{ name: 'promo', type: 'group', fields: block([{ name: 'body', type: 'textarea' }, image()]) }],
        },
        {
          label: 'Tiles',
          description: 'Two side-by-side banners. Photo 1500×1200 (5:4).',
          fields: [{ name: 'tiles', type: 'array', maxRows: 4, fields: block([image()]) }],
        },
        {
          label: 'Story',
          description: 'Full-width brand story band. Desktop 2880×1260 (16:7), mobile 1080×1350 (4:5).',
          fields: [
            {
              name: 'story',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'body', type: 'textarea' },
                { type: 'row', fields: [{ name: 'cta', label: 'Button text', type: 'text' }, link()] },
                { type: 'row', fields: [image('image', 'Desktop photo'), image('imageMobile', 'Mobile photo')] },
                { type: 'row', fields: [tone, caption] },
              ],
            },
          ],
        },
        {
          label: 'Journal',
          description: 'Shown at the bottom of the homepage only while there are no Journal stories in Pages; once there are, the three newest stories appear automatically. Photo 1600×1200 (4:3).',
          fields: [
            {
              name: 'journal',
              type: 'array',
              maxRows: 6,
              fields: [
                { type: 'row', fields: [{ name: 'date', type: 'text', admin: { description: 'e.g. December 2026' } }, { name: 'title', type: 'text', required: true }] },
                { name: 'excerpt', type: 'textarea' },
                link(),
                image(),
                { type: 'row', fields: [tone, caption] },
              ],
            },
          ],
        },
      ],
    },
  ],
}
