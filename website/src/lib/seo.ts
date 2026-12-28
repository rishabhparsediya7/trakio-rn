import type { Metadata } from "next";
import { site } from "./site";

export const pages = {
  "/": { title: "Expense Splitting & Personal Expense Tracker", description: site.description, headline: "Split together.\nSee the whole picture.", caption: "Shared expenses. Clear balances. Your money, together." },
  "/privacy": { title: "Privacy Policy", description: "Learn how Trakio collects, uses, stores, and deletes your data, how shared expense records work, and how to manage your privacy choices.", headline: "Your money is personal.\nYour privacy matters.", caption: "The Trakio Privacy Policy" },
  "/terms": { title: "Terms & Conditions", description: "Read the terms for using Trakio's expense splitting app and website, including accounts, shared records, responsibilities, and support.", headline: "Shared expenses.\nClear ground rules.", caption: "Trakio Terms & Conditions" },
  "/delete-account": { title: "Delete Your Trakio Account", description: "Delete your Trakio account in the app or verify your email online. Learn which personal data is removed and which shared records remain.", headline: "Your account.\nYour choice.", caption: "Trakio account deletion and data help" },
} as const;

export type PagePath = keyof typeof pages;
export const pagePaths = Object.keys(pages) as PagePath[];
export const absoluteUrl = (path: string) => new URL(path, site.url).toString();

export function pageMetadata(path: PagePath): Metadata {
  const page = pages[path];
  const title = `${page.title} | ${site.name}`;
  const image = {
    url: absoluteUrl(`${path === "/" ? "" : path}/opengraph-image`),
    width: 1200,
    height: 630,
    type: "image/png",
    alt: `${site.name} — ${page.headline.replace(/\n/g, " ")}`,
  };
  return {
    title: { absolute: title },
    description: page.description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: { title, description: page.description, url: absoluteUrl(path), siteName: site.name, locale: "en_US", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description: page.description, images: [image] },
  };
}
