import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, PayloadRequest } from 'payload'

/**
 * Tell the site's storefront to refresh its cached content after an edit.
 * The storefront URL comes from the site document; the shared secret from
 * STOREFRONT_REVALIDATE_SECRET (same value as the storefront's REVALIDATE_SECRET).
 */
async function ping(req: PayloadRequest, tenant: unknown) {
  const secret = process.env.STOREFRONT_REVALIDATE_SECRET
  if (!secret || !tenant) return
  const id = typeof tenant === 'object' ? (tenant as { id: number | string }).id : tenant
  try {
    const site = await req.payload.findByID({ collection: 'sites', id: id as number, depth: 0, req })
    const url = (site as { storefrontUrl?: string }).storefrontUrl
    if (!url) return
    const res = await fetch(`${url.replace(/\/$/, '')}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tag: 'content' }),
    })
    if (!res.ok) req.payload.logger.warn(`Storefront revalidate ${url} -> ${res.status}`)
  } catch (e) {
    req.payload.logger.warn(`Storefront revalidate failed: ${(e as Error).message}`)
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await ping(req, (doc as { tenant?: unknown }).tenant)
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await ping(req, (doc as { tenant?: unknown }).tenant)
  return doc
}
