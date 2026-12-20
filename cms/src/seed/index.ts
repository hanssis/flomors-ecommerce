/**
 * Seed one site with the storefront's current content, so the CMS starts
 * filled in rather than empty. Safe to re-run: an existing site keeps what
 * was edited in the admin.
 *
 *   SEED_SITE=flomors STOREFRONT_URL=https://shop.hmdigital.us npm run seed
 *   (optional) SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=...  creates the first super admin
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import flomors from './flomors.json' with { type: 'json' }
import { footerHrefs, md, pages } from './pages'

type Link = { label: string; href: string }
type Seed = typeof flomors

const SEEDS: Record<string, Seed> = { flomors }

const siteKey = process.env.SEED_SITE || 'flomors'
const seed = SEEDS[siteKey]
if (!seed) throw new Error(`No seed for site "${siteKey}"`)

const payload = await getPayload({ config })

/* First super admin (only when none exists yet). */
const email = process.env.SEED_ADMIN_EMAIL
const password = process.env.SEED_ADMIN_PASSWORD
if (email && password) {
  const { totalDocs } = await payload.count({ collection: 'users' })
  if (!totalDocs) {
    await payload.create({ collection: 'users', data: { email, password, name: 'Admin', roles: ['super-admin'] } as never })
    payload.logger.info(`Created super admin ${email}`)
  }
}

/* Site (tenant). */
const found = await payload.find({ collection: 'sites', where: { key: { equals: siteKey } }, limit: 1 })
const site =
  found.docs[0] ??
  (await payload.create({
    collection: 'sites',
    data: { name: `${seed.name} (${siteKey})`, key: siteKey, storefrontUrl: process.env.STOREFRONT_URL || 'http://localhost:3001' },
  }))

const links = (ls: Link[] = []) => ls.map((l) => ({ label: l.label, href: l.href }))

/* Photos: downloaded from the URLs in the seed file and stored as media for this site.
   SEED_IMAGE_PROXY (tests only) rewrites https://images.unsplash.com to another host. */
const mediaCache = new Map<string, number | string>()
async function media(url: string | undefined, alt: string) {
  if (!url) return undefined
  if (mediaCache.has(url)) return mediaCache.get(url)
  const src = process.env.SEED_IMAGE_PROXY ? url.replace('https://images.unsplash.com', process.env.SEED_IMAGE_PROXY) : url
  const filename = `${new URL(url).pathname.split('/').pop() || 'image'}.jpg`
  const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  if (existing.docs[0]) {
    mediaCache.set(url, existing.docs[0].id)
    return existing.docs[0].id
  }
  try {
    const res = await fetch(src)
    if (!res.ok) throw new Error(String(res.status))
    const data = Buffer.from(await res.arrayBuffer())
    const id = new URL(url).pathname.split('/').pop() || 'image'
    const doc = await payload.create({
      collection: 'media',
      data: { alt, tenant: site.id } as never,
      file: { data, mimetype: res.headers.get('content-type') || 'image/jpeg', name: `${id}.jpg`, size: data.length },
    })
    mediaCache.set(url, doc.id)
    return doc.id
  } catch (e) {
    payload.logger.warn(`Photo skipped (${src}): ${(e as Error).message}`)
    return undefined
  }
}
type WithPhotos = { imageUrl?: string; imageMobileUrl?: string; alt?: string; [k: string]: unknown }
async function withPhotos<T extends WithPhotos>(block: T) {
  const { imageUrl, imageMobileUrl, alt = '', ...rest } = block
  const image = await media(imageUrl, alt)
  const imageMobile = imageMobileUrl && imageMobileUrl !== imageUrl ? await media(imageMobileUrl, alt) : image
  return { ...rest, ...(image ? { image } : {}), ...(imageMobileUrl && imageMobile ? { imageMobile } : {}) }
}

/* SEED_RESET=1 replaces this site's settings and homepage with the seed file. */
if (process.env.SEED_RESET === '1') {
  await payload.delete({ collection: 'site-settings', where: { tenant: { equals: site.id } } })
  await payload.delete({ collection: 'home-page', where: { tenant: { equals: site.id } } })
}

