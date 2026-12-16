export const rp = (n: number) => "Rp" + Number(n).toLocaleString("id-ID");

export function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/* Mix a hex colour toward black (amt < 0) or white (amt > 0). */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const ch = (s: number) => Math.round(((n >> s) & 255) * (1 - p) + t * p);
  return "#" + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("");
}
