// 사이트 공통 정보 (sitemap.xml, rss.xml, 메타데이터에서 함께 사용)

// 배포 주소: 운영은 항상 www 주소 하나로 (공유 링크 · canonical · og:url · sitemap · robots 가 모두 이 값을 씀)
//  NEXT_PUBLIC_SITE_URL 이 있으면 그 값, 로컬 개발(next dev)은 localhost
export const canonicalHost = "https://www.zombisurvival.com";
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:3000" : canonicalHost)
).replace(/\/$/, "");

export const siteTitle = "Z-DAY : 좀비 사태 생존 게임";
export const siteDescription =
  "좀비 사태 발생. 20일 뒤, 구조 헬기가 온다. 15초 짐 싸기부터 마지막 헬기 한 자리까지, 당신의 선택이 생존을 결정하는 스토리 게임. 엔딩 12개.";

// 제작자 정보 (푸터, 개인정보 페이지에서 사용)
export const creator = { name: "이승환", email: "swl0912star@gmail.com" };

// 모든 페이지 공통 하단 링크 (게임 화면 public/z-day/index.html 하단도 같은 순서로 맞춤)
export const policyLinks = [
  { href: "/about", label: "소개" },
  { href: "/contact", label: "문의" },
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/privacy-disclosure", label: "개인정보공시" },
];

// 광고(애드센스 스크립트)가 나오지 않는 페이지: 메인, 정책, 게임.
//  글 페이지에서 이곳으로 갈 때는 <a> 로 새로 불러와 광고 스크립트가 따라오지 않게 함
export const noAdPaths = ["/", "/privacy", "/privacy-disclosure", "/z-day"];

// 글 페이지 (상단 메뉴 · 메인 페이지 카드 · sitemap · RSS 에 함께 쓰임)
//  menu: 상단 메뉴 이름, title: 페이지 제목, description: 검색·공유 설명, blurb: 메인 카드 한 줄
export const contentPages = [
  {
    path: "/articles",
    menu: "읽을거리",
    title: "읽을거리",
    description: "Z-DAY 엔딩 가이드와 생존 전략, 실제 정전·단수와 아파트 화재 대비, 제작기까지. 게임 밖에서도 읽을 만한 글 모음.",
    blurb: "엔딩 가이드, 생존 전략, 정전·화재 대비, 제작기",
    icon: "📚",
    updated: "2026-11-16T12:00:00+09:00",
  },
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
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/devlog",
    menu: "개발 일지",
    title: "개발 일지",
    description: "Z-DAY가 생존 테스트에서 20일짜리 스토리 게임이 되기까지의 업데이트 기록과 앞으로의 계획.",
    blurb: "업데이트 기록과 다음 계획",
    icon: "🛠️",
    updated: "2026-11-16T12:00:00+09:00",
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
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/terms",
    title: "이용약관",
    description: "Z-DAY : 좀비 사태 생존 게임 이용약관. 서비스 이용 조건, 게임 내용이 허구라는 안내, 저작권, 면책.",
    updated: "2026-11-16T12:00:00+09:00",
  },
];

// 정책 페이지 (광고 없음, 고유 description)
export const policyPages = [
  {
    path: "/privacy",
    title: "개인정보처리방침",
    description: "Z-DAY 개인정보처리방침. 게임 저장과 엔딩 도감을 브라우저에만 두는 방식, Google 애드센스 광고 쿠키와 맞춤 광고를 끄는 방법, 문의처를 안내한다.",
    updated: "2026-11-23T12:00:00+09:00",
  },
  {
    path: "/privacy-disclosure",
    title: "개인정보공시",
    description: "Z-DAY가 수집하는 개인정보와 브라우저 저장소, 광고 쿠키 사용 현황을 한눈에 볼 수 있게 표로 공개한다.",
    updated: "2026-11-23T12:00:00+09:00",
  },
];

