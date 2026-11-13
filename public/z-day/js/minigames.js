// Z-DAY · 판정 연출 · 미니게임 엔진 (timing · mash · run · hold · swipe · hidden · dial · drag · trace). 새 미니게임 타입은 MINIGAME_TYPES 에 추가
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

const DEBUG = new URLSearchParams(location.search).get('debug') === '1'; // ?debug=1 → [강제 성공] [강제 실패]

/* ---------- 판정 연출 ---------- */

// 능력치 이름('체력', '협동') 또는 키('stamina') → 키
function statKey(x) {
  const s = STATS.find((t) => t.key === x || t.label === x || t.label.startsWith(x));
  return s ? s.key : 'luck';
}

function statInfo(x) {
  return STATS.find((s) => s.key === statKey(x));
}

function vibrate(ms) {
  if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* 진동 없음 */ } }
}

// 판정 굴리기 (시드 난수). check: { stat, min } 또는 { stat, target }. 성공 확률은 rollChance (50% ± 능력치 차이 × 2%)
function rollCheck(check) {
  return rand() < rollChance({ stat: statKey(check.stat), target: check.min != null ? check.min : check.target });
}

// "💪 체력 판정…" → 0.8초 → "성공!"(초록 빛) / "실패"(붉은 금). 숫자는 숨김
const JUDGE = { waitMs: 800, showMs: 750 };
function playJudge(host, stat, ok) {
  const st = statInfo(stat);
  host.innerHTML = `<div class="judge" role="status"><span class="judge-icon" aria-hidden="true">${st.emoji}</span><p class="judge-text">${st.label} 판정…</p></div>`;
  const box = host.firstElementChild;
  return new Promise((resolve) => {
    setTimeout(() => {
      if (!box.isConnected) return; // 화면이 바뀌었으면 멈춤
      box.classList.add(ok ? 'ok' : 'fail');
      box.querySelector('.judge-text').textContent = ok ? '성공!' : '실패';
      if (!ok) vibrate(120);
      setTimeout(resolve, REDUCED_MOTION ? 250 : JUDGE.showMs);
    }, REDUCED_MOTION ? 200 : JUDGE.waitMs);
  });
}

// 고른 선택지 바로 아래에서 판정 연출 → 끝나면 연출 상자는 지움
function judgeBelowChoices(stat, ok) {
  const choices = document.getElementById('choices');
  if (!choices) return Promise.resolve();
  choices.insertAdjacentHTML('afterend', '<div class="judge-host"></div>');
  const host = choices.nextElementSibling;
  revealButton(host);
  return playJudge(host, stat, ok).then(() => host.remove());
}

// 판정 + 연출 → Promise<boolean>
function rollStat(host, check) {
  const ok = rollCheck(check);
  return playJudge(host, check.stat, ok).then(() => ok);
}

// 선택지 오른쪽의 능력치 아이콘 (테두리 있는 작은 원 · 막대 아이콘과 구분)
function checkIconHtml(stat) {
  if (!stat) return '';
  const st = statInfo(stat);
  return `<span class="choice-check"><span class="sr-only">${st.label} 판정</span><i aria-hidden="true">${st.emoji}</i></span>`;
}

/* ---------- 미니게임 엔진 ----------
 *  runMinigame(host, def) → Promise<boolean>
 *  def: { type, stat: 기준 능력치, intro: 안내 문구,
 *         fallback: { stat, min } 또는 () => boolean (⚙️ 시간 제한 끄기면 미니게임 대신), fallbackStat: 함수 대체 판정의 아이콘,
 *         ...타입별 옵션 }
 *  공통: 1초 안내 → 진행 → "성공!"/"실패" → 결과. ❤️ 30 이하면 어려워짐(시간 -10% · 효율 -15%), 🧠 30 이하면 살짝 떨림
 *  진행 중에는 일지 · 가방 · 설정을 열 수 없음 (state.locked). 일지 · 시트가 열리면 시간이 멈춤 (timerPaused)
 */
const MG = { introMs: 1000, verdictMs: 900, tickMs: 100, hardTime: 0.9, hardGain: 0.85, hardAt: 30, shakyAt: 30 };

