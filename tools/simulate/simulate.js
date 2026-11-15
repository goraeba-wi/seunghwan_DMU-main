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
//   (index.html 이 불러오는 /z-day/css · data · js 파일은 public/ 폴더에서 읽음)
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
//   endings     엔딩별 도달률 (사망 엔딩 포함), results 구조 성공 · 생존 · 사망 비율
//   runGame     체육관 문 달리기 미니게임 성공률 (가상의 사람: 초당 4~8번 번갈아 탭)
//   minigames   미니게임 타입별 성공률 (timing · run · swipe · mash · hold · dial · drag · trace · hidden · light · stealth · balance · memory · code · whack)
//
// 주의: 선택을 무작위로 하므로 실제 사람(음식 선택지를 챙김)보다 생존율이 낮게 나온다.
//       같은 방식끼리 비교하는 용도로 쓸 것. 500판은 약 2~3분.

const fs = require('fs');
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');

const path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', '..', 'public', 'z-day', 'index.html');
const HTML = fs.readFileSync(FILE, 'utf8');
const PUBLIC = path.resolve(path.dirname(FILE), '..'); // public/

// 게임이 css/ · data/ · js/ 로 나뉘어 있어서, /z-day/... 요청은 public/ 폴더의 파일로 읽어 줌 (외부 글꼴 등은 건너뜀)
class LocalLoader extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.hostname !== 'www.zombisurvival.com' || !/\.(js|css)$/.test(u.pathname)) return null;
    const file = path.join(PUBLIC, decodeURIComponent(u.pathname));
    return fs.existsSync(file) ? Promise.resolve(fs.readFileSync(file)) : null;
  }
}
const N = Math.min(500, Number(process.argv[3] || 50));
const tick = () => new Promise((r) => setImmediate(r));
const IGNORE = /Not implemented: HTMLCanvasElement|Not implemented: window.scrollTo/;
const NEXT_IDS = ['sceneNext', 'chaseNext', 'aidNext', 'gambleNext', 'newsNext', 'packNext', 'unpackNext', 'cardNext', 'marchNext', 'deathNext', 'eventNext', 'foodNext', 'gymNext', 'roofNext', 'epiNext'];

