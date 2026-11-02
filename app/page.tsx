import Footer from "./footer";

const steps = [
  {
    icon: "📝",
    title: "상황 질문에 답하기",
    description: "좀비 사태 속 다양한 위기 상황에서 당신의 선택을 골라주세요.",
  },
  {
    icon: "🧠",
    title: "생존 능력 분석",
    description: "판단력, 체력, 자원 관리, 협동심을 종합해 점수를 매깁니다.",
  },
  {
    icon: "⏳",
    title: "생존 기간 확인",
    description: "당신이 좀비 세상에서 버틸 수 있는 기간을 알려드려요.",
  },
];

const grades = [
  { label: "첫날 감염", period: "1일 미만", color: "bg-red-500" },
  { label: "초보 생존자", period: "1주일", color: "bg-orange-500" },
  { label: "노련한 생존자", period: "1년", color: "bg-yellow-500" },
  { label: "전설의 생존자", period: "끝까지", color: "bg-green-500" },
];

// 떠다니는 아이콘 (위치·크기·속도 고정값이라 서버/클라이언트 렌더 결과가 같음)
const floatingIcons = [
  { icon: "🧟", left: "8%", size: "2.5rem", duration: "18s", delay: "0s" },
  { icon: "🩸", left: "22%", size: "1.5rem", duration: "22s", delay: "-6s" },
  { icon: "☣️", left: "38%", size: "2rem", duration: "26s", delay: "-12s" },
  { icon: "🧟‍♀️", left: "55%", size: "3rem", duration: "20s", delay: "-3s" },
  { icon: "🔦", left: "70%", size: "1.75rem", duration: "24s", delay: "-15s" },
  { icon: "🧠", left: "84%", size: "2rem", duration: "19s", delay: "-9s" },
  { icon: "🧟‍♂️", left: "93%", size: "2.25rem", duration: "28s", delay: "-20s" },
];

const warningText = "⚠ 경고: 감염 확산 중 · 외출 자제 · 물린 사람과 접촉 금지 · ";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col items-center overflow-hidden bg-background font-sans">
      {/* 배경 레이어 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
        <div className="bg-grid absolute inset-0" />
        <div className="bg-glow bg-glow-green absolute -top-40 left-1/2 h-[480px] w-[480px] -translate-x-1/2" />
        <div className="bg-glow bg-glow-red absolute right-[-120px] bottom-[-120px] h-[380px] w-[380px]" />
        <div className="bg-fog absolute inset-x-[-10%] bottom-0 h-1/3" />
        {floatingIcons.map((f) => (
          <span
            key={f.left}
            className="float-icon absolute bottom-[-4rem]"
            style={{
              left: f.left,
              fontSize: f.size,
              animationDuration: f.duration,
              animationDelay: f.delay,
            }}
          >
            {f.icon}
          </span>
        ))}
        <div className="bg-scanlines absolute inset-0" />
      </div>

      {/* 경고 테이프 */}
      <div className="relative z-10 w-full -rotate-1 border-y-4 border-yellow-400 bg-yellow-400 py-1 shadow-lg">
        <div className="marquee flex w-max whitespace-nowrap text-sm font-black tracking-wider text-black">
          <span>{warningText.repeat(6)}</span>
          <span>{warningText.repeat(6)}</span>
        </div>
      </div>
      <div className="warning-tape relative z-10 h-2 w-full opacity-80" />

      {/* 히어로 */}
      <section className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-6 px-6 pt-20 pb-16 text-center">
        <span className="rounded-full border border-danger/50 bg-danger/10 px-4 py-1 text-sm font-medium text-danger">
          🧟 좀비 아포칼립스 생존 테스트
        </span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
          좀비 사태가 터진다면,
          <br />
          <span className="flicker text-accent">당신은 얼마나 살아남을까?</span>
        </h1>
        <p className="max-w-xl text-lg leading-8 text-muted">
          몇 가지 질문에 답하고 좀비 세상에서 당신의 생존 가능 기간을
          확인해보세요.
        </p>
        <a
          href="/z-day/index.html"
          className="pulse-glow mt-2 flex h-14 items-center justify-center rounded-full bg-accent px-10 text-lg font-semibold text-background transition-colors hover:bg-accent-hover"
        >
          테스트 시작하기
        </a>
        <p className="text-sm text-muted">질문 10개 · 약 3분 소요</p>
      </section>

      {/* 진행 방식 */}
      <section className="relative z-10 w-full max-w-4xl px-6 pb-16">
        <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
          이렇게 진행돼요
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="rounded-2xl border border-border bg-surface p-6 shadow-sm backdrop-blur-sm transition-colors hover:border-accent/60"
            >
              <div className="mb-3 text-3xl">{step.icon}</div>
              <p className="mb-1 text-sm font-semibold text-accent">
                STEP {i + 1}
              </p>
              <h3 className="mb-2 text-lg font-bold text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-6 text-muted">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 생존 등급 미리보기 */}
      <section className="relative z-10 w-full max-w-4xl px-6 pb-24">
        <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
          생존 등급
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {grades.map((grade) => (
            <div
              key={grade.label}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center shadow-sm backdrop-blur-sm"
            >
              <span className={`h-3 w-3 rounded-full ${grade.color}`} />
              <p className="font-bold text-foreground">{grade.label}</p>
              <p className="text-sm text-muted">{grade.period}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
