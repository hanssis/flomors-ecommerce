import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/commerce/medusa";
import { CONTENT_TAG } from "@/lib/site";

/* Called when something is edited:
   - the Medusa backend (catalogue: products, prices, stock) sends { event }
   - the Payload CMS (site content: logo, menu, homepage) sends { tag: "content" }
   Expires that cache so the next visit shows the edit. */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { tag?: string };
  const tag = body.tag === CONTENT_TAG ? CONTENT_TAG : CATALOG_TAG;
  revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true, revalidated: tag, at: new Date().toISOString() });
}
