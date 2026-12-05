"use client";

// 메인 페이지의 시작 단추 · 짧은 소개만 게임과 같은 언어로 (게임의 언어 설정 zday-lang · 없으면 브라우저 언어)
// 서버에서는 한국어로 그리고, 화면에 붙은 뒤 고른 언어로 바꿈. 읽을거리 글은 한국어 그대로
import { useEffect, useState } from "react";

type Lang = "ko" | "en" | "zh" | "ja";

const TEXT = {
  alert: { ko: "⚠ 긴급재난문자", en: "⚠ Emergency Alert", zh: "⚠ 紧急灾难短信", ja: "⚠ 緊急速報" },
  sub: {
    ko: "좀비 사태 발생. 헬기, 구조선, 검문소, 아니면 남아서 지킬 것인가.",
    en: "Zombie outbreak. The chopper, the rescue boat, the checkpoint, or stay and hold out?",
    zh: "丧尸爆发。直升机、救援船、检查站，还是留下死守？",
    ja: "ゾンビ発生。ヘリか、救助船か、検問所か、それとも残って守り抜くか。",
  },
  question: { ko: "당신은 살아남을 수 있을까?", en: "Can you survive?", zh: "你能活下来吗？", ja: "あなたは生き残れるか？" },
  start: { ko: "생존 시작", en: "Start surviving", zh: "开始求生", ja: "サバイバル開始" },
  meta: {
    ko: "하루 2~3분씩 · 끝까지 약 20분 · 자동 저장",
    en: "2–3 min a day · about 20 min total · autosave",
    zh: "每天2~3分钟 · 全程约20分钟 · 自动保存",
    ja: "1日2〜3分 · 最後まで約20分 · 自動保存",
  },
} as const;

export type LangKey = keyof typeof TEXT;

function detect(): Lang {
  try {
    const saved = localStorage.getItem("zday-lang");
    if (saved === "ko" || saved === "en" || saved === "zh" || saved === "ja") return saved;
  } catch {
    /* 저장소 막힘 */
  }
  const list = (navigator.languages?.length ? navigator.languages : [navigator.language || "ko"]).map((x) => x.toLowerCase());
  for (const l of list) {
    if (l.startsWith("ko")) return "ko";
    if (l.startsWith("zh")) return "zh";
    if (l.startsWith("ja")) return "ja";
    if (l.startsWith("en")) return "en";
  }
  return "en";
}

export default function LangText({ k }: { k: LangKey }) {
  const [lang, setLang] = useState<Lang>("ko");
  useEffect(() => {
    setLang(detect());
  }, []);
  return <>{TEXT[k][lang]}</>;
}
