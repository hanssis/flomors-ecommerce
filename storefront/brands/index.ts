import type { Brand } from "@/lib/brand-types";
import flomors from "./flomors";

/* Register each brand here. The active one is picked by NEXT_PUBLIC_BRAND
   (set per Vercel project). Its tokens.css is copied by scripts/use-theme.mjs. */
const BRANDS: Record<string, Brand> = { flomors };

export const brand: Brand = BRANDS[process.env.NEXT_PUBLIC_BRAND || "flomors"] ?? flomors;
