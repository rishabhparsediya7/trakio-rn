import { absoluteUrl, pages, type PagePath } from "@/lib/seo";
import { site } from "@/lib/site";

export function StructuredData({ path }: { path: PagePath }) {
  const page = pages[path];
  const organization = { "@id": `${site.url}/#organization` };
  const website = { "@id": `${site.url}/#website` };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...organization, name: site.name, url: absoluteUrl("/"), logo: absoluteUrl("/logo-512.png"), email: site.email },
      { "@type": "WebSite", ...website, name: site.name, url: absoluteUrl("/"), inLanguage: "en", publisher: organization },
      { "@type": "WebPage", "@id": `${absoluteUrl(path)}#webpage`, url: absoluteUrl(path), name: `${page.title} | ${site.name}`, description: page.description, isPartOf: website, inLanguage: "en", ...(path === "/" ? { about: { "@id": `${site.url}/#app` } } : { breadcrumb: { "@id": `${absoluteUrl(path)}#breadcrumb` } }) },
      ...(path === "/" ? [
        { "@type": "MobileApplication", "@id": `${site.url}/#app`, name: site.name, url: absoluteUrl("/"), description: site.description, applicationCategory: "FinanceApplication", publisher: organization, image: absoluteUrl("/opengraph-image"), featureList: ["Shared expense splitting", "Friend and group balances", "Personal expense tracking", "Monthly budgets"] },
      ] : [
        { "@type": "BreadcrumbList", "@id": `${absoluteUrl(path)}#breadcrumb`, itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: page.title, item: absoluteUrl(path) },
        ] },
      ]),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
