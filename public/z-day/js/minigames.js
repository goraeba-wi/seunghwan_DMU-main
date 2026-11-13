// Z-DAY · 판정 연출 · 미니게임 엔진 (timing · mash · run · hold · swipe). 새 미니게임 타입은 MINIGAME_TYPES 에 추가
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
      keys(down, up) {
        const kd = (e) => { if (!e.repeat && api.isLive() && down && down(e.key, e)) e.preventDefault(); };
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
