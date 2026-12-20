import type { Block, CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { publicRead, tenantWrite } from '../access'
import { image, link } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../revalidate'

/* Building blocks an editor stacks to make a page. */
const Text: Block = {
  slug: 'text',
  labels: { singular: 'Text', plural: 'Text' },
  fields: [{ name: 'body', type: 'richText', required: true }],
}

const Faq: Block = {
  slug: 'faq',
  labels: { singular: 'Questions', plural: 'Questions' },
  fields: [
    { name: 'title', type: 'text', admin: { description: 'Optional group heading, e.g. Orders & Payment' } },
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Question', plural: 'Questions' },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
  ],
}

const Table: Block = {
  slug: 'table',
  labels: { singular: 'Table', plural: 'Tables' },
  fields: [
    { name: 'title', type: 'text' },
    {
      name: 'rows',
      type: 'textarea',
      required: true,
      admin: {
        rows: 8,
        description: 'One row per line, cells separated by | . The first line is the header. e.g.  Size | Bust | Waist',
      },
    },
    { name: 'note', type: 'text', admin: { description: 'Small print under the table, e.g. Measurements in cm.' } },
  ],
}

const Contact: Block = {
  slug: 'contact',
  labels: { singular: 'Contact details', plural: 'Contact details' },
  fields: [
    {
      name: 'items',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Line', plural: 'Lines' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, admin: { description: 'e.g. WhatsApp' } },
            { name: 'value', type: 'text', required: true, admin: { description: 'e.g. +62 812 0000 0000' } },
          ],
        },
        link('href', 'Link (optional)'),
      ],
    },
  ],
}

/* Slugs are unique within a site, not across sites. */
const uniqueSlugPerSite: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  const slug = data?.slug ?? originalDoc?.slug
  const tenant = data?.tenant ?? originalDoc?.tenant
  if (!slug || !tenant) return data
  const tenantId = typeof tenant === 'object' ? (tenant as { id: unknown }).id : tenant
  const { docs } = await req.payload.find({
    collection: 'pages',
    where: { and: [{ slug: { equals: slug } }, { tenant: { equals: tenantId } }] },
    limit: 1,
    depth: 0,
    req,
  })
  if (docs[0] && docs[0].id !== originalDoc?.id) throw new Error(`Another page on this site already uses the address "${slug}".`)
  return data
}

/** Content pages (About, FAQ, policies…) and Journal stories, per site. */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'slug', 'updatedAt'],
    description: 'Pages appear at /pages/<address>; Journal stories at /journal/<address>.',
  },
  access: { read: publicRead, create: tenantWrite, update: tenantWrite, delete: tenantWrite },
  hooks: { beforeValidate: [uniqueSlugPerSite], afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  defaultSort: '-date',
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'slug',
          label: 'Address',
          type: 'text',
          required: true,
          index: true,
          validate: (v: unknown) =>
            typeof v === 'string' && /^[a-z0-9-]+$/.test(v) ? true : 'Lowercase letters, numbers and dashes only, e.g. shipping-policy',
          admin: { description: 'Part of the link, e.g. shipping → /pages/shipping' },
        },
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          required: true,
          defaultValue: 'page',
          options: [
            { label: 'Page', value: 'page' },
            { label: 'Journal story', value: 'journal' },
          ],
        },
      ],
    },
    {
      name: 'intro',
      type: 'textarea',
      admin: { description: 'One or two sentences under the title. Also used as the Journal card text and for search engines.' },
    },
    {
      type: 'row',
      fields: [
        image('cover', 'Cover photo', 'Journal: 1500×1125 (4:3). Pages: optional wide photo 2880×1260.'),
        {
          name: 'date',
          type: 'date',
          admin: { description: 'Journal stories are listed newest first.', date: { pickerAppearance: 'dayOnly' } },
        },
      ],
    },
    {
      name: 'layout',
      label: 'Content',
      type: 'blocks',
      blocks: [Text, Faq, Table, Contact],
      admin: { initCollapsed: false },
    },
  ],
}
