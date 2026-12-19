"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "@/components/Icon";
import ProductCard from "@/components/product/ProductCard";
import { useUI } from "@/components/providers";
import { useSite } from "@/components/site-context";
import type { Collection, Product } from "@/lib/commerce/types";

type Key = "cat" | "fam" | "col";
const SORTS: [string, string][] = [["featured", "Featured"], ["new", "Newest"], ["low", "Price, low to high"], ["high", "Price, high to low"]];

export default function ShopClient({ products, collections, initial }: { products: Product[]; collections: Collection[]; initial: { cat: string; col: string; sort: string } }) {
  const brand = useSite();
  const { panel, open, close } = useUI();
  const [f, setF] = useState<Record<Key, Set<string>>>(() => ({ cat: new Set(initial.cat ? [initial.cat] : []), fam: new Set(), col: new Set(initial.col ? [initial.col] : []) }));
  const [sort, setSort] = useState(initial.sort);
  const [floatOn, setFloatOn] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  // Nav links change the query string while staying on /shop.
  useEffect(() => {
    setF({ cat: new Set(initial.cat ? [initial.cat] : []), fam: new Set(), col: new Set(initial.col ? [initial.col] : []) });
    setSort(initial.sort);
  }, [initial.cat, initial.col, initial.sort]);

  useEffect(() => {
    const on = () => setFloatOn(!!bar.current && bar.current.getBoundingClientRect().bottom < 0);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const colName = (h: string) => collections.find((c) => c.handle === h)?.name ?? h;
  const cats = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);
  const fams = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => p.colors.forEach((c) => { if (!m.has(c.family)) m.set(c.family, c.hex); }));
    return [...m.entries()];
  }, [products]);

  const list = useMemo(() => {
    let l = products.filter((p) => (!f.cat.size || f.cat.has(p.category)) && (!f.col.size || f.col.has(p.collection)) && (!f.fam.size || p.colors.some((c) => f.fam.has(c.family))));
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "new") l = [...l].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
    return l;
  }, [products, f, sort]);

  const toggle = (k: Key, v: string) => setF((cur) => { const s = new Set(cur[k]); if (s.has(v)) s.delete(v); else s.add(v); return { ...cur, [k]: s }; });
  const clear = () => setF({ cat: new Set(), fam: new Set(), col: new Set() });
  const chips: [Key, string, string][] = [...[...f.cat].map((v) => ["cat", v, v] as [Key, string, string]), ...[...f.fam].map((v) => ["fam", v, v] as [Key, string, string]), ...[...f.col].map((v) => ["col", v, colName(v)] as [Key, string, string])];
  const title = f.col.size === 1 ? colName([...f.col][0]) : f.cat.size === 1 ? [...f.cat][0] : "Shop";
  const openFilter = (g: Key) => { open("filter"); setTimeout(() => document.getElementById(`fg-${g}`)?.scrollIntoView({ block: "start" }), 60); };
  const on = panel === "filter";

  return (
    <>
      <div className="wrap page-top">
        <div className="plp-title" data-reveal>
          <p className="crumbs"><Link href="/">Home</Link> / {title}</p>
          <h1>{title}</h1>
          <p>{brand.description}</p>
        </div>
        <div className="filterbar" ref={bar}>
          <div className="left">
            <label>Filter:</label>
            <button type="button" className="pill" onClick={() => openFilter("cat")}>Category <Icon name="plus" /></button>
            <button type="button" className="pill" onClick={() => openFilter("fam")}>Color <Icon name="plus" /></button>
            <button type="button" className="pill" onClick={() => openFilter("col")}>Collection <Icon name="plus" /></button>
          </div>
          <div className="left">
            <span className="meta">{list.length} {list.length === 1 ? "piece" : "pieces"}</span>
            <select className="sort" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>Sort: {l}</option>)}
            </select>
          </div>
        </div>
        <div className="active-filters">
          {chips.map(([k, v, l]) => <button key={k + v} type="button" className="pill on" onClick={() => toggle(k, v)}>{l} ✕</button>)}
          {!!chips.length && <button type="button" className="text-btn" style={{ fontSize: 13 }} onClick={clear}>Clear all</button>}
        </div>
        <div className="grid">
          {list.length ? list.map((p, i) => {
            const ci = f.fam.size ? Math.max(0, p.colors.findIndex((c) => f.fam.has(c.family))) : 0;
            return <div key={p.handle + ci} data-reveal style={{ ["--d" as string]: (i % 4) * 70 }}><ProductCard product={p} initialColor={ci} /></div>;
          }) : <p className="empty">No pieces match these filters. <button type="button" className="text-btn" onClick={clear}>Clear filters</button></p>}
        </div>
      </div>

      <button type="button" className={`float-filter${floatOn ? " on" : ""}`} onClick={() => openFilter("cat")}><Icon name="filter" size={14} /> Filter</button>

      <aside className={`drawer right${on ? " on" : ""}`} aria-label="Filter" aria-hidden={!on}>
        <div className="drawer-head"><h3>Filter &amp; sort</h3><button className="icon-btn" type="button" onClick={close} aria-label="Close filter"><Icon name="close" /></button></div>
        <div className="drawer-body">
          <div className="f-group"><h4>Sort</h4>{SORTS.map(([v, l]) => <label key={v} className="check"><input type="radio" name="fsort" checked={sort === v} onChange={() => setSort(v)} />{l}</label>)}</div>
          <div className="f-group" id="fg-cat"><h4>Category</h4>{cats.map((v) => <label key={v} className="check"><input type="checkbox" checked={f.cat.has(v)} onChange={() => toggle("cat", v)} />{v}</label>)}</div>
          <div className="f-group" id="fg-fam"><h4>Color</h4><div className="f-colors">{fams.map(([v, hex]) => <label key={v} className="check"><input type="checkbox" checked={f.fam.has(v)} onChange={() => toggle("fam", v)} /><span className="sw" style={{ ["--sw" as string]: hex }} />{v}</label>)}</div></div>
          <div className="f-group" id="fg-col"><h4>Collection</h4>{collections.map((c) => <label key={c.handle} className="check"><input type="checkbox" checked={f.col.has(c.handle)} onChange={() => toggle("col", c.handle)} />{c.name}</label>)}</div>
        </div>
        <div className="drawer-foot"><div className="buy-row" style={{ gridTemplateColumns: "1fr 1fr" }}><button className="btn btn-line" type="button" onClick={clear}>Clear</button><button className="btn btn-dark" type="button" onClick={close}>Show {list.length} result{list.length === 1 ? "" : "s"}</button></div></div>
      </aside>
    </>
  );
}
