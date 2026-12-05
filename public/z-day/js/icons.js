// Z-DAY · 얇은 선 아이콘 (SVG, 24×24, 선 1.6, currentColor). 이모지 대신 UI 에 씀
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

const ICON_PATHS = {
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z',
  bowl: 'M3.5 11.5h17a8.5 8.5 0 0 1-17 0z M8.5 8.5c.7-1 .7-2.2 0-3.2 M12 8.5c.7-1 .7-2.2 0-3.2 M15.5 8.5c.7-1 .7-2.2 0-3.2',
  face: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M9 10v.4 M15 10v.4',
  mouthGood: 'M8.5 14c1 1.4 2.2 2.1 3.5 2.1s2.5-.7 3.5-2.1',
  mouthOk: 'M9 15h6',
  mouthUneasy: 'M8.5 15.6c1-.9 2.2-.9 3.5 0s2.5.9 3.5 0',
  mouthFear: 'M12 13.8a1.7 1.9 0 1 1 0 3.8a1.7 1.9 0 1 1 0-3.8z M8 8.2l2.2 1 M16 8.2l-2.2 1',
  bag: 'M8.5 8V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V8 M5.5 10.5A2.5 2.5 0 0 1 8 8h8a2.5 2.5 0 0 1 2.5 2.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19z M9 13.5h6',
  journal: 'M6 4.5h10.5a1.5 1.5 0 0 1 1.5 1.5v14H7.5A1.5 1.5 0 0 1 6 18.5z M6 17a1.5 1.5 0 0 1 1.5-1.5H18 M9.5 8.5h5',
  sound: 'M4.5 9.5h3l4-3.5v12l-4-3.5h-3z M15 9.2a4 4 0 0 1 0 5.6 M17.5 6.8a7.5 7.5 0 0 1 0 10.4',
  soundOff: 'M4.5 9.5h3l4-3.5v12l-4-3.5h-3z M15.5 9.5l5 5 M20.5 9.5l-5 5',
  gear: 'M12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6z M12 3.5l1.3 2.2 2.5-.6.7 2.5 2.2 1.3-1.1 2.3 1.1 2.3-2.2 1.3-.7 2.5-2.5-.6L12 20.5l-1.3-2.2-2.5.6-.7-2.5-2.2-1.3 1.1-2.3-1.1-2.3 2.2-1.3.7-2.5 2.5.6z',
  warn: 'M12 4.5l8.5 15h-17z M12 10v4.5 M12 17.2v.3',
  risk1: 'M5 18v-3',
  risk2: 'M5 18v-3 M10 18v-6',
  risk3: 'M5 18v-3 M10 18v-6 M15 18v-9',
  riskBase: 'M5 18v-3 M10 18v-6 M15 18v-9',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 6v12 M6 12h12',
  minus: 'M6 12h12',
  search: 'M10.5 5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11z M14.5 14.5l5 5',
  hammer: 'M13.5 4.5l6 6-2.5 2.5-6-6z M12.2 8.8L4.5 16.5l3 3 7.7-7.7',
  chat: 'M4.5 6.5h15v9.5h-8.5l-4 3.5v-3.5H4.5z',
  moon: 'M18.5 14.5A7 7 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9z',
  sun: 'M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8z M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6l1.4 1.4 M17 17l1.4 1.4 M5.6 18.4L7 17 M17 7l1.4-1.4',
  sunrise: 'M7.5 16a4.5 4.5 0 0 1 9 0 M3 16h18 M5.5 20h13 M12 6v4 M5.2 9.2l1.5 1.5 M18.8 9.2l-1.5 1.5',
  sleep: 'M4.5 17h15 M6 17v-4.5a1.5 1.5 0 0 1 1.5-1.5h9a1.5 1.5 0 0 1 1.5 1.5V17 M8 11V9 M15 5.5h3l-3 3h3',
  back: 'M14.5 6l-6 6 6 6',
  next: 'M9.5 6l6 6-6 6',
  close: 'M6.5 6.5l11 11 M17.5 6.5l-11 11',
  skull: 'M12 4a7 7 0 0 1 7 7c0 2.4-1.2 4-2.5 5v2.5h-9V16C6.2 15 5 13.4 5 11a7 7 0 0 1 7-7z M9.5 11.5v.3 M14.5 11.5v.3 M10.5 18.5v2 M13.5 18.5v2',
  lock: 'M8 11V8a4 4 0 0 1 8 0v3 M5.5 11h13v9h-13z M12 14.5v2',
  star: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z',
  pin: 'M12 20s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z M12 8a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
  clock: 'M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z M12 8v4l3 2',
  // 아이템
  water: 'M12 4c3 4 5 6.6 5 9.5a5 5 0 0 1-10 0C7 10.6 9 8 12 4z',
  flashlight: 'M4 10h8.5L16 7.5v9L12.5 14H4z M18.5 9l2-1.5 M18.5 15l2 1.5 M19 12h2.2',
  radio: 'M4.5 9.5h15v10h-15z M7 9.5l9-4.5 M8.5 13a2 2 0 1 1 0 4a2 2 0 1 1 0-4z M13.5 13h4 M13.5 16h4',
  toolbox: 'M4 9.5h16v9.5H4z M9 9.5V7.5h6v2 M4 13.5h16 M11 13.5v2h2v-2',
  firstAid: 'M4.5 7.5h15v12h-15z M9 7.5v-2h6v2 M12 11v5 M9.5 13.5h5',
  powerbank: 'M7 5.5h10v14H7z M10 3.5h4 M12.8 9l-2 3.5h3l-2 3.5',
  bat: 'M5 19l1.5-1.5 M6.5 17.5l9.8-9.8a2 2 0 0 1 2.9 2.9l-9.8 9.8',
  cat: 'M5.5 9.5L6 4.5l4 3h4l4-3 .5 5c0 4.5-3 8-6.5 8s-6.5-3.5-6.5-8z M9.5 12v.4 M14.5 12v.4 M11 14.5h2',
  dog: 'M6 7.5c-2 1-2.5 4-1.5 6 M18 7.5c2 1 2.5 4 1.5 6 M7 9c1-2.3 3-3.5 5-3.5s4 1.2 5 3.5v5a5 5 0 0 1-10 0z M10 12v.4 M14 12v.4 M11 15.5h2',
  gameConsole: 'M6.5 8.5h11a3.5 3.5 0 0 1 3.4 4.3l-.8 3.4a2 2 0 0 1-3.4.9L15 15.5H9l-1.7 1.6a2 2 0 0 1-3.4-.9l-.8-3.4A3.5 3.5 0 0 1 6.5 8.5z M8.5 11.3v2.4 M7.3 12.5h2.4 M15.5 12.5v.4',
  can: 'M6.5 6.5h11v12.5h-11z M6.5 9.5h11 M6.5 16h11',
  ramen: 'M4.5 8.5h15v11h-15z M4.5 8.5l2-3h11l2 3 M9 12.5c1 1.2 5 1.2 6 0',
  item: 'M5.5 7.5h13v11h-13z M5.5 10.5h13',
  // 동료 얼굴
  minjae: 'M12 4a7.5 7.5 0 1 1 0 15a7.5 7.5 0 1 1 0-15z M7.5 10.5h3.5 M13 10.5h3.5 M11 10.5h2 M9.5 15c1.4 1 3.6 1 5 0 M8 19.5l1.5 1.5h5l1.5-1.5',
  harin: 'M12 6.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13z M5.5 9.5l-2-2.5 M18.5 9.5l2-2.5 M9.5 12.5v.4 M14.5 12.5v.4 M10 15.5c1.2.8 2.8.8 4 0',
  person: 'M12 4.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7z M5 20a7 7 0 0 1 14 0',
};
// 아이템 ID → 아이콘
const ITEM_ICON = { water: 'water', flashlight: 'flashlight', radio: 'radio', toolbox: 'toolbox', firstAid: 'firstAid', powerbank: 'powerbank', bat: 'bat', cat: 'cat', gameConsole: 'gameConsole', can: 'can', ramen: 'ramen' };
const PARTY_ICON = { minjae: 'minjae', harin: 'harin', cat: 'cat', kongi: 'dog', kang: 'person' };

