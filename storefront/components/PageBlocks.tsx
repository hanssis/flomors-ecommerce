import Link from "next/link";
import type { ReactNode } from "react";
import type { PageBlock, RichNode } from "@/lib/pages";

/* Renders CMS page content: rich text (the editor's JSON) and the page blocks. */

function A({ href, newTab, children }: { href?: string; newTab?: boolean; children: ReactNode }) {
  if (!href) return <>{children}</>;
  if (href.startsWith("/")) return <Link href={href}>{children}</Link>;
  return <a href={href} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined}>{children}</a>;
}

function marks(n: RichNode, key: number): ReactNode {
  const f = typeof n.format === "number" ? n.format : 0;
  let el: ReactNode = n.text ?? "";
  if (f & 16) el = <code key={key}>{el}</code>;
  if (f & 1) el = <strong key={key}>{el}</strong>;
  if (f & 2) el = <em key={key}>{el}</em>;
  if (f & 8) el = <u key={key}>{el}</u>;
  if (f & 4) el = <s key={key}>{el}</s>;
  return <span key={key}>{el}</span>;
}

function nodes(list: RichNode[] = []): ReactNode[] {
  return list.map((n, i) => {
    const kids = () => nodes(n.children);
    switch (n.type) {
      case "text": return marks(n, i);
      case "linebreak": return <br key={i} />;
      case "link":
      case "autolink": return <A key={i} href={n.fields?.url ?? n.url} newTab={n.fields?.newTab}>{kids()}</A>;
      case "heading": {
        const H = (["h2", "h3", "h4"].includes(String(n.tag)) ? n.tag : "h2") as "h2" | "h3" | "h4";
        return <H key={i}>{kids()}</H>;
      }
      case "list": return n.listType === "number" ? <ol key={i}>{kids()}</ol> : <ul key={i}>{kids()}</ul>;
      case "listitem": return <li key={i}>{kids()}</li>;
      case "quote": return <blockquote key={i}>{kids()}</blockquote>;
      case "horizontalrule": return <hr key={i} />;
      case "paragraph": return n.children?.length ? <p key={i}>{kids()}</p> : null;
      default: return n.children ? <div key={i}>{kids()}</div> : null;
    }
  });
}

export function RichText({ root }: { root?: RichNode }) {
  return <div className="prose">{nodes(root?.children)}</div>;
}

function Table({ title, rows = "", note }: { title?: string; rows?: string; note?: string }) {
  const lines = rows.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split("|").map((c) => c.trim()));
  if (!lines.length) return null;
  const [head, ...body] = lines;
  return (
    <figure className="pg-table">
      {title && <figcaption>{title}</figcaption>}
      <div className="pg-table-scroll">
        <table>
          <thead><tr>{head.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
          <tbody>{body.map((r, i) => <tr key={i}>{head.map((_, j) => (j === 0 ? <th key={j} scope="row">{r[j] ?? ""}</th> : <td key={j}>{r[j] ?? ""}</td>))}</tr>)}</tbody>
        </table>
      </div>
      {note && <p className="meta">{note}</p>}
    </figure>
  );
}

export default function PageBlocks({ blocks }: { blocks: PageBlock[] }) {
  return (
    <div className="pg-blocks">
      {blocks.map((b, i) => {
        const key = b.id ?? i;
        switch (b.blockType) {
          case "text": return <RichText key={key} root={b.body?.root} />;
          case "faq": return (
            <section key={key} className="pg-faq">
              {b.title && <h2>{b.title}</h2>}
              {(b.items ?? []).map((q, j) => (
                <details key={q.id ?? j}>
                  <summary>{q.question}</summary>
                  <p>{q.answer}</p>
                </details>
              ))}
            </section>
          );
          case "table": return <Table key={key} {...b} />;
          case "contact": return (
            <dl key={key} className="pg-contact">
              {(b.items ?? []).map((c, j) => (
                <div key={c.id ?? j}>
                  <dt>{c.label}</dt>
                  <dd>{c.href ? <A href={c.href} newTab={c.href.startsWith("http")}>{c.value}</A> : c.value}</dd>
                </div>
              ))}
            </dl>
          );
          default: return null;
        }
      })}
    </div>
  );
}
