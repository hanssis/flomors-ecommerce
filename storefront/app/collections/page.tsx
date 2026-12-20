import type { Metadata } from "next";
import Link from "next/link";
import Media from "@/components/Media";
import { commerce } from "@/lib/commerce";
import { getSite } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Collections · ${(await getSite()).name}` };
}

export default async function Collections() {
  const [collections, products] = await Promise.all([commerce.listCollections(), commerce.listProducts()]);
  return (
    <main data-page="collections" id="main">
      <div className="wrap page-top">
        <div className="plp-title">
          <p className="crumbs"><Link href="/">Home</Link> / Collections</p>
          <h1>Collections</h1>
          <p>Each collection is a small, considered edit. Explore them all.</p>
        </div>
        <div className="col-grid">
          {collections.map((c) => {
            const items = products.filter((p) => p.collection === c.handle);
            // Collection photo when set in the commerce admin, otherwise its first product's photo.
            const image = c.image ?? items[0]?.colors[0]?.images[0];
            return (
              <Link key={c.handle} href={`/shop?col=${c.handle}`} className="col-card">
                <div className="post-fig"><Media tone={c.tone} label={c.label} src={image} alt={c.name} /></div>
                <h2>{c.name}</h2>
                <p className="meta">{items.length} {items.length === 1 ? "piece" : "pieces"}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
