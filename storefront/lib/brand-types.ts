import type { Collection, Product } from "./commerce/types";

export type NavGroup = { title: string; links: { label: string; href: string }[] };
export type NavItem = { label: string; href: string; groups?: NavGroup[]; tone?: "sale" };
export type Slide = { kicker: string; title: string; cta: string; href: string; tone: string; label: string; image?: string; imageMobile?: string };
export type Tile = { kicker: string; title: string; cta: string; href: string; tone: string; label: string; image?: string };
export type StorySlide = { title: string; body: string; cta: string; href: string; tone: string; label: string; image?: string; imageMobile?: string };
export type Post = { date: string; title: string; excerpt: string; href: string; tone: string; label: string; image?: string };

/* Everything brand-specific lives in /brands/<id>. A new business = a new folder. */
export type Brand = {
  id: string;
  name: string;
  wordmark: string;
  tagline: string;
  description: string;
  announcements: string[];
  nav: NavItem[];
  socials: { label: string; href: string; icon: "ig" | "pin" | "tt" }[];
  footer: { title: string; links: { label: string; href: string }[] }[];
  payments: string[];
  freeShippingFrom: number;
  home: {
    hero: Slide[];
    promo: Tile & { body: string };
    tiles: Tile[];
    story: StorySlide[];
    journal: Post[];
  };
  popup: { kicker: string; title: string; body: string; tone: string; image?: string; enabled?: boolean };
  /* Optional image logo (from the CMS). Without it the wordmark text is shown. */
  logo?: { url: string; width: number; height: number; recolor: boolean; displayHeight: number };
  favicon?: string;
  shareImage?: string;
  seed: { products: Product[]; collections: Collection[] };
};

/** What pages and components receive: the brand minus its seed catalogue. */
export type Site = Omit<Brand, "seed">;
