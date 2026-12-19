"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { useCart, useUI } from "../providers";
import { useSite } from "@/components/site-context";
import Logo from "./Logo";

export default function Masthead() {
  const brand = useSite();
  const path = usePathname();
  const { open } = useUI();
  const { count } = useCart();
  const [atTop, setAtTop] = useState(true);
  const [wide, setWide] = useState(true);
  const [ann, setAnn] = useState({ i: 0, prev: -1 });

  useEffect(() => {
    const on = () => { setAtTop(window.scrollY < 40); setWide(window.innerWidth > 900); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [path]);

  const n = brand.announcements.length;
  const go = (d: number) => setAnn((a) => ({ i: (a.i + d + n) % n, prev: a.i }));
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go(1), 4500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const home = path === "/";
  const product = path.startsWith("/products/");
  const over = home && atTop;
  const clear = product && atTop && wide;
  const cls = over ? "over" : clear ? "clear" : "solid";

  return (
    <div className={`masthead ${cls}`}>
      <div className="topbar">
        <div className="soc">
          {brand.socials.map((s) => <a key={s.label} href={s.href} aria-label={s.label}><Icon name={s.icon} sw={1.6} /></a>)}
        </div>
        <div className="ann">
          <button type="button" onClick={() => go(-1)} aria-label="Previous announcement"><Icon name="prev" size={10} /></button>
          <div className="ann-track" aria-live="polite">
            {brand.announcements.map((a, i) => <p key={a} className={i === ann.i ? "on" : i === ann.prev ? "out" : ""}>{a}</p>)}
          </div>
          <button type="button" onClick={() => go(1)} aria-label="Next announcement"><Icon name="next" size={10} /></button>
        </div>
        <div className="loc"><button type="button">English</button><button type="button">Indonesia (IDR Rp)</button></div>
      </div>
      <header className="header">
        <div className="header-l">
          <button className="icon-btn burger" type="button" onClick={() => open("menu")} aria-label="Open menu"><Icon name="menu" /></button>
          <Logo />
        </div>
        {home && (
          <nav className="vnav" aria-label="Main">
            {brand.nav.map((n) => <Link key={n.label} href={n.href} className={n.tone === "sale" ? "sale" : ""}>{n.label}</Link>)}
          </nav>
        )}
        <div className="header-r">
          <button className="icon-btn" type="button" onClick={() => open("search")} aria-label="Search"><Icon name="search" /></button>
          <a className="icon-btn hide-m" href="#" aria-label="Account"><Icon name="user" /></a>
          <a className="icon-btn hide-m" href="#" aria-label="Wishlist"><Icon name="heart" /></a>
          <button className="icon-btn" type="button" onClick={() => open("cart")} aria-label={`Cart, ${count} items`}>
            <Icon name="bag" /><span className="count" data-n={count}>{count}</span>
          </button>
        </div>
      </header>
    </div>
  );
}