function runMinigame(host, def) {
  state.locked = true;
  updateJournalBtn();
  if (settings.noTimer) {
    const fn = typeof def.fallback === 'function';
    const ok = fn ? def.fallback() : rollCheck(def.fallback);
    return playJudge(host, fn ? (def.fallbackStat || def.stat) : def.fallback.stat, ok).then(() => ok);
  }
  const type = MINIGAME_TYPES[def.type];
  const ctx = {
    hard: state.bars.health <= MG.hardAt,
    stat: val(statKey(def.stat || 'luck')),
  };
  const shaky = state.bars.mind <= MG.shakyAt && !settings.calmFx;
  return new Promise((resolve) => {
    host.innerHTML = `
      <div class="mg mg-${def.type}${shaky ? ' mg-shaky' : ''}${ctx.hard ? ' mg-hard' : ''}" data-type="${def.type}" data-left="">
        <p class="mg-intro">${esc(def.intro || type.intro)}</p>
        <div class="mg-body"></div>
        ${DEBUG ? '<div class="mg-debug"><button type="button" data-force="1">강제 성공</button><button type="button" data-force="0">강제 실패</button></div>' : ''}
      </div>`;
    const game = host.firstElementChild;
    const body = game.querySelector('.mg-body');
    const cleanups = [];
    let over = false;
    let started = false;
    // 화면이 바뀌어 미니게임이 사라졌으면 조용히 멈춤 (결과를 돌려주지 않음)
    const gone = () => {
      if (game.isConnected) return false;
      if (!over) { over = true; cleanups.forEach((fn) => fn()); }
      return true;
    };
    const api = {
      game,
      isLive: () => started && !over && !gone(),
      onCleanup: (fn) => cleanups.push(fn),
      setLeft: (ms) => { game.dataset.left = String(Math.max(0, Math.round(ms))); },
      // 남은 시간 (일지 · 시트를 열면 멈춤)
      countdown(ms, onTick, onEnd) {
        let left = ms;
        api.setLeft(left);
        const id = setInterval(() => {
          if (over || gone() || timerPaused()) return;
          left -= MG.tickMs;
          api.setLeft(left);
          if (onTick) onTick(left);
          if (left <= 0) onEnd();
        }, MG.tickMs);
        cleanups.push(() => clearInterval(id));
      },
      // 키보드 (스페이스 · 화살표). down/up: (key, e) => boolean(처리했으면 true)
      keys(down, up, opts = {}) {
        const kd = (e) => { if ((opts.repeat || !e.repeat) && api.isLive() && down && down(e.key, e)) e.preventDefault(); };
        const ku = (e) => { if (api.isLive() && up && up(e.key, e)) e.preventDefault(); };
        document.addEventListener('keydown', kd);
        document.addEventListener('keyup', ku);
        cleanups.push(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
      },
      finish(ok) {
        if (over || gone()) return;
        over = true;
        cleanups.forEach((fn) => fn());
        game.classList.add('done');
        game.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        if (!ok) vibrate(200);
        game.insertAdjacentHTML('beforeend', `<p class="run-verdict ${ok ? 'ok' : 'fail'}" role="status">${ok ? '성공!' : '실패'}</p>`);
        setTimeout(() => { if (game.isConnected) resolve(ok); }, REDUCED_MOTION ? 300 : MG.verdictMs);
      },
    };
    game.querySelectorAll('[data-force]').forEach((b) => b.addEventListener('click', () => api.finish(b.dataset.force === '1')));
    const start = type.setup(body, def, ctx, api);
    setTimeout(() => {
      if (over || gone()) return;
      started = true;
      game.classList.add('live');
      game.querySelectorAll('.mg-body button').forEach((b) => { b.disabled = false; });
      const first = game.querySelector('.mg-body button');
      if (first) first.focus({ preventScroll: true });
      revealButton(body);
      start();
    }, REDUCED_MOTION ? 300 : MG.introMs);
  });
}

// 버튼: 터치 · 마우스는 pointerdown, 키보드(Enter · Space)로 누른 클릭도 받음
function onPress(btn, fn) {
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });
  btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
}

