import { creator, policyLinks, siteTitle } from "./site";

export default function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-border px-6 py-8 text-center text-sm text-muted">
      {/* 광고가 있는 글 페이지 ↔ 광고 없는 정책 페이지를 오가므로 <a> 로 새로 불러옴 (광고 스크립트가 따라가지 않게) */}
      <nav aria-label="사이트 정보" className="mb-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
        {policyLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="font-semibold text-foreground transition-colors hover:text-accent"
          >
            {link.label}
          </a>
        ))}
      </nav>
      <p>
        제작자: {creator.name}
        <span className="mx-2" aria-hidden>
          ·
        </span>
        메일:{" "}
        <a
          href={`mailto:${creator.email}`}
          className="underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          {creator.email}
        </a>
      </p>
      <p className="mt-2">© 2026 {siteTitle}</p>
    </footer>
  );
}
