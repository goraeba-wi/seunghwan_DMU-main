'use strict';
/* ---------- 언어 설정 (한국어 · English · 简体中文 · 日本語) ----------
 *  게임 안의 데이터 · 상태 · 판정은 모두 한국어 그대로 두고, 화면에 붙는 글자만 사전(i18n/{en,zh,ja}.js)으로 바꿈
 *   - 사전 키 = 한국어 원문 조각 (tools/i18n/extract.js 가 뽑음). {0} {item} 같은 자리는 패턴으로 맞추고 들어간 값도 다시 번역
 *   - 화면 글자 · aria-label · title · alt · placeholder 를 MutationObserver 로 바꿈 (이모지 → 아이콘보다 먼저)
 *   - 언어를 바꿔도 저장 데이터는 그대로 (원문을 기억해 두었다가 다시 번역)
 *   - 캔버스(결과 이미지)는 tr() 을 직접 거침
 */
const LANGS = [
  { code: 'ko', name: '한국어', html: 'ko' },
  { code: 'en', name: 'English', html: 'en' },
  { code: 'zh', name: '简体中文', html: 'zh-Hans' },
  { code: 'ja', name: '日本語', html: 'ja' },
];
const LANG_KEY = 'zday-lang';
const I18N_VER = '20261201h';
const HANGUL_RE = /[가-힣]/;

// 처음 들어오면 브라우저 언어로 (한국어 · 중국어 · 일본어가 아니면 영어), 고른 뒤에는 저장된 값
function detectLang() {
  try {
    const q = (location.search.match(/[?&]lang=(ko|en|zh|ja)\b/) || [])[1];
    if (q) return q;
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.some((l) => l.code === saved)) return saved;
  } catch (e) { /* 저장소 막힘 */ }
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ko']).map((x) => String(x).toLowerCase());
  for (const l of list) {
    if (l.startsWith('ko')) return 'ko';
    if (l.startsWith('zh')) return 'zh';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('en')) return 'en';
  }
  return list.length && !list[0].startsWith('ko') ? 'en' : 'ko';
}
let LANG = detectLang();
document.documentElement.lang = LANGS.find((l) => l.code === LANG).html;
document.documentElement.dataset.lang = LANG;