/* ---------- 미니게임 타입 ---------- */
const MINIGAME_TYPES = {
  // 표시가 좌우로 오가고 초록 구간에서 탭. 3번 중 2번. 기준 능력치가 높을수록 초록 구간이 넓음
  timing: {
    intro: '초록색일 때 탭!',
    setup(body, def, ctx, api) {
      const tries = def.tries || 3;
      const need = def.need || 2;
      const zone = Math.min(60, ((def.zoneBase || 14) + ctx.stat * (def.zonePerStat || 0.2)) * (ctx.hard ? MG.hardGain : 1));
      const z0 = 50 - zone / 2;
      const z1 = 50 + zone / 2;
      const speed = (def.speed || 90) / (ctx.hard ? MG.hardTime : 1); // %/초
      body.innerHTML = `
        <div class="tm-bar"><i class="tm-zone" style="left:${z0}%;width:${zone}%"></i><i class="tm-mark"></i></div>
        <p class="mg-dots">${Array.from({ length: tries }, () => '<i></i>').join('')}</p>
        <button type="button" class="mg-btn" disabled>탭!</button>`;
      const mark = body.querySelector('.tm-mark');
      const dots = [...body.querySelectorAll('.mg-dots i')];
      let pos = 0;
      let dir = 1;
      let used = 0;
      let hits = 0;
      const tap = () => {
        if (!api.isLive()) return;
        const ok = pos >= z0 && pos <= z1;
        dots[used].className = ok ? 'hit' : 'miss';
        used += 1;
        if (ok) hits += 1;
        if (hits >= need) api.finish(true);
        else if (tries - used < need - hits) api.finish(false);
      };
      onPress(body.querySelector('.mg-btn'), tap);
      api.keys((k) => { if (k === ' ' || k === 'Enter') { tap(); return true; } return false; });
      return () => {
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          pos += dir * speed * 0.016;
          if (pos >= 100) { pos = 100; dir = -1; }
          if (pos <= 0) { pos = 0; dir = 1; }
          mark.style.left = `${pos}%`;
          api.game.dataset.inzone = pos >= z0 && pos <= z1 ? '1' : '0';
        }, 16);
        api.onCleanup(() => clearInterval(id));
        api.countdown((def.seconds || 9) * 1000, null, () => api.finish(hits >= need));
      };
    },
  },

  // 정해진 시간 안에 연타로 게이지 100. 탭당 6 + 기준 능력치/10, 게이지는 조금씩 줄어듦
  mash: {
    intro: '빠르게 연타!',
    setup(body, def, ctx, api) {
      const gain = ((def.base || 6) + ctx.stat / 10) * (ctx.hard ? MG.hardGain : 1);
      const decay = def.decay || 25; // 초당
      body.innerHTML = `<div class="mg-gauge"><i></i></div><p class="run-time"></p><button type="button" class="mg-btn mg-big" disabled>연타!</button>`;
      const fill = body.querySelector('.mg-gauge i');
      const time = body.querySelector('.run-time');
      let g = 0;
      const draw = () => { fill.style.width = `${Math.min(100, g)}%`; };
      const tap = () => { if (!api.isLive()) return; g += gain; draw(); if (g >= 100) api.finish(true); };
      onPress(body.querySelector('.mg-btn'), tap);
      api.keys((k) => { if (k === ' ' || k === 'Enter') { tap(); return true; } return false; });
      return () => api.countdown((def.seconds || 3) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        g = Math.max(0, g - decay * (MG.tickMs / 1000));
        draw();
        time.textContent = `${(left / 1000).toFixed(1)}초`;
      }, () => api.finish(g >= 100));
    },
  },

  // 좌우 버튼을 번갈아 탭 (같은 쪽 연속은 무효). 체력이 높을수록 한 번에 멀리
  //  def: seconds, goal, step(직접 지정) 또는 기준 능력치로 계산, penalty(한 번에 가는 거리 배수), bat(밀쳐내기 1회),
  //       goalLabel(목표 문구), label(left => 문구) 남은 거리 표시를 바꿀 때 (예: 15층까지 남은 층수)
  run: {
    intro: '좌우 버튼을 번갈아 눌러 달려라!',
    setup(body, def, ctx, api) {
      const goal = def.goal || RUN_GAME.goal;
      const step = (def.step || (RUN_GAME.baseStep + ctx.stat * RUN_GAME.perStat))
        * (def.penalty == null ? 1 : def.penalty) * (ctx.hard ? RUN_GAME.lowHealthMul : 1);
      body.innerHTML = `
        <div class="run-track">
          <span class="run-label">${esc(def.goalLabel || '목표까지')}</span>
          <div class="run-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        </div>
        <p class="run-time"></p>
        <div class="run-pads">
          <button type="button" class="run-pad" data-side="L" disabled>◀ 왼발</button>
          <button type="button" class="run-pad" data-side="R" disabled>오른발 ▶</button>
        </div>
        ${def.bat ? '<button type="button" class="run-bat" disabled>🏏 배트로 밀쳐내기 (1회)</button>' : ''}`;
      const bar = body.querySelector('.run-bar');
      const label = body.querySelector('.run-label');
      const time = body.querySelector('.run-time');
      const pads = [...body.querySelectorAll('.run-pad')];
      const bat = body.querySelector('.run-bat');
      let dist = 0;
      let last = null;
      const draw = () => {
        const pct = Math.min(100, (dist / goal) * 100);
        bar.firstElementChild.style.width = `${pct}%`;
        bar.setAttribute('aria-valuenow', String(Math.round(pct)));
        if (def.label) label.textContent = def.label(pct);
      };
      const move = (side) => {
        if (!api.isLive()) return;
        const pad = pads.find((p) => p.dataset.side === side);
        pad.classList.remove('hit', 'miss');
        void pad.offsetWidth;
        if (side === last) { pad.classList.add('miss'); return; }
        last = side;
        pad.classList.add('hit');
        dist += step;
        draw();
        if (dist >= goal) api.finish(true);
      };
      pads.forEach((p) => onPress(p, () => move(p.dataset.side)));
      if (bat) {
        bat.addEventListener('click', () => {
          if (!api.isLive() || bat.dataset.used) return;
          bat.dataset.used = '1';
          bat.disabled = true;
          dist += RUN_GAME.batBoost;
          draw();
          if (dist >= goal) api.finish(true);
        });
      }
      api.keys((k) => {
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') { move('L'); return true; }
        if (k === 'ArrowRight' || k === 'd' || k === 'D') { move('R'); return true; }
        return false;
      });
      draw();
      const total = (def.seconds || RUN_GAME.seconds) * 1000;
      time.textContent = `${(total / 1000).toFixed(1)}초`;
      return () => api.countdown(total, (left) => {
        time.textContent = `${(left / 1000).toFixed(1)}초`;
        time.classList.toggle('low', left <= 2000);
      }, () => api.finish(false));
    },
  },

  // 꾹 누르기. 누르는 동안 화면이 어두워지고 심장박동이 빨라짐, 중간쯤 크게 흔들림. 떼면 실패
  hold: {
    intro: '손을 떼지 마라! 꾹 누르고 버텨라',
    setup(body, def, ctx, api) {
      const need = (def.seconds || 5) * 1000 / (ctx.hard ? MG.hardTime : 1);
      body.innerHTML = `<div class="mg-gauge"><i></i></div><button type="button" class="mg-btn mg-big mg-hold" disabled>꾹 누르기</button>`;
      const fill = body.querySelector('.mg-gauge i');
      const btn = body.querySelector('.mg-hold');
      let held = 0;
      let down = false;
      let shook = false;
      const press = () => { if (api.isLive()) { down = true; btn.classList.add('down'); } };
      const release = () => { if (api.isLive() && down) api.finish(false); };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
      api.keys((k) => { if (k === ' ') { press(); return true; } return false; }, (k) => { if (k === ' ') { release(); return true; } return false; });
      api.onCleanup(() => { document.body.classList.remove('mg-holding'); document.body.style.removeProperty('--hold'); });
      return () => {
        let idle = 0;
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          if (!down) { idle += MG.tickMs; if (idle >= 3000) api.finish(false); return; }
          held += MG.tickMs;
          const t = held / need;
          fill.style.width = `${Math.min(100, t * 100)}%`;
          document.body.classList.add('mg-holding');
          document.body.style.setProperty('--hold', t.toFixed(2));
          api.setLeft(need - held);
          if (!shook && t >= 0.5) { shook = true; shakeScreen(0); }
          if (held >= need) api.finish(true);
        }, MG.tickMs);
        api.onCleanup(() => clearInterval(id));
        api.setLeft(need);
      };
    },
  },

  // 아래 방향 스와이프로 게이지 100 (8번). 바람 때문에 게이지가 조금씩 내려감. PC 는 ↓ 키
  swipe: {
    intro: '아래로 스와이프해서 줄을 당겨라!',
    setup(body, def, ctx, api) {
      const per = (100 / (def.count || 8)) * (ctx.hard ? MG.hardGain : 1);
      const wind = def.wind || 4; // 초당
      body.innerHTML = `<div class="mg-gauge"><i></i></div><p class="run-time"></p><button type="button" class="mg-btn mg-swipe" disabled>⬇ 아래로 쓸어내리기</button>`;
      const fill = body.querySelector('.mg-gauge i');
      const time = body.querySelector('.run-time');
      const pad = body.querySelector('.mg-swipe');
      let g = 0;
      let y0 = null;
      const draw = () => { fill.style.width = `${Math.min(100, g)}%`; };
      const pull = () => {
        if (!api.isLive()) return;
        g += per;
        draw();
        pad.classList.remove('pulled');
        void pad.offsetWidth;
        pad.classList.add('pulled');
        if (g >= 99.9) api.finish(true);
      };
      pad.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
      pad.addEventListener('pointerup', (e) => { if (y0 != null && e.clientY - y0 >= 35) pull(); y0 = null; });
      pad.addEventListener('click', (e) => { if (e.detail === 0) pull(); });
      api.keys((k) => { if (k === 'ArrowDown') { pull(); return true; } return false; });
      return () => api.countdown((def.seconds || 4) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        g = Math.max(0, g - wind * (MG.tickMs / 1000));
        draw();
        time.textContent = `${(left / 1000).toFixed(1)}초`;
      }, () => api.finish(g >= 99.9));
    },
  },
};

