import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/**
 * When the catalogue changes in the Admin, tell every storefront to refresh
 * its cached catalogue. STOREFRONT_URL may list several storefronts
 * (comma-separated) — one per brand.
 */
export default async function storefrontRevalidate({ container, event }: SubscriberArgs<{ id?: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const urls = (process.env.STOREFRONT_URL ?? "").split(",").map((u) => u.trim()).filter(Boolean)
  const secret = process.env.STOREFRONT_REVALIDATE_SECRET
  if (!urls.length || !secret) return

  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(`${url.replace(/\/$/, "")}/api/revalidate`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-revalidate-secret": secret },
          body: JSON.stringify({ event: event.name }),
        })
        if (!res.ok) logger.warn(`Storefront revalidate ${url} → ${res.status}`)
      } catch (e) {
        logger.warn(`Storefront revalidate ${url} failed: ${(e as Error).message}`)
      }
    })
  )
}

export const config: SubscriberConfig = {
  event: [
    "product.created", "product.updated", "product.deleted",
    "product-variant.created", "product-variant.updated", "product-variant.deleted",
    "product-collection.created", "product-collection.updated", "product-collection.deleted",
    "product-category.created", "product-category.updated", "product-category.deleted",
    "product-option.updated", "product-option-value.updated",
    "inventory-level.created", "inventory-level.updated",
    "price-list.created", "price-list.updated", "price-list.deleted",
    "price-list.prices_added", "price-list.prices_updated", "price-list.prices_removed",
  ],
}
