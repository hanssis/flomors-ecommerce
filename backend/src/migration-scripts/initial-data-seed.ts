import type { MedusaContainer } from "@medusajs/framework"
import { seedBrand } from "../lib/seed-brand"
import { flomors } from "../brands/flomors"

/**
 * Runs once, on the first `medusa db:migrate` of a new database:
 * IDR store, Indonesia region, and the Flomors catalogue.
 * Add another brand later with `npm run seed:brand -- <key>`.
 */
export default async function initial_data_seed({ container }: { container: MedusaContainer }) {
  await seedBrand(container, flomors)
}
