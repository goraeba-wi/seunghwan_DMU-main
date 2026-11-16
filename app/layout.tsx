import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { siteDescription, siteTitle, siteUrl } from "./site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// 메인 페이지: 포스터 제목(Black Han Sans), 일지 카드 손글씨 날짜·명조 본문 (게임 속 수첩과 같은 글꼴)
//  구글 폰트 전체 대신 쓰는 글자만 남긴 파일 (tools/fonts/subset.py 로 생성. 글 제목·메인 문구를 바꾸면 다시 실행)
//  없는 글자는 뒤의 시스템 글꼴로 대체됨
const displayFont = localFont({
  src: "./fonts/black-han-sans-subset.woff2",
  variable: "--font-display",
  weight: "400",
  display: "swap",
});

const penFont = localFont({
  src: "./fonts/nanum-pen-subset.woff2",
  variable: "--font-pen",
  weight: "400",
  display: "swap",
  preload: false,
});

const batangFont = localFont({
  src: "./fonts/gowun-batang-subset.woff2",
  variable: "--font-batang",
  weight: "400",
  display: "swap",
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
      // 애드센스 사이트 확인 (모든 페이지에 유지. 광고 스크립트는 app/(content)/layout.tsx 의 글 페이지에만)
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
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
