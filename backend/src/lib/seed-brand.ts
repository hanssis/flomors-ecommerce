import type { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { DEFAULT_REGION_STORE_POLICIES } from "./region-store-policies"

/* ------------------------------------------------------------------ types */

export type Swatch = { hex: string; family: string }

export type ProductSeed = {
  handle: string
  title: string
  category: string
  collection: string
  price: number // IDR, major units (Rp699.000 = 699000)
  colors: string[]
  sizes: string[]
  material?: string
  description?: string
  /** badge, is_new, best, details[], size_chart[], care */
  metadata?: Record<string, unknown>
}

export type BrandSeed = {
  key: string
  name: string
  salesChannel: string
  publishableKeyTitle: string
  stockLocation: { name: string; city: string }
  categories: string[]
  collections: { handle: string; title: string; metadata?: Record<string, unknown> }[]
  swatches: Record<string, Swatch>
  sizes: string[]
  products: ProductSeed[]
}

/* Shared option titles. Every brand uses the same two global options, so
   the Admin shows one colour palette and one size run. */
export const COLOR = "Color"
export const SIZE = "Size"

const CURRENCY = "idr"
const COUNTRY = "id"
const STOCK_PER_VARIANT = 20

const kebab = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
const skuPart = (s: string) => kebab(s).toUpperCase()

/* --------------------------------------------------------- store + region */

/** Store, IDR currency, the Indonesia region and its tax region. Safe to re-run. */
export async function ensureStoreAndRegion(container: MedusaContainer, storeName: string) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "name", "supported_currencies.currency_code"],
  })

  if (!stores.length) {
    await createStoresWorkflow(container).run({
      input: { stores: [{ name: storeName, supported_currencies: [{ currency_code: CURRENCY, is_default: true }] }] },
    })
    logger.info(`Created store "${storeName}" (IDR)`)
  } else {
    const store = stores[0]
    const has = (store.supported_currencies ?? []).some((c: any) => c?.currency_code === CURRENCY)
    if (!has) {
      await updateStoresWorkflow(container).run({
        input: {
          selector: { id: store.id },
          update: { supported_currencies: [{ currency_code: CURRENCY, is_default: true }] },
        },
      })
      logger.info("Set IDR as the store currency")
    }
  }

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code"],
    filters: { currency_code: CURRENCY },
  })
  let region: { id: string } | undefined = regions[0]
  if (!region) {
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [{
          name: "Indonesia",
          currency_code: CURRENCY,
          countries: [COUNTRY],
          payment_providers: ["pp_system_default"],
          metadata: DEFAULT_REGION_STORE_POLICIES,
        }],
      },
    })
    region = result[0]
    logger.info("Created region Indonesia (IDR)")

    const { data: taxRegions } = await query.graph({
      entity: "tax_region",
      fields: ["id"],
      filters: { country_code: COUNTRY },
    })
    if (!taxRegions.length) {
      await createTaxRegionsWorkflow(container).run({
        input: [{ country_code: COUNTRY, provider_id: "tp_system" }],
      })
    }
  }
  return region!
}

/* ------------------------------------------------------------------ brand */

