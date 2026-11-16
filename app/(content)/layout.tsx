import Link from "next/link";
import Footer from "../footer";
import { contentPages } from "../site";

// 글 페이지 공통 레이아웃: 상단 메뉴 + 본문 + 하단 정보
//  애드센스 광고 스크립트는 이 레이아웃(글 페이지)에만 넣는다.
//  메인 · 개인정보처리방침 · 개인정보공시 · 404 · 게임(/z-day)에는 넣지 않는다.
//  (React 가 async 스크립트를 <head> 로 옮기고 한 번만 불러옴)
export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9404845199595375"
        crossOrigin="anonymous"
      />
      <div aria-hidden className="home-grain" />
      <header className="site-head">
        {/* 메인은 광고가 없는 페이지라 <a> 로 새로 불러옴 (Link 면 광고 스크립트가 따라감) */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="site-logo">
          Z-DAY
        </a>
        <nav aria-label="글 메뉴" className="site-menu">
          {contentPages.map((p) => (
            <Link key={p.path} href={p.path}>
              {p.menu}
            </Link>
          ))}
        </nav>
      </header>
      <main className="doc-main">{children}</main>
      <Footer />
    </div>
  );
}
