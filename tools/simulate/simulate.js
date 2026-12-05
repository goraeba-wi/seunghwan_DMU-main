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
//   node tools/simulate/simulate.js --calibrate               → 미니게임 타입별 성공률 (가상 플레이어 실력 확인, players.js)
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
//   --smart                  사람처럼 판단 (붉은 테두리 피하기 · 식량이 모자라면 탐색 · 건강이 낮으면 쉬기 · 필요 표시 따르기)
//   --dest=gym|river|checkpoint|stay   떠날 결심에서 이 경로로 (잠겨 있으면 그 조건 플래그를 열어 줌)
//   --pack=good|none         짐 싸기: 먹을 것 · 물 · 손전등 · 구급상자 / 아무것도 안 챙김
//   출력의 taps(누른 화면 수) · chars(새로 나타난 글자 수) · minutes(어림 시간: 글 600자/분 + 탭 1.5초 + 미니게임 10초)
//
// 주의: 선택을 무작위로 하므로 실제 사람(음식 선택지를 챙김)보다 생존율이 낮게 나온다.
//       같은 방식끼리 비교하는 용도로 쓸 것. 500판은 약 2~3분.

const fs = require('fs');
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');
const { createPlayer, TARGET } = require('./players');

const path = require('path');
const CALIBRATE = process.argv.includes('--calibrate');
const ARGS = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const FILE = ARGS[0] || path.join(__dirname, '..', '..', 'public', 'z-day', 'index.html');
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
const N = Math.min(500, Number(ARGS[1] || 50));
const opt = (k) => (process.argv.find((x) => x.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const SMART = process.argv.includes('--smart');
const EMOJI_SCAN = process.argv.includes('--emoji');
const EMOJI_SEEN = new Map();
// --lang=en|zh|ja: 그 언어로 플레이하며 화면에 남은 한글(번역이 안 된 글자)을 모음
const LANG_OPT = (process.argv.find((x) => x.startsWith('--lang=')) || '').slice(7);
const LEAK_SEEN = new Map();
// --skip: 엔딩을 본 적 있는 기기로 시작해서 [짐 싸기부터] 로 (도입부 건너뛰기)
const SKIP = process.argv.includes('--skip');
const DEST = opt('dest');
const PACK = opt('pack');
const DEST_FLAG = { gym: 'destGym', river: 'destRiver', checkpoint: 'destCheckpoint', stay: 'destStay' };
const DEST_UNLOCK = { river: 'knowsBoat', checkpoint: 'knowsCheckpoint', stay: 'neighborBond' };
const DEST_WORD = { gym: '체육관', river: '한강', checkpoint: '검문소', stay: '남' };
const tick = () => new Promise((r) => setImmediate(r));
// --seed=123: 그 시드 한 판만 (게임 ?seed= 와 가상 플레이어의 무작위 선택을 함께 고정 → 같은 판 재현)
const ONE_SEED = (process.argv.find((x) => x.startsWith('--seed=')) || '').slice(7);
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const nativeRandom = Math.random;
const IGNORE = /Not implemented: HTMLCanvasElement|Not implemented: window.scrollTo/;
const NEXT_IDS = ['restNext', 'dayNext', 'mornNext', 'sceneNext', 'chaseNext', 'aidNext', 'fwNext', 'gambleNext', 'newsNext', 'packNext', 'unpackNext', 'cardNext', 'marchNext', 'deathNext', 'eventNext', 'foodNext', 'gymNext', 'roofNext', 'epiNext', 'petNext'];

async function playOne(seed) {
  Math.random = mulberry32(seed); // 가상 플레이어 쪽 무작위
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { const m = e.stack || e.message; if (!IGNORE.test(m)) errors.push(m); });
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(HTML, {
    url: `https://www.zombisurvival.com/z-day/index.html?seed=${seed}`,
    runScripts: 'dangerously',
    resources: new LocalLoader(),
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win) {
      win.Math.random = mulberry32(seed ^ 0x9e3779b9); // 게임 화면 쪽 무작위 (연출 등)
      const st = win.setTimeout.bind(win);
      const si = win.setInterval.bind(win);
      win.setTimeout = (f, ms, ...a) => st(f, 0, ...a);
      win.setInterval = (f, ms, ...a) => si(f, 1, ...a);
      win.scrollTo = () => {};
      win.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
      win.addEventListener('error', (e) => errors.push('window.error: ' + e.message));
      if (LANG_OPT) win.localStorage.setItem('zday-lang', LANG_OPT);
      if (SKIP) win.localStorage.setItem('zday-seen-ending', JSON.stringify({ at: '2026-12-01' }));
    },
  });
  const win = dom.window;
  const d = win.document;
  const $ = (id) => d.getElementById(id);
  let taps = 0;
  let chars = 0;
  let mgs = 0;
  let prevText = '';
  let lastTextSig = '';
  let lastMg = null;
  const by = {}; // 단계별 글자 · 탭
  const where2 = () => { try { const st = win.eval('state'); const k = st && st.steps && st.steps[st.index]; if (!k) return 'start'; const inDay = st.inDay ? 'day:' : ''; const v = d.querySelector('#app .day-card.morning') ? 'morning' : d.querySelector('#app .day-act') ? 'daymenu' : d.querySelector('#app .ex-card') ? 'explorePick' : d.querySelector('#app .ex-result') ? 'exResult' : ''; return inDay + (v || (k.kind === 'question' ? 'q:' + k.key : k.kind)); } catch (e) { return '?'; } };
  const bump = (k, f, v) => { by[k] = by[k] || { t: 0, c: 0 }; by[k][f] += v; };
  let pendTap = null; // 누른 뒤 화면이 실제로 바뀌었을 때만 탭 1번으로 셈 (이미 넘어가는 중에 누른 것은 빼고)
  const click = (el, tap = true) => { if (tap && !pendTap) pendTap = { where: where2(), sig: lastSig }; el.dispatchEvent(new win.MouseEvent('click', { bubbles: true })); };
  const player = createPlayer({ win, d });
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
  // 멈춤 판정: 반복 횟수는 PC 속도·부하에 따라 달라지므로(게임 타이머는 실제 시간 1ms 간격),
  //  전체 횟수가 아니라 "화면이 바뀌지 않은 채 지난 횟수"로 판단한다. 전체 상한은 무한 반복 방지용.
  let lastGuard = 0;
  let lastSig = '';
  let idle = 0;
  const IDLE_LIMIT = 20000;
  for (let guard = 0; guard < 2000000 && idle < IDLE_LIMIT; guard += 1) {
    lastGuard = guard;
    await tick();
    if (errors.length) break;
    const st = win.eval('state');
    const app = d.getElementById('app');
    const mgNow = app && app.querySelector('.mg');
    const sig = `${st && st.index}|${st && st.day}|${mgNow ? mgNow.dataset.left + mgNow.className : ''}|${app ? app.innerHTML.length : 0}|${$('journal') && $('journal').hidden}`;
    if (sig === lastSig) idle += 1; else { idle = 0; lastSig = sig; }
    if (pendTap && sig !== pendTap.sig) { taps += 1; bump(pendTap.where, 't', 1); pendTap = null; }
    if (st && st.bars) minMind = Math.min(minMind, st.bars.mind);
    // 새로 나타난 글자 수 (미니게임 화면 제외): 앞부분이 같으면 늘어난 만큼, 아니면 전체
    if (mgNow) { if (mgNow !== lastMg) { mgs += 1; lastMg = mgNow; } }
    else if (app) {
      const jr = $('journal');
      const vis = (root) => { const c = root.cloneNode(true); c.querySelectorAll('.sr-only').forEach((e) => e.remove()); return c.textContent; }; // 화면 읽기 전용 사본은 빼고
      const text = sig === lastTextSig ? prevText : (vis(app) + (jr && !jr.hidden ? vis(jr) : '')).replace(/\s+/g, ' ');
      lastTextSig = sig;
      if (EMOJI_SCAN && text !== prevText) { // --emoji: 화면에 실제로 보인 이모지와 그 자리 (단계 · 클래스 · 글자)
        const root = (jr && !jr.hidden) ? jr : app;
        const walker = d.createTreeWalker(root, 4);
        for (let nd = walker.nextNode(); nd; nd = walker.nextNode()) {
          const t = nd.nodeValue;
          if (!/\p{Extended_Pictographic}/u.test(t)) continue;
          const el = nd.parentElement;
          if (el.closest('.sr-only, [hidden]')) continue;
          const em = [...new Set(t.match(/\p{Extended_Pictographic}/gu))].join('');
          const cls = (typeof el.className === 'string' ? el.className : '').split(' ')[0] || el.tagName.toLowerCase();
          const k = `${where2()} · .${cls} · ${em}`;
          if (!EMOJI_SEEN.has(k)) EMOJI_SEEN.set(k, t.replace(/\s+/g, ' ').trim().slice(0, 40));
        }
      }
      if (LANG_OPT && text !== prevText) { // 한글이 남은 글자 노드 · 속성 (언어 고르기의 "한국어" 는 빼고)
        const walker = d.createTreeWalker(d.body, 5);
        for (let nd = walker.nextNode(); nd; nd = walker.nextNode()) {
          if (nd.nodeType === 1) {
            for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const v = nd.getAttribute(a); if (v && /[가-힣]/.test(v) && !nd.closest('[data-i18n-skip], script, style')) { const k = `@${a} ${v.trim().slice(0, 80)}`; if (!LEAK_SEEN.has(k)) LEAK_SEEN.set(k, where2()); } }
            continue;
          }
          const t = nd.nodeValue;
          if (!/[가-힣]/.test(t)) continue;
          const el = nd.parentElement;
          if (!el || el.closest('[data-i18n-skip], script, style, noscript')) continue;
          const k = t.replace(/\s+/g, ' ').trim().slice(0, 100);
          if (!LEAK_SEEN.has(k)) LEAK_SEEN.set(k, `${where2()} · .${(typeof el.className === 'string' ? el.className : '').split(' ')[0] || el.tagName.toLowerCase()}${el.closest('[hidden]') ? ' (hidden)' : ''}`);
        }
      }
      if (text !== prevText) {
        let k = 0; const lim = Math.min(text.length, prevText.length);
        while (k < lim && text.charCodeAt(k) === prevText.charCodeAt(k)) k += 1;
        let e = 0;
        while (e < lim - k && text.charCodeAt(text.length - 1 - e) === prevText.charCodeAt(prevText.length - 1 - e)) e += 1;
        const add = Math.max(0, text.length - k - e);
        chars += add;
        bump(($('journal') && !$('journal').hidden) ? 'journal' : where2(), 'c', add);
        prevText = text;
      }
    }
    if (DEST === 'stay' && st && st.steps && st.steps[st.index] && st.steps[st.index].key === 'decision' && !st.flags.includes('destStay')) st.flags.push('destStay'); // 남아서 지킨다: 떠날 결심에서 이 길로
    if (DEST && st && st.flags && DEST_UNLOCK[DEST] && !st.flags.includes(DEST_UNLOCK[DEST])) st.flags.push(DEST_UNLOCK[DEST]);
    if (!$('journal').hidden) { click($('jrNext'), win.eval('jv.open')); continue; }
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
    if ($('mgTutOk')) { click($('mgTutOk')); continue; } // 미니게임 설명 카드: [알겠어]
    if ($('earTap')) { click($('earTap')); continue; } // 🎧 이어폰 화면: 탭하면 시작
    // --skip: 엔딩을 본 기기 → [짐 싸기부터] → 빠른 선택 (문항마다 무작위 하나) → [짐 싸기 시작]
    if ($('forkSkip')) { click(SKIP ? $('forkSkip') : $('forkFull')); continue; }
    if ($('quickGo')) {
      const q = [...d.querySelectorAll('.quick-q')].find((f) => !f.querySelector('.quick-opt.on'));
      if (q) { const os = [...q.querySelectorAll('.quick-opt')]; click(os[Math.floor(Math.random() * os.length)]); continue; }
      if (!$('quickGo').disabled) { click($('quickGo')); continue; }
    }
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
    } else if (mg) {
      if (mg.classList.contains('live')) player.step(mg); // 사람처럼 반응 · 실수 (players.js)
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
    if (PACK && $('packGo') && d.querySelector('#app .pk2')) {
      if (PACK === 'good') {
        const ids = win.eval('Object.keys(PACKING.spots)');
        win.eval(`(() => { const ids = Object.keys(PACKING.spots); ['ramen','water','flashlight','firstAid'].forEach((id) => { if (!state.items.includes(id)) state.items.push(id); }); })()`);
      }
      click($('packGo'));
      continue;
    }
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
    if (SMART) {
      const pick = win.eval(`(() => {
        const app = document.getElementById('app');
        const ok = (b) => b && !b.disabled && !b.classList.contains('ex-back-choice');
        const acts = [...app.querySelectorAll('.day-act')].filter(ok);
        const destKey = ${JSON.stringify(DEST_WORD[DEST] || '')};
        const step = state.steps[state.index];
        let el = null;
        if (destKey && step && step.key === 'decision' && destKey !== '남') el = [...app.querySelectorAll('.choice')].filter(ok).find((b) => b.textContent.includes('오늘 떠난다'));
        if (!el && destKey && step && (step.key === 'dest' || step.key === 'decision')) el = [...app.querySelectorAll('.choice')].filter(ok).find((b) => b.textContent.includes(destKey) && (step.key === 'dest' || destKey !== '남' || b.textContent.includes('남아')));
        if (!el && destKey && step && (step.key === 'dest' || step.key === 'decision') && (window.__destWait = (window.__destWait || 0) + 1) < 400) return 'wait';
        if (!el && acts.length) {
          const a = (id) => acts.find((b) => b.dataset.act === id);
          if (state.bars.health < 40 && !(meals() < 1 && state.bars.health > 20)) el = a('rest');
          if (!el && meals() < eaters() * 2) el = a('explore') || a('forage');
          if (!el && Math.random() < 0.3) el = acts.find((b) => b.dataset.act.startsWith('talk'));
          if (!el) el = a('explore') || acts[0];
        }
        if (!el) {
          const all = [...app.querySelectorAll('.choice, .ex-card.on .ex-go')].filter(ok);
          const safe = all.filter((b) => !b.classList.contains('risky'));
          const pool = safe.length ? safe : all;
          el = pool.find((b) => b.querySelector('.need-tag') || b.dataset.pref) || pool[0] || null;
          if (el && Math.random() < 0.35 && pool.length > 1) el = pool[Math.floor(Math.random() * pool.length)];
        }
        if (!el) return false;
        el.setAttribute('data-sim-pick', '1');
        return true;
      })()`);
      if (pick === 'wait') continue;
      if (pick) { const el = d.querySelector('[data-sim-pick]'); el.removeAttribute('data-sim-pick'); click(el); continue; }
    }
    // 아침(누구를 먹일까): 사람은 보통 다 같이 먹음 → 80% 는 첫 선택지
    const pref = d.querySelector('#app .day-card.morning') && d.querySelector('#app .choice[data-pref]:not([disabled])');
    if (pref && Math.random() < 0.8) { click(pref); continue; }
    // 낮 할 일: 사람은 절반쯤은 탐색을 고름 (나머지는 보강 · 이야기 · 쉬기 중 아무거나)
    const exploreAct = d.querySelector('#app .day-act[data-act="explore"]:not([disabled])');
    if (exploreAct && Math.random() < 0.5) { click(exploreAct); continue; }
    // ⭐ 지금 필요한 것: 사람은 대개 표시를 따름 (60%)
    const star = [...d.querySelectorAll('#app .choice:not([disabled]), #app .ex-card.on .ex-go')].find((b) => b.querySelector('.need-tag') || (b.closest('.ex-card') && b.closest('.ex-card').querySelector('.need-tag')));
    if (star && Math.random() < 0.6) { click(star); continue; }
    const choices = [...d.querySelectorAll('#app .choice, #app .ex-go')].filter((b) => !b.disabled && !b.classList.contains('ex-back-choice')); // 탐색 사진 카드: [여기로 간다]
    if (choices.length) { click(choices[Math.floor(Math.random() * choices.length)]); continue; }
    for (const id of NEXT_IDS) if (visible($(id))) { click($(id)); break; }
  }
  // 끝까지 못 갔으면 멈춘 위치 기록 (단계 · 화면 · 누를 수 있는 버튼)
  let where = null;
  if (!finished && !errors.length) {
    try {
      where = win.eval(`(() => { const s = state.steps && state.steps[state.index];
        const vis = (el) => !el.closest('[hidden]') && !el.disabled && !el.closest('[inert]');
        return { step: s && (s.kind + (s.key ? ':' + s.key : '')), index: state.index, day: state.day,
          mg: (document.querySelector('#app .mg') || {}).dataset ? { ...document.querySelector('#app .mg').dataset, cls: document.querySelector('#app .mg').className } : null,
          inert: document.querySelector('.wrap').hasAttribute('inert'),
          buttons: [...document.querySelectorAll('button, [role=button], .tap-hint')].filter(vis).map((b) => (b.id || b.className) + ' «' + b.textContent.trim().slice(0, 24) + '»'),
          app: document.getElementById('app').textContent.replace(/\s+/g, ' ').slice(0, 160) }; })()`);
    } catch (e) { where = { err: e.message }; }
  }
  let st = null;
  try { st = win.eval('state'); } catch (e) { errors.push('state 없음: ' + e.message); }
  st = st || { flags: [], died: true, deathCause: 'error' };
  if (errors.length && process.env.SHOW_ERR) console.error(errors[0]);
  const r = {
    seed, finished, errors, where, guard: lastGuard, screens: st.screens || 0, taps, chars, mgs, by, sits: st.sitUsed || [],
    died: st.died, cause: st.deathCause, day: st.day,
    zero: !!st.supplyHitZero, panics: st.panics || 0,
    late: st.flags.includes('lateStart'), minMind,
    ending: st.endingId, runResult, mgStats,
    party: (() => { try { return win.eval("PARTY_ORDER.map((id) => [id, partyStatus(id)])"); } catch (e) { return []; } })(),
    visited: (st.visited || []).length, rests: 0,
    dest: ['destGym', 'destRiver', 'destCheckpoint', 'destStay'].find((f) => st.flags.includes(f)) || '-',
    hist: ONE_SEED ? JSON.stringify(st.history) + ' status ' + JSON.stringify(st.status) + ' flags ' + st.flags.filter((f) => /dest|neighbor|late/.test(f)).join(',') + ' journals ' + (st.journal || []).map((j) => j.dday + ':' + j.lines.length).join(',') : '',
  };
  win.close();
  return r;
}

