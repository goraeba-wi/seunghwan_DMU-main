import type { MetadataRoute } from "next";
import { siteUrl } from "./site";

// /robots.txt : 모든 페이지 크롤링 허용 (게임과 글 페이지 모두)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
