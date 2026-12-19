/**
 * Import the demo catalogue (src/brands/demo-catalog.json) into the Flomors
 * sales channel: products, colours, sizes, prices, stock, and photos per colour.
 * Photos are downloaded from the source URL in the JSON, so run this where
 * that site is reachable (the VPS).
 *
 *   npx medusa exec ./src/scripts/import-demo-catalog.js            # add missing products
 *   REPLACE=1 npx medusa exec ./src/scripts/import-demo-catalog.js  # also delete brand products not in the file
 *
 * Re-running is safe: products that already exist (same handle) are skipped.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  batchVariantImagesWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  deleteProductsWorkflow,
  uploadFilesWorkflow,
} from "@medusajs/medusa/core-flows"
import catalog from "../brands/demo-catalog.json"
import { flomors } from "../brands/flomors"
import { COLOR, SIZE, type Swatch } from "../lib/seed-brand"

type Item = { n: string; col: string; p: number; s: string; c: [string, string, number[]][] }

const SWATCHES: Record<string, Swatch> = {
  "Black": { hex: "#232323", family: "Black" },
  "White": { hex: "#F1EFEA", family: "White" },
  "Broken White": { hex: "#E9E4D8", family: "White" },
  "Ivory": { hex: "#EEE8DA", family: "White" },
  "Bone": { hex: "#DDD5C5", family: "Neutral" },
  "Beige": { hex: "#D6C7AE", family: "Neutral" },
  "Taupe": { hex: "#A39382", family: "Neutral" },
  "Wood": { hex: "#8A6A4F", family: "Brown" },
  "Brown": { hex: "#5E4535", family: "Brown" },
  "Dark Brown": { hex: "#3E2C22", family: "Brown" },
  "Maroon": { hex: "#5A1F24", family: "Red" },
  "Emerald": { hex: "#1F5946", family: "Green" },
  "Gold": { hex: "#C9B58C", family: "Neutral" },
  "Yellow": { hex: "#E4C65A", family: "Yellow" },
  "Pale Yellow": { hex: "#EFE2A6", family: "Yellow" },
  "Pink": { hex: "#E2B3B8", family: "Pink" },
  "Dusty Pink": { hex: "#D8B4AE", family: "Pink" },
  "Blue": { hex: "#4D6E9E", family: "Blue" },
  "Light Blue": { hex: "#BCD0E2", family: "Blue" },
  "Icy Blue": { hex: "#CFDDE6", family: "Blue" },
  "Navy Blue": { hex: "#1F2A44", family: "Blue" },
  "Grey": { hex: "#9A9A98", family: "Grey" },
  "Dark Grey": { hex: "#55565A", family: "Grey" },
}
const TONES = ["#5A3C38", "#A99A86", "#C7B9A6", "#8B7563", "#6E6255", "#9C8C78"]
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "ALL SIZE"]

const kebab = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
const skuPart = (s: string) => kebab(s).toUpperCase()
const categoryOf = (name: string) =>
  /pants/i.test(name) ? "Pants" : /skirt|skort/i.test(name) ? "Skirts" : /dress/i.test(name) ? "Dresses" : /\bset\b/i.test(name) ? "Matching Sets" : "Tops"
const materialOf = (name: string) =>
  /satin/i.test(name) ? "Satin" : /knit/i.test(name) ? "Knit" : /lace/i.test(name) ? "Lace" : /sheer/i.test(name) ? "Sheer chiffon" : undefined

export default async function importDemoCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const productModule = container.resolve(Modules.PRODUCT)
  const items = catalog.products as Item[]

  /* Brand plumbing created by the first migration. */
  const { data: [channel] } = await query.graph({ entity: "sales_channel", fields: ["id"], filters: { name: flomors.salesChannel } })
  const { data: [location] } = await query.graph({ entity: "stock_location", fields: ["id"], filters: { name: flomors.stockLocation.name } })
  const { data: [profile] } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  if (!channel || !location || !profile) throw new Error("Run the Flomors seed first (sales channel, warehouse, shipping profile missing)")

  /* Categories + collections. */
  const wantCats = [...new Set(items.map((i) => categoryOf(i.n)))]
  const { data: cats0 } = await query.graph({ entity: "product_category", fields: ["id", "handle"] })
  const newCats = wantCats.filter((c) => !cats0.some((x) => x.handle === kebab(c)))
  if (newCats.length) await createProductCategoriesWorkflow(container).run({ input: { product_categories: newCats.map((name) => ({ name, handle: kebab(name), is_active: true })) } })
  const { data: cats } = await query.graph({ entity: "product_category", fields: ["id", "handle"] })

  const colTitles = catalog.collections as Record<string, string>
  const { data: cols0 } = await query.graph({ entity: "product_collection", fields: ["id", "handle"] })
  const newCols = Object.keys(colTitles).filter((h) => !cols0.some((x) => x.handle === h))
  if (newCols.length) {
    await createCollectionsWorkflow(container).run({
      input: { collections: newCols.map((handle, i) => ({ handle, title: colTitles[handle], metadata: { tone: TONES[i % TONES.length], label: `${colTitles[handle]} · campaign portrait` } })) },
    })
  }
  const { data: cols } = await query.graph({ entity: "product_collection", fields: ["id", "handle"] })

  /* Global Color / Size options: add any new values and swatches. */
  const loadOpts = async () => (await query.graph({ entity: "product_option", fields: ["id", "title", "metadata", "values.id", "values.value"], filters: { is_exclusive: false } })).data
  let opts = await loadOpts()
  const colorOpt = opts.find((o) => o.title === COLOR)
  const sizeOpt = opts.find((o) => o.title === SIZE)
  if (!colorOpt || !sizeOpt) throw new Error("Global Color/Size options missing — run the brand seed first")
  const wantColors = [...new Set(items.flatMap((i) => i.c.map((c) => c[0])))]
  const wantSizes = [...new Set(items.flatMap((i) => i.s.split("/")))]
  const has = (o: typeof colorOpt, v: string) => (o.values ?? []).some((x: any) => x?.value === v)
  const addColors = wantColors.filter((c) => !has(colorOpt, c))
  const addSizes = wantSizes.filter((s) => !has(sizeOpt, s))
  const swatches = { ...((colorOpt.metadata?.swatches as Record<string, Swatch>) ?? {}) }
  for (const c of wantColors) swatches[c] = swatches[c] ?? SWATCHES[c] ?? { hex: "#CFC8BC", family: "Neutral" }
  await productModule.updateProductOptions(colorOpt.id, {
    metadata: { ...(colorOpt.metadata ?? {}), swatches },
    ...(addColors.length ? { values: [...(colorOpt.values ?? []).map((v: any) => v.value), ...addColors] } : {}),
  })
  if (addSizes.length) await productModule.updateProductOptions(sizeOpt.id, { values: [...(sizeOpt.values ?? []).map((v: any) => v.value), ...addSizes] })
  opts = await loadOpts()
  const valueId = (title: string, v: string) => {
    const hit = opts.find((o) => o.title === title)?.values?.find((x: any) => x?.value === v)
    if (!hit) throw new Error(`${title} value ${v} missing`)
    return hit.id as string
  }

  /* REPLACE=1: first remove the brand's products that are not in the file, and
     any same-handle product that has no photos (e.g. the original seed). */
  const handles = new Set(items.map((i) => kebab(i.n)))
  if (process.env.REPLACE === "1") {
    const { data: mine } = await query.graph({ entity: "product", fields: ["id", "handle", "thumbnail", "metadata"] })
    const stale = mine
      .filter((e) => (e.metadata as any)?.brand === flomors.key && (!handles.has(e.handle as string) || !e.thumbnail))
      .map((e) => e.id)
    if (stale.length) {
      await deleteProductsWorkflow(container).run({ input: { ids: stale } })
      logger.info(`Removed ${stale.length} older product(s)`)
    }
  }

  /* Products. */
  const { data: existing } = await query.graph({ entity: "product", fields: ["id", "handle"] })
  let created = 0

  for (const [index, item] of items.entries()) {
    const handle = kebab(item.n)
    if (existing.some((e) => e.handle === handle)) continue

    // 1. Photos: download each colour's set and upload to Medusa's file storage.
    const urlsByColor: Record<string, string[]> = {}
    for (const [color, slug, ids] of item.c) {
      const files = []
      for (const id of ids) {
        const src = (process.env.DEMO_SOURCE || catalog.source).replace("{id}", String(id)).replace("{slug}", slug)
        const res = await fetch(src)
        if (!res.ok) { logger.warn(`skip ${src} (${res.status})`); continue }
        const buf = Buffer.from(await res.arrayBuffer())
        files.push({ filename: `${handle}-${kebab(color)}-${id}.jpg`, mimeType: "image/jpeg", content: buf.toString("base64"), access: "public" as const })
      }
      const { result } = files.length ? await uploadFilesWorkflow(container).run({ input: { files } }) : { result: [] }
      urlsByColor[color] = result.map((f) => f.url)
    }

    // 2. Product, variants (colour x size), prices.
    const sizes = item.s.split("/").sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b))
    const colors = item.c.map((c) => c[0])
    const allUrls = colors.flatMap((c) => urlsByColor[c] ?? [])
    const cat = cats.find((c) => c.handle === kebab(categoryOf(item.n)))
    const col = cols.find((c) => c.handle === item.col)
    const { result: [product] } = await createProductsWorkflow(container).run({
      input: {
        products: [{
          title: item.n,
          handle,
          status: ProductStatus.PUBLISHED,
          description: `${item.n} in ${colors.join(", ").replace(/, ([^,]*)$/, " and $1")}. Designed in Jakarta and made in small runs.`,
          material: materialOf(item.n) ?? null,
          category_ids: cat ? [cat.id] : [],
          collection_id: col?.id ?? null,
          shipping_profile_id: profile.id,
          weight: 400,
          thumbnail: allUrls[0],
          images: allUrls.map((url) => ({ url })),
          metadata: { brand: flomors.key, is_new: index < 10, best: item.c.length >= 3 || index % 5 === 2 },
          options: [
            { id: colorOpt.id, value_ids: colors.map((c) => valueId(COLOR, c)) },
            { id: sizeOpt.id, value_ids: sizes.map((s) => valueId(SIZE, s)) },
          ],
          variants: colors.flatMap((color) => sizes.map((size) => ({
            title: `${color} / ${size}`,
            sku: `${skuPart(handle)}-${skuPart(color)}-${skuPart(size)}`,
            manage_inventory: true,
            options: { [COLOR]: color, [SIZE]: size },
            prices: [{ amount: item.p, currency_code: "idr" }],
          }))),
          sales_channels: [{ id: channel.id }],
        }],
      },
    })

    // 3. Each colour's photos on that colour's variants (the storefront switches photos by colour).
    const { data: [full] } = await query.graph({
      entity: "product",
      fields: ["id", "images.id", "images.url", "variants.id", "variants.options.value", "variants.inventory_items.inventory_item_id"],
      filters: { id: product.id },
    })
    for (const v of full.variants ?? []) {
      const color = (v?.options ?? []).map((o: any) => o?.value).find((val: string) => colors.includes(val))
      const add = (full.images ?? []).filter((img: any) => (urlsByColor[color] ?? []).includes(img.url)).map((img: any) => img.id)
      if (add.length) await batchVariantImagesWorkflow(container).run({ input: { variant_id: v!.id, add, remove: [] } })
    }

    // 4. Stock at the brand warehouse.
    const itemIds = (full.variants ?? []).flatMap((v: any) => (v?.inventory_items ?? []).map((ii: any) => ii.inventory_item_id))
    if (itemIds.length) {
      await createInventoryLevelsWorkflow(container).run({
        input: { inventory_levels: itemIds.map((id: string) => ({ inventory_item_id: id, location_id: location.id, stocked_quantity: 20 })) },
      })
    }
    created++
    logger.info(`[${created}] ${item.n}: ${colors.length} colour(s), ${allUrls.length} photo(s)`)
  }

  logger.info(`Done: ${created} product(s) imported.`)
}