/* ---------- 사진 위 핫스팟 (hidden 미니게임 · 사진 속 짐 싸기) ----------
 *  spots: [{ x, y, r, label }] x · y 는 사진 기준 %, r 은 사진 폭 기준 % (기본 7)
 *  핫스팟은 사진 요소 안에 % 로 놓여서, 사진 크기가 바뀌어도 위치가 그대로 맞음
 */
const SPOT_R = 7;

function spotPicHtml(imageKey, spots, extra = '') {
  const im = SCENE_IMAGES[imageKey];
  const ar = imgRatio[imageKey] || 0.747;
  return `
    <div class="spot-pic${DEBUG ? ' debug' : ''}" style="--ar:${ar}">
      <img src="${SCENE_IMG_BASE + im.file}" alt="${esc(im.alt)}" draggable="false">
      ${spots.map((s, i) => `<button type="button" class="spot" data-i="${i}" style="left:${s.x}%;top:${s.y}%;width:${(s.r || SPOT_R) * 2}%" aria-label="${esc(s.label || '')}"></button>`).join('')}
      ${extra}
    </div>`;
}

// 탭한 곳에서 가장 가까운 핫스팟 (반경 안). 키보드로 누른 버튼은 그 핫스팟
function bindSpotPic(pic, spots, onHit) {
  pic.addEventListener('click', (e) => {
    const btn = e.target.closest('.spot');
    if (e.detail === 0 && btn) { onHit(Number(btn.dataset.i), btn); return; }
    const r = pic.getBoundingClientRect();
    if (!r.width) return;
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.width) * 100; // 폭 기준 % (원이 찌그러지지 않게)
    let best = -1;
    let bestD = Infinity;
    spots.forEach((s, i) => {
      const d = Math.hypot(px - s.x, py - (s.y * r.height) / r.width);
      if (d <= (s.r || SPOT_R) && d < bestD) { best = i; bestD = d; }
    });
    if (best !== -1) onHit(best, pic.querySelector(`.spot[data-i="${best}"]`));
  });
}

