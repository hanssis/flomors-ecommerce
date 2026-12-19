"use client";
import Link from "next/link";
import Icon from "../Icon";
import { useUI } from "../providers";
import { useSite } from "@/components/site-context";

export default function Footer() {
  const brand = useSite();
  const { toast } = useUI();
  return (
    <footer className="footer">
      <div className="f-cols">
        {brand.footer.map((c) => (
          <div key={c.title}><h4>{c.title}</h4>{c.links.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}</div>
        ))}
        <div className="f-news">
          <h4>Subscribe to our newsletter</h4>
          <p>Stay up to date with {brand.name}: new collections, restocks and private sales.</p>
          <form onSubmit={(e) => { e.preventDefault(); (e.target as HTMLFormElement).reset(); toast(`Subscribed. Welcome to ${brand.name}.`); }}>
            <input type="email" required placeholder="Email address" aria-label="Email address" />
            <button type="submit" aria-label="Subscribe"><Icon name="arrow" size={16} /></button>
          </form>
        </div>
      </div>
      <div className="f-mid">{brand.socials.map((s) => <a key={s.label} className="icon-btn" href={s.href} aria-label={s.label}><Icon name={s.icon} sw={1.6} /></a>)}</div>
      <div className="f-bot">
        <span>English · Indonesia (IDR Rp)</span>
        <div className="pays">{brand.payments.map((p) => <span key={p}>{p}</span>)}</div>
        <span>© {new Date().getFullYear()} {brand.name}. All rights reserved.</span>
      </div>
      <p className="proto-note">Preview build. Product data is sample data until the commerce backend is connected; photos are placeholders.</p>
    </footer>
  );
}
