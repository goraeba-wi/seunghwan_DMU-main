import type { Metadata } from "next";
import { Black_Han_Sans, Geist, Geist_Mono, Gowun_Batang, Nanum_Pen_Script } from "next/font/google";
import "./globals.css";
import { siteDescription, siteTitle, siteUrl } from "./site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 메인 페이지: 포스터 제목(Black Han Sans), 일지 카드 손글씨 날짜·명조 본문 (게임 속 수첩과 같은 글꼴)
const displayFont = Black_Han_Sans({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

const penFont = Nanum_Pen_Script({
  variable: "--font-pen",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});

const batangFont = Gowun_Batang({
  variable: "--font-batang",
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  // 브라우저·RSS 리더가 피드를 자동으로 찾을 수 있게 알려줌
  alternates: {
    types: { "application/rss+xml": [{ url: "/rss.xml", title: siteTitle }] },
  },
  // 파비콘은 app/favicon.ico, manifest 는 app/manifest.ts 가 자동으로 연결됨
  icons: {
    apple: "/apple-touch-icon.png",
  },
  // 네이버 서치어드바이저 사이트 소유 확인
  verification: {
    other: {
      "naver-site-verification": "bbccbf54ae8e492d6f95918672f29e3d5b72b9da",
      // 애드센스 사이트 확인 (광고 스크립트와 별개)
      "google-adsense-account": "ca-pub-9404845199595375",
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} ${displayFont.variable} ${penFont.variable} ${batangFont.variable} h-full antialiased`}
    >
      <head>
        {/* 구글 애드센스 */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9404845199595375"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
