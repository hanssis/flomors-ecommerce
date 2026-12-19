import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { commerce } from "@/lib/commerce";
import { getSite } from "@/lib/site";
import PDPClient from "./PDPClient";

export async function generateStaticParams() {
  return (await commerce.listProducts()).map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const [p, site] = await Promise.all([commerce.getProduct(handle), getSite()]);
  return { title: p ? `${p.name} · ${site.name}` : site.name, description: p?.description };
}

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const [p, all, collections] = await Promise.all([commerce.getProduct(handle), commerce.listProducts(), commerce.listCollections()]);
  if (!p) notFound();
  const others = all.filter((x) => x.handle !== p.handle);
  const like = [...others.filter((x) => x.collection === p.collection || x.category === p.category), ...others].filter((x, i, a) => a.indexOf(x) === i).slice(0, 8);
  const pair = others.find((x) => x.category !== p.category) ?? others[0];
  const col = collections.find((c) => c.handle === p.collection) ?? collections[0];
  return (
    <main data-page="product" id="main">
      <PDPClient product={p} like={like} pair={pair} collection={col} />
    </main>
  );
}
