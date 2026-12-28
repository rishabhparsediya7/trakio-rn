import type { MetadataRoute } from "next";
import { absoluteUrl, pagePaths } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only canonical public pages. Do not claim a new modification date on every build.
  return pagePaths.map((path) => ({ url: absoluteUrl(path) }));
}