// 연재 (articles 의 series 와 같은 id). /articles 목록에서 편마다 묶어서 보여 줌
export const series = [
  {
    id: "making-of",
    title: "Z-DAY 제작기",
    status: "연재 중",
    icon: "🎬",
    description: "Z-DAY를 만들면서 쓰는 연재. 1분짜리 테스트가 스토리 게임이 되어 가는 과정, 장면 사진과 밸런스 이야기.",
  },
];

// 읽을거리 (/articles/...): 목록 페이지 · 메타데이터 · 관련 글 · sitemap · RSS 에 함께 쓰임
export const articles = [
  {
    path: "/articles/endings-guide",
    title: "Z-DAY 엔딩 12개 가이드",
    description: "Z-DAY의 엔딩 12개와 사망 기록 6개를 목적지별 결말과 사망으로 나눠 분위기와 힌트 위주로 정리했다. 결정적인 조건은 접어 두었으니 스포일러가 싫다면 펼치지 말자.",
    blurb: "생존·반전·사망, 15개 엔딩의 분위기와 힌트",
    icon: "🏁",
    image: "/z-day/scenes/day20-heli.webp",
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/articles/survival-strategy",
    title: "20일을 버티는 생존 전략",
    description: "Z-DAY에서 20일을 버티기 위한 짐 싸기 우선순위, 식량 관리, 떠날 결심의 장단점, 정신력과 패닉, 미니게임별 요령.",
    blurb: "짐 싸기, 식량, 떠날 결심, 미니게임 요령",
    icon: "🎯",
    image: "/z-day/scenes/day0-packing.webp",
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/articles/blackout-water",
    title: "실제 정전·단수가 오면",
    description: "정전과 단수에 대비해 미리 준비할 것, 정전·단수 중에 할 일, 냉장고 음식 관리, 고층 아파트에서 주의할 점을 정리했다.",
    blurb: "미리 준비할 것, 냉장고 음식, 고층 아파트",
    icon: "💡",
    image: "/z-day/scenes/day12-cough.webp",
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/articles/apartment-fire",
    title: "아파트 화재 때 알아야 할 대피 요령",
    description: "아파트에 불이 났을 때 널리 알려진 기본 대피 수칙. 엘리베이터 대신 계단, 낮은 자세, 젖은 천, 경량 칸막이와 대피 공간 확인까지.",
    blurb: "계단, 낮은 자세, 경량 칸막이와 대피 공간",
    icon: "🧯",
    image: "/z-day/scenes/p3-stairs.webp",
    updated: "2026-11-16T12:00:00+09:00",
  },
  {
    path: "/articles/making-of-1",
    title: "Z-DAY 제작기 1편: 1분짜리 테스트가 게임이 되기까지",
    // 연재: 같은 series 끼리 /articles 목록에서 "연재 중"으로 묶임. 2편부터는 아래에 이어서 추가
    series: "making-of",
    description: "Z-DAY 제작 연재 1편. 1분짜리 생존 테스트가 20일짜리 스토리 게임이 되어 온 과정, AI로 1인칭 장면 사진을 만들며 실패한 사례, 생존 루프 밸런스를 맞추고 있는 이야기.",
    blurb: "테스트에서 스토리 게임까지, 장면 사진과 밸런스",
    icon: "🎬",
    image: "/z-day/scenes/p1-office.webp",
    updated: "2026-11-16T12:00:00+09:00",
  },
];

// 페이지를 추가하면 여기에도 추가하세요. sitemap과 RSS에 자동으로 반영됩니다.
export const pages = [
  {
    path: "/",
    title: siteTitle,
    description: siteDescription,
    updated: "2026-11-16T12:00:00+09:00",
    priority: 1,
  },
  {
    path: "/z-day",
    title: "Z-DAY · 좀비 사태 생존 시뮬레이터",
    description: "좀비가 나타났습니다. 당신은 얼마나 오래 살아남을 수 있을까요?",
    updated: "2026-11-16T12:00:00+09:00",
    priority: 0.9,
  },
  ...contentPages.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.8 })),
  ...articles.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.7 })),
  ...extraPages.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.4 })),
  ...policyPages.map((p) => ({ path: p.path, title: p.title, description: p.description, updated: p.updated, priority: 0.3 })),
];
