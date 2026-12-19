"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "../Icon";
import Media from "../Media";
import { useCart, useUI } from "../providers";
import { useSite } from "@/components/site-context";
import Logo from "./Logo";
import { rp } from "@/lib/format";
import type { Product } from "@/lib/commerce/types";

export function Scrim() {
  const { panel, close } = useUI();
  const on = panel === "menu" || panel === "cart" || panel === "filter";
  return <div className={`scrim${on ? " on" : ""}`} onClick={close} />;
}

/* Close any open panel when the route changes. */
export function RouteWatcher() {
  const path = usePathname();
  const { close } = useUI();
  useEffect(() => { close(); }, [path, close]);
  return null;
}

export function MenuDrawer() {
  const brand = useSite();
  const { panel, close } = useUI();
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const on = panel === "menu";
  return (
    <aside className={`drawer left${on ? " on" : ""}`} aria-label="Menu" aria-hidden={!on}>
      <div className="drawer-head">
        <Logo size={18} onClick={close} />
        <button className="icon-btn" type="button" onClick={close} aria-label="Close menu"><Icon name="close" /></button>
      </div>
      <div className="drawer-body">
        {brand.nav.map((n, i) => n.groups ? (
          <div key={n.label} className={`menu-item${openIdx === i ? " open" : ""}`}>
            <button type="button" aria-expanded={openIdx === i} onClick={() => setOpenIdx(openIdx === i ? null : i)}>{n.label}<Icon name="plus" /></button>
            <div className="menu-sub"><div>
              {n.groups.map((g) => (
                <div className="grp" key={g.title}><h4>{g.title}</h4>{g.links.map((l) => <Link key={l.label} href={l.href} onClick={close}>{l.label}</Link>)}</div>
              ))}
            </div></div>
          </div>
        ) : (
          <div key={n.label} className="menu-item"><Link href={n.href} onClick={close}>{n.label}</Link></div>
        ))}
        <div className="menu-feature">
          <Media tone={brand.home.hero[0].tone} label="Menu feature · campaign" ratio="var(--ar-promo)" className="wide" src={brand.home.hero[0].image} />
          <Link className="text-btn" href={brand.home.hero[0].href} onClick={close} style={{ justifySelf: "start" }}>{brand.home.hero[0].cta}</Link>
        </div>
      </div>
    </aside>
  );
}

export function CartDrawer() {
  const brand = useSite();
  const { panel, close, toast } = useUI();
  const { lines, count, subtotal, setQty, remove } = useCart();
  const on = panel === "cart";
  const left = brand.freeShippingFrom - subtotal;
  return (
    <aside className={`drawer right${on ? " on" : ""}`} aria-label="Cart" aria-hidden={!on}>
      <div className="drawer-head"><h3>Your bag ({count})</h3><button className="icon-btn" type="button" onClick={close} aria-label="Close cart"><Icon name="close" /></button></div>
      <div className="drawer-body">
        {!lines.length ? (
          <div className="cart-empty"><p>Your bag is empty.</p><Link className="btn btn-dark" href="/shop" onClick={close}>Continue shopping</Link></div>
        ) : lines.map((l) => (
          <div className="cart-line" key={l.key}>
            <Media tone={l.hex} src={l.image} />
            <div>
              <h4><Link href={`/products/${l.handle}`} onClick={close}>{l.name}</Link></h4>
              <p className="meta">{l.color} · Size {l.size}</p>
              <div className="qty"><button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Less">−</button><span>{l.qty}</span><button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label="More">+</button></div><br />
              <button type="button" className="rm" onClick={() => remove(l.key)}>Remove</button>
            </div>
            <div className="price">{rp(l.price * l.qty)}</div>
          </div>
        ))}
      </div>
      {!!lines.length && (
        <div className="drawer-foot">
          <div><p className="meta">{left > 0 ? `Add ${rp(left)} more for free shipping` : "You have free shipping"}</p><div className="ship-bar"><i style={{ width: `${Math.min(100, (subtotal / brand.freeShippingFrom) * 100)}%` }} /></div></div>
          <div className="subtotal"><span>Subtotal</span><span>{rp(subtotal)}</span></div>
          <p className="meta">Taxes and shipping calculated at checkout.</p>
          <button type="button" className="btn btn-dark btn-block" onClick={() => toast("Checkout (Xendit) connects in the next phase.")}>Checkout</button>
        </div>
      )}
    </aside>
  );
}