// --calibrate: 실제 장면의 미니게임 설정으로 타입마다 여러 번 → 성공률 (능력치 30 · 50 · 70)
const CAL_DEFS = {
  timing: 'STEP1_QUESTIONS[0].minigame', mash: 'ZOMBIE_CHASE.grab.game', swipe: 'SUPPLY_BOX.game',
  run: "({ type: 'run', stat: 'stamina' })", stairs: "({ type: 'run', stat: 'stamina', scene: 'stairs', floors: 15 })", balance: 'ROOF_BALANCE', trace: 'FIRST_AID.game',
  hold: 'DOOR_SCENE.minigame', stealth: 'ESCAPE_SCENE.choices[1].minigame', light: 'ESCAPE_SCENE.choices[0].minigame',
  dial: 'RADIO.game', drag: "DOOR_SCENE.choices.find((c) => c.setsFlag === 'barricade').minigame",
  whack: 'NIGHT_WATCH.game', memory: "STORE_SCENE.choices.find((c) => c.text.startsWith('탈출 계획')).minigame",
  code: "({ ...STOREROOM.game, code: '583' })",
  pier: 'RIVER_PIER.choices[0].minigame', radio: "ROUTE_SCENES.find((r) => r.key === 'routeRoad').choices[0].minigame",
  words: 'RIVER_MOM_VOICE.minigame', keypad: "ROUTE_SCENES.find((r) => r.key === 'routeSubway').minigame",
  cooking: "STORE_SCENE.choices.find((c) => c.text.startsWith('요리')).minigame", // ⑥ 요리 (timing · 구간 ×1.25 · 3번 모두)
};
const CAL_TARGET = { cooking: 60, stairs: 65, pier: 60, radio: 70 };
const CAL_ONLY = (process.argv.find((x) => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean); // --only=timing,cooking
async function calibrate(per) {
  const vc = new VirtualConsole();
  const dom = new JSDOM(HTML, {
    url: 'https://www.zombisurvival.com/z-day/index.html', runScripts: 'dangerously', resources: new LocalLoader(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(win) {
      const st = win.setTimeout.bind(win); const si = win.setInterval.bind(win);
      win.setTimeout = (f, ms, ...a) => st(f, 0, ...a); win.setInterval = (f, ms, ...a) => si(f, 1, ...a);
      win.scrollTo = () => {}; win.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {} });
    },
  });
  const win = dom.window;
  const d = win.document;
  for (let i = 0; i < 2000 && !d.getElementById('startBtn'); i += 1) await tick(); // 스크립트가 다 와서 시작 화면이 그려질 때까지
  const rows = [];
  for (const [type, def] of Object.entries(CAL_DEFS).filter(([t]) => !CAL_ONLY.length || CAL_ONLY.includes(t))) {
    const rate = {};
    for (const s of [30, 50, 70]) {
      let ok = 0;
      for (let i = 0; i < per; i += 1) {
        const player = createPlayer({ win, d });
        win.eval(`localStorage.setItem(TUT_KEY, JSON.stringify(Object.fromEntries(Object.keys(MG_GUIDE).map((k) => [k, 1])))); state = newState(); Object.keys(state.stats).forEach((k) => { state.stats[k] = ${s}; }); state.bars.health = 80; state.bars.mind = 60;
          window.__r = undefined; document.getElementById('app').innerHTML = '<div id="h"></div>';
          runMinigame(document.getElementById('h'), ${def}).then((r) => { window.__r = r; });`);
        for (let g = 0; g < 200000 && win.__r === undefined; g += 1) {
          await tick();
          const mg = d.querySelector('#h .mg.live:not(.done)');
          if (mg) player.step(mg);
        }
        if (win.__r) ok += 1;
      }
      rate[s] = Math.round((ok / per) * 100);
    }
    rows.push(`${type.padEnd(8)} 목표 ${String(TARGET[type] || CAL_TARGET[type]).padStart(2)}% · 능력치 30: ${rate[30]}% · 50: ${rate[50]}% · 70: ${rate[70]}%`);
    process.stderr.write('.');
  }
  console.log('\n' + rows.join('\n'));
  win.close();
}

