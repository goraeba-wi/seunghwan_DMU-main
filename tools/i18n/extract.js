// Z-DAY 번역 키 뽑기: public/z-day 의 data · js · index.html 에서 화면에 나갈 한국어 문장 조각을 모아 public/z-day/i18n/ko.js 로
//
//  - 문자열(' " `) 을 직접 훑어 모음 (주석 · 정규식은 건너뜀)
//  - 템플릿 문자열의 ${...} 는 {0} {1} ... 로 바꾸고, HTML 태그 사이 조각마다 하나의 키
//  - fillText 형식의 {item}{을} 같은 이름 자리 · 조사 자리는 그대로 둠 (js/i18n.js 가 패턴으로 맞춤)
//  사용: node tools/i18n/extract.js            → ko.js 갱신, 새로 생긴 키 수 출력
//        node tools/i18n/extract.js --check    → en · zh · ja 에 빠진 키 수만 출력 (파일은 그대로)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', 'public', 'z-day');
const OUT = path.join(ROOT, 'i18n');
const HANGUL = /[가-힣]/;
const SKIP_FILES = new Set(['js/i18n.js']); // 번역 장치 자신

// 소스 → 문자열 목록 [{ raw, tmpl }]
function scan(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  let prev = ''; // 마지막으로 본 의미 있는 글자 (정규식 / 나누기 구분)
  const readTemplate = () => { // i 는 ` 다음. 돌려주는 값: { text(표현식은 \u0001), exprs }
    let text = '';
    const exprs = [];
    while (i < n) {
      const ch = src[i];
      if (ch === '\\') { text += src[i] + src[i + 1]; i += 2; continue; }
      if (ch === '`') { i += 1; break; }
      if (ch === '$' && src[i + 1] === '{') {
        i += 2;
        const start = i;
        let depth = 1;
        while (i < n && depth > 0) { // 표현식 안의 문자열도 따로 모음
          const c = src[i];
          if (c === '{') { depth += 1; i += 1; continue; }
          if (c === '}') { depth -= 1; i += 1; continue; }
          if (c === '\'' || c === '"') { const q = c; i += 1; let s = ''; while (i < n && src[i] !== q) { if (src[i] === '\\') { s += src[i] + src[i + 1]; i += 2; } else { s += src[i]; i += 1; } } i += 1; out.push({ raw: s, tmpl: false }); continue; }
          if (c === '`') { i += 1; const t = readTemplate(); out.push({ raw: t.text, tmpl: true, exprs: t.exprs }); continue; }
          i += 1;
        }
        exprs.push(src.slice(start, i - 1));
        text += '\u0001';
        continue;
      }
      text += ch; i += 1;
    }
    return { text, exprs };
  };
  while (i < n) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i += 1; continue; }
    if (ch === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i === -1 ? n : i + 2; continue; }
    if (ch === '/' && /[(,=:[!&|?{};]|^$|return/.test(prev)) { // 정규식 리터럴
      i += 1; let cls = false;
      while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break; else if (c === '\n') break; i += 1; }
      i += 1; while (/[a-z]/.test(src[i] || '')) i += 1; prev = 'x'; continue;
    }
    if (ch === '\'' || ch === '"') {
      const q = ch; i += 1; let s = '';
      while (i < n && src[i] !== q && src[i] !== '\n') { if (src[i] === '\\') { s += src[i] + src[i + 1]; i += 2; } else { s += src[i]; i += 1; } }
      i += 1; out.push({ raw: s, tmpl: false }); prev = 'x'; continue;
    }
    if (ch === '`') { i += 1; const t = readTemplate(); out.push({ raw: t.text, tmpl: true, exprs: t.exprs }); prev = 'x'; continue; }
    if (!/\s/.test(ch)) prev = /[a-zA-Z0-9_$)\]]/.test(ch) ? 'x' : ch;
    // return 키워드 뒤의 / 는 정규식
    if (/[a-z]/.test(ch)) { const w = /^[a-zA-Z_$][\w$]*/.exec(src.slice(i)); if (w) { prev = w[0] === 'return' || w[0] === 'typeof' ? 'return' : 'x'; i += w[0].length; continue; } }
    i += 1;
  }
  return out;
}

// 조사를 붙이는 표현식 (받침에 따라 을/를 · 이/가 · 은/는 · 과/와) → 키에서는 {J} 로 (다른 언어에서는 버림)
const JOSA_ONLY = new Set(['을', '를', '이', '가', '은', '는', '과', '와']); // 조사 함수가 돌려주는 값 (혼자 화면에 나오지 않음)
const JOSA_EXPR = /^\s*(hasBatchim|topicParticle|topicAnd|objSubject|bowlSubj|objParticle)\(/;

// HTML 이 섞인 문자열 → 화면에 붙는 글자 조각들 (태그 사이). 돌려주는 값 [{ k, v }] (v: 자리표시 {0} {1} 에 들어가는 표현식)
function units(raw, exprs = []) {
  let gi = 0;
  // ico(...) 는 화면에서 글자가 아니라 아이콘 요소 → 태그처럼 문장을 끊음
  const marked = raw.replace(/\u0001/g, () => { const g = gi++; return /\bico\(/.test(exprs[g] || '') ? '<i>' : `\u0002${g}\u0003`; });
  const BS = String.fromCharCode(92);
  const unesc = marked.split(BS + 'n').join('\n').split(BS + '\'').join('\'').split(BS + '"').join('"').split(BS + '`').join('`').split(BS + BS).join(BS);
  const attrs = [];
  unesc.replace(/(?:aria-label|title|alt|placeholder)="([^"]*)"/g, (m, v) => { attrs.push(v); return m; });
  return [...attrs, ...unesc.split(/<[^>]*>|~~/)].flatMap((seg) => seg.split('\n')).map((seg) => {
    let k = 0;
    const v = [];
    const key = seg.replace(/\u0002(\d+)\u0003/g, (m, g) => {
      const e = exprs[Number(g)] || '';
      if (JOSA_EXPR.test(e)) return '{J}';
      v.push(e.trim()); return `{${k++}}`;
    }).replace(/\s+/g, ' ').trim();
    return { k: key, v };
  }).filter((u) => /[가-힣]/.test(u.k.replace(/\{[^}]*\}/g, '')) && !JOSA_ONLY.has(u.k));
}

