"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Media from "../Media";
import type { Slide } from "@/lib/brand-types";

const Split = ({ text }: { text: string }) => (
  <span className="split">{text.split(" ").map((w, i) => <span key={i} style={{ ["--i" as string]: i }}>{w}</span>)}</span>
);

export default function Hero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const prog = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const restartProgress = useCallback(() => {
    const p = prog.current; if (!p || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    p.style.transition = "none"; p.style.width = "0"; void p.offsetWidth;
    p.style.transition = "width 6s linear"; p.style.width = "100%";
  }, []);
  const start = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
  }, [slides.length]);

  useEffect(() => { start(); return () => { if (timer.current) clearInterval(timer.current); }; }, [start]);
  useEffect(() => { restartProgress(); }, [i, restartProgress]);

  return (
    <section className="hero" aria-roledescription="carousel">
      {slides.map((s, k) => (
        <div key={s.title} className={`slide${k === i ? " on" : ""}`} aria-hidden={k !== i}>
          <Media tone={s.tone} label={s.label} src={s.image} srcMobile={s.imageMobile} className="wide" eager={k === 0} />
          <div className="slide-copy">
            <p className="kicker">{s.kicker}</p>
            <h2><Split text={s.title} /></h2>
            <Link className="text-btn" href={s.href} tabIndex={k === i ? 0 : -1}>{s.cta}</Link>
          </div>
        </div>
      ))}
      <div className="dots">
        {slides.map((s, k) => <button key={s.title} type="button" className={k === i ? "on" : ""} aria-label={`Slide ${k + 1}`} onClick={() => { setI(k); start(); }} />)}
      </div>
      <i className="progress" ref={prog} />
    </section>
  );
}
