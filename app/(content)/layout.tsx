import Link from "next/link";
import Footer from "../footer";
import { contentPages } from "../site";

// 글 페이지 공통 레이아웃: 상단 메뉴 + 본문 + 하단 정보
export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="home">
      <div aria-hidden className="home-grain" />
      <header className="site-head">
        <Link href="/" className="site-logo">
          Z-DAY
        </Link>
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