// ico('heart', { cls, fill, label }) → <svg>
function ico(name, opts = {}) {
  const d = ICON_PATHS[name] || ICON_PATHS.item;
  const label = opts.label ? ` role="img" aria-label="${opts.label}"` : ' aria-hidden="true"';
  return `<svg width="1.2em" height="1.2em" class="ico${opts.cls ? ` ${opts.cls}` : ''}" viewBox="0 0 24 24" fill="${opts.fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"${label}><path d="${d}"/>${opts.extra || ''}</svg>`;
}
function itemIco(id, cls) {
  return ico(ITEM_ICON[id] || 'item', { cls });
}
function partyIco(id, cls) {
  return ico(PARTY_ICON[id] || 'person', { cls });
}
// 하트 반 개: 왼쪽 절반만 채움
function heartIco(kind) {
  if (kind === 'full') return ico('heart', { cls: 'heart full', fill: true });
  if (kind === 'half') return `<svg width="1.2em" height="1.2em" class="ico heart half" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="hh"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${ICON_PATHS.heart}" fill="currentColor" clip-path="url(#hh)"/><path d="${ICON_PATHS.heart}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  return ico('heart', { cls: 'heart empty' });
}
// 정신력 표정 4단계
function moodLevel(v) {
  return v >= 70 ? 0 : v >= 45 ? 1 : v >= 25 ? 2 : 3;
}
const MOOD_NAMES = ['좋음', '보통', '불안', '공포'];
function faceIco(v) {
  const m = ['mouthGood', 'mouthOk', 'mouthUneasy', 'mouthFear'][moodLevel(v)];
  return `<svg width="1.2em" height="1.2em" class="ico face lv${moodLevel(v)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS.face}"/><path d="${ICON_PATHS[m]}"/></svg>`;
}
// UI 문구 앞의 이모지 떼기 (이야기 문장에는 쓰지 않음)
function stripEmoji(s) {
  return String(s || '').replace(/^(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]+\s*)+/u, '');
}

// 끼니 → "밥그릇 3개", "밥그릇 반 개", "밥그릇 2개 반" (반 그릇까지)
function bowlCount(n) {
  const h = Math.round(n * 2) / 2;
  if (h <= 0) return '0개';
  if (h < 1) return '반 개';
  return Number.isInteger(h) ? `${h}개` : `${Math.floor(h)}개 반`;
}
function bowlText(n) {
  return `밥그릇 ${bowlCount(n)}`;
}
// 끝 글자 받침에 따라 이/가 (반 → 이, 개 → 가)
function bowlSubj(n) {
  return bowlCount(n).endsWith('반') ? '이' : '가';
}

/* ---------- 이모지 → 선 아이콘 (화면에 나오는 이모지는 모두 이 아이콘으로 바뀜) ----------
 *  규격: 24×24, 선 1.6, currentColor, 둥근 끝 (app/line-icon.tsx · js/mgkit.js 와 같음)
 *  색: 기본 중립(글자색) · 강조 tone-amber(호박색) · 위험 · 실패 tone-danger(검붉은색) · 흐림 tone-dim
 *  데이터 문장(선택지 · 엔딩 · 이벤트)에 이모지가 있어도 화면에 붙는 순간 iconizeEmoji 가 아이콘으로 바꿈 (판정 · 로직은 그대로)
 *  결과 이미지(캔버스)는 drawIconCanvas 로 같은 선을 그림
 */
Object.assign(ICON_PATHS, {
  zombie: 'M9.5 4.6a3.6 3.6 0 1 1 5.6 3l.4 1.9H10l-.3-1.6a3.6 3.6 0 0 1-.2-3.3z M10.6 6.3v.3 M13.6 6.6v.3 M8 20.5l1.6-7.5 2.2-3.5h2.7l2 5.5 M11 12.5l-4.2 2.6 M14.6 11l3.6 1.2 M12.5 14.5l-.5 6',
  headphones: 'M4.5 15v-3a7.5 7.5 0 0 1 15 0v3 M4.5 14h3v5.5h-3z M16.5 14h3v5.5h-3z',
  external: 'M14 4.5h5.5V10 M19.5 4.5L11 13 M17 13.5v5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18.5v-9A1.5 1.5 0 0 1 6.5 8h5',
  list: 'M8.5 4h7v3h-7z M6.5 5.5h-1A1.5 1.5 0 0 0 4 7v11.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5h-1 M8 11.5h8 M8 15h5',
  pill: 'M8.5 15.5l7-7a3.5 3.5 0 0 1 5 5l-7 7a3.5 3.5 0 0 1-5-5z M12 12l3.5 3.5',
  tie: 'M9.5 4.5h5l-1 2.5 2 9-3.5 4-3.5-4 2-9z M10.5 7h3',
  flag: 'M6 20.5V4.5 M6 5h11l-2.5 3.5L17 12H6',
  unlock: 'M8 11V8a4 4 0 0 1 7.6-1.8 M5.5 11h13v9h-13z M12 14.5v2',
  strength: 'M4.5 15.5c1.5-5 4-8 6.5-8.5l1.2 2.4-2.2 1.6c2.1 1.6 5.6 1.3 7.4-1.2 2.5 2 2.4 6-.8 8.2-3.4 2.2-9 1.9-12.1-2.5z',
  handshake: 'M3.5 11l3.5-3.5 3 1 2-1.5 3 .5 5.5 3.5 M3.5 11l4 5 2 1.5 M20.5 11l-4.5 5-2 1 M9.5 12.5l2.5 2.5 M12 11l3 3',
  clover: 'M9.2 6.4a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z M14.8 6.4a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z M9.2 12a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z M14.8 12a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z M15.5 16.8l2.5 3.7',
  brain: 'M11.5 5.5a2.8 2.8 0 0 0-5 1.5 3 3 0 0 0-1.6 5 3 3 0 0 0 2.6 4.8 2.6 2.6 0 0 0 4 1.7z M12.5 5.5a2.8 2.8 0 0 1 5 1.5 3 3 0 0 1 1.6 5 3 3 0 0 1-2.6 4.8 2.6 2.6 0 0 1-4 1.7z',
  faceCalm: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M9 10v.4 M15 10v.4 M9 15h6',
  faceSmile: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M9 10v.4 M15 10v.4 M8.5 14c1 1.4 2.2 2.1 3.5 2.1s2.5-.7 3.5-2.1',
  faceFear: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M9 10v.4 M15 10v.4 M12 13.8a1.7 1.9 0 1 1 0 3.8a1.7 1.9 0 1 1 0-3.8z',
  quiet: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M9 10v.4 M15 10v.4 M12 12.5v6',
  bandage: 'M4.5 14.5l10-10a3 3 0 0 1 4.2 4.2l-10 10a3 3 0 0 1-4.2-4.2z M10 9l5 5 M11.6 11.6v.3 M13 10.2v.3',
  heli: 'M4 5.5h16 M12 5.5v3 M7.5 8.5h7a4.5 4.5 0 0 1 4.5 4.5v1.5h-8a4.5 4.5 0 0 1-3.5-6 M7.5 11H3.5 M3.5 9v4 M9.5 18.5h9 M11.5 15v3.5 M16.5 15v3.5',
  ship: 'M3.5 15l2.5 4.5h12l2.5-4.5z M6 15v-4.5h12V15 M9 10.5V7h6v3.5 M12 7V4.5',
  barrier: 'M5 20v-9 M3.5 20h3 M5 11l15-4 M9 10l1 3 M13 9l1 3 M17 8l1 3',
  home: 'M4.5 11L12 4.5l7.5 6.5 M6.5 9.5v10h11v-10 M10 19.5v-5h4v5',
  run: 'M14 4.2a1.8 1.8 0 1 1 0 3.6a1.8 1.8 0 1 1 0-3.6z M8 20l3-6 3 2 1 4.5 M11 14l1.5-5 3 2.5 3 .5 M12.5 9l-3.5 1-2 3',
  signal: 'M8.5 3.5h7v17h-7z M12 5.6a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z M12 10.6a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z M12 15.6a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z',
  wind: 'M3.5 9.5h11a2.5 2.5 0 1 0-2.5-2.5 M3.5 13h15a2.5 2.5 0 1 1-2.5 2.5 M3.5 16.5h7',
  box: 'M4 8l8-4 8 4v8.5l-8 4-8-4z M4 8l8 4 8-4 M12 12v8.5',
  door: 'M6 20.5V4.5h12v16 M4 20.5h16 M14.5 12.5v.3',
  burst: 'M12 3.5l1.6 4.4 4.6-1.6-2.4 4.2 4.2 2.2-4.6.8.8 4.6-3.8-2.8-3.4 3.4-.4-4.8-4.6-.6 4-2.6-2.6-4 4.6 1.4z',
  hand: 'M8 13V7a1.5 1.5 0 0 1 3 0v4.5 M11 11.5V5.5a1.5 1.5 0 0 1 3 0v6 M14 11.5V7a1.5 1.5 0 0 1 3 0v6.5a6.5 6.5 0 0 1-6.5 6.5H10a5 5 0 0 1-4.3-2.5L4 14a1.5 1.5 0 0 1 2.6-1.5L8 14',
  boot: 'M7 4.5h5v8l5.5 2a2.5 2.5 0 0 1 1.5 2.3v2.7H7z M7 16.5h12',
  tent: 'M3.5 19.5L12 5l8.5 14.5z M12 5v14.5 M9 19.5l3-5 3 5',
  question: 'M9 9.5a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4 M12 17.5v.3',
  plate: 'M12 6a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13z M12 9.5a3 3 0 1 1 0 6a3 3 0 1 1 0-6z M3.5 5v6 M20.5 5v14',
  houses: 'M3.5 12.5l4.5-4 4.5 4 M5 11.5V19h6v-7.5 M12 10.5l4.5-4 4.5 4 M13.5 9.5V19h6V9.5',
  building: 'M6 20.5V4.5h12v16 M4 20.5h16 M9 8h1 M14 8h1 M9 11.5h1 M14 11.5h1 M9 15h1 M14 15h1',
  paw: 'M12 13c-3 0-5 2.5-5 4.5 0 1.5 1.5 2.5 3 2l2-.5 2 .5c1.5.5 3-.5 3-2 0-2-2-4.5-5-4.5z M7 8a1.5 2 0 1 1 0 4a1.5 2 0 1 1 0-4z M10.2 4.5a1.5 2 0 1 1 0 4a1.5 2 0 1 1 0-4z M13.8 4.5a1.5 2 0 1 1 0 4a1.5 2 0 1 1 0-4z M17 8a1.5 2 0 1 1 0 4a1.5 2 0 1 1 0-4z',
  seat: 'M7 4.5h6v9H7z M7 13.5h10v3H7z M8 16.5v4 M16 16.5v4',
  leaf: 'M5 19c0-8 5-14 14-14 0 9-6 14-14 14z M5 19l8-8',
  city: 'M3.5 20.5h17 M5 20.5V11h4v9.5 M9 20.5V7h5v13.5 M14 20.5v-8h5v8 M17 4.5a2 2 0 1 0 2 2',
  camera: 'M4 8.5h3.5L9 6h6l1.5 2.5H20V19H4z M12 10.5a3.2 3.2 0 1 1 0 6.4a3.2 3.2 0 1 1 0-6.4z',
  dice: 'M5 5h14v14H5z M9 9v.3 M15 9v.3 M12 12v.3 M9 15v.3 M15 15v.3',
  target: 'M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8z M12 11.5v1',
  timer: 'M12 7a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13z M12 10.5v3l2 1.5 M10 3.5h4 M12 3.5V7',
  fist: 'M6 11V8.5a1.5 1.5 0 0 1 3 0v2 M9 10V8a1.5 1.5 0 0 1 3 0v2 M12 10V8.5a1.5 1.5 0 0 1 3 0v2 M15 10.5v-1a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a5 5 0 0 1-5-5v-4',
  rope: 'M7 4c4 2 4 5.5 0 8s-4 6 0 8 M13 4c4 2 4 5.5 0 8s-4 6 0 8',
  chair: 'M7 4.5v15 M7 12h10v7.5 M7 12V4.5h9V12',
  scale: 'M12 4.5v15 M8 19.5h8 M5 8.5h14 M5 8.5l-2.5 6h5z M19 8.5l-2.5 6h5z',
  arrowUp: 'M12 19V5 M6 11l6-6 6 6',
  arrowDown: 'M12 5v14 M6 13l6 6 6-6',
  arrowLeft: 'M19 12H5 M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14 M13 6l6 6-6 6',
  keyboard: 'M3.5 7h17v10h-17z M7 10.5v.3 M10 10.5v.3 M13 10.5v.3 M16 10.5v.3 M8 14h8',
  numbers: 'M5 5h14v14H5z M9 9.5h1.5v5 M13 9.5h2.5l-2.5 5h2.5',
  square: 'M6 6h12v12H6z',
  dot: 'M12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9z',
  compass: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M15.5 8.5l-2 5-5 2 2-5z',
  shield: 'M12 3.5l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9v-5z',
  candle: 'M10 9.5h4v10h-4z M12 9.5v-2 M12 4c1 1.2 1 2.4 0 3.5-1-1.1-1-2.3 0-3.5z',
  megaphone: 'M4 10v4h3l7 4V6l-7 4z M17 9.5a3.5 3.5 0 0 1 0 5',
  wrench: 'M14.5 4.5a4 4 0 0 0-4.6 5.4l-5.4 5.4a1.8 1.8 0 0 0 2.6 2.6l5.4-5.4a4 4 0 0 0 5.4-4.6l-2.4 2.4-2.6-.6-.6-2.6z',
  mail: 'M4 6.5h16v11H4z M4.5 7l7.5 6 7.5-6',
  finger: 'M10 13V5a1.5 1.5 0 0 1 3 0v6 M13 11v-1a1.5 1.5 0 0 1 3 0v2 M16 12a1.5 1.5 0 0 1 3 0v2.5a6 6 0 0 1-6 6h-1a5 5 0 0 1-4.3-2.5L5.5 15a1.5 1.5 0 0 1 2.6-1.5L10 15',
  parachute: 'M3.5 11a8.5 6 0 0 1 17 0z M3.5 11l8.5 8 8.5-8 M8 11l4 8 4-8 M10 19.5h4V21h-4z',
  crown: 'M4 17.5l-.5-10 5 4 3.5-6 3.5 6 5-4-.5 10z M4 20h16',
  ice: 'M5 8l7-3.5L19 8v8l-7 3.5L5 16z M5 8l7 3.5L19 8 M12 11.5v8',
  parking: 'M5 4.5h14v15H5z M10 16V8h3a2.5 2.5 0 0 1 0 5h-3',
  slide: 'M5 20V8h4 M5 12h4 M9 8l10 11.5 M9 8v4',
  shop: 'M4 9.5L5.5 5h13L20 9.5 M4 9.5h16v1a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-6 0 2.5 2.5 0 0 1-5 0z M5.5 12v8h13v-8 M10 20v-4.5h4V20',
  lunch: 'M4 8h16v10H4z M4 13h16 M12 8v10',
  fuel: 'M5 20V5.5h8V20 M4 20h10 M7 8.5h4 M13 10h2.5l1.5 2v5a1.5 1.5 0 0 0 3 0V9l-2.5-2.5',
  basket: 'M4 10h16l-1.5 9.5h-13z M8 10l3-5 M16 10l-3-5 M9 13.5v3 M12 13.5v3 M15 13.5v3',
  busStop: 'M8 20.5V4.5 M5.5 20.5h5 M8 4.5h8v6H8z',
  cart: 'M3.5 5H6l2 10h10l2-7H7 M9 18a1 1 0 1 1 0 2a1 1 0 1 1 0-2z M17 18a1 1 0 1 1 0 2a1 1 0 1 1 0-2z',
  church: 'M12 3v4 M10 5h4 M6 20.5V12l6-5 6 5v8.5 M4 20.5h16 M10 20.5V16h4v4.5',
  civic: 'M4 9l8-4.5L20 9z M5.5 9v8.5 M9.5 9v8.5 M14.5 9v8.5 M18.5 9v8.5 M4 19.5h16',
  fire: 'M12 3.5c3 3.5 6 6 6 10a6 6 0 0 1-12 0c0-2.5 1.5-4.5 3-6 0 2 1 3 2 3.5 0-2.5 0-5 1-7.5z',
  bus: 'M5 5.5h14v11H5z M5 11h14 M7.5 18.5V20 M16.5 18.5V20 M8 14v.3 M16 14v.3',
  subway: 'M7 4.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z M5 11h14 M8 20.5l2-3 M16 20.5l-2-3',
  medal: 'M8.5 3.5l3.5 6 3.5-6 M12 9.5a5 5 0 1 1 0 10a5 5 0 1 1 0-10z',
});

// 이모지 → [아이콘, 색(tone), 채움]
const EMOJI_ICON = {
  '🧟': ['zombie'], '⚠': ['warn', 'danger'], '🎧': ['headphones'], '↗': ['external'], '📋': ['list'],
  '🍜': ['ramen'], '💧': ['water'], '🔦': ['flashlight'], '📻': ['radio'], '🧰': ['toolbox'], '💊': ['pill'], '🔋': ['powerbank'],
  '🏏': ['bat'], '🐱': ['cat'], '🐈': ['cat'], '🎮': ['gameConsole'], '🐕': ['dog'], '🐶': ['dog'], '👔': ['tie'], '🥫': ['can'], '🚩': ['flag'],
  '🔓': ['unlock', 'amber'], '🔒': ['lock'], '🔐': ['lock'],
  '💪': ['strength'], '🤝': ['handshake'], '🍀': ['clover'], '🧠': ['brain'], '😐': ['faceCalm'], '🎒': ['bag'], '🙂': ['faceSmile'], '😱': ['faceFear'], '🤫': ['quiet'],
  '💀': ['skull', 'danger'], '☠': ['skull', 'danger'], '🤕': ['bandage', 'danger'], '🩸': ['bandage', 'danger'], '🩹': ['bandage'], '⚕': ['firstAid'],
  '🚁': ['heli'], '⛴': ['ship'], '🛂': ['barrier'], '🏠': ['home'], '🏃': ['run'], '🚦': ['signal'],
  '🌬': ['wind'], '📦': ['box'], '🚪': ['door'], '💥': ['burst'], '🙋': ['hand'], '✋': ['hand'], '🦵': ['boot'], '🦶': ['boot'], '🥾': ['boot'], '👟': ['boot'],
  '◀': ['back'], '▶': ['next'],
  '⛺': ['tent'], '❔': ['question', 'dim'], '❓': ['question'], '🌑': ['moon'], '🌙': ['moon'], '🌅': ['sunrise'], '☀': ['sun'], '🍽': ['plate'], '🏘': ['houses'], '🏢': ['building'],
  '🐾': ['paw'], '💺': ['seat'], '🛌': ['sleep'], '😴': ['sleep'], '🥬': ['leaf'], '🌃': ['city'],
  '⭐': ['star', 'amber', true], '🏅': ['medal', 'amber'], '❤': ['heart'], '🍚': ['bowl'], '📸': ['camera'], '📷': ['camera'],
  '🎲': ['dice'], '📓': ['journal'], '📖': ['journal'], '⚙': ['gear'], '🔊': ['sound'], '🔇': ['soundOff'],
  '⏱': ['timer'], '👊': ['fist'], '🪢': ['rope'], '🪑': ['chair'], '⚖': ['scale'], '🧍': ['person'], '🧔': ['person'], '💂': ['person'], '👧': ['harin'],
  '⬆': ['arrowUp'], '⬇': ['arrowDown'], '⬅': ['arrowLeft'], '➡': ['arrowRight'], '⌨': ['keyboard'], '🔢': ['numbers'],
  '🟩': ['square', 'amber', true], '🟨': ['square', 'amber'], '⬛': ['square', 'dim', true],
  '🟢': ['dot', '', true], '🟡': ['dot', 'amber', true], '🔴': ['dot', 'danger', true],
  '🎯': ['target'], '🔨': ['hammer'], '🔧': ['wrench'], '💬': ['chat'], '🧭': ['compass'], '🛡': ['shield'], '🕯': ['candle'], '📢': ['megaphone'],
  '✉': ['mail'], '👆': ['finger'], '🪂': ['parachute'], '👑': ['crown', 'amber'], '🧊': ['ice'], '🅿': ['parking'], '🛝': ['slide'], '🏪': ['shop'],
  '🍱': ['lunch'], '⛽': ['fuel'], '🧺': ['basket'], '🚏': ['busStop'], '🛒': ['cart'], '⛪': ['church'], '🏛': ['civic'], '🔥': ['fire'], '🚌': ['bus'], '🚇': ['subway'],
};
const EMOJI_ONE = /(\p{Extended_Pictographic})(?:️|‍\p{Extended_Pictographic}️?)*/gu;

// 이모지 한 글자 → 아이콘 HTML (모르는 이모지는 빈 문자열)
function emojiIcon(ch) {
  const e = EMOJI_ICON[ch];
  if (!e) return '';
  return ico(e[0], { cls: `emo${e[1] ? ` tone-${e[1]}` : ''}`, fill: !!e[2] });
}
// 문자열의 이모지를 아이콘 HTML 로 (HTML 을 만들 때 쓸 수 있음)
function iconizeText(s) {
  return String(s == null ? '' : s).replace(EMOJI_ONE, (m, ch) => emojiIcon(ch));
}
// DOM: 화면에 붙은 글자 속 이모지를 아이콘으로 (sr-only · 입력칸 · svg 안은 건드리지 않음)
const ICONIZE_SKIP = 'script, style, textarea, input, svg, .sr-only, [contenteditable]';
function iconizeEmoji(root) {
  if (!root) return;
  const nodes = [];
  if (root.nodeType === 3) nodes.push(root);
  else {
    if (root.nodeType !== 1 || root.closest(ICONIZE_SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) nodes.push(n);
  }
  nodes.forEach((n) => {
    const v = n.nodeValue;
    if (!v || !/\p{Extended_Pictographic}/u.test(v)) return;
    const p = n.parentElement;
    if (!p || p.closest(ICONIZE_SKIP)) return;
    const span = document.createElement('span');
    span.innerHTML = esc(v).replace(EMOJI_ONE, (m, ch) => emojiIcon(ch));
    const frag = document.createDocumentFragment();
    while (span.firstChild) frag.appendChild(span.firstChild);
    n.replaceWith(frag);
  });
}
// 캔버스(결과 이미지)에 같은 선 아이콘: name 은 ICON_PATHS 키 또는 이모지
function drawIconCanvas(ctx, name, x, y, size, color, fill) {
  const e = EMOJI_ICON[name];
  const key = e ? e[0] : name;
  const d = ICON_PATHS[key] || ICON_PATHS.item;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.shadowBlur = 0;
  const p = new Path2D(d);
  if (fill || (e && e[2])) ctx.fill(p);
  ctx.stroke(p);
  ctx.restore();
}

// UI 문구에서 이모지를 빼기 (문장 어디에 있든)
const EMOJI_ANY = /(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}][\uFE0F\u200D\p{Extended_Pictographic}\u20E3]*)\s?/gu;
function stripEmojiAll(s) {
  return String(s || '').replace(EMOJI_ANY, '').replace(/\s{2,}/g, ' ').trim();
}
const UI_EMOJI_SEL = '.choice-why, .choice-note, .mg-intro, .mg-hint, .run-label, .run-time, .st-alert, .mg-tut-goal, .mg-tut-how, .mg-tut-box h2, .unpack-row, .unpack-note, .supply-can, .supply-title, .event-title, .event-head, .day-line, .party-note, .need-tag, .judge-text, .ex-tags span, .ex-stat, .res-hint, .ach-row span, .sheet-title, .discard-need, .gamble-wait, .alert-head, .gym-result, .run-goal, .cont-meta, .pack-hint, .pack-title, .loc-hint, .choice-tag';
function scrubEmoji(root) {
  if (!root || !root.querySelectorAll) return;
  const els = root.matches && root.matches(UI_EMOJI_SEL) ? [root, ...root.querySelectorAll(UI_EMOJI_SEL)] : [...root.querySelectorAll(UI_EMOJI_SEL)];
  els.forEach((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => { if (EMOJI_ANY.test(n.nodeValue)) { EMOJI_ANY.lastIndex = 0; n.nodeValue = n.nodeValue.replace(EMOJI_ANY, ''); } EMOJI_ANY.lastIndex = 0; });
  });
}
// 화면에 무엇이 붙든 이모지는 선 아이콘으로 (시작 화면의 미리 그린 글자 포함)
document.addEventListener('DOMContentLoaded', () => {
  iconizeEmoji(document.body);
  const obs = new MutationObserver((muts) => muts.forEach((m) => {
    if (m.type === 'characterData') { iconizeEmoji(m.target); return; }
    m.addedNodes.forEach((n) => iconizeEmoji(n));
  }));
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
});
