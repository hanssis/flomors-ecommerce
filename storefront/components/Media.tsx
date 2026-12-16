import { lum } from "@/lib/format";

type Props = { tone?: string; label?: string; src?: string; srcMobile?: string; className?: string; ratio?: string; alt?: string; eager?: boolean };

/* One image slot. Renders the photo when there is one, otherwise a tinted
   placeholder labelled with the slot name (see DLS > Foto for sizes). */
export default function Media({ tone = "#D9D4C8", label = "", src, srcMobile, className = "", ratio, alt, eager }: Props) {
  const style: React.CSSProperties = ratio ? { aspectRatio: ratio } : {};
  if (src) {
    const img = <img src={src} alt={alt ?? label} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />;
    return (
      <div className={`media ${className}`} style={style}>
        {srcMobile ? <picture><source media="(max-width: 750px)" srcSet={srcMobile} />{img}</picture> : img}
      </div>
    );
  }
  const ink = lum(tone) > 0.55 ? "rgba(0,0,0,.42)" : "rgba(255,255,255,.72)";
  return (
    <div className={`media ph ${className}`} style={{ ...style, ["--tone" as string]: tone, ["--ph-ink" as string]: ink }}>
      <span>{label}</span>
    </div>
  );
}
