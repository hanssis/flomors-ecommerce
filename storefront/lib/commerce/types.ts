/* Shared shapes. Every commerce adapter (seed, Medusa) returns these,
   so the storefront never depends on a specific backend. */
export type ProductColor = {
  name: string;
  hex: string;
  family: string;      // used by the Colour filter
  images: string[];    // shot order: 01 front, 02 back, 03 fabric, 04 detail, 05 flat lay
};

export type ProductVariant = {
  id: string;          // Medusa variant id — what the cart adds
  color: string;
  size: string;
  price: number;       // IDR
  available: boolean;  // in stock, backorder allowed, or stock not tracked
};

export type Product = {
  id: string;
  handle: string;
  name: string;
  category: string;
  collection: string;  // collection handle
  price: number;       // IDR
  compareAt?: number;
  badge?: string;
  isNew?: boolean;
  best?: boolean;
  colors: ProductColor[];
  sizes: string[];
  material?: string;
  description?: string;
  details?: string[];
  sizeChart?: { label: string; values: Record<string, string> }[];
  care?: string;
  variants?: ProductVariant[]; // present when served by Medusa
};

export type Collection = {
  handle: string;
  name: string;
  tone: string;        // placeholder colour until a photo exists
  image?: string;
  label: string;
};

export interface CommerceAdapter {
  name: string;
  listProducts(): Promise<Product[]>;
  getProduct(handle: string): Promise<Product | null>;
  listCollections(): Promise<Collection[]>;
}
