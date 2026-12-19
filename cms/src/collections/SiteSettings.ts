import type { CollectionConfig } from 'payload'
import { publicRead, tenantWrite } from '../access'
import { image, link, tone } from '../fields'
import { revalidateAfterChange } from '../revalidate'

/** Brand identity and the chrome around every page. One per site. */
export const SiteSettings: CollectionConfig = {
  slug: 'site-settings',
  labels: { singular: 'Site settings', plural: 'Site settings' },
  admin: { group: 'Content', useAsTitle: 'wordmark' },
  access: { read: publicRead, create: tenantWrite, update: tenantWrite, delete: tenantWrite },
  hooks: { afterChange: [revalidateAfterChange] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Brand',
          fields: [
            { name: 'name', label: 'Brand name', type: 'text', required: true, admin: { description: 'Used in page titles, footer and emails.' } },
            { name: 'wordmark', type: 'text', required: true, admin: { description: 'Text logo, shown when no logo image is set.' } },
            image('logo', 'Logo image', 'Optional. SVG or transparent PNG, one colour works best.'),
            {
              name: 'logoRecolor',
              label: 'Recolour logo to match the header',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'On: the logo turns white over photos and dark on light backgrounds (one-colour logos). Off: keep the original colours.' },
            },
            { name: 'logoHeight', label: 'Logo height (px)', type: 'number', defaultValue: 22, min: 12, max: 64 },
            image('favicon', 'Browser tab icon', 'Square PNG, 512×512.'),
            { name: 'tagline', type: 'text' },
            { name: 'description', type: 'textarea', admin: { description: 'Search engines and link previews.' } },
            image('shareImage', 'Link preview image', '1200×630. Shown when the site is shared on WhatsApp, Instagram, etc.'),
          ],
        },
        {
          label: 'Header',
          fields: [
            { name: 'announcements', type: 'array', labels: { singular: 'Message', plural: 'Messages' }, admin: { description: 'Rotating messages in the top bar.' }, fields: [{ name: 'text', type: 'text', required: true }] },
            {
              name: 'nav',
              label: 'Menu',
              type: 'array',
              labels: { singular: 'Menu item', plural: 'Menu items' },
              fields: [
                { type: 'row', fields: [{ name: 'label', type: 'text', required: true }, link(), { name: 'tone', label: 'Style', type: 'select', options: [{ label: 'Normal', value: 'normal' }, { label: 'Sale (accent colour)', value: 'sale' }], defaultValue: 'normal' }] },
                {
                  name: 'groups',
                  label: 'Dropdown columns',
                  type: 'array',
                  fields: [
                    { name: 'title', type: 'text', required: true },
                    { name: 'links', type: 'array', fields: [{ type: 'row', fields: [{ name: 'label', type: 'text', required: true }, link()] }] },
                  ],
                },
              ],
            },
            {
              name: 'socials',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'icon', type: 'select', required: true, options: [{ label: 'Instagram', value: 'ig' }, { label: 'Pinterest', value: 'pin' }, { label: 'TikTok', value: 'tt' }] },
                    { name: 'label', type: 'text', required: true },
                    link('href', 'Profile URL'),
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Footer',
          fields: [
            {
              name: 'footer',
              label: 'Footer columns',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'links', type: 'array', fields: [{ type: 'row', fields: [{ name: 'label', type: 'text', required: true }, link()] }] },
              ],
            },
            { name: 'payments', label: 'Payment methods shown', type: 'array', fields: [{ name: 'name', type: 'text', required: true }] },
          ],
        },
        {
          label: 'Shop',
          fields: [
            { name: 'freeShippingFrom', label: 'Free shipping from (Rp)', type: 'number', defaultValue: 1000000, admin: { description: 'Used in the cart bar and on product pages.' } },
          ],
        },
        {
          label: 'Newsletter popup',
          fields: [
            {
              name: 'popup',
              type: 'group',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: true },
                { name: 'kicker', type: 'text' },
                { name: 'title', type: 'text' },
                { name: 'body', type: 'textarea' },
                image('image', 'Photo', 'Square, 1:1.'),
                tone,
              ],
            },
          ],
        },
      ],
    },
  ],
}
