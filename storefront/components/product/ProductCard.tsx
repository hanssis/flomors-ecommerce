"use client";
import Link from "next/link";
import { useState } from "react";
import Media from "../Media";
import { useCart } from "../providers";
import { lum, rp, shade } from "@/lib/format";
import type { Product } from "@/lib/commerce/types";

/* Swatches sit under the image so they never collide with Quick add.
   Hover previews a colour, click/tap selects it; Quick add uses the selection. */
export default function ProductCard({ product: p, initialColor = 0 }: { product: Product; initialColor?: number }) {
  const { add } = useCart();
  const [sel, setSel] = useState(initialColor);
  const [hover, setHover] = useState<number | null>(null);
  const ci = hover ?? sel;
  const c = p.colors[ci];
  const href = `/products/${p.handle}`;
  return (
    <article className="card">
      <div className="card-fig">
        <Link className="card-link" href={href} aria-label={`${p.name} ${c.name}`}>
          <Media tone={c.hex} label={`${p.name} · ${c.name}`} src={c.images[0]} />
          <Media tone={shade(c.hex, lum(c.hex) > 0.5 ? -0.14 : 0.14)} label="Look 2 · on body" src={c.images[1]} className="alt" />
        </Link>
        {p.badge ? <span className="badge">{p.badge}</span> : p.isNew ? <span className="badge">New</span> : null}
        <div className="quick">
          <p>Quick add · <span>{c.name}</span></p>
          <div>
            {p.sizes.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => add({ handle: p.handle, name: p.name, color: c.name, hex: c.hex, image: c.images[0], size: s, price: p.price })}>{s}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="card-info">
        <div className="card-sw" role="radiogroup" aria-label="Color" onMouseLeave={() => setHover(null)}>
          {p.colors.slice(0, 5).map((x, i) => (
            <button key={x.name} type="button" role="radio" aria-checked={i === sel} aria-label={x.name} title={x.name}
              className={`sw sel-mark${i === sel ? " on" : ""}`} style={{ ["--sw" as string]: x.hex }}
              onMouseEnter={() => setHover(i)} onClick={() => setSel(i)} />
          ))}
          {p.colors.length > 5 && <span className="more">+{p.colors.length - 5}</span>}
        </div>
        <Link className="card-name" href={href}>{p.name} <span>{c.name}</span></Link>
        <div className="price">{rp(p.price)}</div>
      </div>
    </article>
  );
}