/* ---------- 미니게임 타입 6~9 ---------- */
Object.assign(MINIGAME_TYPES, {
  // 장면 사진 위 핫스팟을 찾아 탭. need 개(기본 전부)를 제한 시간 안에
  hidden: {
    intro: '사진 속에서 찾아 탭!',
    setup(body, def, ctx, api) {
      const spots = def.spots;
      const need = def.need || spots.length;
      body.innerHTML = `${spotPicHtml(def.image, spots)}<p class="run-time"></p>`;
      const pic = body.querySelector('.spot-pic');
      const time = body.querySelector('.run-time');
      const found = new Set();
      bindSpotPic(pic, spots, (i, btn) => {
        if (!api.isLive() || found.has(i)) return;
        found.add(i);
        if (btn) btn.classList.add('found');
        if (found.size >= need) api.finish(true);
      });
      return () => api.countdown((def.seconds || 10) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        time.textContent = `${(left / 1000).toFixed(1)}초 · ${found.size}/${need}`;
      }, () => api.finish(found.size >= need));
    },
  },

  // 다이얼을 돌려 목표 주파수를 찾음. 가까울수록 잡음이 줄고, 목표 구간에서 1.5초 머물면 성공
  dial: {
    intro: '다이얼을 돌려 신호를 찾아라!',
    setup(body, def, ctx, api) {
      const target = 15 + Math.random() * 70; // 연출용 (시드 난수를 쓰지 않음)
      let v = target > 50 ? target - 30 - Math.random() * 15 : target + 30 + Math.random() * 15;
      const zone = (4 + ctx.stat * 0.06) * (ctx.hard ? MG.hardGain : 1);
      const holdMs = def.holdMs || 1500;
      body.innerHTML = `
        ${def.note ? `<p class="dl-note">${esc(def.note)}</p>` : ''}
        <div class="dl-band"><i class="dl-needle"></i></div>
        <div class="dl-noise" aria-hidden="true">${Array.from({ length: 14 }, () => '<i></i>').join('')}</div>
        <div class="dl-knob" role="slider" tabindex="0" aria-label="주파수 다이얼" aria-valuemin="0" aria-valuemax="100"><i></i></div>
        <div class="mg-gauge dl-lock"><i></i></div>
        <p class="run-time"></p>`;
      const knob = body.querySelector('.dl-knob');
      const band = body.querySelector('.dl-band');
      const needle = body.querySelector('.dl-needle');
      const bars = [...body.querySelectorAll('.dl-noise i')];
      const lock = body.querySelector('.dl-lock i');
      const time = body.querySelector('.run-time');
      let inMs = 0;
      const noise = () => Math.min(1, Math.abs(v - target) / 35);
      const draw = () => {
        knob.firstElementChild.style.transform = `rotate(${-135 + v * 2.7}deg)`;
        knob.setAttribute('aria-valuenow', String(Math.round(v)));
        needle.style.left = `${v}%`;
        const n = noise();
        api.game.style.setProperty('--noise', n.toFixed(2));
        document.body.style.setProperty('--noise', n.toFixed(2));
        api.game.dataset.off = String(Math.round(v - target));
        bars.forEach((b) => { b.style.height = `${8 + Math.random() * 92 * n}%`; });
      };
      const set = (nv) => { v = Math.max(0, Math.min(100, nv)); draw(); };
      // 끌기: 다이얼은 중심 기준 각도, 주파수 띠는 가로 위치
      let drag = null;
      const fromAngle = (e) => {
        const r = knob.getBoundingClientRect();
        const a = (Math.atan2(e.clientX - (r.left + r.width / 2), (r.top + r.height / 2) - e.clientY) * 180) / Math.PI;
        set((Math.max(-135, Math.min(135, a)) + 135) / 2.7);
      };
      const fromBand = (e) => {
        const r = band.getBoundingClientRect();
        if (r.width) set(((e.clientX - r.left) / r.width) * 100);
      };
      [[knob, fromAngle], [band, fromBand]].forEach(([el, fn]) => {
        el.addEventListener('pointerdown', (e) => {
          if (!api.isLive()) return;
          e.preventDefault();
          drag = fn;
          if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } }
          fn(e);
        });
        el.addEventListener('pointermove', (e) => { if (drag === fn && api.isLive()) fn(e); });
        el.addEventListener('pointerup', () => { drag = null; });
        el.addEventListener('pointercancel', () => { drag = null; });
      });
      api.keys((k) => {
        if (k === 'ArrowLeft' || k === 'ArrowDown') { set(v - 1.5); return true; }
        if (k === 'ArrowRight' || k === 'ArrowUp') { set(v + 1.5); return true; }
        return false;
      }, null, { repeat: true });
      document.body.classList.add('mg-static');
      api.onCleanup(() => { document.body.classList.remove('mg-static'); document.body.style.removeProperty('--noise'); });
      draw();
      return () => {
        api.countdown(((def.seconds || 8) + (def.extraSeconds || 0)) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
          time.textContent = `${(left / 1000).toFixed(1)}초`;
          bars.forEach((b) => { b.style.height = `${8 + Math.random() * 92 * noise()}%`; });
          if (Math.abs(v - target) <= zone) inMs += MG.tickMs;
          else inMs = 0;
          lock.style.width = `${Math.min(100, (inMs / holdMs) * 100)}%`;
          api.game.classList.toggle('dl-in', inMs > 0);
          if (inMs >= holdMs) api.finish(true);
        }, () => api.finish(false));
      };
    },
  },

  // 물건 아이콘을 목표 구역으로 끌어다 놓기. 제한 시간 안에 모두
  //  def: items [{ emoji, name }], zone { emoji, label }
  drag: {
    intro: '물건을 끌어다 놓아라!',
    setup(body, def, ctx, api) {
      const items = def.items;
      const zone = def.zone || { emoji: '🚪', label: '여기로' };
      body.innerHTML = `
        <div class="dg-room">
          <div class="dg-items">${items.map((it, i) => `<button type="button" class="dg-item" data-i="${i}" disabled aria-label="${esc(it.name)} 옮기기"><span aria-hidden="true">${it.emoji}</span><small>${esc(it.name)}</small></button>`).join('')}</div>
          <div class="dg-zone"><span class="dg-door" aria-hidden="true">${zone.emoji}</span><small>${esc(zone.label)}</small><div class="dg-placed"></div></div>
        </div>
        <p class="run-time"></p>`;
      const zoneEl = body.querySelector('.dg-zone');
      const placedEl = body.querySelector('.dg-placed');
      const time = body.querySelector('.run-time');
      let placed = 0;
      const place = (btn) => {
        if (!api.isLive() || btn.classList.contains('placed')) return;
        btn.classList.add('placed');
        btn.style.transform = '';
        btn.disabled = true;
        placedEl.insertAdjacentHTML('beforeend', `<span>${btn.firstElementChild.textContent}</span>`);
        placed += 1;
        if (placed >= items.length) api.finish(true);
      };
      body.querySelectorAll('.dg-item').forEach((btn) => {
        let start = null;
        btn.addEventListener('pointerdown', (e) => {
          if (!api.isLive()) return;
          e.preventDefault();
          start = { x: e.clientX, y: e.clientY };
          btn.classList.add('dragging');
          if (btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } }
        });
        btn.addEventListener('pointermove', (e) => {
          if (!start) return;
          btn.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px)`;
          const z = zoneEl.getBoundingClientRect();
          zoneEl.classList.toggle('over', e.clientX >= z.left && e.clientX <= z.right && e.clientY >= z.top && e.clientY <= z.bottom);
        });
        const drop = (e) => {
          if (!start) return;
          start = null;
          btn.classList.remove('dragging');
          zoneEl.classList.remove('over');
          const z = zoneEl.getBoundingClientRect();
          if (e && e.clientX >= z.left && e.clientX <= z.right && e.clientY >= z.top && e.clientY <= z.bottom) place(btn);
          else btn.style.transform = '';
        };
        btn.addEventListener('pointerup', drop);
        btn.addEventListener('pointercancel', () => drop(null));
        btn.addEventListener('click', (e) => { if (e.detail === 0) place(btn); }); // 키보드 (Enter · Space)
      });
      return () => api.countdown((def.seconds || 8) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        time.textContent = `${(left / 1000).toFixed(1)}초`;
      }, () => api.finish(placed >= items.length));
    },
  },

  // 점선 경로를 손가락으로 따라 그림. 크게 벗어나면 그 지점에서 멈추고, 거기서 다시 이어 그림
  //  def: path [[x, y], ...] (가로 100 · 세로 60 기준), art: 경로 아래에 깔 SVG
  trace: {
    intro: '점선을 따라 그려라!',
    setup(body, def, ctx, api) {
      const pts = def.path;
      const samples = [];
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.2));
        for (let k = 0; k < n; k += 1) samples.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
      }
      samples.push(pts[pts.length - 1]);
      const near = def.near || 7;
      const far = (def.far || 14) * (ctx.hard ? MG.hardGain : 1);
      const line = pts.map((p) => p.join(',')).join(' ');
      body.innerHTML = `
        <svg class="tr-svg" viewBox="0 0 100 60" aria-hidden="true">
          ${def.art || ''}
          <polyline class="tr-path" points="${line}"/>
          <polyline class="tr-done" points=""/>
          <circle class="tr-head" r="2.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>
        </svg>
        <p class="run-time"></p>`;
      const svg = body.querySelector('.tr-svg');
      const done = body.querySelector('.tr-done');
      const head = body.querySelector('.tr-head');
      const time = body.querySelector('.run-time');
      let idx = 0;
      let drawing = false;
      const draw = () => {
        done.setAttribute('points', samples.slice(0, idx + 1).map((p) => p.join(',')).join(' '));
        head.setAttribute('cx', samples[idx][0]);
        head.setAttribute('cy', samples[idx][1]);
        api.game.dataset.progress = String(Math.round((idx / (samples.length - 1)) * 100));
        if (idx >= samples.length - 1) api.finish(true);
      };
      const toSvg = (e) => {
        const r = svg.getBoundingClientRect();
        return r.width ? [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 60] : null;
      };
      const follow = (p) => {
        let best = -1;
        let bestD = Infinity;
        for (let i = idx; i < Math.min(samples.length, idx + 8); i += 1) {
          const d = Math.hypot(p[0] - samples[i][0], p[1] - samples[i][1]);
          if (d < bestD) { bestD = d; best = i; }
        }
        if (bestD <= near) { idx = Math.max(idx, best); draw(); return; }
        // 지금 지점에서 크게 벗어나면 멈춤
        if (Math.hypot(p[0] - samples[idx][0], p[1] - samples[idx][1]) > far) {
          drawing = false;
          api.game.classList.add('tr-off');
        }
      };
      svg.addEventListener('pointerdown', (e) => {
        if (!api.isLive()) return;
        e.preventDefault();
        const p = toSvg(e);
        if (!p || Math.hypot(p[0] - samples[idx][0], p[1] - samples[idx][1]) > far) return; // 멈춘 지점에서 다시 시작
        drawing = true;
        api.game.classList.remove('tr-off');
        if (svg.setPointerCapture) { try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } }
        follow(p);
      });
      svg.addEventListener('pointermove', (e) => { if (drawing && api.isLive()) { const p = toSvg(e); if (p) follow(p); } });
      svg.addEventListener('pointerup', () => { drawing = false; });
      api.keys((k) => { if (k === 'ArrowRight' || k === ' ') { idx = Math.min(samples.length - 1, idx + 2); draw(); return true; } return false; }, null, { repeat: true });
      draw();
      return () => api.countdown((def.seconds || 6) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        time.textContent = `${(left / 1000).toFixed(1)}초`;
      }, () => api.finish(false));
    },
  },
});
