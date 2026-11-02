import Link from "next/link";
import Footer from "../footer";

// 개인정보처리방침 · 개인정보공시 공통 레이아웃
export default function PolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center bg-background font-sans">
      <main className="w-full max-w-2xl flex-1 px-6 pt-12 pb-16">
        <Link
          href="/"
          className="text-sm font-semibold text-accent transition-colors hover:text-accent-hover"
        >
          ← 홈으로
        </Link>
        <article className="policy mt-6">{children}</article>
      </main>
      <Footer />
    </div>
  );
}
