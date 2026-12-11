import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">HTTP 404 · Resource Not Found</p>
        <h1 className="page-title">The requested page does not exist.</h1>
        <p className="lead">
          Verify the URL or return to the ForensicNexus product overview, download centre, or
          knowledge base.
        </p>
        <div className="cta-row">
          <Link href="/" className="btn btn-primary">
            Return Home
          </Link>
          <Link href="/download" className="btn btn-secondary">
            Download Centre
          </Link>
          <Link href="/knowledge-base" className="btn btn-secondary">
            Knowledge Base
          </Link>
        </div>
      </div>
    </section>
  );
}
