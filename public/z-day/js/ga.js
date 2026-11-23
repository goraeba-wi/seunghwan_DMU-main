// Z-DAY · GA4 플레이 통계 이벤트 공용 래퍼
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
// gtag 가 없으면 조용히 무시. 같은 이벤트가 아주 짧은 간격으로 겹치면 한 번만 보냄
'use strict';

const GA_DEDUPE_MS = 1500;
let gaLastKey = '';
let gaLastAt = 0;

function gaEvent(name, params) {
  if (typeof window.gtag !== 'function') return;
  const key = `${name}:${JSON.stringify(params || {})}`;
  const now = Date.now();
  if (key === gaLastKey && now - gaLastAt < GA_DEDUPE_MS) return;
  gaLastKey = key;
  gaLastAt = now;
  window.gtag('event', name, params || {});
}