export function SearchPanel({ products }: { products: Product[] }) {
  const brand = useSite();
  const { panel, close } = useUI();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const on = panel === "search";
  useEffect(() => { if (on) setTimeout(() => input.current?.focus(), 300); }, [on]);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? products.filter((p) => `${p.name} ${p.category} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase().includes(k)) : products.slice(0, 6);
  }, [q, products]);
  return (
    <div className={`search${on ? " on" : ""}`} aria-hidden={!on}>
      <div className="search-row">
        <input ref={input} type="search" placeholder={`Search ${brand.name}`} aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="icon-btn" type="button" onClick={close} aria-label="Close search"><Icon name="close" /></button>
      </div>
      <div className="search-res">
        <p className="meta" style={{ gridColumn: "1/-1" }}>{q ? `${list.length} results` : "Popular now"}</p>
        {list.map((p) => (
          <Link key={p.handle} href={`/products/${p.handle}`} onClick={close} style={{ display: "grid", gap: 8 }}>
            <Media tone={p.colors[0].hex} label={p.name} src={p.colors[0].images[0]} ratio="var(--ar-product)" />
            <span style={{ fontSize: 13 }}>{p.name}<br /><span className="meta">{rp(p.price)}</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function NewsletterModal() {
  const brand = useSite();
  const path = usePathname();
  const { panel, open, close, toast } = useUI();
  const on = panel === "news";
  useEffect(() => {
    if (path !== "/" || brand.popup.enabled === false) return;
    let seen = false;
    try { seen = !!localStorage.getItem("flm_news"); } catch {}
    if (seen) return;
    const t = setTimeout(() => open("news"), 9000);
    return () => clearTimeout(t);
  }, [path, open, brand.popup.enabled]);
  const dismiss = () => { try { localStorage.setItem("flm_news", "1"); } catch {} close(); };
  return (
    <div className={`modal${on ? " on" : ""}`} aria-hidden={!on} role="dialog" aria-labelledby="newsTitle">
      <div className="modal-scrim" onClick={dismiss} />
      <div className="modal-box">
        <button className="icon-btn modal-x" type="button" onClick={dismiss} aria-label="Close"><Icon name="close" /></button>
        <Media tone={brand.popup.tone} label="Popup · lifestyle" className="wide" src={brand.popup.image} alt="" />
        <form className="modal-copy" onSubmit={(e) => { e.preventDefault(); dismiss(); toast("Thank you. Your welcome code is on its way."); }}>
          <p className="meta">{brand.popup.kicker}</p>
          <h3 id="newsTitle">{brand.popup.title}</h3>
          <p className="pdp-sub">{brand.popup.body}</p>
          <input className="field" type="email" required placeholder="Your email address" aria-label="Email address" />
          <button className="btn btn-dark btn-block" type="submit">Join now</button>
        </form>
      </div>
    </div>
  );
}

export function Toast() {
  const { toastMsg, toastOn } = useUI();
  return <div className={`toast${toastOn ? " on" : ""}`} role="status">{toastMsg}</div>;
}

export function Loader() {
  const brand = useSite();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    const fin = () => setTimeout(() => setDone(true), Math.max(0, 1100 - (performance.now() - t0)));
    (document.fonts?.ready ?? Promise.resolve()).then(fin);
    const hard = setTimeout(() => setDone(true), 3000);
    return () => clearTimeout(hard);
  }, []);
  const letters = brand.wordmark.split("");
  return (
    <div className={`loader${done ? " done" : ""}`} aria-hidden="true">
      <div>
        {brand.logo ? (
          <div className="loader-mark loader-logo"><span style={{ ["--i" as string]: 0, width: Math.round((brand.logo.width / brand.logo.height) * brand.logo.displayHeight * 2), height: brand.logo.displayHeight * 2, ...(brand.logo.recolor ? { WebkitMaskImage: `url("${brand.logo.url}")`, maskImage: `url("${brand.logo.url}")` } : { backgroundImage: `url("${brand.logo.url}")` }) }} className={brand.logo.recolor ? "masked" : "plain"} /></div>
        ) : (
          <div className="loader-mark">{letters.map((c, i) => <span key={i} style={{ ["--i" as string]: i }}>{c}</span>)}</div>
        )}
        <div className="loader-bar"><i /></div>
      </div>
    </div>
  );
}

/* Scroll-reveal for [data-reveal] blocks, re-run on every route. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    const scan = () => document.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => (reduce ? el.classList.add("in") : io.observe(el)));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
