import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/commerce/medusa";

/* Called by the Medusa backend whenever the catalogue changes in the Admin
   (see backend/src/subscribers/storefront-revalidate.ts). Expires the cached
   catalogue so the next visit shows the edit. */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ ok: true, revalidated: CATALOG_TAG, at: new Date().toISOString() });
}