// 소스에 한 덩어리로 없지만 화면에서는 한 덩어리로 붙는 문장 (조각을 이어 붙이는 코드). [키, 자리표시 설명]
const MANUAL = [
  ['{0}{J} 있다', ['it.name']], // js/advice.js 가진 것 / 없는 것 (조사 함수가 안쪽 템플릿에 있음)
  ['{0}{J} 없다', ['it.name']],
  ['{0} 밤에는 잠을 설쳤다.', ['log.day (…고 로 끝나는 낮의 일)']], // js/days.js dayEnd 일지 한 줄
  ['{0} 밤에는 문이 덜컹거렸다.', ['log.day (…고 로 끝나는 낮의 일)']],
  ['{0} 획득!', ['ITEMS[id].name (화면 읽기용 알림)']],
];

function collect() {
  const files = [...fs.readdirSync(path.join(ROOT, 'data')).map((f) => `data/${f}`), ...fs.readdirSync(path.join(ROOT, 'js')).map((f) => `js/${f}`), 'index.html']
    .filter((f) => /\.(js|html)$/.test(f) && !SKIP_FILES.has(f));
  const keys = new Map();
  for (const f of files) {
    let src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f.endsWith('.html')) { // 정적 HTML: 스크립트 밖의 글자 + 스크립트 안 문자열
      const scripts = []; src = src.replace(/<script[^>]*>([\s\S]*?)<\/script>/g, (m, js) => { scripts.push(js); return ''; });
      src.replace(/<!--[\s\S]*?-->/g, '').split(/<[^>]*>/).forEach((t) => { const s = t.replace(/\s+/g, ' ').trim(); if (HANGUL.test(s)) keys.set(s, { f, v: [] }); });
      const attrs = src.match(/(?:aria-label|title|alt|placeholder|content)="([^"]*)"/g) || [];
      attrs.forEach((a) => { const v = a.replace(/^[^"]*"|"$/g, ''); if (HANGUL.test(v)) keys.set(v, { f, v: [] }); });
      scripts.forEach((js) => scan(js).forEach((s) => units(s.raw, s.exprs).forEach((u) => { if (!keys.has(u.k)) keys.set(u.k, { f, v: u.v }); })));
      continue;
    }
    scan(src).forEach((s) => units(s.raw, s.exprs).forEach((u) => { if (!keys.has(u.k)) keys.set(u.k, { f, v: u.v }); }));
  }
  return keys;
}

if (require.main === module) {
  const keys = collect();
  if (process.argv.includes('--check')) {
    const missing = {};
    for (const lang of ['en', 'zh', 'ja']) {
      const file = path.join(OUT, `${lang}.js`);
      const win = {};
      if (fs.existsSync(file)) require('vm').runInNewContext(fs.readFileSync(file, 'utf8'), { window: win });
      const dict = (win.I18N_DICT || {})[lang] || {};
      missing[lang] = [...keys.keys(), ...MANUAL.map((m) => m[0])].filter((k) => !(k in dict));
    }
    console.log(`키 ${keys.size}개 · 빠진 문장: en ${missing.en.length} · zh ${missing.zh.length} · ja ${missing.ja.length}`);
    if (process.argv.includes('--list')) console.log(missing.en.slice(0, 50).join('\n'));
    process.exit(missing.en.length + missing.zh.length + missing.ja.length ? 1 : 0);
  }
  fs.mkdirSync(OUT, { recursive: true });
  MANUAL.forEach(([k, v]) => { if (!keys.has(k)) keys.set(k, { f: 'manual', v }); });
  const list = [...keys.keys()].sort();
  fs.writeFileSync(path.join(__dirname, 'keys.json'), JSON.stringify([...keys.entries()].map(([k, c]) => ({ k, f: c.f, v: c.v.length ? c.v : undefined }))));
  fs.writeFileSync(path.join(OUT, 'ko.js'), `// Z-DAY 번역 기준 키 (한국어 원문 조각). tools/i18n/extract.js 가 만듦. 직접 고치지 말 것\n'use strict';\nconst I18N_KO_KEYS = ${JSON.stringify(list, null, 0).replace(/","/g, '",\n"')};\n`);
  console.log(`키 ${list.length}개 → public/z-day/i18n/ko.js`);
}
module.exports = { collect };
