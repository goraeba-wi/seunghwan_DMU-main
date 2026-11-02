import { pages, siteDescription, siteTitle, siteUrl } from "../site";

// 내용이 고정이라 빌드할 때 한 번만 만들어 둠
export const dynamic = "force-static";

// XML 특수문자 이스케이프
function escapeXml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  // 최근에 바뀐 페이지가 위로 오도록 정렬
  const items = [...pages]
    .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))
    .map((page) => {
      const link = escapeXml(`${siteUrl}${page.path}`);
      return `    <item>
      <title>${escapeXml(page.title)}</title>
      <description>${escapeXml(page.description)}</description>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(page.updated).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const lastBuildDate = new Date(
    Math.max(...pages.map((page) => Date.parse(page.updated))),
  ).toUTCString();

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteTitle)}</title>
    <description>${escapeXml(siteDescription)}</description>
    <link>${escapeXml(siteUrl)}</link>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <language>ko</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
