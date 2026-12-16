import type { CommerceAdapter, Collection, Product, ProductColor, ProductVariant } from "./types";

/* Medusa v2 Store API adapter.
   Active when MEDUSA_BACKEND_URL is set. The publishable key scopes every
   request to this brand's sales channel, so products, collections and stock
   are this brand's only.

   Where things live in the Medusa Admin:
   - name, description, material, handle, status   → product fields
   - category / collection                          → product organisation
   - colours + sizes                                → global "Color" / "Size" options
   - swatch hex + filter family                     → Color option metadata.swatches
   - photos per colour                              → variant media (assign images to that colour's variants)
   - price / sale price                             → variant price / price list (shows as compare-at)
   - badge, is_new, best, details, size_chart, care → product metadata */

export const CATALOG_TAG = "catalog";
const REVALIDATE_SECONDS = 300; // safety net; the backend also pings /api/revalidate on every change

const BASE = (process.env.MEDUSA_BACKEND_URL ?? "").replace(/\/$/, "");
const KEY = process.env.MEDUSA_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "";
const CURRENCY = "idr";
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "ALL SIZE", "FREE SIZE"];
const COLOR_TITLES = ["color", "colour", "warna"];
const SIZE_TITLES = ["size", "ukuran"];

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${BASE}${path}?${qs}`, {
    headers: { "x-publishable-api-key": KEY, accept: "application/json" },
    next: { revalidate: REVALIDATE_SECONDS, tags: [CATALOG_TAG] },
  });
  if (!res.ok) throw new Error(`Medusa ${path} → ${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
  return res.json() as Promise<T>;
}

/* ------------------------------------------------------------ raw shapes */
type MOptionValue = { id: string; value: string; rank?: number | null; option_id?: string };
type MOption = { id: string; title: string; metadata?: Record<string, unknown> | null; values?: MOptionValue[] };
type MImage = { id: string; url: string; rank?: number | null };
type MVariant = {
  id: string;
  options?: MOptionValue[];
  images?: MImage[];
  manage_inventory?: boolean;
  allow_backorder?: boolean;
  inventory_quantity?: number | null;
  calculated_price?: { calculated_amount?: number | null; original_amount?: number | null } | null;
};
type MProduct = {
  id: string; handle: string; title: string; description?: string | null; material?: string | null;
  thumbnail?: string | null; metadata?: Record<string, unknown> | null; created_at?: string;
  images?: MImage[]; options?: MOption[]; variants?: MVariant[];
  categories?: { name: string; handle: string }[]; collection?: { handle: string; title: string } | null;
};
type MCollection = { id: string; handle: string; title: string; metadata?: Record<string, unknown> | null };

const PRODUCT_FIELDS = [
  "id", "handle", "title", "description", "material", "thumbnail", "metadata", "created_at",
  "*images", "*options", "*options.values", "+options.metadata",
  "*variants", "*variants.options", "*variants.images", "*variants.calculated_price",
  "+variants.inventory_quantity", "*categories", "*collection",
].join(",");

/* ------------------------------------------------------------------ region */
let regionPromise: Promise<string> | null = null;
function regionId() {
  regionPromise ??= get<{ regions: { id: string; currency_code: string }[] }>("/store/regions", { fields: "id,currency_code" })
    .then(({ regions }) => {
      const r = regions.find((x) => x.currency_code === CURRENCY) ?? regions[0];
      if (!r) throw new Error("Medusa has no region. Create the Indonesia (IDR) region in Settings → Regions.");
      return r.id;
    })
    .catch((e) => { regionPromise = null; throw e; });
  return regionPromise;
}

/* ----------------------------------------------------------------- mapping */
const byRank = <T extends { rank?: number | null }>(a: T, b: T) => (a.rank ?? 0) - (b.rank ?? 0);
const sizeRank = (s: string) => { const i = SIZE_ORDER.indexOf(s.toUpperCase()); return i < 0 ? 99 : i; };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : undefined);

