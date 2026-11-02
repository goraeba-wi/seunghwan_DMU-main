import type { MetadataRoute } from "next";
import { pages, siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((page) => ({
    url: `${siteUrl}${page.path}`,
    lastModified: new Date(page.updated),
    changeFrequency: "monthly",
    priority: page.priority,
  }));
}
