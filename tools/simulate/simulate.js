// Z-DAY 생존 루프 밸런스 시뮬레이션
//
// 실제 게임 파일(public/z-day/index.html)을 jsdom 안에서 그대로 실행하고, 선택지를 무작위로 골라
// 여러 판을 끝까지 플레이한 뒤 통계를 출력한다. 타이머는 0ms 로 줄여서 빠르게 돈다.
//
// 준비 (한 번만, package.json 은 바뀌지 않음):
//   npm.cmd install --no-save jsdom@24
//
// 사용:
//   node tools/simulate/simulate.js                          → 50판
//   node tools/simulate/simulate.js public/z-day/index.html 500  → 500판 (최대 500)
//
// 출력 (JSON):
//   stuck       끝까지 못 간 판 수 (0 이어야 함)
//   errors      자바스크립트 에러가 난 판 수 (0 이어야 함), firstError 첫 에러 내용
//   reach20     20일(구조)까지 살아남은 비율
//   causes      사인별 비율 (starvation 굶주림, exhaustion 탈진, chase 추격 ...)
//   deathDays   사망한 날짜별 판 수
//   supplyZero  🥫 보급이 0이 된 적 있는 판 비율
//   panic       패닉이 한 번 이상 일어난 판 비율
//   late        떠날 결심에서 "이틀 더 버틴다"(lateStart) / "오늘 떠난다" 를 고른 판의 생존율
//
// 주의: 선택을 무작위로 하므로 실제 사람(음식 선택지를 챙김)보다 생존율이 낮게 나온다.
//       같은 방식끼리 비교하는 용도로 쓸 것. 500판은 약 2~3분.

const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');

const path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'public', 'z-day', 'index.html');
const HTML = fs.readFileSync(FILE, 'utf8');
const N = Math.min(500, Number(process.argv[3] || 50));
const tick = () => new Promise((r) => setImmediate(r));
const IGNORE = /Not implemented: HTMLCanvasElement|Not implemented: window.scrollTo/;
const NEXT_IDS = ['gambleNext', 'newsNext', 'packNext', 'unpackNext', 'cardNext', 'marchNext', 'deathNext', 'eventNext', 'foodNext'];

async function playOne() {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { const m = e.stack || e.message; if (!IGNORE.test(m)) errors.push(m); });
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(HTML, {
    url: 'https://www.zombisurvival.com/z-day/index.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win) {
      const st = win.setTimeout.bind(win);
      const si = win.setInterval.bind(win);
      win.setTimeout = (f, ms, ...a) => st(f, 0, ...a);
      win.setInterval = (f, ms, ...a) => si(f, 1, ...a);
      win.scrollTo = () => {};
      win.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
      win.addEventListener('error', (e) => errors.push('window.error: ' + e.message));
    },
  });
  const win = dom.window;
  const d = win.document;
  const $ = (id) => d.getElementById(id);
  const click = (el) => el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  const visible = (el) => el && !el.closest('[hidden]') && !el.disabled;
  let finished = false;
  let minMind = 100;
  for (let guard = 0; guard < 40000; guard += 1) {
    await tick();
    if (errors.length) break;
    const st = win.eval('state');
    if (st && st.bars) minMind = Math.min(minMind, st.bars.mind);
    if (!$('journal').hidden) { click($('jrNext')); continue; }
    const dp = $('discardPanel');
    if (dp && !dp.hidden) {
      const cards = [...dp.querySelectorAll('.discard-card:not(.picked)')];
      if (Math.random() < 0.5 && cards.length) click(cards[Math.floor(Math.random() * cards.length)]);
      else click($('discardSkip'));
      continue;
    }
    if (d.querySelector('.wrap').hasAttribute('inert')) continue;
    if ($('shareBtn')) { finished = true; break; }
    if ($('startBtn')) { click($('startBtn')); continue; }
    const staged = d.querySelector('#app .panel.staged.reading');
    if (staged) { click(staged.querySelector('.tap-hint')); continue; }
    if ($('packGo')) {
      [...d.querySelectorAll('.pack-item')].sort(() => Math.random() - 0.5).forEach((b) => { if (!b.disabled) click(b); });
      click($('packGo'));
      continue;
    }
    const choices = [...d.querySelectorAll('#app .choice')].filter((b) => !b.disabled);
    if (choices.length) { click(choices[Math.floor(Math.random() * choices.length)]); continue; }
    for (const id of NEXT_IDS) if (visible($(id))) { click($(id)); break; }
  }
  const st = win.eval('state');
  const r = {
    finished, errors,
    died: st.died, cause: st.deathCause, day: st.day,
    zero: !!st.supplyHitZero, panics: st.panics || 0,
    late: st.flags.includes('lateStart'), minMind,
  };
  win.close();
  return r;
}

(async () => {
  const runs = [];
  for (let i = 0; i < N; i += 1) {
    runs.push(await playOne());
    if ((i + 1) % 50 === 0) process.stderr.write(`[${i + 1}]`);
  }
  const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '-');
  const stuck = runs.filter((r) => !r.finished).length;
  const errs = runs.filter((r) => r.errors.length);
  const alive = runs.filter((r) => !r.died);
  const dead = runs.filter((r) => r.died);
  const causes = {};
  dead.forEach((r) => { causes[r.cause] = (causes[r.cause] || 0) + 1; });
  const days = {};
  dead.forEach((r) => { days[r.day] = (days[r.day] || 0) + 1; });
  const late = runs.filter((r) => r.late);
  const now = runs.filter((r) => !r.late);
  const out = {
    n: N, stuck, errors: errs.length, firstError: errs[0] && errs[0].errors[0].slice(0, 300),
    reach20: pct(alive.length, N),
    causes: Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, N)}`).join(', '),
    deathDays: Object.entries(days).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}일 ${v}`).join(', '),
    supplyZero: pct(runs.filter((r) => r.zero).length, N),
    panic: pct(runs.filter((r) => r.panics > 0).length, N),
    late: `${pct(late.filter((r) => !r.died).length, late.length)} (${late.length}판) / 바로 출발 ${pct(now.filter((r) => !r.died).length, now.length)} (${now.length}판)`,
  };
  console.log('\n' + JSON.stringify(out, null, 1));
})();
