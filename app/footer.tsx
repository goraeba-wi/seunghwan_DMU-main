"use client";

import { useEffect, useRef } from "react";
import { LineIcon } from "./line-icon";
import { creator, policyLinks, siteTitle } from "./site";

// 수업 미션: 푸터 맨 아래 패밀리 사이트 메뉴 (이 순서대로)
const familySites = [
  { href: "https://oneclickai.co.kr", label: "원클릭에이아이" },
  { href: "https://www.itcert-study.kr", label: "Study License" },
  { href: "https://www.1q2w3e4r5t.com", label: "우리 강아지 행복하개? 3D" },
  { href: "https://www.carryaout.co.kr", label: "오늘 저녁 뭐 먹지" },
  { href: "https://www.giftfinder.kr", label: "GiftFinder" },
];

export default function Footer() {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  // 바깥을 누르거나 Esc 를 누르면 닫힘 (details 는 기본으로 지원하지 않음)
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const d = detailsRef.current;
      if (d && d.open && !d.contains(e.target as Node)) d.removeAttribute("open");
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const d = detailsRef.current;
      if (e.key === "Escape" && d && d.open) d.removeAttribute("open");
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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

      <details ref={detailsRef} className="family-site">
        <summary>
          FAMILY SITE <span className="fs-arrow" aria-hidden />
        </summary>
        <ul role="menu">
          {familySites.map((s) => (
            <li key={s.href} role="none">
              <a role="menuitem" href={s.href} target="_blank" rel="noopener">
                {s.label} <LineIcon name="external" className="inline-icon" />
              </a>
            </li>
          ))}
        </ul>
      </details>
    </footer>
  );
}