// 사전은 고른 언어 것만 불러옴 (한국어는 사전 없음). 파싱 중이면 document.write 로 바로, 나중에 바꾸면 비동기로
window.I18N_DICT = window.I18N_DICT || {};
const dictSrc = (code) => `/z-day/i18n/${code}.js?v=${I18N_VER}`;
if (LANG !== 'ko' && document.readyState === 'loading') document.write(`<script src="${dictSrc(LANG)}" onload="i18nDictLoaded()"><\/script>`);
// 사전이 화면보다 늦게 오면 (일부 환경) 도착했을 때 전부 다시
let i18nStarted = false;
function i18nDictLoaded() { if (i18nStarted) retranslateAll(); }
function loadDict(code) {
  return new Promise((resolve) => {
    if (code === 'ko' || window.I18N_DICT[code]) { resolve(); return; }
    const s = document.createElement('script');
    s.src = dictSrc(code);
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
}

/* ---------- 번역 ---------- */
const PIC_EDGE = /^([\s\p{Extended_Pictographic}\uFE0F\u200D\u20E3☠★☆♥]*)([\s\S]*?)([\s\p{Extended_Pictographic}\uFE0F\u200D\u20E3☠★☆♥]*)$/u;
const JOSA_TAIL = /^([\s\S]+?)(을|를|이|가|은|는|과|와|의|도|만|에게|에서|으로|로|에|랑|이랑|이나|나)$/;
const PIC_ANY = /[\p{Extended_Pictographic}]/u;
const stripPic = (s) => s.replace(/[\p{Extended_Pictographic}️‍⃣]/gu, '').replace(/\s+/g, ' ').trim();
const SEP_HEAD = /^([·→]\s*)([\s\S]+)$/;
const QUOTE_EDGE = /^(["“「‘'])([\s\S]+?)(["”」’'])([.!?…]*)$/;
const PUNCT_TAIL = /^([\s\S]+?)([.!?…。]+)$/;
const NUM_HEAD = /^(\d+\/\d+|\d+[.)]?|[①-⑳]|[-+×]?\d+)\s+([\s\S]+)$/;
const NUM_TAIL = /^([\s\S]+?)\s+(\d+\/\d+|[-+×]?\d+(?:\.\d+)?%?)$/;
const CJK = () => LANG === 'zh' || LANG === 'ja';
const compiled = {}; // code → { dict, bare, sent, pats }

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// 문장 단위로 나누기 (번역 쪽은 언어마다 문장 끝 기호가 다름)
function splitKo(s) { return s.split(/(?<=[.!?…])\s+(?=\S)/); }
function splitTr(s) { return CJK() ? s.split(/(?<=[。！？!?…」”])(?=[^。！？!?…」”\s])/).map((x) => x.trim()).filter(Boolean) : s.split(/(?<=[.!?…"”])\s+(?=\S)/); }
function compile(code) {
  if (compiled[code]) return compiled[code];
  const dict = window.I18N_DICT[code];
  if (!dict) return null;
  const bare = new Map(); // 앞뒤 이모지를 뗀 키 → 이모지를 뗀 번역
  const sent = new Map(); // 여러 문장짜리 키를 문장마다 (번역 문장 수가 같을 때만)
  const pats = [];
  const prev = LANG;
  LANG = code;
  for (const k of Object.keys(dict)) { // " · 굶은 날 {0}일" 처럼 구분자로 시작하는 조각 → 구분자 없이도
    const sp = /^[·→,]\s*/.exec(k);
    if (sp && k.length > sp[0].length) { const k2 = k.slice(sp[0].length); if (!(k2 in dict)) dict[k2] = dict[k].replace(/^\s*[·→,，、]\s*/, ''); }
  }
  for (const k of Object.keys(dict)) {
    const m = PIC_EDGE.exec(k);
    if (m && (m[1] || m[3])) { const t = PIC_EDGE.exec(dict[k]); bare.set(m[2], t ? t[2] : dict[k]); }
    if (PIC_ANY.test(k)) { const b = stripPic(k); if (b && !(b in dict) && !bare.has(b)) bare.set(b, stripPic(dict[k])); } // 화면에서 이모지가 빠진 문장
    if (!/\{[^{}\s]{1,12}\}/.test(k)) {
      const ks = splitKo(k);
      if (ks.length > 1) { const ts = splitTr(dict[k]); if (ts.length === ks.length) ks.forEach((x, i) => { if (!(x in dict) && !sent.has(x)) sent.set(x, ts[i]); }); }
      continue;
    }
    const names = [];
    let lit = 0;
    const parts = k.split(/(\{[^{}\s]{1,12}\})/);
    const build = (greedy) => parts.map((part, i) => {
      if (i % 2 === 0) { if (greedy) lit += part.replace(/\s/g, '').length; return escRe(part); }
      const name = part.slice(1, -1);
      if (/^(J|을|를|이|가|은|는|과|와)$/.test(name)) return '(?:을|를|이|가|은|는|과|와)?';
      if (greedy) names.push(name);
      const q = (i === 1 && parts[0] === '') || (i === parts.length - 2 && parts[parts.length - 1] === '') ? '*' : '+'; // 맨 앞 · 맨 뒤 자리는 빈 값일 수 있음
      return greedy ? `([\\s\\S]${q})` : `([\\s\\S]${q}?)`;
    }).join('');
    const g = build(true);
    const l = build(false);
    if (lit < 1) continue;
    const adjacent = /\}\{(?!J\}|을\}|이\}|가\})/.test(k);
    try { pats.push({ re: new RegExp(`^${l}$`), re2: adjacent ? new RegExp(`^${g}$`) : null, names, out: dict[k], lit }); } catch (e) { /* 이상한 키 */ }
  }
  LANG = prev;
  pats.sort((a, b) => b.lit - a.lit);
  compiled[code] = { dict, bare, sent, pats };
  return compiled[code];
}

const WEEKDAY = { en: 'Sun Mon Tue Wed Thu Fri Sat', zh: '日 一 二 三 四 五 六', ja: '日 月 火 水 木 金 土' };
function fillPat(p, m, depth) {
  const vals = {};
  p.names.forEach((n, i) => { vals[n] = m[i + 1]; });
  const wd = (v) => { const i = '일월화수목금토'.indexOf(v); return v.length === 1 && i >= 0 && WEEKDAY[LANG] ? WEEKDAY[LANG].split(' ')[i] : null; }; // 날짜의 요일 한 글자
  let out = p.out.replace(/\{([^{}\s]{1,12})\}/g, (all, n) => (n in vals ? (wd(vals[n]) || trPiece(vals[n], depth + 1)) : all));
  out = out.replace(/([.!?])\s*\.(?=\s|$)/g, '$1').replace(/([，、。])[，、]/g, '$1'); // 값 끝 문장부호와 겹친 것
  if (LANG === 'en' && /^\{/.test(p.out)) out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}
// 사전 · 문장 · 패턴. 패턴은 들어간 값까지 다 번역되는 것을 먼저 (없으면 가장 많이 번역된 것)
function lookup(c, s, depth) {
  if (s in c.dict) return c.dict[s];
  if (c.bare.has(s)) return c.bare.get(s);
  if (c.sent.has(s)) return c.sent.get(s);
  let best = null;
  let bestLeft = Infinity;
  for (const p of c.pats) {
    for (const re of [p.re, p.re2]) {
      if (!re) continue;
      const m = re.exec(s);
      if (!m) continue;
      const out = fillPat(p, m, depth);
      const left = (out.match(/[가-힣]/g) || []).length;
      if (!left) return out;
      if (left < bestLeft) { best = out; bestLeft = left; }
    }
  }
  return best;
}
const clean = (t) => t != null && !HANGUL_RE.test(t);
const quoteWrap = (t) => (LANG === 'ja' ? `「${t}」` : LANG === 'zh' ? `“${t}”` : `"${t}"`);

// 앞뒤를 벗겨 가며 (이모지 · 따옴표 · 끝 문장부호 · 앞뒤 숫자 · 붙은 조사) 다시 찾기
function trCore(c, s, depth, join = true) {
  let r = lookup(c, s, depth);
  if (clean(r)) return r;
  const tries = [];
  const m = PIC_EDGE.exec(s);
  if (m && (m[1] || m[3]) && m[2]) tries.push(() => { const t = trCore(c, m[2], depth + 1, join); return t != null ? m[1] + t + m[3] : null; });
  const sh = SEP_HEAD.exec(s);
  if (sh) tries.push(() => { const t = trCore(c, sh[2], depth + 1, join); return t != null ? sh[1] + t : null; });
  if (PIC_ANY.test(s)) tries.push(() => lookup(c, stripPic(s), depth));
  const q = QUOTE_EDGE.exec(s);
  if (q) tries.push(() => { const t = trCore(c, q[2], depth + 1, join); return t != null ? quoteWrap(t) + q[4] : null; });
  const pt = PUNCT_TAIL.exec(s);
  if (pt) tries.push(() => { const t = trCore(c, pt[1], depth + 1, join); return t != null ? t.replace(/[.!?…。]+$/, '') + (CJK() && pt[2] === '.' ? '。' : pt[2]) : null; });
  const nh = NUM_HEAD.exec(s);
  if (nh) tries.push(() => { const t = trCore(c, nh[2], depth + 1, join); return t != null ? `${nh[1]} ${t}` : null; });
  const nt = NUM_TAIL.exec(s);
  if (nt) tries.push(() => { const t = trCore(c, nt[1], depth + 1, join); return t != null ? `${t} ${nt[2]}` : null; });
  const j = JOSA_TAIL.exec(s);
  if (j) tries.push(() => { const t = lookup(c, j[1], depth); return clean(t) ? t : null; });
  if (join) tries.push(() => trJoined(c, s, depth));
  for (const f of tries) { if (depth > 6) break; const t = f(); if (clean(t)) return t; if (t != null && (r == null || (t.match(/[가-힣]/g) || []).length < (r.match(/[가-힣]/g) || []).length)) r = t; }
  return r;
}

// 한 줄(태그 · 줄바꿈 없음) 번역. 못 찾으면 원문
function trPiece(raw, depth = 0) {
  if (!raw || !HANGUL_RE.test(raw) || depth > 8) return raw;
  const c = compile(LANG);
  if (!c) return raw;
  const lead = raw.match(/^\s*/)[0];
  const tail = raw.slice(lead.length).match(/\s*$/)[0];
  const s = raw.slice(lead.length, raw.length - tail.length).replace(/\s+/g, ' ');
  const r = trCore(c, s, depth);
  return r == null ? raw : lead + r + tail;
}
// 이어 붙인 문장: 구분자로 나눈 조각을 앞에서부터 가장 길게 맞춰 봄
function trJoined(c, s, depth) {
  const parts = s.split(/(\s+·\s+|\s+→\s+|\s*\/\s+|(?<=[.!?…"”」)])\s+|(?<=[가-힣]고)\s+|,\s+|:\s+)/);
  if (parts.length < 3) return null;
  const toks = []; const seps = [];
  parts.forEach((p, i) => (i % 2 ? seps : toks).push(p));
  const out = [];
  let i = 0;
  let any = false;
  while (i < toks.length) {
    let done = false;
    for (let j = toks.length - 1; j >= i; j -= 1) {
      let piece = toks[i];
      for (let q = i; q < j; q += 1) piece += seps[q] + toks[q + 1];
      let t = piece;
      // 여러 조각은 통째로 있는 문장만 (패턴이 문장 경계를 넘어 잡지 않게)
      const crossSentence = seps.slice(i, j).some((x) => /^\s+$/.test(x));
      if (HANGUL_RE.test(piece)) { t = j === i || !crossSentence ? lookup(c, piece, depth) : (c.dict[piece] ?? c.bare.get(piece) ?? c.sent.get(piece) ?? null); if (!clean(t)) t = j === i ? trCore(c, piece, depth + 1, false) : null; }
      if (t != null && (clean(t) || j === i)) { out.push(t); if (j < toks.length - 1) { const sp = sepFor(seps[j], toks[j]); out.push(/[.!?。、，]$/.test(t) && /^[.。、，]/.test(sp) ? (CJK() ? '' : ' ') : sp); } if (HANGUL_RE.test(piece)) any = true; i = j + 1; done = true; break; }
    }
    if (!done) { out.push(toks[i]); if (i < toks.length - 1) out.push(seps[i]); i += 1; }
  }
  return any ? out.join('') : null;
}
function sepFor(sep, prevKo) {
  if (/^\s+$/.test(sep) && prevKo && /고$/.test(prevKo)) return LANG === 'en' ? '. ' : LANG === 'zh' ? '，' : '、'; // "…했고 …했다" 이어진 문장
  if (/^\s+$/.test(sep)) return CJK() ? '' : ' ';
  if (CJK()) { if (sep.trim() === ',') return LANG === 'zh' ? '，' : '、'; if (sep.trim() === ':') return '：'; }
  return sep;
}

// 공개: 문자열 하나 (줄바꿈이 있으면 줄마다)
function tr(s) {
  if (LANG === 'ko' || s == null) return s;
  s = String(s);
  if (!HANGUL_RE.test(s)) return s;
  return s.includes('\n') ? s.split('\n').map((x) => trPiece(x)).join('\n') : trPiece(s);
}
// HTML 문자열: 태그 사이 글자만 번역
function trHtml(html) {
  if (LANG === 'ko' || !html || !HANGUL_RE.test(html)) return html;
  return String(html).split(/(<[^>]*>)/).map((p, i) => (i % 2 ? p : tr(p))).join('');
}

/* ---------- 화면 자동 번역 ---------- */
const I18N_SKIP = 'script, style, textarea, [data-i18n-skip]';
const ATTRS = ['aria-label', 'title', 'alt', 'placeholder'];
const origText = new WeakMap(); // 글자 노드 → 한국어 원문
const wroteText = new WeakMap(); // 글자 노드 → 우리가 쓴 번역 (게임이 다시 쓰면 원문을 새로)
const origAttr = new WeakMap(); // 요소 → { attr: 원문 }

function trTextNode(n) {
  const v = n.nodeValue;
  if (wroteText.get(n) === v) return; // 우리가 쓴 것
  if (!HANGUL_RE.test(v)) { origText.delete(n); wroteText.delete(n); return; }
  const p = n.parentElement;
  if (p && p.closest(I18N_SKIP)) return;
  origText.set(n, v);
  if (LANG === 'ko') return;
  const t = tr(v);
  if (t !== v) { wroteText.set(n, t); n.nodeValue = t; }
}
function trAttrs(el) {
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a);
    const rec = origAttr.get(el) || {};
    if (rec['w:' + a] === v) continue;
    if (!HANGUL_RE.test(v)) { delete rec[a]; continue; }
    rec[a] = v;
    origAttr.set(el, rec);
    if (LANG === 'ko') continue;
    const t = tr(v);
    if (t !== v) { rec['w:' + a] = t; el.setAttribute(a, t); }
  }
}
const skipFilter = { acceptNode: (n) => (n.nodeType === 1 && n.matches(I18N_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) };
function trTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { trTextNode(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) { if (root.closest(I18N_SKIP)) return; trAttrs(root); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, skipFilter);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) trTextNode(n); else trAttrs(n); }
}
// 언어를 바꾸면: 기억해 둔 원문으로 전부 다시
function retranslateAll() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, skipFilter);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) {
      const o = origText.get(n);
      if (o == null) { trTextNode(n); continue; }
      const t = LANG === 'ko' ? o : tr(o);
      wroteText.set(n, t);
      if (n.nodeValue !== t) n.nodeValue = t;
    } else {
      const rec = origAttr.get(n);
      if (!rec) { trAttrs(n); continue; }
      ATTRS.forEach((a) => { if (rec[a] == null) return; const t = LANG === 'ko' ? rec[a] : tr(rec[a]); rec['w:' + a] = t; n.setAttribute(a, t); });
    }
  }
  if (typeof document.title === 'string') document.title = LANG === 'ko' ? (origTitle || document.title) : tr(origTitle || document.title);
}
let origTitle = '';
const i18nObserver = new MutationObserver((muts) => {
  for (const m of muts) {
    if (m.type === 'characterData') trTextNode(m.target);
    else if (m.type === 'attributes') trAttrs(m.target);
    else m.addedNodes.forEach((n) => trTree(n));
  }
});
function startI18n() {
  i18nStarted = true;
  origTitle = document.title;
  if (LANG !== 'ko') document.title = tr(origTitle);
  trTree(document.body);
  i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
// icons.js 의 이모지 관찰자보다 먼저 만들어져야 번역이 먼저 (이 파일이 icons.js 보다 앞에 있음)
document.addEventListener('DOMContentLoaded', startI18n);

// 언어 바꾸기 (설정 · 시작 화면). 저장 데이터는 건드리지 않음
async function setLang(code) {
  if (!LANGS.some((l) => l.code === code) || code === LANG) return;
  await loadDict(code);
  LANG = code;
  try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* 저장소 막힘 */ }
  document.documentElement.lang = LANGS.find((l) => l.code === code).html;
  document.documentElement.dataset.lang = code;
  ensureLangFont();
  retranslateAll();
  document.querySelectorAll('[data-lang-pick]').forEach(syncLangPicker);
  document.dispatchEvent(new CustomEvent('zday:lang', { detail: code }));
}

// 중국어 · 일본어 글꼴 (고른 언어일 때만 불러옴)
function ensureLangFont() {
  const fam = { zh: 'Noto+Sans+SC:wght@400;700&family=Noto+Serif+SC:wght@400;700', ja: 'Noto+Sans+JP:wght@400;700&family=Noto+Serif+JP:wght@400;700&family=Klee+One:wght@600' }[LANG];
  if (!fam || document.getElementById(`font-${LANG}`)) return;
  const l = document.createElement('link');
  l.id = `font-${LANG}`;
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`;
  document.head.appendChild(l);
}
ensureLangFont();

// 언어 고르기 (선 아이콘 + 언어 이름). host 안에 그림
function langPickerHtml() {
  const globe = '<svg class="lang-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17z M3.5 12h17 M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5 M12 3.5C9.6 5.8 8.4 8.6 8.4 12s1.2 6.2 3.6 8.5"/></svg>';
  return `${globe}<select class="lang-select" aria-label="Language" data-i18n-skip>${LANGS.map((l) => `<option value="${l.code}"${l.code === LANG ? ' selected' : ''}>${l.name}</option>`).join('')}</select>`;
}
function syncLangPicker(host) { const sel = host.querySelector('select'); if (sel) sel.value = LANG; }
function mountLangPicker(host) {
  if (!host || host.dataset.langPick) return;
  host.dataset.langPick = '1';
  host.classList.add('lang-pick');
  host.innerHTML = langPickerHtml();
  host.querySelector('select').addEventListener('change', (e) => setLang(e.target.value));
}
document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-lang-host]').forEach(mountLangPicker));

// 캔버스 글자(결과 이미지)도 사전을 거침 (재는 폭과 그리는 글자가 같도록 measureText 도)
if (typeof CanvasRenderingContext2D !== 'undefined') {
  const proto = CanvasRenderingContext2D.prototype;
  const fill = proto.fillText;
  const stroke = proto.strokeText;
  const measure = proto.measureText;
  proto.fillText = function fillText(t, ...a) { return fill.call(this, tr(t), ...a); };
  if (stroke) proto.strokeText = function strokeText(t, ...a) { return stroke.call(this, tr(t), ...a); };
  if (measure) proto.measureText = function measureText(t) { return measure.call(this, tr(t)); };
}
