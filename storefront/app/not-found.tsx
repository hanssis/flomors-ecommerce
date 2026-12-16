import Link from "next/link";
export default function NotFound() {
  return (
    <main data-page="404" id="main">
      <div className="wrap page-top" style={{ textAlign: "center", padding: "120px 0" }}>
        <h1 className="h2">Page not found</h1>
        <p className="meta" style={{ margin: "12px 0 24px" }}>The piece you are looking for may have moved.</p>
        <Link className="btn btn-dark" href="/shop">Continue shopping</Link>
      </div>
    </main>
  );
}
