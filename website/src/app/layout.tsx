import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Trakio — Expense Splitting & Personal Expense Tracker",
    template: "%s | Trakio",
  },
  description: site.description,
  applicationName: site.name,
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  icons: { icon: [{ url: "/favicon-48.png", sizes: "48x48", type: "image/png" }] },
};

function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Trakio home">
      <Image className="brand-mark" src="/icon.svg" width={36} height={36} alt="" unoptimized />
      <span>trakio</span>
    </Link>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="site-header">
          <div className="container header-inner">
            <Brand />
            <nav className="header-nav" aria-label="Main navigation">
              <Link href="/#features">Features</Link>
              <Link href="/privacy">Privacy</Link>
              <Link className="nav-pill" href="/delete-account">Account help <span aria-hidden="true">↗</span></Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="container footer-top">
            <div>
              <Brand />
              <p>Money with people, made clearer.</p>
            </div>
            <nav aria-label="Footer navigation">
              <Link href="/">Home</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms &amp; Conditions</Link>
              <Link href="/delete-account">Delete account</Link>
              <a href={`mailto:${site.email}`}>Contact</a>
            </nav>
          </div>
          <div className="container footer-bottom">
            <span>© {new Date().getFullYear()} Trakio</span>
            <span>Built for the little things that add up.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