async function playOne() {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { const m = e.stack || e.message; if (!IGNORE.test(m)) errors.push(m); });
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(HTML, {
    url: 'https://www.zombisurvival.com/z-day/index.html',
    runScripts: 'dangerously',
    resources: new LocalLoader(),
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
  const key = (k) => d.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }));
  const keyUp = (k) => d.dispatchEvent(new win.KeyboardEvent('keyup', { key: k, bubbles: true }));
  const visible = (el) => el && !el.closest('[hidden]') && !el.disabled;
  let finished = false;
  let minMind = 100;
  // 달리기 미니게임: 게임 시간 100ms 마다 tapsPerSec/10 번 번갈아 탭
  const tapsPerSec = 4 + Math.random() * 4;
  let runLeft = null;
  let runCredit = 0;
  let runSide = 'L';
  let runResult = null;
  const mgStats = {};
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
    if ($('coldOpen')) { click($('coldOpen')); continue; } // 콜드 오픈: 탭해서 빨리 넘김
    if ($('startBtn')) { click($('startBtn')); continue; }
    // 미니게임 (js/minigames.js): 게임 시간 100ms(data-left 가 바뀔 때)마다 가상의 사람이 입력
    const mg = d.querySelector('#app .mg');
    if (mg && mg.querySelector('.run-verdict')) {
      if (!mg.dataset.counted) {
        mg.dataset.counted = '1';
        const ok = mg.querySelector('.run-verdict').classList.contains('ok');
        (mgStats[mg.dataset.type] = mgStats[mg.dataset.type] || []).push(ok);
        if (mg.dataset.type === 'run' && st.steps[st.index].kind === 'gymdoor') runResult = ok;
      }
    } else if (mg && mg.dataset.type === 'code') {
      if (mg.classList.contains('live')) {
        const rows = [...mg.querySelectorAll('.cd-row[data-fb]')];
        const fixed = mg.querySelector('.cd-now .fixed');
        const all = [];
        for (let n = 0; n < 1000; n += 1) { const c = String(n).padStart(3, '0'); if (new Set(c).size === 3) all.push(c); }
        const ok = all.filter((c) => (!fixed || c[0] === fixed.textContent) && rows.every((r) => [...r.dataset.guess].map((g, i) => (g === c[i] ? 'G' : c.includes(g) ? 'Y' : 'B')).join('') === r.dataset.fb));
        // 사람처럼 가끔은 후보 밖의 숫자를 고름
        const guess = Math.random() < 0.35 ? all[Math.floor(Math.random() * all.length)] : ok[Math.floor(Math.random() * ok.length)];
        [...guess].slice(fixed ? 1 : 0).forEach((ch) => key(ch));
        key('Enter');
      }
      continue;
    } else if (mg) {
      if (!mg.classList.contains('live')) continue;
      const type = mg.dataset.type;
      const fresh = mg.dataset.left !== runLeft;
      if (fresh) runLeft = mg.dataset.left;
      if (type === 'run') {
        if (fresh) runCredit += tapsPerSec / 10;
        const pad = mg.querySelector(`.run-pad[data-side="${runSide}"]`);
        if (runCredit >= 1 && pad && !pad.disabled) {
          runCredit -= 1;
          click(pad);
          runSide = runSide === 'L' ? 'R' : 'L';
          const bat = mg.querySelector('.run-bat');
          if (bat && !bat.disabled && Math.random() < 0.3) click(bat);
        }
      } else if (type === 'timing') {
        if (fresh && Math.random() < (mg.dataset.inzone === '1' ? 0.5 : 0.04)) click(mg.querySelector('.mg-btn'));
      } else if (type === 'mash') {
        if (fresh) { runCredit += (tapsPerSec * 1.4) / 10; while (runCredit >= 1) { runCredit -= 1; click(mg.querySelector('.mg-btn')); } }
      } else if (type === 'swipe') {
        if (fresh) { runCredit += (tapsPerSec * 0.5) / 10; if (runCredit >= 1) { runCredit -= 1; click(mg.querySelector('.mg-swipe')); } }
      } else if (type === 'hold') {
        const b = mg.querySelector('.mg-hold');
        if (!b.classList.contains('down')) b.dispatchEvent(new win.Event('pointerdown', { bubbles: true, cancelable: true }));
      } else if (type === 'dial') {
        // 목표 쪽으로 다이얼을 돌리다가 가까우면 멈춤 (가끔 손이 늦음)
        const off = Number(mg.dataset.off);
        if (fresh && Math.abs(off) > 2 && Math.random() < 0.7) key(off > 0 ? 'ArrowLeft' : 'ArrowRight');
      } else if (type === 'drag') {
        if (fresh) { runCredit += (tapsPerSec * 0.12) / 10; const it = mg.querySelector('.dg-item:not(.placed)'); if (runCredit >= 1 && it) { runCredit -= 1; click(it); } }
      } else if (type === 'trace') {
        if (fresh) { key('ArrowRight'); if (Math.random() < tapsPerSec * 0.06) key('ArrowRight'); }
      } else if (type === 'light') {
        // 불빛이 비상구에 닿을 때까지 둘러보다가(손전등이면 빨리 찾음) 발견하면 그쪽으로 가서 탭
        if (fresh && !mg.dataset.seen && Math.random() < (mg.querySelector('.lt-lighter') ? 0.07 : 0.16)) mg.dataset.seen = '1';
        if (fresh && mg.dataset.seen) {
          const dx = Number(mg.dataset.tx) - Number(mg.dataset.lx);
          const dy = Number(mg.dataset.ty) - Number(mg.dataset.ly);
          if (Math.abs(dx) > 3) key(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
          else if (Math.abs(dy) > 3) key(dy > 0 ? 'ArrowDown' : 'ArrowUp');
          else key('Enter');
        }
      } else if (type === 'stealth') {
        // 좀비가 등을 돌렸을 때만 전진 (반응이 늦을 때가 있음)
        const go = mg.dataset.phase === 'back' || (mg.dataset.phase === 'twitch' && Math.random() < 0.12);
        const holding = mg.querySelector('.st-go').classList.contains('down');
        if (go && !holding) key(' ');
        if (!go && holding && Math.random() < 0.8) keyUp(' ');
      } else if (type === 'balance') {
        const pos = Number(mg.dataset.pos);
        if (fresh && Math.abs(pos) > 0.18 && Math.random() < 0.75) key(pos > 0 ? 'ArrowLeft' : 'ArrowRight');
      } else if (type === 'memory') {
        if (fresh && mg.dataset.input) {
          const seq = mg.dataset.seq;
          const at = mg.querySelectorAll('.mg-dots i.hit').length;
          const map = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
          const k = Math.random() < 0.06 ? 'UDLR'[Math.floor(Math.random() * 4)] : seq[at];
          if (k) key(map[k]);
        }
      } else if (type === 'whack') {
        const on = mg.querySelector('.wh-win.on');
        if (fresh && on && Math.random() < 0.45) click(on);
      } else if (type === 'hidden') {
        const sp = mg.querySelector('.spot:not(.found)');
        if (fresh && sp && Math.random() < 0.3) click(sp);
      }
      continue;
    }
    // 옥상 보급 상자: 카드 하나 (20% 는 그냥 둠)
    const supply = [...d.querySelectorAll('#app .supply-card:not(:disabled)')];
    if (supply.length) {
      if (Math.random() < 0.2) click($('supplySkip'));
      else click(supply[Math.floor(Math.random() * supply.length)]);
      continue;
    }
    const staged = d.querySelector('#app .panel.staged.reading');
    if (staged) { click(staged.querySelector('.tap-hint')); continue; }
    if ($('packGo') && d.querySelector('#app .pk2')) { // 사진 속 짐 싸기: 핫스팟을 무작위로 탭 (가끔 목록 보기)
      if (Math.random() < 0.1) { click($('packList')); continue; }
      [...d.querySelectorAll('#app .spot')].sort(() => Math.random() - 0.5).slice(0, 4 + Math.floor(Math.random() * 5)).forEach((b) => click(b));
      click($('packGo'));
      continue;
    }
    if ($('packGo')) {
      [...d.querySelectorAll('.pack-item')].sort(() => Math.random() - 0.5).forEach((b) => { if (!b.disabled) click(b); });
      click($('packGo'));
      continue;
    }
    const choices = [...d.querySelectorAll('#app .choice')].filter((b) => !b.disabled);
    if (choices.length) { click(choices[Math.floor(Math.random() * choices.length)]); continue; }
    for (const id of NEXT_IDS) if (visible($(id))) { click($(id)); break; }
  }
  let st = null;
  try { st = win.eval('state'); } catch (e) { errors.push('state 없음: ' + e.message); }
  st = st || { flags: [], died: true, deathCause: 'error' };
  if (errors.length && process.env.SHOW_ERR) console.error(errors[0]);
  const r = {
    finished, errors,
    died: st.died, cause: st.deathCause, day: st.day,
    zero: !!st.supplyHitZero, panics: st.panics || 0,
    late: st.flags.includes('lateStart'), minMind,
    ending: st.endingId, runResult, mgStats,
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
    endings: Object.entries(runs.reduce((m, r) => { m[r.ending] = (m[r.ending] || 0) + 1; return m; }, {}))
      .sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, N)}`).join(', '),
    minigames: (() => {
      const all = {};
      runs.forEach((r) => Object.entries(r.mgStats).forEach(([t, list]) => { all[t] = (all[t] || []).concat(list); }));
      return Object.entries(all).map(([t, list]) => `${t} ${pct(list.filter(Boolean).length, list.length)} (${list.length})`).join(', ');
    })(),
    runGame: (() => { const g = runs.filter((r) => r.runResult != null); return `${pct(g.filter((r) => r.runResult).length, g.length)} (${g.length}판)`; })(),
  };
  console.log('\n' + JSON.stringify(out, null, 1));
})();
