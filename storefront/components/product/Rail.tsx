"use client";
import { useEffect, useId, useRef, useState } from "react";
import Icon from "../Icon";
import ProductCard from "./ProductCard";
import type { Product } from "@/lib/commerce/types";

export function useRail() {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const upd = () => setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 });
    upd();
    el.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    return () => { el.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); };
  }, []);
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return { ref, edge, by };
}

export function RailNav({ edge, by }: { edge: { start: boolean; end: boolean }; by: (d: number) => void }) {
  return (
    <div className="car-nav">
      <button type="button" onClick={() => by(-1)} disabled={edge.start} aria-label="Previous"><Icon name="prev" /></button>
      <button type="button" onClick={() => by(1)} disabled={edge.end} aria-label="Next"><Icon name="next" /></button>
    </div>
  );
}

/* Section with a heading, optional "View all" and a scroll-snapping product rail. */
export default function Rail({ title, products, cols = "", viewAll, meta }: { title?: string; products: Product[]; cols?: "" | "c4" | "c3"; viewAll?: string; meta?: string }) {
  const { ref, edge, by } = useRail();
  const id = useId();
  return (
    <>
      <div className="sec-head" data-reveal>
        {title ? <h2 className="h2">{title}</h2> : <p className="meta">{meta}</p>}
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {viewAll && <a className="text-btn" href={viewAll}>View all</a>}
          <RailNav edge={edge} by={by} />
        </div>
      </div>
      <div className="carousel" data-reveal style={{ ["--d" as string]: 100 }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") by(1); if (e.key === "ArrowLeft") by(-1); }}>
        <div className={`track ${cols}`} ref={ref} id={id}>
          {products.map((p) => <ProductCard key={p.handle} product={p} />)}
        </div>
      </div>
    </>
  );
}
