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
  "좀비 사태 발생. 20일 뒤, 구조 헬기가 온다. 15초 짐 싸기부터 마지막 헬기 한 자리까지, 당신의 선택이 생존을 결정하는 스토리 게임. 엔딩 15개.";

// 제작자 정보 (푸터, 개인정보 페이지에서 사용)
export const creator = { name: "이승환", email: "swl0912star@gmail.com" };

// 푸터에 들어가는 정책·문의 링크
export const policyLinks = [
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/privacy-disclosure", label: "개인정보공시" },
  { href: "/terms", label: "이용약관" },
  { href: "/contact", label: "문의" },
];

// 글 페이지 (상단 메뉴 · 메인 페이지 카드 · sitemap · RSS 에 함께 쓰임)
//  menu: 상단 메뉴 이름, title: 페이지 제목, description: 검색·공유 설명, blurb: 메인 카드 한 줄
export const contentPages = [
  {
    path: "/guide",
    menu: "게임 가이드",
    title: "게임 가이드",
    description: "Z-DAY 처음 하는 사람을 위한 안내. 20일 뒤 구조 헬기까지 버티는 목표, 일지와 장면 선택, 생존 막대, 하루 카드와 판정, 초보자 팁 5가지를 정리했다.",
    blurb: "20일을 버티는 법, 생존 막대와 판정, 초보자 팁",
    icon: "🧭",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/items",
    menu: "아이템 도감",
    title: "아이템 도감",
    description: "15초 짐 싸기에서 챙길 수 있는 Z-DAY 아이템 11가지의 칸 수, 특징, 쓰임새 힌트. 라면 박스부터 반려묘, 게임기까지.",
    blurb: "가방 5칸에 무엇을 넣을까. 아이템 11가지",
    icon: "🎒",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/story",
    menu: "세계관",
    title: "세계관과 등장인물",
    description: "2026년 11월, 서울의 오래된 아파트에서 시작되는 Z-DAY의 배경과 주인공, 민재, 하린이, 1402호 아저씨, 강 사장 이야기.",
    blurb: "2026년 11월, 15층 아파트와 그 이웃들",
    icon: "🏢",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/survival-tips",
    menu: "생존 팁",
    title: "실제 재난 대비 생존 팁",
    description: "게임은 좀비지만 실제 재난은 지진·화재·정전·단수로 온다. 비상용품 꾸러미, 정전·단수 때 할 일, 아파트 화재 대피 요령, 재난문자를 받았을 때.",
    blurb: "정전·단수·화재, 진짜 재난에 대비하는 법",
    icon: "🔦",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/devlog",
    menu: "개발 일지",
    title: "개발 일지",
    description: "Z-DAY가 생존 테스트에서 20일짜리 스토리 게임이 되기까지의 업데이트 기록과 앞으로의 계획.",
    blurb: "업데이트 기록과 다음 계획",
    icon: "🛠️",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/about",
    menu: "소개",
    title: "사이트 소개",
    description: "Z-DAY : 좀비 사태 생존 게임은 어떤 사이트이고, 누가 왜 만들었는지 소개한다.",
    blurb: "누가, 왜 이 게임을 만들었나",
    icon: "✉️",
    updated: "2026-11-12T22:36:00+09:00",
  },
];

// 메뉴에는 없지만 하단에서 연결되는 글 페이지
export const extraPages = [
  {
    path: "/contact",
    title: "문의",
    description: "Z-DAY에 대한 문의, 버그 제보, 제안을 보내는 방법.",
    updated: "2026-11-12T22:36:00+09:00",
  },
  {
    path: "/terms",
    title: "이용약관",
    description: "Z-DAY : 좀비 사태 생존 게임 이용약관. 서비스 이용 조건, 게임 내용이 허구라는 안내, 저작권, 면책.",
    updated: "2026-11-12T22:36:00+09:00",
  },
];

// 페이지를 추가하면 여기에도 추가하세요. sitemap과 RSS에 자동으로 반영됩니다.
export const pages = [
  {
    path: "/",
    title: siteTitle,
    description: siteDescription,
    updated: "2026-11-12T22:36:00+09:00",
    priority: 1,
  },
  {
    path: "/z-day",
    title: "Z-DAY · 좀비 사태 생존 시뮬레이터",
    description: "좀비가 나타났습니다. 당신은 얼마나 오래 살아남을 수 있을까요?",
    updated: "2026-11-12T21:00:00+09:00",
    priority: 0.9,
  },
  ...contentPages.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.8 })),
  ...extraPages.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.4 })),
  { path: "/privacy", title: "개인정보처리방침", description: "Z-DAY 개인정보처리방침", updated: "2026-10-26T00:00:00+09:00", priority: 0.3 },
  { path: "/privacy-disclosure", title: "개인정보공시", description: "Z-DAY 개인정보공시", updated: "2026-10-26T00:00:00+09:00", priority: 0.3 },
];