function mapProduct(p: MProduct): Product {
  const options = p.options ?? [];
  const colorOpt = options.find((o) => COLOR_TITLES.includes(o.title.toLowerCase()));
  const sizeOpt = options.find((o) => SIZE_TITLES.includes(o.title.toLowerCase()));
  const swatches = (colorOpt?.metadata?.swatches ?? {}) as Record<string, { hex?: string; family?: string }>;
  const variants = p.variants ?? [];
  const valueOf = (v: MVariant, opt?: MOption) =>
    opt ? v.options?.find((o) => o.option_id === opt.id || opt.values?.some((x) => x.id === o.id))?.value : undefined;

  const productImages = [...(p.images ?? [])].sort(byRank).map((i) => i.url);
  const colorNames = colorOpt ? [...(colorOpt.values ?? [])].sort(byRank).map((v) => v.value) : ["Default"];

  const colors: ProductColor[] = colorNames.map((name) => {
    const own = variants.filter((v) => !colorOpt || valueOf(v, colorOpt) === name);
    const urls = [...new Set(own.flatMap((v) => [...(v.images ?? [])].sort(byRank).map((i) => i.url)))];
    const images = urls.length ? urls : productImages.length ? productImages : p.thumbnail ? [p.thumbnail] : [];
    const sw = swatches[name] ?? {};
    return { name, hex: sw.hex ?? "#CFC8BC", family: sw.family ?? "Neutral", images };
  });

  const sizes = sizeOpt ? [...(sizeOpt.values ?? [])].map((v) => v.value).sort((a, b) => sizeRank(a) - sizeRank(b)) : [];

  const mapped: ProductVariant[] = variants.map((v) => {
    const qty = v.inventory_quantity ?? 0;
    return {
      id: v.id,
      color: valueOf(v, colorOpt) ?? colorNames[0],
      size: valueOf(v, sizeOpt) ?? "",
      price: v.calculated_price?.calculated_amount ?? 0,
      available: !v.manage_inventory || !!v.allow_backorder || qty > 0,
    };
  });

  const priced = variants.filter((v) => v.calculated_price?.calculated_amount != null);
  const cheapest = priced.sort((a, b) => a.calculated_price!.calculated_amount! - b.calculated_price!.calculated_amount!)[0];
  const price = cheapest?.calculated_price?.calculated_amount ?? 0;
  const original = cheapest?.calculated_price?.original_amount ?? price;
  const m = p.metadata ?? {};
  const soldOut = mapped.length > 0 && mapped.every((v) => !v.available);

  return {
    id: p.id,
    handle: p.handle,
    name: p.title,
    category: p.categories?.[0]?.name ?? "",
    collection: p.collection?.handle ?? "",
    price,
    compareAt: original > price ? original : undefined,
    badge: soldOut ? "Sold out" : str(m.badge),
    isNew: m.is_new === true || m.is_new === "true",
    best: m.best === true || m.best === "true",
    colors,
    sizes,
    material: p.material ?? str(m.material),
    description: p.description ?? undefined,
    details: arr<string>(m.details),
    sizeChart: arr<{ label: string; values: Record<string, string> }>(m.size_chart),
    care: str(m.care),
    variants: mapped,
  };
}

/* ----------------------------------------------------------------- queries */
async function fetchProducts(extra: Record<string, string | number> = {}): Promise<Product[]> {
  const region_id = await regionId();
  const out: MProduct[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await get<{ products: MProduct[]; count: number }>("/store/products", {
      fields: PRODUCT_FIELDS, region_id, limit: 100, offset, order: "created_at", ...extra,
    });
    out.push(...page.products);
    if (out.length >= page.count || !page.products.length) break;
  }
  return out.map(mapProduct);
}

export const medusaAdapter: CommerceAdapter = {
  name: "medusa",
  listProducts: () => fetchProducts(),
  async getProduct(handle) {
    const [p] = await fetchProducts({ handle });
    return p ?? null;
  },
  async listCollections(): Promise<Collection[]> {
    // Collections are shared across brands in one Medusa; show only the
    // ones this brand's channel actually sells.
    const [{ collections }, products] = await Promise.all([
      get<{ collections: MCollection[] }>("/store/collections", { fields: "id,handle,title,metadata,created_at", limit: 100, order: "created_at" }),
      fetchProducts(),
    ]);
    const used = new Set(products.map((p) => p.collection));
    return collections
      .filter((c) => used.has(c.handle))
      .map((c) => ({
        handle: c.handle,
        name: c.title,
        tone: str(c.metadata?.tone) ?? "#B9AE9C",
        image: str(c.metadata?.image),
        label: str(c.metadata?.label) ?? `${c.title} · campaign portrait`,
      }));
  },
};