/* Site settings. */
const hasSettings = await payload.count({ collection: 'site-settings', where: { tenant: { equals: site.id } } })
if (!hasSettings.totalDocs) {
  await payload.create({
    collection: 'site-settings',
    data: {
      tenant: site.id,
      name: seed.name,
      wordmark: seed.wordmark,
      logoRecolor: true,
      logoHeight: 22,
      tagline: seed.tagline,
      description: seed.description,
      announcements: seed.announcements.map((text) => ({ text })),
      nav: seed.nav.map((n: { label: string; href: string; tone?: string; groups?: { title: string; links: Link[] }[] }) => ({
        label: n.label,
        href: n.href,
        tone: n.tone === 'sale' ? 'sale' : 'normal',
        groups: (n.groups ?? []).map((g) => ({ title: g.title, links: links(g.links) })),
      })),
      socials: seed.socials.map((s) => ({ icon: s.icon as 'ig' | 'pin' | 'tt', label: s.label, href: s.href })),
      footer: seed.footer.map((c) => ({ title: c.title, links: links(c.links) })),
      payments: seed.payments.map((name) => ({ name })),
      freeShippingFrom: seed.freeShippingFrom,
      popup: { enabled: true, ...(await withPhotos(seed.popup as WithPhotos)) },
    } as never,
  })
  payload.logger.info('Seeded site settings')
}

/* Homepage. */
const hasHome = await payload.count({ collection: 'home-page', where: { tenant: { equals: site.id } } })
if (!hasHome.totalDocs) {
  const h = seed.home as unknown as Record<string, WithPhotos[] | WithPhotos>
  const all = async (xs: WithPhotos[]) => { const out = []; for (const x of xs) out.push(await withPhotos(x)); return out }
  await payload.create({
    collection: 'home-page',
    data: {
      tenant: site.id,
      hero: await all(h.hero as WithPhotos[]),
      promo: await withPhotos(h.promo as WithPhotos),
      tiles: await all(h.tiles as WithPhotos[]),
      story: await all(h.story as WithPhotos[]),
      journal: await all(h.journal as WithPhotos[]),
    } as never,
  })
  payload.logger.info('Seeded homepage')
}

/* Pages and Journal stories: each one is created only if its address is free on this site. */
let createdPages = 0
for (const p of pages) {
  const exists = await payload.count({ collection: 'pages', where: { and: [{ slug: { equals: p.slug } }, { tenant: { equals: site.id } }] } })
  if (exists.totalDocs) continue
  const cover = await media(p.coverUrl, p.coverAlt || p.title)
  await payload.create({
    collection: 'pages',
    data: {
      tenant: site.id,
      title: p.title,
      slug: p.slug,
      kind: p.kind,
      intro: p.intro,
      date: p.date,
      ...(cover ? { cover } : {}),
      layout: p.layout.map((b) => (b.blockType === 'text' ? { ...b, body: md(b.body) } : b)),
    } as never,
  })
  createdPages++
}
if (createdPages) payload.logger.info(`Seeded ${createdPages} page(s)`)

/* Sites seeded before the pages existed: point footer links and the story button
   that still lead to the homepage ("/") at their pages. Edited links are left alone. */
const settings = (await payload.find({ collection: 'site-settings', where: { tenant: { equals: site.id } }, limit: 1, depth: 0 })).docs[0] as
  | { id: number | string; footer?: { links?: { label?: string; href?: string | null }[] }[] }
  | undefined
if (settings?.footer?.some((c) => c.links?.some((l) => (!l.href || l.href === '/') && l.label && footerHrefs[l.label]))) {
  await payload.update({
    collection: 'site-settings',
    id: settings.id,
    data: {
      footer: settings.footer.map((c) => ({
        ...c,
        links: (c.links ?? []).map((l) => ((!l.href || l.href === '/') && l.label && footerHrefs[l.label] ? { ...l, href: footerHrefs[l.label] } : l)),
      })),
    } as never,
  })
  payload.logger.info('Linked footer to pages')
}
const home = (await payload.find({ collection: 'home-page', where: { tenant: { equals: site.id } }, limit: 1, depth: 0 })).docs[0] as
  | { id: number | string; story?: { href?: string | null }[] }
  | undefined
if (home?.story?.some((s) => !s.href || s.href === '/')) {
  await payload.update({
    collection: 'home-page',
    id: home.id,
    data: { story: home.story.map((s) => (!s.href || s.href === '/' ? { ...s, href: '/pages/about' } : s)) } as never,
  })
  payload.logger.info('Linked story to About')
}

payload.logger.info(`Site "${siteKey}" ready (id ${site.id}).`)
process.exit(0)
