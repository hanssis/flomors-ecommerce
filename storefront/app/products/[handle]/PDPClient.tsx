"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Media from "@/components/Media";
import Rail from "@/components/product/Rail";
import { useCart } from "@/components/providers";
import { useSite } from "@/components/site-context";
import { rp, shade } from "@/lib/format";
import type { Collection, Product } from "@/lib/commerce/types";

type GalleryApi = { destroy: () => void };
type GalleryItem = { html: string; thumb: string; src: string; w: number; h: number };
declare global { interface Window { FlmGallery?: { mount: (el: HTMLElement, items: GalleryItem[]) => GalleryApi } } }

const SHOTS = ["Look 1 · front", "Look 2 · back", "Detail · fabric", "Detail · closure", "Flat lay"];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const phHtml = (tone: string, label: string, ink: string) => `<div class="media ph" style="--tone:${tone};--ph-ink:${ink}"><span>${esc(label)}</span></div>`;
const imgHtml = (src: string, alt: string) => `<div class="media"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"></div>`;

export default function PDPClient({ product: p, like, pair, collection }: { product: Product; like: Product[]; pair?: Product; collection?: Collection }) {
  const brand = useSite();
  const { add } = useCart();
  const [ci, setCi] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState(0);
  const [hint, setHint] = useState("");
  const [stickyOn, setStickyOn] = useState(false);
  const galEl = useRef<HTMLDivElement>(null);
  const buyBox = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const c = p.colors[ci];

  // Gallery + zoom viewer (vanilla module, see lib/gallery.js)
  useEffect(() => {
    let api: GalleryApi | null = null, dead = false;
    (async () => {
      await import("@/lib/gallery.js");
      if (dead || !galEl.current || !window.FlmGallery) return;
      const tones = [c.hex, shade(c.hex, -0.1), shade(c.hex, 0.18), shade(c.hex, -0.2), shade(c.hex, 0.3)];
      const items = SHOTS.map((l, i) => {
        const src = c.images[i];
        const label = `${p.name} ${c.name} · ${l}`;
        const ink = "rgba(255,255,255,.72)";
        return { html: src ? imgHtml(src, label) : phHtml(tones[i], label, ink), thumb: src ? imgHtml(src, "") : phHtml(tones[i], "", ink), src: src || "", w: 2400, h: 3200 };
      });
      api = window.FlmGallery.mount(galEl.current, items);
    })();
    return () => { dead = true; api?.destroy(); };
  }, [p.name, c]);

  useEffect(() => {
    const on = () => setStickyOn(!!buyBox.current && buyBox.current.getBoundingClientRect().bottom < 0);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const addToBag = () => {
    if (!size) { setHint("Please select a size."); document.querySelector(".size-opts")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    add({ handle: p.handle, name: p.name, color: c.name, hex: c.hex, image: c.images[0], size, price: p.price }, qty);
  };
  const showTab = (k: number, scroll = false) => { setTab(k); if (scroll) tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <>
      <div className="pdp2">
        <div className="pdp2-gallery"><div ref={galEl} /></div>
        <div className="pdp2-info">
          <p className="crumbs"><Link href="/">Home</Link> / <Link href={`/shop?cat=${encodeURIComponent(p.category)}`}>{p.category}</Link> / {p.name}</p>
          <div className="pdp-info">
            <div style={{ display: "grid", gap: 10 }}>
              {p.badge ? <span className="kicker" style={{ color: "var(--c-accent)" }}>{p.badge} · ships in up to 2 weeks</span> : p.isNew ? <span className="kicker" style={{ color: "var(--c-accent)" }}>New arrival</span> : null}
              <h1>{p.name} - {c.name}</h1>
              <div className="price">{rp(p.price)}</div>
              <p className="pdp-sub">{p.material ? `${p.material} · ` : ""}{collection?.name} collection</p>
            </div>
            <div>
              <div className="opt-label"><span>Color: <b>{c.name}</b></span></div>
              <div className="color-opts">
                {p.colors.map((x, i) => (
                  <button key={x.name} type="button" className={`sel-mark${i === ci ? " on" : ""}`} aria-pressed={i === ci} aria-label={x.name} onClick={() => setCi(i)}>
                    <Media tone={x.hex} src={x.images[0]} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="opt-label"><span>Size: <b>{size ?? "Select"}</b></span><button type="button" onClick={() => showTab(2, true)}>Size guide</button></div>
              <div className="size-opts">{p.sizes.map((s) => {
                const out = !!p.variants && !p.variants.some((v) => v.color === c.name && v.size === s && v.available);
                return <button key={s} type="button" disabled={out} aria-label={out ? `${s}, sold out` : s} className={`chip${size === s ? " on" : ""}${out ? " out" : ""}`} onClick={() => { setSize(s); setHint(""); }}>{s}</button>;
              })}</div>
              <p className="size-hint">{hint}</p>
            </div>
            <div className="buy" ref={buyBox}>
              <div className="buy-row">
                <div className="qty lg"><button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button><span>{qty}</span><button type="button" onClick={() => setQty(Math.min(10, qty + 1))} aria-label="More">+</button></div>
                <button type="button" className="btn btn-soft" onClick={addToBag}>Add to bag</button>
              </div>
              <button type="button" className="btn btn-dark btn-block" onClick={addToBag}>Buy it now</button>
            </div>
            {pair && (
              <div className="pair"><h4>Pair it with</h4>
                <div className="pair-item">
                  <Media tone={pair.colors[0].hex} src={pair.colors[0].images[0]} />
                  <div><Link href={`/products/${pair.handle}`}>{pair.name}</Link><div className="price">{rp(pair.price)}</div></div>
                  <Link className="text-btn" style={{ fontSize: 12 }} href={`/products/${pair.handle}`}>View</Link>
                </div>
              </div>
            )}
            <ul className="usp">
              <li><Icon name="truck" sw={1.4} />Free shipping on orders above {rp(brand.freeShippingFrom)}</li>
              <li><Icon name="swap" sw={1.4} />7-day size exchange</li>
              <li><Icon name="star" sw={1.4} />Earn member points on this piece</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="ptabs" data-reveal ref={tabsRef}>
          <div className="tabs" role="tablist">
            {["Description", "Details", "Size & Care"].map((t, i) => <button key={t} type="button" role="tab" aria-selected={tab === i} className={tab === i ? "on" : ""} onClick={() => showTab(i)}>{t}</button>)}
          </div>
          <div className="ptab-body">
            {tab === 0 && <p>{p.description || `The ${p.name} is cut for an easy, polished fit — made to move from workday to dinner.`}</p>}
            {tab === 1 && <><ul>{(p.details || ["Premium woven fabrication", "Relaxed fit", "Fully lined", "Designed in Jakarta"]).map((d) => <li key={d}>{d}</li>)}</ul>{p.material && <p style={{ marginTop: 12 }}>Material: {p.material}</p>}</>}
            {tab === 2 && (
              <>
                <div className="scroll"><table className="size-table">
                  <thead><tr><th></th>{p.sizes.map((s) => <th key={s}>{s}</th>)}</tr></thead>
                  <tbody>{(p.sizeChart || [{ label: "Bust", values: {} }, { label: "Length", values: {} }]).map((r) => <tr key={r.label}><td>{r.label}</td>{p.sizes.map((s) => <td key={s}>{r.values[s] ?? "–"}</td>)}</tr>)}</tbody>
                </table></div>
                <p className="meta" style={{ marginTop: 8 }}>Measured by hand; allow 1–2 cm difference. <Link className="link-u" href="/pages/size-guide">Full size guide</Link></p>
                <p style={{ marginTop: 16 }}>{p.care || "Hand wash cold · Do not bleach · Hang dry · Low-heat iron"}</p>
              </>
            )}
          </div>
        </div>
        {collection && (
          <section className="section">
            <div className="inspo" data-reveal>
              <h2 className="h2">Inspiration</h2>
              <Media tone={collection.tone} label={`${collection.name} · campaign, full width`} src={collection.image} className="wide" />
              <p>The {collection.name} collection is designed for days that run into evenings: easy shapes, considered fabrics, and details you notice up close.</p>
            </div>
          </section>
        )}
        <section className="section"><Rail title="You may also like" products={like} cols="c4" /></section>
      </div>

      <div className={`mobile-atc${stickyOn ? " on" : ""}`}>
        <div style={{ flex: 1, fontSize: 13 }}><b style={{ fontWeight: 500 }}>{p.name}</b><br />{rp(p.price)}{size ? ` · ${size}` : ""}</div>
        <button type="button" className="btn btn-soft" onClick={addToBag}>Add to bag</button>
      </div>
    </>
  );
}
