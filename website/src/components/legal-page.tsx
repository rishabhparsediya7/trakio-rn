import Link from "next/link";

export function LegalPage({
  label,
  title,
  intro,
  updated = "December 26, 2026",
  children,
}: {
  label: string;
  title: string;
  intro: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="legal-main">
      <div className="container legal-hero">
        <Link className="back-link" href="/">← Back to home</Link>
        <span className="section-kicker">{label}</span>
        <h1>{title}<span className="hero-period">.</span></h1>
        <p>{intro}</p>
        <div className="legal-updated"><span className="updated-dot" /> Last updated: {updated}</div>
      </div>
      <div className="container legal-layout">
        <aside className="legal-aside"><span>GOOD TO KNOW</span><p>The details behind Trakio, how it works, and the choices available to you.</p><Link href="/delete-account">Need to delete your account? ↗</Link></aside>
        <article className="legal-article">{children}</article>
      </div>
    </main>
  );
}
