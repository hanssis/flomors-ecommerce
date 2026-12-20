import "server-only";
import { cache } from "react";
import { brand } from "@/brands";
import type { NavItem, Post, Site, Slide, StorySlide, Tile } from "./brand-types";

/* Site content: brand identity, header, footer, homepage.
   From Payload CMS when CMS_URL is set, otherwise from /brands/<id>.
   Anything the CMS leaves empty falls back to the brand file, so a half-filled
   CMS never breaks the page. */

export const CONTENT_TAG = "content";
const CMS = (process.env.CMS_URL ?? "").replace(/\/$/, "");
const KEY = process.env.NEXT_PUBLIC_BRAND || brand.id;
export const CMS_URL = CMS;
export const SITE_KEY = KEY;

type Media = { url?: string | null; width?: number | null; height?: number | null; sizes?: Record<string, { url?: string | null }> } | null | number | undefined;
type Row = Record<string, unknown>;

const abs = (u?: string | null) => (!u ? undefined : u.startsWith("http") ? u : `${CMS}${u}`);
const img = (m: Media, size?: string) => {
  if (!m || typeof m !== "object") return undefined;
  return abs((size && m.sizes?.[size]?.url) || m.url);
};
const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);
const list = <T,>(v: unknown, map: (r: Row) => T, fallback: T[]) => (Array.isArray(v) && v.length ? (v as Row[]).map(map) : fallback);

async function cms(path: string): Promise<Row | null> {
  const res = await fetch(`${CMS}${path}`, { next: { revalidate: 300, tags: [CONTENT_TAG] }, headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`CMS ${path} -> ${res.status}`);
  const json = (await res.json()) as { docs?: Row[] };
  return json.docs?.[0] ?? null;
}

const fallback: Site = (({ seed: _seed, ...rest }) => rest)(brand);

function merge(settings: Row | null, home: Row | null): Site {
  const s = settings ?? {};
  const h = home ?? {};
  const b = fallback;
  const logo = s.logo as Media;
  const popup = (s.popup ?? {}) as Row;
  const promo = (h.promo ?? {}) as Row;

  const slide = (r: Row, i: number, base: Slide[]): Slide => ({
    kicker: text(r.kicker, ""), title: text(r.title, base[i]?.title ?? ""), cta: text(r.cta, "Shop now"),
    href: text(r.href, "/shop"), tone: text(r.tone, base[i]?.tone ?? "#B9AE9C"), label: text(r.label, base[i]?.label ?? ""),
    image: img(r.image as Media), imageMobile: img(r.imageMobile as Media),
  });

  return {
    ...b,
    name: text(s.name, b.name),
    wordmark: text(s.wordmark, b.wordmark),
    tagline: text(s.tagline, b.tagline),
    description: text(s.description, b.description),
    logo: logo && typeof logo === "object" && logo.url
      ? { url: abs(logo.url)!, width: logo.width ?? 200, height: logo.height ?? 40, recolor: s.logoRecolor !== false, displayHeight: Number(s.logoHeight) || 22 }
      : undefined,
    favicon: img(s.favicon as Media),
    shareImage: img(s.shareImage as Media),
    announcements: list(s.announcements, (r) => text(r.text, ""), b.announcements).filter(Boolean),
    nav: list<NavItem>(s.nav, (r) => ({
      label: text(r.label, ""), href: text(r.href, "/shop"), tone: r.tone === "sale" ? "sale" : undefined,
      groups: Array.isArray(r.groups) && r.groups.length
        ? (r.groups as Row[]).map((g) => ({ title: text(g.title, ""), links: ((g.links as Row[]) ?? []).map((l) => ({ label: text(l.label, ""), href: text(l.href, "/") })) }))
        : undefined,
    }), b.nav),
    socials: list(s.socials, (r) => ({ label: text(r.label, ""), href: text(r.href, "#"), icon: (["ig", "pin", "tt"].includes(String(r.icon)) ? r.icon : "ig") as "ig" | "pin" | "tt" }), b.socials),
    footer: list(s.footer, (r) => ({ title: text(r.title, ""), links: ((r.links as Row[]) ?? []).map((l) => ({ label: text(l.label, ""), href: text(l.href, "/") })) }), b.footer),
    payments: list(s.payments, (r) => text(r.name, ""), b.payments).filter(Boolean),
    freeShippingFrom: typeof s.freeShippingFrom === "number" ? s.freeShippingFrom : b.freeShippingFrom,
    popup: {
      enabled: popup.enabled !== false,
      kicker: text(popup.kicker, b.popup.kicker), title: text(popup.title, b.popup.title),
      body: text(popup.body, b.popup.body), tone: text(popup.tone, b.popup.tone), image: img(popup.image as Media, "card"),
    },
    home: {
      hero: Array.isArray(h.hero) && h.hero.length ? (h.hero as Row[]).map((r, i) => slide(r, i, b.home.hero)) : b.home.hero,
      promo: h.promo
        ? { ...slide(promo, 0, [b.home.promo]), body: text(promo.body, b.home.promo.body), image: img(promo.image as Media) }
        : b.home.promo,
      tiles: list<Tile>(h.tiles, (r) => ({ ...slide(r, 0, b.home.tiles), image: img(r.image as Media, "card") }), b.home.tiles),
      story: list<StorySlide>(h.story, (r) => ({
        title: text(r.title, ""), body: text(r.body, ""), cta: text(r.cta, "Explore"), href: text(r.href, "/"),
        tone: text(r.tone, "#3D3A35"), label: text(r.label, ""), image: img(r.image as Media), imageMobile: img(r.imageMobile as Media),
      }), b.home.story),
      journal: list<Post>(h.journal, (r) => ({
        date: text(r.date, ""), title: text(r.title, ""), excerpt: text(r.excerpt, ""), href: text(r.href, "/"),
        tone: text(r.tone, "#9C8C78"), label: text(r.label, ""), image: img(r.image as Media, "card"),
      }), b.home.journal),
    },
  };
}

/** Once per request (React cache); the fetches are cached for 5 minutes and refreshed when content is saved. */
export const getSite = cache(async (): Promise<Site> => {
  if (!CMS) return fallback;
  const q = `where%5Btenant.key%5D%5Bequals%5D=${encodeURIComponent(KEY)}&depth=1&limit=1`;
  // If the CMS is down this throws: Next keeps serving the last good page
  // instead of regenerating it with defaults.
  const [settings, home] = await Promise.all([cms(`/api/site-settings?${q}`), cms(`/api/home-page?${q}`)]);
  // Nothing found for this site usually means a wrong or changed site key in the CMS.
  // At runtime, throw so Next keeps the last good page instead of showing placeholders.
  // During a build there is no last good page, so use the defaults.
  if (!settings && !home && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(`CMS has no content for site "${KEY}". Check the site key in the CMS (Sites).`);
  }
  return merge(settings, home);
});
