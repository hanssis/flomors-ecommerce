"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/* ---------- UI: panels (menu, cart, search, filter, news) + toast ---------- */
type Panel = "menu" | "cart" | "search" | "filter" | "news" | null;
type UI = { panel: Panel; open: (p: Exclude<Panel, null>) => void; close: () => void; toast: (m: string) => void; toastMsg: string; toastOn: boolean };
const UICtx = createContext<UI | null>(null);
export const useUI = () => useContext(UICtx)!;

/* ---------- Cart (snapshot lines, persisted in localStorage) ---------- */
export type CartLine = { key: string; handle: string; name: string; color: string; hex: string; image?: string; size: string; price: number; qty: number };
type Cart = { lines: CartLine[]; count: number; subtotal: number; add: (l: Omit<CartLine, "key" | "qty">, qty?: number) => void; setQty: (key: string, qty: number) => void; remove: (key: string) => void };
const CartCtx = createContext<Cart | null>(null);
export const useCart = () => useContext(CartCtx)!;

const KEY = "flm_cart_v1";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = useCallback((p: Exclude<Panel, null>) => setPanel(p), []);
  const close = useCallback(() => setPanel(null), []);
  const toast = useCallback((m: string) => {
    setToastMsg(m); setToastOn(true);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setToastOn(false), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = panel ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  const [lines, setLines] = useState<CartLine[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v) setLines(JSON.parse(v)); } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => { if (loaded.current) { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} } }, [lines]);

  const add: Cart["add"] = useCallback((l, qty = 1) => {
    const key = `${l.handle}|${l.color}|${l.size}`;
    setLines((cur) => {
      const hit = cur.find((x) => x.key === key);
      return hit ? cur.map((x) => (x.key === key ? { ...x, qty: x.qty + qty } : x)) : [...cur, { ...l, key, qty }];
    });
    setPanel("cart");
  }, []);
  const setQty = useCallback((key: string, qty: number) => setLines((cur) => (qty < 1 ? cur.filter((x) => x.key !== key) : cur.map((x) => (x.key === key ? { ...x, qty } : x)))), []);
  const remove = useCallback((key: string) => setLines((cur) => cur.filter((x) => x.key !== key)), []);

  const cart = useMemo<Cart>(() => ({
    lines, add, setQty, remove,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.qty, 0),
  }), [lines, add, setQty, remove]);

  const ui = useMemo<UI>(() => ({ panel, open, close, toast, toastMsg, toastOn }), [panel, open, close, toast, toastMsg, toastOn]);

  return <UICtx.Provider value={ui}><CartCtx.Provider value={cart}>{children}</CartCtx.Provider></UICtx.Provider>;
}
