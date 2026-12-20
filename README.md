# Multi-brand commerce

One codebase, one storefront per brand, one Medusa backend for all brands.

```
storefront/            Next.js 16 storefront (all brands)
  brands/<brand>/      brand config, homepage content, seed catalogue, tokens.css (DLS)
  brands/index.ts      brand registry (picked by NEXT_PUBLIC_BRAND)
  styles/site.css      shared components, reads tokens only
  lib/commerce/        data adapters: seed (no backend) | Medusa (MEDUSA_BACKEND_URL set)
  app/api/revalidate   called by the backend when the catalogue changes
  lib/gallery.js       product gallery + zoom viewer
cms/                   Payload 3 CMS — site content per brand (logo, menu, homepage, popup)
  src/collections/     Sites (one per storefront), Site settings, Homepage, Media, Users
  src/seed/            starting content per site (copy + photo URLs)
backend/               Medusa v2.24 — commerce engine + Admin dashboard
  src/brands/          per-brand catalogue seed (sales channel, products, swatches)
  src/lib/seed-brand.ts  creates a brand: sales channel, publishable key, warehouse, products
  src/subscribers/     storefront-revalidate: refreshes storefronts on Admin edits
```

## Run locally

Needs Node 22.23+, Postgres 15+, Redis.

```bash
# backend — http://localhost:9000/app (Admin)
cd backend
cp .env.template .env            # fill DATABASE_URL and the secrets
npm install
npx medusa db:create --db flomors_medusa
npx medusa db:migrate            # first run also seeds Flomors (IDR, Indonesia, 12 products)
npx medusa user -e you@example.com -p <password>
npm run dev

# storefront — http://localhost:3001
cd storefront
npm install
# .env.local: MEDUSA_BACKEND_URL=http://localhost:9000, NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...,
#             REVALIDATE_SECRET=<same as backend STOREFRONT_REVALIDATE_SECRET>
npm run dev
```

The publishable key is in Admin → Settings → Publishable API Keys ("Flomors Storefront").
Leave `MEDUSA_BACKEND_URL` empty to run the storefront on its seed catalogue.

## Editing the catalogue in the Admin

| Storefront                    | Medusa Admin |
| ----------------------------- | ------------ |
| Name, description, material   | Product → General |
| Category / collection         | Product → Organize |
| Colours and sizes             | Product → Options (global **Color** and **Size** options) |
| Swatch colour + colour filter | Products → Options → Color → metadata `swatches` `{ "Black": { "hex": "#232323", "family": "Black" } }` |
| Photos per colour             | Product → Media, then assign images to that colour's variants (variant → Media) |
| Price / sale price            | Variant price / Price Lists (sale shows as a struck-through compare-at) |
| Stock, sold-out sizes         | Inventory |
| Badge, New, Best seller, details, size chart, care | Product → Metadata: `badge`, `is_new`, `best`, `details` [list], `size_chart`, `care` |
| Collection tile colour/photo  | Collection → Metadata: `tone`, `image`, `label` |

Edits show on the storefront within seconds (the backend calls `/api/revalidate`), and within 5 minutes at most.

## Content (Payload CMS)

The storefront reads brand identity, header, footer, homepage and popup from the CMS when `CMS_URL` is set
(anything left empty falls back to `storefront/brands/<id>`). Saving in the CMS refreshes the storefront within seconds.

**Pages** (Content → Pages) holds the footer pages and Journal stories, built from blocks (text, questions,
tables, contact details). Pages appear at `/pages/<address>`, stories at `/journal/<address>`; the homepage shows
the three newest stories. `/collections` lists the Medusa collections. Starter pages: `cms/src/seed/pages.ts`,
added by the seed script (existing pages are never overwritten):

```bash
sudo -u medusa -H env PATH=/opt/node22/bin:/usr/bin:/bin bash -c 'set -a; . /srv/cms/cms.env; set +a; cd /srv/cms/current && npx payload run src/seed/index.ts'
```

Products, prices, stock and product photos stay in Medusa. Demo catalogue: `backend/src/brands/demo-catalog.json`,
imported with `REPLACE=1 npx medusa exec ./src/scripts/import-demo-catalog.js` (run on the server; it downloads the photos).

## Deploy

- **Storefront** — Vercel, one project per brand. Root Directory `storefront`. Env: `BRAND`, `NEXT_PUBLIC_BRAND`,
  `MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `REVALIDATE_SECRET`. Production branch: `main`.
- **CMS** — same VPS, `deploy/vps/cms-setup.sh` once, then `cms-deploy` after each push. https://cmscommerce.hmdigital.us/admin
- **Backend** — own VPS (Ubuntu), `deploy/vps/setup.sh` once, then `medusa-deploy` after each push.
  Medusa runs as user `medusa` with its own Node 22 on 127.0.0.1:9000 behind Nginx; Postgres + Redis on localhost;
  photos in `/srv/medusa/uploads` (served by Nginx at `/static`); daily backups in `/var/backups/medusa`.

## Add a brand

1. Storefront: copy `storefront/brands/flomors` to `storefront/brands/<new>`; edit `index.ts` and `tokens.css`; register in `brands/index.ts`.
2. Backend: add `backend/src/brands/<new>.ts`, register it in `brands`, run `npm run seed:brand -- <new>`; copy the printed publishable key.
3. New Vercel project with `BRAND=<new>` and that key; add its URL to the backend's `STOREFRONT_URL` and `STORE_CORS`.

## Roadmap

1. Storefront live on Vercel (seed data) — done
2. Medusa backend + Admin (products, stock, prices) — built, waiting for hosting  <- now
3. Cart + checkout on Medusa, Duitku payments, Biteship shipping rates
4. Payload CMS for site content — built
5. Migration from 82Cart (products, customers, order history)
