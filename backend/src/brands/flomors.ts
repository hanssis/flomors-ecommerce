/**
 * Flomors catalogue seed. Used once, when the database is first migrated,
 * and by `npm run seed:brand -- flomors` on a fresh environment.
 * After that, the Medusa Admin is the source of truth — edit there, not here.
 */
import type { BrandSeed } from "../lib/seed-brand"

const SML = ["S", "M", "L"]

export const flomors: BrandSeed = {
  key: "flomors",
  name: "Flomors",
  salesChannel: "Flomors",
  publishableKeyTitle: "Flomors Storefront",
  stockLocation: { name: "Gudang Flomors Jakarta", city: "Jakarta" },
  categories: ["Tops", "Pants", "Skirts", "Dresses", "Matching Sets"],
  collections: [
    { handle: "etoile", title: "Étoile", metadata: { tone: "#5A3C38", label: "Étoile · campaign portrait" } },
    { handle: "linger", title: "Linger", metadata: { tone: "#A99A86", label: "Linger · campaign portrait" } },
    { handle: "aura", title: "Aura", metadata: { tone: "#C7B9A6", label: "Aura · campaign portrait" } },
    { handle: "soleia", title: "Soleia", metadata: { tone: "#8B7563", label: "Soleia · campaign portrait" } },
  ],
  // One shared colour palette: every product picks from it, and the
  // storefront reads hex + filter family from here.
  swatches: {
    "Gold": { hex: "#C9B58C", family: "Neutral" },
    "White": { hex: "#F1EFEA", family: "White" },
    "Broken White": { hex: "#E9E4D8", family: "White" },
    "Pale Blue": { hex: "#BFD0DB", family: "Blue" },
    "Black": { hex: "#232323", family: "Black" },
    "Brown": { hex: "#5E4535", family: "Brown" },
    "Mocha": { hex: "#7A6150", family: "Brown" },
    "Dusty Pink": { hex: "#D8B4AE", family: "Pink" },
    "Burgundy": { hex: "#5A2E2C", family: "Red" },
    "Sand": { hex: "#CDBEA4", family: "Neutral" },
    "Champagne": { hex: "#D9C6A5", family: "Neutral" },
    "Sage": { hex: "#A3AD98", family: "Green" },
  },
  sizes: ["XS", "S", "M", "L", "XL"],
  products: [
    { handle: "mirae-top", title: "Mirae Top", category: "Tops", collection: "etoile", price: 699000, colors: ["Gold"], sizes: SML, material: "Mikado",
      description: "A refined sleeveless top with a clean, boxy silhouette that blends modern simplicity with effortless elegance.",
      metadata: { badge: "Pre-order", best: true,
        details: ["Premium woven fabrication", "Sleeveless design", "Round neckline", "Cropped boxy silhouette", "Closure buttons on back", "Full lining"],
        size_chart: [{ label: "Bust", values: { S: "92 cm", M: "96 cm", L: "100 cm" } }, { label: "Length", values: { S: "46 cm", M: "46 cm", L: "46 cm" } }],
        care: "Hand wash cold · Do not bleach · Hang dry · Low-heat iron" } },
    { handle: "fritzi-top", title: "Fritzi Top", category: "Tops", collection: "aura", price: 699000, colors: ["White"], sizes: SML, metadata: { best: true } },
    { handle: "forel-knit-top", title: "Forel Knit Top", category: "Tops", collection: "linger", price: 979000, colors: ["Pale Blue"], sizes: SML, metadata: { best: true } },
    { handle: "fiala-top", title: "Fiala Top", category: "Tops", collection: "etoile", price: 799000, colors: ["Broken White", "Black"], sizes: SML, metadata: { best: true } },
    { handle: "felia-knit-top", title: "Felia Knit Top", category: "Tops", collection: "linger", price: 799000, colors: ["Brown", "Black"], sizes: SML, metadata: { best: true } },
    { handle: "fea-satin-top", title: "Fea Satin Top", category: "Tops", collection: "soleia", price: 599000, colors: ["Dusty Pink", "Broken White"], sizes: SML, metadata: { best: true } },
    { handle: "etoile-knit-cardigan", title: "Étoile Knit Cardigan", category: "Tops", collection: "etoile", price: 1099000, colors: ["Burgundy", "Black"], sizes: SML, metadata: { is_new: true } },
    { handle: "aura-wide-pants", title: "Aura Wide Pants", category: "Pants", collection: "aura", price: 849000, colors: ["Sand", "Black"], sizes: SML, metadata: { is_new: true } },
    { handle: "linger-midi-skirt", title: "Linger Midi Skirt", category: "Skirts", collection: "linger", price: 899000, colors: ["Mocha"], sizes: SML, metadata: { is_new: true } },
    { handle: "soleia-midi-dress", title: "Soleia Midi Dress", category: "Dresses", collection: "soleia", price: 1299000, colors: ["Champagne", "Dusty Pink"], sizes: SML, metadata: { is_new: true } },
    { handle: "atelier-maxi-dress", title: "Atelier Maxi Dress", category: "Dresses", collection: "soleia", price: 1599000, colors: ["Black"], sizes: SML },
    { handle: "aura-matching-set", title: "Aura Matching Set", category: "Matching Sets", collection: "aura", price: 1399000, colors: ["Broken White", "Sage"], sizes: SML, metadata: { is_new: true } },
  ],
}

export const brands: Record<string, BrandSeed> = { flomors }
