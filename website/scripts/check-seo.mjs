import assert from "node:assert/strict";

// Run against `npm start` or a deployed origin; canonicals must stay production URLs.
const origin = process.argv[2] || "http://127.0.0.1:3100";
const canonicalOrigin = "https://www.trakio.space";
const routes = ["/", "/privacy", "/terms", "/delete-account"];
const titles = new Set();
const imageUrls = new Set();
const decode = (value) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
function tags(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "g"))].map(([value]) => Object.fromEntries([...value.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, val]) => [key, decode(val)])));
}
async function get(path) {
  const response = await fetch(new URL(path, origin));
  assert.equal(response.status, 200, `${path}: HTTP status`);
  return response;
}
for (const route of routes) {
  const response = await get(route);
  assert(!response.headers.get("x-robots-tag")?.includes("noindex"), `${route}: indexable response`);
  const html = await response.text();
  const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
  const metadata = tags(head, "meta");
  const meta = (key) => metadata.filter((tag) => tag.name === key || tag.property === key);
  const value = (key) => {
    const entries = meta(key);
    assert.equal(entries.length, 1, `${route}: exactly one ${key}`);
    return entries[0].content;
  };
  const title = decode(head.match(/<title>(.*?)<\/title>/)?.[1] || "");
  assert(title.length > 10 && title.length <= 65, `${route}: descriptive title`);
  assert(!titles.has(title), `${route}: unique title`);
  titles.add(title);
  assert(value("description").length >= 80, `${route}: useful description`);
  assert.equal(value("og:title"), title);
  assert.equal(value("twitter:title"), title);
  assert.equal(value("og:description"), value("description"));
  assert.equal(value("twitter:description"), value("description"));
  const canonical = `${canonicalOrigin}${route}`;
  const canonicals = tags(head, "link").filter((link) => link.rel === "canonical");
  assert.equal(canonicals.length, 1);
  assert.equal(new URL(canonicals[0].href).href, canonical);
  assert.equal(new URL(value("og:url")).href, canonical);
  assert.equal(value("twitter:card"), "summary_large_image");
  assert(!value("robots").includes("noindex"));
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${route}: one H1`);
  assert(html.includes('<html lang="en"'));
  const image = value("og:image");
  assert.equal(value("twitter:image"), image);
  assert(image.startsWith(canonicalOrigin));
  assert(!imageUrls.has(image), `${route}: distinct social image`);
  imageUrls.add(image);
  assert(value("og:image:alt").length > 10);
  const imageResponse = await get(new URL(image).pathname);
  assert(imageResponse.headers.get("content-type")?.includes("image/png"));
  const png = Buffer.from(await imageResponse.arrayBuffer());
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert(png.length < 5 * 1024 * 1024, "OG image below 5 MB");
  const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) => JSON.parse(json));
  assert.equal(data.length, 1, `${route}: structured data`);
  assert(data[0]["@graph"].some((item) => item["@type"] === "WebPage" && item.url === canonical));
  for (const link of tags(html, "a")) {
    if (!link.href?.startsWith("/") || link.href.startsWith("//")) continue;
    const target = new URL(link.href, origin);
    const targetHtml = await (await get(target.pathname)).text();
    if (target.hash) assert(targetHtml.includes(`id="${target.hash.slice(1)}"`), `Missing anchor: ${link.href}`);
  }
  console.log(`PASS ${route}: metadata, canonical, JSON-LD, links, 1200×630 social image`);
}
const sitemap = await (await get("/sitemap.xml")).text();
assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, loc]) => loc).sort(), routes.map((route) => `${canonicalOrigin}${route}`).sort());
const robots = await (await get("/robots.txt")).text();
assert(robots.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
assert(robots.includes("Disallow: /api/"));
assert(!/^Disallow: \/\s*$/m.test(robots));
for (const asset of ["/favicon-48.png", "/apple-icon.png", "/logo-512.png", "/icon.svg"]) await get(asset);
const missing = await fetch(new URL("/seo-check-nonexistent-page", origin));
assert.equal(missing.status, 404, "Unknown routes return real 404s");
assert((await missing.text()).includes('content="noindex"'), "404 pages are not indexable");
console.log("PASS sitemap, robots, icons, and 404 handling");
