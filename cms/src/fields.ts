import type { Field } from 'payload'

/* Small building blocks shared by the content collections. */

export const link = (name = 'href', label = 'Link'): Field => ({
  name,
  label,
  type: 'text',
  admin: { description: 'A page on the store, e.g. /shop?col=etoile, or a full https:// address.' },
})

export const tone: Field = {
  name: 'tone',
  label: 'Background colour',
  type: 'text',
  defaultValue: '#B9AE9C',
  admin: { description: 'Hex colour shown while the photo loads, or instead of it. e.g. #7C6A55' },
  validate: (v: unknown) => (!v || /^#[0-9a-fA-F]{6}$/.test(String(v)) ? true : 'Use a hex colour like #7C6A55'),
}

export const image = (name = 'image', label = 'Photo', description?: string): Field => ({
  name,
  label,
  type: 'upload',
  relationTo: 'media',
  admin: { description },
})

export const caption: Field = {
  name: 'label',
  label: 'Placeholder caption',
  type: 'text',
  admin: { description: 'Shown on the colour block only while no photo is set.' },
}
