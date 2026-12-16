// Copies the active brand's tokens into app/theme.generated.css.
// Pick a brand with THEME=<folder in /brands> (default: flomors).
import { copyFileSync, existsSync } from "node:fs";
const theme = process.env.BRAND || process.env.NEXT_PUBLIC_BRAND || "flomors";
const src = new URL(`../brands/${theme}/tokens.css`, import.meta.url);
if (!existsSync(src)) { console.error(`Theme "${theme}" not found in /brands`); process.exit(1); }
copyFileSync(src, new URL("../app/theme.generated.css", import.meta.url));
console.log(`Theme: ${theme}`);
