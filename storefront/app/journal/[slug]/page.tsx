import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Media from "@/components/Media";
import PageBlocks from "@/components/PageBlocks";
import { formatDate, getPage, listPages } from "@/lib/pages";
import { getSite } from "@/lib/site";

export async function generateStaticParams() {
  return (await listPages("journal")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [p, site] = await Promise.all([getPage(slug, "journal"), getSite()]);
  return {
    title: p ? `${p.title} · ${site.name}` : site.name,
    description: p?.intro,
    openGraph: p?.cover ? { images: [p.cover] } : undefined,
  };
}

export default async function Story({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, all] = await Promise.all([getPage(slug, "journal"), listPages("journal")]);
  if (!post) notFound();
  const more = all.filter((p) => p.slug !== slug).slice(0, 3);
  return (
    <main data-page="story" id="main">
      <article className="wrap page-top story-page">
        <header className="story-head">
          <p className="crumbs"><Link href="/">Home</Link> / <Link href="/journal">Journal</Link></p>
          <p className="meta kicker">{formatDate(post.date)}</p>
          <h1 className="cp-title">{post.title}</h1>
          {post.intro && <p className="cp-intro">{post.intro}</p>}
        </header>
        {post.cover && <Media src={post.cover} alt={post.coverAlt ?? post.title} className="story-cover" eager />}
        <div className="story-body"><PageBlocks blocks={post.layout} /></div>
      </article>
      {more.length > 0 && (
        <section className="section wrap">
          <div className="sec-head"><h2 className="h2">More stories</h2><Link className="text-btn" href="/journal">All stories</Link></div>
          <div className="journal">
            {more.map((p) => (
              <article key={p.slug} className="post">
                <Link href={`/journal/${p.slug}`} className="post-fig" style={{ display: "block" }}><Media tone="#9C8C78" label={p.title} src={p.coverCard} className="wide" /></Link>
                <p className="meta">{formatDate(p.date)}</p><h3>{p.title}</h3><p>{p.intro}</p><Link className="text-btn" href={`/journal/${p.slug}`}>Read more</Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
