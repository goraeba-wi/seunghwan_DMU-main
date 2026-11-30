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
document.addEventListener('DOMContentLoaded', () => {
  const obs = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scrubEmoji(n); else if (n.nodeType === 3 && n.parentElement && n.parentElement.closest(UI_EMOJI_SEL)) scrubEmoji(n.parentElement.closest(UI_EMOJI_SEL)); })));
  obs.observe(document.body, { childList: true, subtree: true, characterData: false });
});
