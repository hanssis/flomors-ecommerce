import Link from "next/link";
import { getSite } from "@/lib/site";
import { commerce } from "@/lib/commerce";
import Media from "@/components/Media";
import Hero from "@/components/home/Hero";
import CollectionTabs from "@/components/home/CollectionTabs";
import StoryBand from "@/components/home/StoryBand";
import Rail from "@/components/product/Rail";

export default async function Home() {
  const [products, collections, site] = await Promise.all([commerce.listProducts(), commerce.listCollections(), getSite()]);
  const { hero, promo, tiles, story, journal } = site.home;
  return (
    <main data-page="home" id="main">
      <Hero slides={hero} />

      <section className="section wrap">
        <div className="iwt" data-reveal>
          <div className="iwt-copy">
            <h2 className="h2">{promo.title}</h2><p>{promo.body}</p>
            <Link className="btn btn-primary" href={promo.href} style={{ marginTop: 8 }}>{promo.cta}</Link>
          </div>
          <Media tone={promo.tone} label={promo.label} src={promo.image} className="wide" />
        </div>
      </section>

      <section className="section wrap">
        <Rail title="Bestsellers" products={products.filter((p) => p.best)} viewAll="/shop" />
      </section>

      <section className="section wrap">
        <div className="tiles">
          {tiles.map((t, i) => (
            <Link key={t.title} className="tile" href={t.href} data-reveal style={{ ["--d" as string]: i * 120 }}>
              <Media tone={t.tone} label={t.label} src={t.image} className="wide" />
              <div className="tile-copy"><p className="kicker">{t.kicker}</p><h3>{t.title}</h3><span className="text-btn" style={{ justifySelf: "start" }}>{t.cta}</span></div>
            </Link>
          ))}
        </div>
      </section>

      <CollectionTabs collections={collections} products={products} />

      <section className="section wrap">
        <Rail title="New arrivals" products={products.filter((p) => p.isNew)} cols="c4" viewAll="/shop?sort=new" />
      </section>

      <section className="section wrap"><StoryBand slides={story} /></section>

      <section className="section wrap">
        <div className="sec-head" data-reveal><h2 className="h2">Ongoing Stories</h2><Link className="text-btn" href="/">Journal</Link></div>
        <div className="journal">
          {journal.map((j, i) => (
            <article key={j.title} className="post" data-reveal style={{ ["--d" as string]: i * 120 }}>
              <Link href={j.href} className="post-fig" style={{ display: "block" }}><Media tone={j.tone} label={j.label} src={j.image} className="wide" /></Link>
              <p className="meta">{j.date}</p><h3>{j.title}</h3><p>{j.excerpt}</p><Link className="text-btn" href={j.href}>Read more</Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
