# Multi-brand commerce

One codebase, one storefront per brand.

```
storefront/            Next.js 16 storefront (all brands)
  brands/<brand>/      brand config, homepage content, seed catalogue, tokens.css (DLS)
  brands/index.ts      brand registry (picked by NEXT_PUBLIC_BRAND)
  styles/site.css      shared components, reads tokens only
  lib/commerce/        data adapters: seed (now) -> Medusa (next)
  lib/gallery.js       product gallery + zoom viewer
backend/               Medusa v2 (next phase)
```


## Run locally

```bash
cd storefront
npm install
npm run dev            # http://localhost:3001, brand = flomors
BRAND=flomors NEXT_PUBLIC_BRAND=flomors npm run build
```

## Deploy on Vercel (one project per brand)

- Import this repo, set **Root Directory** = `storefront`.
- Environment variables: `BRAND` and `NEXT_PUBLIC_BRAND` = the brand folder name (e.g. `flomors`).
- Production branch: `main`.

## Add a brand

1. Copy `storefront/brands/flomors` to `storefront/brands/<new>`; edit `index.ts` and `tokens.css`.
2. Register it in `storefront/brands/index.ts`.
3. New Vercel project with `BRAND=<new>`.

## Roadmap

1. Storefront live on Vercel (seed data)  <- now
2. Medusa backend + admin (products, orders) on Medusa Cloud; switch adapter with `MEDUSA_BACKEND_URL`
3. Payload CMS for homepage content and journal
4. Xendit checkout, shipping rates, migration from 82Cart