export async function seedBrand(container: MedusaContainer, brand: BrandSeed) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const productModule = container.resolve(Modules.PRODUCT)

  logger.info(`Seeding brand "${brand.name}"...`)
  const region = await ensureStoreAndRegion(container, brand.name)

  /* Sales channel: one per brand. Products, stock and the publishable key
     hang off it, so each storefront only sees its own catalogue. */
  const { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id", "name"],
    filters: { name: brand.salesChannel },
  })
  let channel: { id: string } | undefined = channels[0]
  if (!channel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: brand.salesChannel, description: `${brand.name} storefront` }] },
    })
    channel = result[0]
  }

  const { data: stores } = await query.graph({ entity: "store", fields: ["id", "default_sales_channel_id"] })
  if (stores[0] && !stores[0].default_sales_channel_id) {
    await updateStoresWorkflow(container).run({
      input: { selector: { id: stores[0].id }, update: { default_sales_channel_id: channel.id } },
    })
  }

  /* Publishable key for the storefront. */
  const { data: keys } = await query.graph({
    entity: "api_key",
    fields: ["id", "title", "token"],
    filters: { title: brand.publishableKeyTitle, type: "publishable" },
  })
  let key: { id: string; token?: string } | undefined = keys[0]
  if (!key) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: { api_keys: [{ title: brand.publishableKeyTitle, type: "publishable", created_by: "" }] },
    })
    key = result[0]
    await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [channel.id] } })
  }

  /* Warehouse + delivery. Flat rates are placeholders until the shipping
     integration (Biteship) quotes real rates per address. */
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "name"],
    filters: { name: brand.stockLocation.name },
  })
  let location: { id: string } | undefined = locations[0]
  if (!location) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: { locations: [{ name: brand.stockLocation.name, address: { city: brand.stockLocation.city, country_code: "ID", address_1: "" } }] },
    })
    location = result[0]
    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    })
    await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: location.id, add: [channel.id] } })

    const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
    const fulfillmentSet = await fulfillment.createFulfillmentSets({
      name: `${brand.name} delivery`,
      type: "shipping",
      service_zones: [{ name: "Indonesia", geo_zones: [{ country_code: COUNTRY, type: "country" }] }],
    })
    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
    })
    const rules = [
      { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
      { attribute: "is_return", value: "false", operator: "eq" as const },
    ]
    const option = (name: string, code: string, description: string, amount: number) => ({
      name,
      price_type: "flat" as const,
      provider_id: "manual_manual",
      service_zone_id: fulfillmentSet.service_zones[0].id,
      shipping_profile_id: profiles[0].id,
      type: { label: name, description, code },
      prices: [{ currency_code: CURRENCY, amount }, { region_id: region.id, amount }],
      rules,
    })
    await createShippingOptionsWorkflow(container).run({
      input: [
        option("Reguler", "regular", "2–4 hari kerja", 25000),
        option("Express", "express", "1–2 hari kerja", 45000),
      ],
    })
  }

  /* Categories and collections, matched by handle. */
  const { data: existingCats } = await query.graph({ entity: "product_category", fields: ["id", "name", "handle"] })
  const missingCats = brand.categories.filter((n) => !existingCats.some((c) => c.handle === kebab(n)))
  if (missingCats.length) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missingCats.map((name) => ({ name, handle: kebab(name), is_active: true })) },
    })
  }
  const { data: cats } = await query.graph({ entity: "product_category", fields: ["id", "handle"] })

  const { data: existingCols } = await query.graph({ entity: "product_collection", fields: ["id", "handle"] })
  const missingCols = brand.collections.filter((c) => !existingCols.some((e) => e.handle === c.handle))
  if (missingCols.length) {
    await createCollectionsWorkflow(container).run({ input: { collections: missingCols } })
  }
  const { data: cols } = await query.graph({ entity: "product_collection", fields: ["id", "handle"] })

  /* Global Color + Size options. Swatch hex/family live in the Color
     option's metadata so they are edited once for every product. */
  const loadOptions = async () =>
    (await query.graph({
      entity: "product_option",
      fields: ["id", "title", "metadata", "values.id", "values.value"],
      filters: { is_exclusive: false },
    })).data
  let options = await loadOptions()
  const toCreate = [
    { title: COLOR, values: Object.keys(brand.swatches), metadata: { swatches: brand.swatches } },
    { title: SIZE, values: brand.sizes },
  ].filter((o) => !options.some((e) => e.title === o.title))
  if (toCreate.length) {
    await createProductOptionsWorkflow(container).run({ input: { product_options: toCreate } })
    options = await loadOptions()
  }
  const colorOpt = options.find((o) => o.title === COLOR)!
  const sizeOpt = options.find((o) => o.title === SIZE)!
  const merged = { ...((colorOpt.metadata?.swatches as Record<string, Swatch>) ?? {}), ...brand.swatches }
  await productModule.updateProductOptions(colorOpt.id, { metadata: { ...(colorOpt.metadata ?? {}), swatches: merged } })

  const missingValues = (opt: typeof colorOpt, wanted: string[]) =>
    wanted.filter((v) => !opt.values?.some((x: any) => x?.value === v))
  for (const [opt, wanted] of [[colorOpt, Object.keys(brand.swatches)], [sizeOpt, brand.sizes]] as const) {
    const missing = missingValues(opt, [...wanted])
    if (missing.length) {
      await productModule.updateProductOptions(opt.id, {
        values: [...(opt.values ?? []).map((v: any) => v!.value), ...missing],
      })
    }
  }
  options = await loadOptions()
  const valueIds = (title: string, wanted: string[]) => {
    const opt = options.find((o) => o.title === title)!
    return wanted.map((v) => {
      const hit = opt.values?.find((x: any) => x?.value === v)
      if (!hit) throw new Error(`${title} value "${v}" missing from the global option`)
      return hit.id
    })
  }

  /* Products. Existing handles are skipped, so re-running never overwrites
     what was edited in the Admin. */
  const { data: existing } = await query.graph({ entity: "product", fields: ["handle"] })
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const fresh = brand.products.filter((p) => !existing.some((e) => e.handle === p.handle))

  if (fresh.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: fresh.map((p) => {
          const cat = cats.find((c) => c.handle === kebab(p.category))
          const col = cols.find((c) => c.handle === p.collection)
          return {
            title: p.title,
            handle: p.handle,
            description: p.description ?? null,
            material: p.material ?? null,
            status: ProductStatus.PUBLISHED,
            category_ids: cat ? [cat.id] : [],
            collection_id: col?.id ?? null,
            shipping_profile_id: profiles[0].id,
            weight: 400,
            metadata: { brand: brand.key, ...(p.metadata ?? {}) },
            options: [
              { id: colorOpt.id, value_ids: valueIds(COLOR, p.colors) },
              { id: sizeOpt.id, value_ids: valueIds(SIZE, p.sizes) },
            ],
            variants: p.colors.flatMap((color) =>
              p.sizes.map((size) => ({
                title: `${color} / ${size}`,
                sku: `${skuPart(p.handle)}-${skuPart(color)}-${size}`,
                manage_inventory: true,
                options: { [COLOR]: color, [SIZE]: size },
                prices: [{ amount: p.price, currency_code: CURRENCY }],
              }))
            ),
            sales_channels: [{ id: channel.id }],
          }
        }),
      },
    })
    logger.info(`Created ${fresh.length} product(s) for ${brand.name}`)
  }

  /* Stock: this brand's variants that have no level at its warehouse yet. */
  const { data: brandProducts } = await query.graph({
    entity: "product",
    fields: ["variants.inventory_items.inventory_item_id"],
    filters: { handle: brand.products.map((p) => p.handle) },
  })
  const itemIds = brandProducts.flatMap((p) =>
    (p.variants ?? []).flatMap((v: any) => (v?.inventory_items ?? []).map((ii: any) => ii!.inventory_item_id as string))
  )
  const { data: items } = itemIds.length
    ? await query.graph({
        entity: "inventory_item",
        fields: ["id", "location_levels.location_id"],
        filters: { id: itemIds },
      })
    : { data: [] as { id: string; location_levels?: { location_id: string }[] }[] }
  const unstocked = items.filter((i) => !(i.location_levels ?? []).some((l: any) => l?.location_id === location.id))
  if (unstocked.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: unstocked.map((i) => ({
          inventory_item_id: i.id,
          location_id: location.id,
          stocked_quantity: STOCK_PER_VARIANT,
        })),
      },
    })
  }

  logger.info(`Brand "${brand.name}" ready. Sales channel ${channel.id}, publishable key "${brand.publishableKeyTitle}".`)
  return { channelId: channel.id, publishableKey: (key as { token?: string }).token }
}
