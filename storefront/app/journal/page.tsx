import type { Metadata } from "next";
import Link from "next/link";
import Media from "@/components/Media";
import { formatDate, listPages } from "@/lib/pages";
import { getSite } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Journal · ${(await getSite()).name}` };
}

export default async function Journal() {
  const [posts, site] = await Promise.all([listPages("journal"), getSite()]);
  // Without stories in the CMS, fall back to the homepage cards.
  const cards = posts.length
    ? posts.map((p) => ({ href: `/journal/${p.slug}`, title: p.title, excerpt: p.intro ?? "", date: formatDate(p.date), image: p.coverCard, tone: "#9C8C78", label: p.title }))
    : site.home.journal;
  return (
    <main data-page="journal" id="main">
      <div className="wrap page-top">
        <div className="plp-title">
          <p className="crumbs"><Link href="/">Home</Link> / Journal</p>
          <h1>Journal</h1>
          <p>Stories from the studio, how we make things, and how to wear them.</p>
        </div>
        <div className="journal">
          {cards.map((j) => (
            <article key={j.href + j.title} className="post">
              <Link href={j.href} className="post-fig" style={{ display: "block" }}><Media tone={j.tone} label={j.label} src={j.image} className="wide" /></Link>
              <p className="meta">{j.date}</p><h3>{j.title}</h3><p>{j.excerpt}</p><Link className="text-btn" href={j.href}>Read more</Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
