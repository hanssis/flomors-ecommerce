/**
 * Seed one brand into an existing database (new sales channel, publishable
 * key, warehouse, categories, collections, products). Safe to re-run:
 * anything that already exists is left as edited in the Admin.
 *
 *   npm run seed:brand -- flomors
 */
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { brands } from "../brands/flomors"
import { seedBrand } from "../lib/seed-brand"

export default async function run({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const key = args?.[0] ?? "flomors"
  const brand = brands[key]
  if (!brand) {
    logger.error(`Unknown brand "${key}". Known: ${Object.keys(brands).join(", ")}`)
    return
  }
  const { publishableKey } = await seedBrand(container, brand)
  if (publishableKey) logger.info(`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${publishableKey}`)
}
