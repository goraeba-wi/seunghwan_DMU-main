// 사이트 공통 정보 (sitemap.xml, rss.xml, 메타데이터에서 함께 사용)

// 배포 주소: NEXT_PUBLIC_SITE_URL 환경변수 > Vercel 운영 도메인 > 로컬 개발 주소
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const siteTitle = "Z-DAY : 좀비 사태 생존 게임";
export const siteDescription =
  "좀비 사태 발생. 20일 뒤, 구조 헬기가 온다. 15초 짐 싸기부터 마지막 헬기 한 자리까지, 당신의 선택이 생존을 결정하는 스토리 게임.";

// 제작자 정보 (푸터, 개인정보 페이지에서 사용)
export const creator = { name: "이승환", email: "swl0912star@gmail.com" };

// 푸터에 들어가는 정책 페이지 링크
export const policyLinks = [
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/privacy-disclosure", label: "개인정보공시" },
];

// 페이지를 추가하면 여기에도 추가하세요. sitemap과 RSS에 자동으로 반영됩니다.
export const pages = [
  {
    path: "/",
    title: siteTitle,
    description: siteDescription,
    updated: "2026-11-11T12:00:00+09:00",
    priority: 1,
  },
  {
    path: "/z-day/index.html",
    title: "Z-DAY · 좀비 사태 생존 시뮬레이터",
    description: "좀비가 나타났습니다. 당신은 얼마나 오래 살아남을 수 있을까요?",
    updated: "2026-09-28T21:13:37+09:00",
    priority: 0.8,
  },
];
