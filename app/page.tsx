import type { Metadata } from "next";
import Image from "next/image";
import Footer from "./footer";
import Link from "next/link";
import { contentPages, siteDescription, siteTitle } from "./site";
import { LineIcon, PAGE_ICON } from "./line-icon";
import LangText from "./lang-text";

const HERO_IMAGE = "/z-day/scenes/day20-gym.webp";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "Z-DAY",
    title: siteTitle,
    description: siteDescription,
    images: [{ url: HERO_IMAGE, width: 765, height: 1024, alt: "골목 끝에 헬기 착륙장이 그려진 체육관이 보인다" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [HERO_IMAGE],
  },
};

// 게임 진행 순서 (D-day 는 게임 속 날짜와 같음: 짐 싸기 D+0, 아파트 D+1~, 닷새째 갈림길에서 네 갈래)
type Step = {
  mark: string;
  icon: string;
  title: string;
  text: string;
  image?: string;
  alt?: string;
  gallery?: { image: string; alt: string; label: string }[]; // 사진 한 장 대신 2×2 작은 칸 (칸마다 이름표)
};
const steps: Step[] = [
  {
    mark: "D+0",
    icon: "bag",
    title: "15초 안에 짐을 싸라",
    text: "무엇을 챙기느냐가 생사를 가른다",
    image: "/z-day/scenes/day0-packing.webp",
    alt: "어질러진 거실 바닥에서 배낭을 여는 손",
  },
  {
    mark: "D+1 ~ D+5",
    icon: "journal",
    title: "15층에서 버텨라",
    text: "문 너머의 소리, 이웃의 부탁. 모든 선택이 일지에 남는다",
    image: "/z-day/scenes/day3-hide.webp",
    alt: "상자 뒤에 숨어 복도를 걷는 감염자를 지켜본다",
  },
  {
    mark: "D+5 ~",
    icon: "route",
    title: "떠날 것인가, 남을 것인가",
    text: "헬기, 구조선, 검문소, 그리고 우리 집. 결말은 12가지",
    gallery: [
      { image: "/z-day/scenes/day20-heli.webp", alt: "체육관 옥상으로 내려오는 구조 헬기", label: "헬기" },
      { image: "/z-day/scenes/day15-pier.webp", alt: "한강 선착장에 대어 있는 구조선", label: "구조선" },
      { image: "/z-day/scenes/day10-checkpoint.webp", alt: "길을 막아선 군 검문소", label: "검문소" },
      { image: "/z-day/scenes/day2-door.webp", alt: "1502호 현관문", label: "우리 집" },
    ],
  },
];

// 흐르는 경고 띠 한 묶음 (이모지 대신 선 아이콘)
function WarningRun() {
  return (
    <>
      <LineIcon name="warn" className="inline-icon" /> 긴급재난문자 · 감염 확산 · 실내에 머무르십시오 · <LineIcon name="heli" className="inline-icon" /> 구조까지 D-20 ·{" "}
    </>
  );
}

function StartButton() {
  return (
    <a href="/z-day?start=1" className="start-btn">
      <span className="brush-label"><LangText k="start" /></span>
    </a>
  );
}

export default function Home() {
  return (
    <div className="home">
      {/* 화면 전체: 필름 그레인 · 비네팅 (게임 화면과 같은 톤) */}
      <div aria-hidden className="home-grain" />
      <div aria-hidden className="home-vignette" />

      {/* 흐르는 경고 띠 */}
      <div className="warning-strip" role="marquee" aria-label="긴급재난문자: 감염 확산, 실내에 머무르십시오. 구조까지 D-20">
        <div aria-hidden className="marquee">
          {[0, 1].map((half) => (
            <span key={half}>
              {[0, 1, 2, 3].map((n) => <WarningRun key={n} />)}
            </span>
          ))}
        </div>
      </div>

      {/* 첫 화면: 체육관 사진 위 포스터 */}
      <section className="hero">
        <Image
          src={HERO_IMAGE}
          alt="골목 끝에 헬기 착륙장이 그려진 체육관이 보인다"
          fill
          sizes="100vw"
          quality={60}
          loading="eager"
          fetchPriority="high"
          className="hero-photo"
        />
        <div aria-hidden className="hero-shade" />
        <div className="hero-body">
          <p className="hero-alert">
            <span aria-hidden className="hero-alert-dot" /><LineIcon name="warn" className="inline-icon" /> <LangText k="alert" />
          </p>
          <h1 className="hero-title">Z-DAY</h1>
          <p className="hero-sub"><LangText k="sub" /></p>
          <p className="hero-question"><LangText k="question" /></p>
          <StartButton />
          <p className="hero-meta"><LangText k="meta" /></p>
        </div>
      </section>

      <main className="home-main">
        {/* 이야기 소개: 게임 속 수첩 한 장 */}
        <section aria-label="이야기 소개" className="journal-wrap">
          <article className="journal">
            <span aria-hidden className="journal-stamp">D-1</span>
            <p className="journal-date">2026년 11월 2일 월요일 · 맑음</p>
            <p className="journal-text">
              여느 때와 같이 회사로 출근했다.
              <br />
              그날 밤, 엘리베이터는 점검 중이었고
              <br />
              계단 위에서 누군가 천천히 내려오고 있었다.
            </p>
          </article>
        </section>

        {/* 진행 순서: D+0 → D+20 타임라인 */}
        <section aria-labelledby="steps-title" className="steps">
          <h2 id="steps-title" className="steps-title">
            이렇게 진행돼요
          </h2>
          <ol className="timeline">
            {steps.map((step) => (
              <li key={step.mark} className="timeline-item">
                <span className="timeline-mark">{step.mark}</span>
                <div className="timeline-card">
                  {step.gallery ? (
                    <ul className="timeline-thumb timeline-grid">
                      {step.gallery.map((g) => (
                        <li key={g.label}>
                          <Image src={g.image} alt={g.alt} fill sizes="(min-width: 900px) 140px, 56px" />
                          <span className="timeline-label">{g.label}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="timeline-thumb">
                      <Image src={step.image!} alt={step.alt!} fill sizes="(min-width: 900px) 280px, 112px" />
                    </div>
                  )}
                  <div className="timeline-text">
                    <h3>
                      <LineIcon name={step.icon} className="inline-icon" />{" "}
                      {step.title}
                    </h3>
                    <p>{step.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 마지막 버튼 */}
        <section className="final-cta">
          <p className="final-line">
            헬기, 구조선, 검문소, 그리고 우리 집.
            <br />
            어디서 끝날지는 당신이 고른다.
          </p>
          <StartButton />
        </section>
        {/* 글 페이지로 가는 카드 */}
        <section aria-labelledby="read-title" className="read-more">
          <h2 id="read-title" className="steps-title">
            더 읽을거리
          </h2>
          <ul className="read-grid">
            {contentPages.map((p) => (
              <li key={p.path}>
                <Link href={p.path} className="read-card">
                  <LineIcon name={PAGE_ICON[p.path] ?? "book"} className="read-icon" />
                  <b>{p.title}</b>
                  <span>{p.blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
}
