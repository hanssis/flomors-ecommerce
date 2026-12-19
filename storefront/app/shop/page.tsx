import type { Metadata } from "next";
import { commerce } from "@/lib/commerce";
import { getSite } from "@/lib/site";
import ShopClient from "./ShopClient";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Shop · ${(await getSite()).name}` };
}

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
  const [products, collections] = await Promise.all([commerce.listProducts(), commerce.listCollections()]);
  return (
    <main data-page="shop" id="main">
      <ShopClient products={products} collections={collections} initial={{ cat: one(sp.cat), col: one(sp.col), sort: one(sp.sort) || "featured" }} />
    </main>
  );
}
