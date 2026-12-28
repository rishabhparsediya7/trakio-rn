# Trakio website

The public site for [trakio.space](https://www.trakio.space), built with the Next.js App Router. It includes the home page, Privacy Policy, Terms & Conditions, and a web account deletion flow.

## Run locally

Requires Node 20.9 or newer. From this directory:

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `TRAKIO_API_URL` in `.env.local` to the base URL of the Trakio backend (no `/api` suffix). The delete account form calls the backend's `/api/account/delete/send-code` and `/api/account/delete/confirm` routes through Next.js route handlers. Use a reachable backend with email delivery configured when testing the full flow. The rest of the site works without this variable.

## Deploy on Vercel

Import the GitHub repository into Vercel and set the project Root Directory to `website`. Select the Next.js framework preset. Use `npm run build` as the build command and leave the output directory at the framework default.

Set `TRAKIO_API_URL` in the Vercel project environment variables to the HTTPS base URL of the Trakio backend. The account deletion form needs the backend and its email delivery to be available. The other pages work without this variable.

Deploy from GitHub. The site requires a Node.js runtime for the account deletion route handlers. Configure the custom domain in the hosting dashboard if needed and verify HTTPS after updating DNS with your domain provider.

Before submitting the app to a store, verify these public URLs in a private browser window:

- `https://www.trakio.space/privacy` — Google Play and App Store privacy policy URL
- `https://www.trakio.space/terms` — terms URL for the app
- `https://www.trakio.space/delete-account` — Google Play account deletion URL

The policy and terms use `parsediyarishabh@gmail.com` as the public contact email. Keep their descriptions aligned with app behavior and have the legal wording reviewed before publication. Update the policy date when you publish a substantive revision.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```

## SEO and social previews

`src/lib/site.ts` owns the production domain and product description. `src/lib/seo.ts` owns each public page's title, description, canonical URL, and social metadata, and supplies the sitemap's page list. Add new public pages there and call `pageMetadata(path)` from their server page. Keep the production domain in canonicals even on previews.

Each page has a static 1200 × 630 PNG at its `opengraph-image` endpoint, shared by Open Graph and Twitter large-image cards. The renderer in `src/lib/social-image.tsx` uses the existing brand mark and bundled fonts, with no external image/font requests. Change the headline and caption in `seo.ts` to update a preview. All images are prerendered during the build. `public/favicon-48.png`, `public/logo-512.png`, and `src/app/apple-icon.png` are raster versions of `src/app/icon.svg`; regenerate them if the brand mark changes.

JSON-LD describes the organization, website, current page, app, and secondary-page breadcrumbs. Pricing, ratings, download URLs, and store availability are deliberately omitted until verified and published. App schema does not by itself qualify the site for Google's software-app rich results. The visible FAQ helps users; it does not claim FAQ rich-result eligibility. Sitemap modification dates should only be added when backed by actual content revision dates, never the build time.

Run the integration audit against a running production build:

```sh
npm run build
npm run start -- --port 3100
# In another terminal:
npm run check:seo
# Or check the deployed site:
npm run check:seo -- https://www.trakio.space
```

The audit checks server-rendered metadata, unique titles, canonical URLs, OG/Twitter consistency, PNG dimensions, JSON-LD, internal links and anchors, sitemap coverage, crawl rules, icons, and real 404 responses.

### After deployment

- Verify that HTTPS and the preferred `https://www.trakio.space` domain work. Configure permanent redirects from alternate domains (including the bare `trakio.space`) in the host dashboard and keep preview deployments protected from indexing.
- Verify domain ownership in Google Search Console using DNS, or set `GOOGLE_SITE_VERIFICATION` to the HTML-tag token and rebuild. Submit `https://www.trakio.space/sitemap.xml` and inspect the homepage URL.
- Check the live URLs with Google's Rich Results Test / Schema Markup Validator and Facebook Sharing Debugger / LinkedIn Post Inspector. Social platforms may need a fresh scrape to clear older previews.
- Run PageSpeed Insights on the deployed mobile and desktop site. Monitor Search Console indexing and Core Web Vitals after real traffic accumulates; a successful local build cannot establish field performance or indexing.
- Add verified app-store links when available. Keep product descriptions, visible content, and structured data consistent when features change.
