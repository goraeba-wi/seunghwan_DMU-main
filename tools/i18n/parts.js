// 번역 작업 나누기 · 검사 · 합치기
//  node tools/i18n/parts.js split 10          → tools/i18n/work/in-01.json … (아직 번역 안 된 키만, 파일 순서대로 글자 수가 비슷하게)
//  node tools/i18n/parts.js check 03          → work/out-03.json 검사 (빠진 키 · 자리표시 · 남은 한글)
//  node tools/i18n/parts.js merge             → work/out-*.json 을 public/z-day/i18n/{en,zh,ja}.js 에 더함
//
//  out-NN.json 형식: { "한국어 키": ["English", "简体中文", "日本語"], ... }
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const DIR = path.join(__dirname, 'work');
const OUT = path.join(__dirname, '..', '..', 'public', 'z-day', 'i18n');
const LANGS = ['en', 'zh', 'ja'];
const HANGUL = /[가-힣]/;

function loadDict(lang) {
  const file = path.join(OUT, `${lang}.js`);
  const win = {};
  if (fs.existsSync(file)) vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window: win });
  return (win.I18N_DICT || {})[lang] || {};
}
// 자리표시: {0} {1} {item} {who} … 은 번역에도 그대로, {J} {을} {이} {가} (조사) 는 번역에서 뺌
const JOSA_PH = /^\{(J|을|를|이|가|은|는|과|와)\}$/;
const holes = (s) => (s.match(/\{[^{}\s]{1,12}\}/g) || []).filter((h) => !JOSA_PH.test(h)).sort().join(' ');

function check(n) {
  const input = JSON.parse(fs.readFileSync(path.join(DIR, `in-${n}.json`), 'utf8'));
  const file = path.join(DIR, `out-${n}.json`);
  if (!fs.existsSync(file)) return { n, errors: [`out-${n}.json 없음`] };
  let out;
  try { out = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { n, errors: [`JSON 오류: ${e.message}`] }; }
  const errors = [];
  for (const { k } of input) {
    const t = out[k];
    if (!Array.isArray(t) || t.length !== 3) { errors.push(`빠짐/형식: ${k}`); continue; }
    t.forEach((s, i) => {
      if (typeof s !== 'string' || !s.trim()) errors.push(`빈 번역 [${LANGS[i]}]: ${k}`);
      else if (HANGUL.test(s)) errors.push(`한글 남음 [${LANGS[i]}]: ${k} → ${s}`);
      else if (holes(s) !== holes(k)) errors.push(`자리표시 다름 [${LANGS[i]}]: ${k} (${holes(k)}) → ${s} (${holes(s)})`);
      else if (/\{(J|을|를|이|가)\}/.test(s)) errors.push(`조사 자리 남음 [${LANGS[i]}]: ${s}`);
    });
  }
  return { n, total: input.length, errors };
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'split') {
  const parts = Number(arg || 10);
  const keys = JSON.parse(fs.readFileSync(path.join(__dirname, 'keys.json'), 'utf8'));
  const en = loadDict('en');
  const todo = keys.filter((x) => !(x.k in en));
  const total = todo.reduce((a, x) => a + x.k.length, 0);
  fs.mkdirSync(DIR, { recursive: true });
  let cur = [];
  let size = 0;
  let idx = 1;
  const flush = () => { if (!cur.length) return; fs.writeFileSync(path.join(DIR, `in-${String(idx).padStart(2, '0')}.json`), JSON.stringify(cur, null, 1)); console.log(`in-${String(idx).padStart(2, '0')}: ${cur.length}개 · ${size}자`); idx += 1; cur = []; size = 0; };
  todo.forEach((x) => { cur.push(x); size += x.k.length; if (size >= total / parts && idx < parts) flush(); });
  flush();
} else if (cmd === 'check') {
  const ns = arg ? [arg] : fs.readdirSync(DIR).filter((f) => /^in-\d+\.json$/.test(f)).map((f) => f.slice(3, 5));
  let bad = 0;
  ns.forEach((n) => { const r = check(n); bad += r.errors.length; console.log(`out-${n}: ${r.errors.length ? `문제 ${r.errors.length}개` : `OK (${r.total}개)`}`); r.errors.slice(0, 40).forEach((e) => console.log('  ' + e)); });
  process.exit(bad ? 1 : 0);
} else if (cmd === 'merge') {
  const dicts = Object.fromEntries(LANGS.map((l) => [l, loadDict(l)]));
  fs.readdirSync(DIR).filter((f) => /^out-\d+\.json$/.test(f)).forEach((f) => {
    const out = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    Object.entries(out).forEach(([k, t]) => { if (Array.isArray(t)) LANGS.forEach((l, i) => { if (t[i]) dicts[l][k] = t[i]; }); });
  });
  const NAME = { en: 'English', zh: '简体中文', ja: '日本語' };
  LANGS.forEach((l) => {
    const keys = Object.keys(dicts[l]).sort();
    const body = keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(dicts[l][k])}`).join(',\n');
    fs.writeFileSync(path.join(OUT, `${l}.js`), `// Z-DAY ${NAME[l]} 사전: 한국어 원문 → 번역. tools/i18n/parts.js merge 가 씀 (고칠 때는 이 파일을 직접 고쳐도 됨)\n(window.I18N_DICT = window.I18N_DICT || {}).${l} = {\n${body}\n};\n`);
    console.log(`${l}: ${keys.length}개`);
  });
}
