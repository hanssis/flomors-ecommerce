"use client";
import Link from "next/link";
import { useState } from "react";
import Media from "../Media";
import ProductCard from "../product/ProductCard";
import { RailNav, useRail } from "../product/Rail";
import type { Collection, Product } from "@/lib/commerce/types";

export default function CollectionTabs({ collections, products }: { collections: Collection[]; products: Product[] }) {
  const [active, setActive] = useState(collections[0]?.handle);
  const c = collections.find((x) => x.handle === active) ?? collections[0];
  let list = products.filter((p) => p.collection === c.handle);
  if (list.length < 3) list = list.concat(products.filter((p) => p.collection !== c.handle)).slice(0, 6);
  const { ref, edge, by } = useRail();
  return (
    <section className="section wrap">
      <div className="sec-head" data-reveal><h2 className="h2">Collections</h2><Link className="text-btn" href="/shop">View all</Link></div>
      <div className="tabs" role="tablist" data-reveal>
        {collections.map((x) => (
          <button key={x.handle} type="button" role="tab" aria-selected={x.handle === c.handle} className={x.handle === c.handle ? "on" : ""}
            onClick={() => { setActive(x.handle); ref.current?.scrollTo({ left: 0 }); }}>{x.name}</button>
        ))}
      </div>
      <div className="ctab fade-in" key={c.handle} data-reveal>
        <Link href={`/shop?col=${c.handle}`}><Media tone={c.tone} label={c.label} src={c.image} ratio="var(--ar-campaign)" /></Link>
        <div>
          <div className="sec-head" style={{ marginBottom: 12 }}><p className="meta">{c.name} · {list.length} pieces</p><RailNav edge={edge} by={by} /></div>
          <div className="carousel"><div className="track" ref={ref}>{list.map((p) => <ProductCard key={p.handle} product={p} />)}</div></div>
        </div>
      </div>
    </section>
  );
}
