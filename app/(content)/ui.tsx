import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { articles, contentPages, extraPages, siteTitle } from "../site";

const allPages = [...contentPages, ...extraPages, ...articles];

// 글 페이지 메타데이터 (고유 title · description · og)
export function docMetadata(path: string, imageOverride?: string): Metadata {
  const p = allPages.find((x) => x.path === path)!;
  const image: string = imageOverride ?? (p as { image?: string }).image ?? "/z-day/scenes/day20-gym.webp";
  const title = `${p.title} | ${siteTitle}`;
  return {
    title,
    description: p.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      locale: "ko_KR",
      siteName: "Z-DAY",
      url: path,
      title,
      description: p.description,
      images: [{ url: image }],
    },
    twitter: { card: "summary_large_image", title, description: p.description, images: [image] },
  };
}

// 글 머리: 제목 + 한 줄 요약 (+ 선택: 작성일)
export function DocHead({ path, lead, meta }: { path: string; lead: string; meta?: string }) {
  const p = allPages.find((x) => x.path === path)!;
  return (
    <header className="doc-head">
      <h1>{p.title}</h1>
      <p className="doc-lead">{lead}</p>
      {meta && <p className="doc-meta">{meta}</p>}
    </header>
  );
}

// 본문 중간 장면 사진 (지연 로딩)
export function Photo({ src, alt, caption, width = 765, height = 1024 }: {
  src: string; alt: string; caption?: string; width?: number; height?: number;
}) {
  return (
    <figure className="doc-photo">
      <Image src={src} alt={alt} width={width} height={height} loading="lazy" sizes="(min-width: 760px) 360px, 80vw" />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

// 글 끝: [생존 시작] + 관련 페이지
export function DocEnd({ related }: { related: string[] }) {
  return (
    <aside className="doc-end" aria-label="다음으로">
      <a href="/z-day?start=1" className="start-btn">
        <span className="brush-label">생존 시작</span>
      </a>
      <p className="doc-end-title">함께 읽기</p>
      <ul className="doc-related">
        {related.map((path) => {
          const p = allPages.find((x) => x.path === path)!;
          return (
            <li key={path}>
              <Link href={path}>
                <b>{p.title}</b>
                <span>{p.description}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
