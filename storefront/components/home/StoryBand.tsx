"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Media from "../Media";
import type { StorySlide } from "@/lib/brand-types";

export default function StoryBand({ slides }: { slides: StorySlide[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || slides.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [slides.length]);
  return (
    <div className="story" data-reveal>
      {slides.map((s, k) => (
        <div key={s.title} className={`s-item${k === i ? " on" : ""}`}>
          <Media tone={s.tone} label={s.label} src={s.image} srcMobile={s.imageMobile} className="wide" />
          <div className="story-copy"><h3>{s.title}</h3><p>{s.body}</p><Link className="text-btn" href={s.href} style={{ justifySelf: "start" }}>{s.cta}</Link></div>
        </div>
      ))}
      {slides.length > 1 && <div className="dots">{slides.map((s, k) => <button key={s.title} type="button" className={k === i ? "on" : ""} aria-label={`Story ${k + 1}`} onClick={() => setI(k)} />)}</div>}
    </div>
  );
}
