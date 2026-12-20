import "server-only";
import { cache } from "react";
import { CMS_URL, CONTENT_TAG, SITE_KEY } from "./site";

/* Content pages and Journal stories from the CMS "Pages" collection. */

export type RichNode = { type: string; text?: string; format?: number | string; tag?: string; listType?: string; url?: string; fields?: { url?: string; newTab?: boolean }; children?: RichNode[] };

export type PageBlock =
  | { blockType: "text"; id?: string; body?: { root?: RichNode } }
  | { blockType: "faq"; id?: string; title?: string; items?: { id?: string; question: string; answer: string }[] }
  | { blockType: "table"; id?: string; title?: string; rows?: string; note?: string }
  | { blockType: "contact"; id?: string; items?: { id?: string; label: string; value: string; href?: string }[] };

export type Page = {
  slug: string;
  title: string;
  kind: "page" | "journal";
  intro?: string;
  date?: string;
  cover?: string;
  coverCard?: string;
  coverAlt?: string;
  layout: PageBlock[];
};

type Raw = Record<string, unknown> & { cover?: { url?: string; alt?: string; sizes?: Record<string, { url?: string | null }> } | number | null };

const abs = (u?: string | null) => (!u ? undefined : u.startsWith("http") ? u : `${CMS_URL}${u}`);

function map(r: Raw): Page {
  const c = r.cover && typeof r.cover === "object" ? r.cover : undefined;
  return {
    slug: String(r.slug),
    title: String(r.title ?? ""),
    kind: r.kind === "journal" ? "journal" : "page",
    intro: typeof r.intro === "string" ? r.intro : undefined,
    date: typeof r.date === "string" ? r.date : undefined,
    cover: abs(c?.url),
    coverCard: abs(c?.sizes?.card?.url || c?.url),
    coverAlt: c?.alt || undefined,
    layout: Array.isArray(r.layout) ? (r.layout as PageBlock[]) : [],
  };
}

async function find(where: string, limit: number, sort = "-date"): Promise<Page[]> {
  if (!CMS_URL) return [];
  const q = `where%5Btenant.key%5D%5Bequals%5D=${encodeURIComponent(SITE_KEY)}&${where}&depth=1&limit=${limit}&sort=${sort}`;
  const res = await fetch(`${CMS_URL}/api/pages?${q}`, { next: { revalidate: 300, tags: [CONTENT_TAG] }, headers: { accept: "application/json" } });
  // 404: this CMS has no Pages collection yet (older version) — treat as no pages.
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`CMS pages -> ${res.status}`);
  const json = (await res.json()) as { docs?: Raw[] };
  return (json.docs ?? []).map(map);
}

const kindIs = (k: string) => `where%5Bkind%5D%5Bequals%5D=${k}`;
const slugIs = (s: string) => `where%5Bslug%5D%5Bequals%5D=${encodeURIComponent(s)}`;

export const getPage = cache(async (slug: string, kind: "page" | "journal") => (await find(`${slugIs(slug)}&${kindIs(kind)}`, 1))[0] ?? null);
export const listPages = cache((kind: "page" | "journal") => find(kindIs(kind), 100, kind === "journal" ? "-date" : "title"));

export function formatDate(d?: string) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}
