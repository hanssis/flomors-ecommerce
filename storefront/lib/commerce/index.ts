import { seedAdapter } from "./seed";
import { medusaAdapter } from "./medusa";

export const commerce = process.env.MEDUSA_BACKEND_URL ? medusaAdapter : seedAdapter;
export type { Product, ProductColor, Collection } from "./types";
