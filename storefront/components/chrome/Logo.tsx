"use client";
import Link from "next/link";
import { useSite } from "@/components/site-context";

/* Image logo when the CMS has one, otherwise the wordmark text.
   A recoloured logo is drawn as a CSS mask filled with currentColor, so it
   turns white over photos and dark on light backgrounds like the text does. */
export default function Logo({ size, onClick }: { size?: number; onClick?: () => void }) {
  const site = useSite();
  const logo = site.logo;
  if (!logo) {
    return <Link className="logo" href="/" onClick={onClick} style={size ? { fontSize: size } : undefined}>{site.wordmark}</Link>;
  }
  const h = size ? Math.round(logo.displayHeight * (size / 22)) : logo.displayHeight;
  const w = Math.round((logo.width / logo.height) * h);
  return (
    <Link className="logo logo-img" href="/" onClick={onClick} aria-label={site.name}>
      {logo.recolor ? (
        <span aria-hidden="true" style={{ width: w, height: h, WebkitMaskImage: `url("${logo.url}")`, maskImage: `url("${logo.url}")` }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.url} alt="" width={w} height={h} />
      )}
    </Link>
  );
}