(async () => {
  if (CALIBRATE) { await calibrate(Number(ARGS[1] || 60)); return; }
  const runs = [];
  if (ONE_SEED) { const r = await playOne(Number(ONE_SEED)); console.log(JSON.stringify({ seed: r.seed, finished: r.finished, where: r.where, ending: r.ending, day: r.day, hist: r.hist, errors: r.errors.slice(0, 1) }, null, 1)); return; }
  const base = Math.floor(nativeRandom() * 1e9);
  for (let i = 0; i < N; i += 1) {
    runs.push(await playOne(base + i));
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
    n: N, stuck, stuckSeeds: runs.filter((r) => !r.finished).map((r) => r.seed).join(' '), errors: errs.length,
    errorSeeds: errs.map((r) => r.seed).join(' '),
    stuckAt: runs.filter((r) => !r.finished).map((r) => ({ seed: r.seed, ticks: r.guard, ...r.where })), firstError: errs[0] && errs[0].errors[0].slice(0, 300),
    reach20: pct(alive.length, N),
    // 동료: 끝까지 함께한 수 평균 · 동료별 합류 / 끝까지 / 잃음 (gone · dead)
    partyAlive: (runs.reduce((n, r) => n + r.party.filter(([, v]) => v === 'with' || v === 'away').length, 0) / N).toFixed(2),
    party: Object.fromEntries(['minjae', 'harin', 'cat', 'kongi'].map((id) => {
      const st = runs.map((r) => (r.party.find(([k]) => k === id) || [])[1]);
      return [id, `합류 ${pct(st.filter(Boolean).length, N)} · 끝까지 ${pct(st.filter((v) => v === 'with' || v === 'away').length, N)} · 떠남 ${st.filter((v) => v === 'gone').length} · 잃음 ${st.filter((v) => v === 'dead').length}`];
    })),
    visitedAvg: (runs.reduce((n, r) => n + r.visited, 0) / N).toFixed(1),
    dests: Object.entries(runs.reduce((m, r) => { m[r.dest] = (m[r.dest] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, N)}`).join(', '),
    causes: Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, N)}`).join(', '),
    deathDays: Object.entries(days).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}일 ${v}`).join(', '),
    supplyZero: pct(runs.filter((r) => r.zero).length, N),
    panic: pct(runs.filter((r) => r.panics > 0).length, N),
    late: `${pct(late.filter((r) => !r.died).length, late.length)} (${late.length}판) / 바로 출발 ${pct(now.filter((r) => !r.died).length, now.length)} (${now.length}판)`,
    endings: Object.entries(runs.reduce((m, r) => { m[r.ending] = (m[r.ending] || 0) + 1; return m; }, {}))
      .sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, N)}`).join(', '),
    situations: (() => { const m = {}; try { const ids = runs[0] ? null : null; } catch (e) {} runs.forEach((r) => r.sits.forEach((id) => { m[id] = (m[id] || 0) + 1; })); return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k} ${v}`).join(', ') + ` (${Object.keys(m).length}종 · 판당 ${(runs.reduce((n, r) => n + r.sits.length, 0) / N).toFixed(1)}개)`; })(),
    starveOfDeaths: pct(causes.starvation || 0, dead.length),
    screensAvg: (runs.reduce((n, r) => n + r.screens, 0) / N).toFixed(0),
    // 끝까지 간 판(살아서 결말)의 누른 화면 수 · 글자 수 · 어림 시간
    play: (() => {
      const g = alive.length ? alive : runs;
      const avg = (f) => g.reduce((n, r) => n + f(r), 0) / g.length;
      const min = (r) => r.chars / 600 + r.taps * 1.5 / 60 + r.mgs * 10 / 60;
      return `${alive.length ? '생존' : '전체'} ${g.length}판 · 탭 ${avg((r) => r.taps).toFixed(0)} · 글자 ${avg((r) => r.chars).toFixed(0)} · 미니게임 ${avg((r) => r.mgs).toFixed(1)} · 약 ${avg(min).toFixed(0)}분`;
    })(),
    byStep: process.argv.includes('--by') ? (() => { const m = {}; (process.argv.includes('--alive') ? runs.filter((r) => !r.died) : runs).forEach((r) => Object.entries(r.by).forEach(([k, v]) => { const g = k.replace(/^day:/, 'day:').replace(/^q:(s\d|P\d).*/, 'q:$1'); m[g] = m[g] || { t: 0, c: 0 }; const nn = process.argv.includes('--alive') ? Math.max(1, runs.filter((r) => !r.died).length) : N; m[g].t += v.t / nn; m[g].c += v.c / nn; })); return Object.entries(m).sort((a, b) => (process.argv.includes("--bytaps") ? b[1].t - a[1].t : b[1].c - a[1].c)).slice(0, 40).map(([k, v]) => `${k} t${v.t.toFixed(1)} c${v.c.toFixed(0)}`).join(' | '); })() : undefined,
    runsBrief: N <= 6 ? runs.map((r) => `${r.seed}:${r.dest}:${r.ending}:D${r.day}:탭${r.taps}:글${r.chars}`).join(' | ') : undefined,
    screensAlive: (alive.reduce((n, r) => n + r.screens, 0) / Math.max(1, alive.length)).toFixed(0),
    rescued: pct(runs.filter((r) => !r.died && ['allAboard', 'seatLeft', 'kimchi', 'lateReply', 'kongiSea', 'boatGone', 'camp', 'petLeft', 'ourTown', 'lastBarricade', 'alone15', 'nextHeli', 'roofNight'].includes(r.ending)).length, N),
    // 동료 3명 이상 합류한 판의 결말 분포
    big3: (() => {
      const big = runs.filter((r) => r.party.filter(([, v]) => v).length >= 3);
      return `${big.length}판: ` + Object.entries(big.reduce((m, r) => { m[r.ending] = (m[r.ending] || 0) + 1; return m; }, {}))
        .sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, big.length)}`).join(', ');
    })(),
    minigames: (() => {
      const all = {};
      runs.forEach((r) => Object.entries(r.mgStats).forEach(([t, list]) => { all[t] = (all[t] || []).concat(list); }));
      return Object.entries(all).map(([t, list]) => `${t} ${pct(list.filter(Boolean).length, list.length)} (${list.length})`).join(', ');
    })(),
    runGame: (() => { const g = runs.filter((r) => r.runResult != null); return `${pct(g.filter((r) => r.runResult).length, g.length)} (${g.length}판)`; })(),
  };
  console.log('\n' + JSON.stringify(out, null, 1));
  if (LANG_OPT) {
    const out = [...LEAK_SEEN].map(([k, v]) => `${k} | ${v}`).sort();
    const NL = String.fromCharCode(10);
    console.log(`${NL}LEAK ${LANG_OPT} ${LEAK_SEEN.size}`);
    if (process.env.LEAK_FILE) fs.writeFileSync(process.env.LEAK_FILE, out.join(NL));
    else console.log(out.slice(0, 60).join(NL));
  }
  if (EMOJI_SCAN) console.log('\nEMOJI ' + EMOJI_SEEN.size + '\n' + [...EMOJI_SEEN].map(([k, v]) => `${k} | ${v}`).sort().join('\n'));
})();
