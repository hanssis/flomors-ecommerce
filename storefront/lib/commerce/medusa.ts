import type { CommerceAdapter } from "./types";

/* Medusa v2 Store API adapter — connected in the next phase.
   Needs MEDUSA_BACKEND_URL and NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY.
   Mapping plan: product.handle -> handle, options "Color"/"Size" -> colors/sizes,
   variant.calculated_price -> price, product.images (ordered) -> colors[].images
   via image metadata { color }, product.metadata { material, sizeChart, care }. */
export const medusaAdapter: CommerceAdapter = {
  name: "medusa",
  async listProducts() { throw new Error("Medusa adapter not connected yet"); },
  async getProduct() { throw new Error("Medusa adapter not connected yet"); },
  async listCollections() { throw new Error("Medusa adapter not connected yet"); },
};
