import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Media from "@/components/Media";
import PageBlocks from "@/components/PageBlocks";
import { getPage, listPages } from "@/lib/pages";
import { getSite } from "@/lib/site";

export async function generateStaticParams() {
  return (await listPages("page")).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [p, site] = await Promise.all([getPage(slug, "page"), getSite()]);
  return { title: p ? `${p.title} · ${site.name}` : site.name, description: p?.intro };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [page, site] = await Promise.all([getPage(slug, "page"), getSite()]);
  if (!page) notFound();

  // Side navigation: the footer's links to other pages, grouped as in the footer.
  const groups = site.footer
    .map((c) => ({ title: c.title, links: c.links.filter((l) => l.href.startsWith("/pages/")) }))
    .filter((g) => g.links.length);

  return (
    <main data-page="content" id="main">
      <div className="wrap page-top pg">
        <nav className="pg-side" aria-label="Help and information">
          {groups.map((g) => (
            <div key={g.title}>
              <h2>{g.title}</h2>
              {g.links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={l.href === `/pages/${slug}` ? "page" : undefined}>{l.label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <article className="pg-main">
          <p className="crumbs"><Link href="/">Home</Link> / {page.title}</p>
          <h1 className="pg-title">{page.title}</h1>
          {page.intro && <p className="pg-intro">{page.intro}</p>}
          {page.cover && <Media src={page.cover} alt={page.coverAlt ?? page.title} className="pg-cover" eager />}
          <PageBlocks blocks={page.layout} />
        </article>
      </div>
    </main>
  );
}
