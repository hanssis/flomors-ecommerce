"use client";
import { createContext, useContext } from "react";
import type { Site } from "@/lib/brand-types";

/* The site content loaded on the server (CMS or brand file), handed to
   client components. Server components call getSite() directly. */
const SiteContext = createContext<Site | null>(null);

export function SiteProvider({ site, children }: { site: Site; children: React.ReactNode }) {
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite() outside <SiteProvider>");
  return site;
}
