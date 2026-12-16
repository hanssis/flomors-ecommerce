import { brand } from "@/brands";
import type { CommerceAdapter } from "./types";

/* Reads the brand's seed catalogue. Used until a backend is configured. */
export const seedAdapter: CommerceAdapter = {
  name: "seed",
  async listProducts() { return brand.seed.products; },
  async getProduct(handle) { return brand.seed.products.find((p) => p.handle === handle) ?? null; },
  async listCollections() { return brand.seed.collections; },
};
