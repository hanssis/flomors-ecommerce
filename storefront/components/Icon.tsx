const P: Record<string, React.ReactNode> = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" /></>,
  heart: <path d="M12 19.5s-7-4.3-7-9.5a3.8 3.8 0 0 1 7-2.1A3.8 3.8 0 0 1 19 10c0 5.2-7 9.5-7 9.5Z" />,
  bag: <><path d="M5.5 8h13l-1 12h-11l-1-12Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  prev: <path d="M14.5 5 8 12l6.5 7" />,
  next: <path d="M9.5 5 16 12l-6.5 7" />,
  plus: <path d="M12 4v16M4 12h16" />,
  arrow: <path d="M3 12h17M14 6l6 6-6 6" />,
  filter: <path d="M3 6h18M6 12h12M9 18h6" />,
  truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>,
  swap: <path d="M4 9h14l-3-3M20 15H6l3 3" />,
  star: <path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7z" />,
  ig: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></>,
  pin: <><circle cx="12" cy="12" r="9" /><path d="M10.5 20l1.6-7m-.6-2.5c0-1.7 1-3 2.6-3 1.3 0 2 1 2 2.2 0 2-1.1 4.3-3 4.3-1 0-1.6-.8-1.4-1.7" /></>,
  tt: <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.4 2 4 4.5 4.2" />,
};
export default function Icon({ name, size, sw = 1.5 }: { name: keyof typeof P | string; size?: number; sw?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} width={size} height={size} aria-hidden="true">
      {P[name]}
    </svg>
  );
}
