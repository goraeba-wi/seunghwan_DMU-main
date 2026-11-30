// Z-DAY · 판정 연출 · 미니게임 엔진 (timing · mash · run · hold · swipe · hidden · dial · drag · trace · light · stealth · balance · memory · code · whack). 새 미니게임 타입은 MINIGAME_TYPES 에 추가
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
      achNoteJudge(ok); // 도전 과제: 판정 실패 횟수
      Sound.sfx(ok ? 'ok' : 'fail');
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
const MG = { hintMs: 1500, introMs: 700, verdictMs: 900, tickMs: 100, hardTime: 0.9, hardGain: 0.85, hardAt: 30, shakyAt: 30 };

function runMinigame(host, def) {
  if (def.type === 'hold' && partyWith('kongi') && rand() < PARTY_FX.kongiBark) { // 콩이가 끙끙거려 조금 더 오래
    def = { ...def, seconds: (def.seconds || 5) * 1.2, intro: PARTY_LINES.kongiBark };
  }
  if (def.photo) setScenePhoto(def.photo); // 미니게임 동안 바뀌는 배경 사진 (⑤ 옥상 판자 등)
  state.locked = true;
  updateJournalBtn();
  if (settings.noTimer && !def.untimed) { // untimed(자물쇠 등 시간 제한 없는 것)는 그대로 진행
    const fn = typeof def.fallback === 'function';
    const ok = fn ? def.fallback() : rollCheck(def.fallback);
    return playJudge(host, fn ? (def.fallbackStat || def.stat) : def.fallback.stat, ok).then(() => ok);
  }
  // 처음 만나는 타입이면 화면 위에 손가락 시범 + 한 줄을 띄우고 바로 시작 (본 적 있으면 위쪽에 한 줄 힌트 1.5초)
  return mgTutorial(def.type).then((seen) => runMinigameNow(host, def, seen));
}

function runMinigameNow(host, def, seen) {
  if (!host.isConnected) return new Promise(() => {}); // 카드를 보는 사이 화면이 바뀜
  const type = MINIGAME_TYPES[def.type];
  const guide = MG_GUIDE[def.type];
  const ctx = {
    hard: state.bars.health <= MG.hardAt,
    stat: val(statKey(def.stat || 'luck')),
    harder: def.harder || 1, // 1.2 → 한 단계 어렵게 (lateStart 등)
  };
  // 사진과 상호작용하는 타입: 진행 중에는 배경 사진 대신 미니게임 안의 사진을 씀 (끝나면 되돌림)
  const photoKey = type.photo ? (curScene.key || bgPhoto.key) : null;
  if (type.photo) {
    curScene.key = null;
    clearScenePhoto();
    document.body.classList.add('mg-photo-on'); // 배경 사진 자리(빈 공간)를 접음
    fitPortrait();
  }
  const restorePhoto = () => {
    document.body.classList.remove('mg-photo-on');
    if (!photoKey) return;
    curScene.key = photoKey;
    setScenePhoto(photoKey);
    fitPortrait();
  };
  const shaky = state.bars.mind <= MG.shakyAt && !settings.calmFx;
  return new Promise((resolve) => {
    host.innerHTML = `
      <div class="mg mg-${def.type}${type.photo ? ' mg-photo' : ''}${shaky ? ' mg-shaky' : ''}${ctx.hard ? ' mg-hard' : ''}" data-type="${def.type}" data-stat="${statKey(def.stat || 'luck')}" data-left="">
        <p class="mg-intro">${esc(seen && guide ? `${guide.emoji} ${guide.goal}` : (def.intro || type.intro))}</p>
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
      if (!over) { over = true; cleanups.forEach((fn) => fn()); document.body.classList.remove('mg-photo-on'); }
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
        achNoteMinigame(ok); // 도전 과제: 이번 판 미니게임 성공 · 실패
        gaEvent('minigame_result', { type: def.type, success: ok });
        Sound.sfx(ok ? 'ok' : 'fail');
        if (!ok) vibrate(200);
        game.insertAdjacentHTML('beforeend', `<p class="run-verdict ${ok ? 'ok' : 'fail'}" role="status">${ok ? '성공!' : '실패'}</p>`);
        setTimeout(() => { if (game.isConnected) { restorePhoto(); resolve(ok); } }, REDUCED_MOTION ? 300 : MG.verdictMs);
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
      const btns = game.querySelectorAll('.mg-body button');
      revealButton(btns.length ? btns[btns.length - 1] : body); // 마지막 버튼까지 보이게 (가방 바 뒤에 가리지 않게)
      start();
    }, REDUCED_MOTION ? 300 : (seen ? MG.hintMs : MG.introMs));
  });
}

// 버튼: 터치 · 마우스는 pointerdown, 키보드(Enter · Space)로 누른 클릭도 받음
function onPress(btn, fn) {
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });
  btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
}

/* ---------- 미니게임 타입 ---------- */
const MINIGAME_TYPES = {
  // 표시가 좌우로 오가고 초록 구간에서 탭. 3번 모두 성공해야 통과. 기준 능력치가 높을수록 초록 구간이 넓음 (zoneScale: 구간 배수)
  timing: {
    intro: '초록색일 때 탭!',
    setup(body, def, ctx, api) {
      const tries = def.tries || 3;
      const need = def.need || tries;
      const zone = Math.min(60, ((def.zoneBase || 14) + ctx.stat * (def.zonePerStat || 0.2)) * (def.zoneScale || 1) * (ctx.hard ? MG.hardGain : 1));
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
      api.onCleanup(() => { document.body.classList.remove('mg-holding'); document.body.style.removeProperty('--hold'); Sound.heart('hold', 0); });
      return () => {
        let idle = 0;
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          if (!down) { idle += MG.tickMs; if (idle >= (def.idleMs || 3000)) api.finish(false); return; }
          held += MG.tickMs;
          const t = held / need;
          fill.style.width = `${Math.min(100, t * 100)}%`;
          document.body.classList.add('mg-holding');
          document.body.style.setProperty('--hold', t.toFixed(2));
          Sound.heart('hold', 70 + t * 80);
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
      ${spots.map((s, i) => `<button type="button" class="spot" data-i="${i}" style="left:${s.x}%;top:${s.y}%;width:${(s.r || SPOT_R) * 2}%" aria-label="${esc(s.label || '')}">${s.name ? `<span class="spot-label" aria-hidden="true">${esc(s.name)}</span>` : ''}</button>`).join('')}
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
        Sound.static(Math.max(0.05, n));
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
      api.onCleanup(() => { document.body.classList.remove('mg-static'); document.body.style.removeProperty('--noise'); Sound.static(0); });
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

/* ---------- 미니게임 타입 10~15 (탈출 파트) ---------- */

// 사진 + 위에 얹는 요소 (사진 기준 %)
function mgPhotoHtml(imageKey, inner) {
  const im = SCENE_IMAGES[imageKey];
  return `<div class="spot-pic mg-pic" style="--ar:${imgRatio[imageKey] || 0.747}"><img src="${SCENE_IMG_BASE + im.file}" alt="${esc(im.alt)}" draggable="false">${inner}</div>`;
}

Object.assign(MINIGAME_TYPES, {
  // 거의 검은 사진에서 손가락(마우스) 위치만 원형으로 밝음. 숨겨진 초록 비상구 표시를 찾아 탭
  //  def.bigLight: 🔦 손전등 (불빛 크게), 없으면 작은 라이터 불빛이 깜빡임. 목표 위치는 시드 난수
  light: {
    intro: '어둠 속에서 초록 비상구 표시를 찾아 탭!',
    photo: true,
    setup(body, def, ctx, api) {
      const tx = 12 + rand() * 76;
      const ty = 15 + rand() * 65;
      const r = (def.bigLight ? 22 : 11) / ctx.harder * (ctx.hard ? MG.hardGain : 1); // 사진 폭 기준 %
      body.innerHTML = mgPhotoHtml(def.image, `
        <span class="lt-exit" style="left:${tx}%;top:${ty}%" aria-hidden="true">🟩<b>EXIT</b></span>
        <div class="lt-dark${def.bigLight ? '' : ' lt-lighter'}"></div>`) + '<p class="run-time"></p>';
      const pic = body.querySelector('.mg-pic');
      const dark = body.querySelector('.lt-dark');
      const time = body.querySelector('.run-time');
      let lx = 50;
      let ly = 50;
      api.game.dataset.tx = tx.toFixed(1);
      api.game.dataset.ty = ty.toFixed(1);
      const draw = () => {
        dark.style.setProperty('--lx', `${lx}%`);
        dark.style.setProperty('--ly', `${ly}%`);
        dark.style.setProperty('--lr', `${(r * pic.clientWidth) / 100 || r * 3}px`);
        api.game.dataset.lx = lx.toFixed(1);
        api.game.dataset.ly = ly.toFixed(1);
      };
      // 비상구 표시가 불빛 안에 있고, 탭한 곳이 표시 가까이면 성공
      const tryTap = () => {
        if (!api.isLive()) return;
        const ar = pic.clientWidth && pic.clientHeight ? pic.clientHeight / pic.clientWidth : 1 / 0.747;
        const near = Math.hypot(lx - tx, (ly - ty) * ar);
        if (near <= Math.max(6, r * 0.6)) api.finish(true);
      };
      const at = (e) => {
        const b = pic.getBoundingClientRect();
        if (!b.width) return;
        lx = Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width) * 100));
        ly = Math.max(0, Math.min(100, ((e.clientY - b.top) / b.height) * 100));
        draw();
      };
      pic.style.touchAction = 'none';
      pic.addEventListener('pointermove', (e) => { if (api.isLive()) at(e); });
      pic.addEventListener('pointerdown', (e) => { if (api.isLive()) { e.preventDefault(); at(e); } });
      pic.addEventListener('pointerup', (e) => { if (api.isLive()) { at(e); tryTap(); } });
      api.keys((k) => {
        const step = 4;
        if (k === 'ArrowLeft') lx = Math.max(0, lx - step);
        else if (k === 'ArrowRight') lx = Math.min(100, lx + step);
        else if (k === 'ArrowUp') ly = Math.max(0, ly - step);
        else if (k === 'ArrowDown') ly = Math.min(100, ly + step);
        else if (k === 'Enter' || k === ' ') { tryTap(); return true; }
        else return false;
        draw();
        return true;
      }, null, { repeat: true });
      draw();
      return () => api.countdown((def.seconds || 8) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
        time.textContent = `${(left / 1000).toFixed(1)}초`;
      }, () => api.finish(false));
    },
  },

  // 무궁화 꽃이 피었습니다: [전진] 을 누르는 동안 전진. 좀비가 1~3초 간격으로 "휙" 돌아봄 (0.4초 전에 움찔)
  //  돌아본 순간 누르고 있으면 들킴: 1번은 경고, 2번째에 실패. 제한 시간 안에 끝까지 가면 성공
  stealth: {
    intro: '좀비가 돌아볼 때는 멈춰라! [전진]을 누르고 있으면 앞으로',
    photo: true,
    setup(body, def, ctx, api) {
      const zs = def.zombies || [];
      body.innerHTML = mgPhotoHtml(def.image, `
        ${zs.map((z) => `<span class="st-zombie" style="left:${z[0]}%;top:${z[1]}%"></span>`).join('')}
        <div class="st-track"><i class="st-me">${ico('person')}</i></div>
        <p class="st-alert" aria-live="assertive"></p>`) + `
        <p class="run-time"></p>
        <button type="button" class="mg-btn mg-big st-go" disabled>전진 (꾹)</button>`;
      const pic = body.querySelector('.mg-pic');
      const me = body.querySelector('.st-me');
      const alertEl = body.querySelector('.st-alert');
      const time = body.querySelector('.run-time');
      const btn = body.querySelector('.st-go');
      const per = (100 / (def.moveSeconds || 3.6)) * (MG.tickMs / 1000) * (ctx.hard ? MG.hardGain : 1);
      let pos = 0;
      let down = false;
      let caught = 0;
      let phase = 'back';
      const turnIn = () => (1000 + Math.random() * 2000) / ctx.harder; // 돌아보기까지 (연출용 난수)
      let wait = turnIn();
      let look = 0;
      const press = () => { if (api.isLive()) { down = true; btn.classList.add('down'); } };
      const release = () => { down = false; btn.classList.remove('down'); };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, release));
      api.keys((k) => { if (k === ' ' || k === 'ArrowUp') { press(); return true; } return false; }, (k) => { if (k === ' ' || k === 'ArrowUp') { release(); return true; } return false; });
      const setPhase = (p) => { if (p === 'look') Sound.sfx('whoosh'); phase = p; pic.dataset.phase = p; api.game.dataset.phase = p; };
      setPhase('back');
      return () => {
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          if (phase === 'look') {
            look -= MG.tickMs;
            if (down) { // 들킴
              caught += 1;
              release();
              if (caught >= 2) { api.finish(false); return; }
              alertEl.textContent = '들킬 뻔했다! 한 번 더 걸리면 끝이다';
              vibrate(120);
              look = 0;
            }
            if (look <= 0) { setPhase('back'); wait = turnIn(); }
            return;
          }
          wait -= MG.tickMs;
          if (wait <= 400 && phase === 'back') setPhase('twitch');
          if (wait <= 0) { setPhase('look'); look = 900; return; }
          if (down) {
            pos = Math.min(100, pos + per);
            me.style.left = `${pos}%`;
            api.game.dataset.pos = String(Math.round(pos));
            if (pos >= 100) api.finish(true);
          }
        }, MG.tickMs);
        api.onCleanup(() => clearInterval(id));
        api.countdown((def.seconds || 8) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
          time.textContent = `${(left / 1000).toFixed(1)}초`;
        }, () => api.finish(pos >= 100));
      };
    },
  },

  // 판자 위 표시가 좌우로 흘러감. 손가락을 좌우로 끌어 가운데 유지. 정해진 시간 버티면 성공, 1초 이상 벗어나면 실패
  //  숨겨진 기준 능력치(침착)가 높을수록 느림. def.slow: 0.7 → 30% 느리게
  balance: {
    intro: '좌우로 끌어서 중심을 잡아라!',
    setup(body, def, ctx, api) {
      const speed = (1.35 - ctx.stat / 160) * (def.slow || 1) * ctx.harder * (ctx.hard ? 1 / MG.hardGain : 1);
      body.innerHTML = `
        <div class="bl-board"><i class="bl-zone"></i><i class="bl-me">🧍</i></div>
        <div class="mg-gauge"><i></i></div>
        <p class="run-time"></p>`;
      const board = body.querySelector('.bl-board');
      const me = body.querySelector('.bl-me');
      const fill = body.querySelector('.mg-gauge i');
      const time = body.querySelector('.run-time');
      const SAFE = 0.45;
      let pos = 0;
      let vel = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.15) * speed;
      let out = 0;
      let held = 0;
      let lastX = null;
      const draw = () => {
        me.style.left = `${50 + pos * 45}%`;
        board.classList.toggle('off', Math.abs(pos) > SAFE);
        api.game.dataset.pos = pos.toFixed(2);
      };
      board.style.touchAction = 'none';
      board.addEventListener('pointerdown', (e) => {
        if (!api.isLive()) return;
        e.preventDefault();
        lastX = e.clientX;
        if (board.setPointerCapture) { try { board.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } }
      });
      board.addEventListener('pointermove', (e) => {
        if (lastX == null || !api.isLive()) return;
        const w = board.clientWidth || 300;
        pos = Math.max(-1, Math.min(1, pos + ((e.clientX - lastX) / w) * 2.2));
        lastX = e.clientX;
        draw();
      });
      ['pointerup', 'pointercancel'].forEach((t) => board.addEventListener(t, () => { lastX = null; }));
      api.keys((k) => {
        if (k === 'ArrowLeft') { pos = Math.max(-1, pos - 0.08); draw(); return true; }
        if (k === 'ArrowRight') { pos = Math.min(1, pos + 0.08); draw(); return true; }
        return false;
      }, null, { repeat: true });
      draw();
      const need = (def.seconds || 5) * 1000;
      return () => {
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          const dt = MG.tickMs / 1000;
          vel += (Math.random() - 0.5) * 0.9 * speed * dt * 4 + pos * 1.1 * speed * dt; // 바깥으로 갈수록 더 기울어짐
          vel = Math.max(-0.8 * speed, Math.min(0.8 * speed, vel));
          pos = Math.max(-1, Math.min(1, pos + vel * dt));
          draw();
          held += MG.tickMs;
          if (Math.abs(pos) > SAFE) { out += MG.tickMs; if (out >= 1000) { api.finish(false); return; } } else out = 0;
          fill.style.width = `${Math.min(100, (held / need) * 100)}%`;
          api.setLeft(need - held);
          time.textContent = `${(Math.max(0, need - held) / 1000).toFixed(1)}초`;
          if (held >= need) api.finish(true);
        }, MG.tickMs);
        api.onCleanup(() => clearInterval(id));
      };
    },
  },

  // 화살표가 1초씩 보였다 사라짐 → 같은 순서로 입력. 기준 능력치(판단) 50 이상이면 4개, 아니면 5개
  memory: {
    intro: '화살표 순서를 기억해라!',
    setup(body, def, ctx, api) {
      const ARROWS = { U: '⬆️', D: '⬇️', L: '⬅️', R: '➡️' };
      const KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
      const n = ctx.stat >= (def.easyAt || 50) ? 4 : 5;
      const seq = Array.from({ length: n }, () => 'UDLR'[Math.floor(Math.random() * 4)]);
      body.innerHTML = `
        <div class="mm-show" aria-live="polite"></div>
        <p class="mg-dots">${seq.map(() => '<i></i>').join('')}</p>
        <div class="mm-pad">${Object.entries(ARROWS).map(([k, a]) => `<button type="button" class="mg-btn mm-key" data-k="${k}" disabled aria-label="${a}">${a}</button>`).join('')}</div>
        <p class="run-time"></p>`;
      const show = body.querySelector('.mm-show');
      const dots = [...body.querySelectorAll('.mg-dots i')];
      const keys = [...body.querySelectorAll('.mm-key')];
      const time = body.querySelector('.run-time');
      let input = false;
      let at = 0;
      api.game.dataset.seq = seq.join('');
      const press = (k) => {
        if (!api.isLive() || !input) return;
        if (k !== seq[at]) { dots[at].className = 'miss'; api.finish(false); return; }
        dots[at].className = 'hit';
        at += 1;
        if (at >= seq.length) api.finish(true);
      };
      keys.forEach((b) => b.addEventListener('click', () => press(b.dataset.k)));
      api.keys((k) => { if (KEYS[k]) { press(KEYS[k]); return true; } return false; });
      return () => {
        keys.forEach((b) => { b.disabled = true; });
        let i = 0;
        const showNext = () => {
          if (!api.isLive()) return;
          if (i >= seq.length) {
            show.textContent = '입력!';
            input = true;
            api.game.dataset.input = '1';
            keys.forEach((b) => { b.disabled = false; });
            api.countdown((def.seconds || 8) * 1000 * (ctx.hard ? MG.hardTime : 1), (left) => {
              time.textContent = `${(left / 1000).toFixed(1)}초`;
            }, () => api.finish(false));
            return;
          }
          show.textContent = ARROWS[seq[i]];
          show.classList.remove('flash');
          void show.offsetWidth;
          show.classList.add('flash');
          i += 1;
          const t1 = setTimeout(() => { show.textContent = ''; const t2 = setTimeout(showNext, 200); api.onCleanup(() => clearTimeout(t2)); }, 800);
          api.onCleanup(() => clearTimeout(t1));
        };
        showNext();
      };
    },
  },

  // 자물쇠: 숫자 3자리, 5번 기회. 자리별 🟩 맞음 / 🟨 다른 자리에 있음 / ⬛ 없음. 시간 제한 없음
  //  def.code: 정답, def.prefill: 첫 자리를 미리 채워서 시작 (고정)
  code: {
    intro: '숫자 3자리를 맞혀라! 기회는 5번',
    setup(body, def, ctx, api) {
      const code = String(def.code);
      const tries = def.tries || 5;
      const fixed = def.prefill ? code[0] : '';
      body.innerHTML = `
        <div class="cd-head">
          <p class="cd-rules"><span>🟩 숫자·자리 맞음</span><span>🟨 숫자는 있지만 자리 다름</span><span>⬛ 없는 숫자</span></p>
          <p class="cd-left">남은 기회 ${tries}번</p>
        </div>
        <div class="cd-rows">${Array.from({ length: tries }, () => '<div class="cd-row"><span></span><span></span><span></span><b></b></div>').join('')}</div>
        <div class="cd-now" aria-live="polite"></div>
        <div class="cd-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, '⌫', '확인'].map((k) => `<button type="button" class="mg-btn cd-key" data-k="${k}" disabled>${k}</button>`).join('')}</div>`;
      const rows = [...body.querySelectorAll('.cd-row')];
      const now = body.querySelector('.cd-now');
      const left = body.querySelector('.cd-left');
      const reveal = () => { if (api.isLive()) revealButton(body.querySelector('.cd-pad .mg-btn:last-child')); };
      let cur = fixed;
      let used = 0;
      const draw = () => {
        now.innerHTML = [0, 1, 2].map((i) => `<span class="${i === 0 && fixed ? 'fixed' : ''}">${cur[i] || '_'}</span>`).join('');
      };
      const submit = () => {
        if (cur.length < 3) return;
        const fb = [...cur].map((c, i) => (c === code[i] ? 'G' : code.includes(c) ? 'Y' : 'B'));
        const row = rows[used];
        [...cur].forEach((c, i) => { row.children[i].textContent = c; });
        row.querySelector('b').textContent = fb.map((f) => ({ G: '🟩', Y: '🟨', B: '⬛' }[f])).join('');
        row.dataset.guess = cur;
        row.dataset.fb = fb.join('');
        used += 1;
        api.game.dataset.used = String(used);
        left.textContent = `남은 기회 ${tries - used}번`;
        if (cur === code) { api.finish(true); return; }
        if (used >= tries) { api.finish(false); return; }
        cur = fixed;
        draw();
        reveal(); // 결과 줄이 늘어나 키패드가 밀려 내려가면 다시 보이게
      };
      const press = (k) => {
        if (!api.isLive()) return;
        if (k === '확인' || k === 'Enter') submit();
        else if (k === '⌫' || k === 'Backspace') { if (cur.length > fixed.length) cur = cur.slice(0, -1); }
        else if (/^\d$/.test(k) && cur.length < 3) cur += k;
        draw();
      };
      body.querySelectorAll('.cd-key').forEach((b) => b.addEventListener('click', () => press(String(b.dataset.k))));
      api.keys((k) => { if (/^\d$/.test(k) || k === 'Enter' || k === 'Backspace') { press(k); return true; } return false; });
      draw();
      // 키패드 마지막 줄이 가방 바 뒤에 가리지 않게 (사진 높이가 정해진 뒤 한 번 더)
      return () => {
        const panel = body.closest('.panel');
        if (panel && window.ResizeObserver) { // 사진 높이가 바뀌어 패널이 줄면 다시
          const ro = new ResizeObserver(reveal);
          ro.observe(panel);
          api.onCleanup(() => ro.disconnect());
        }
      };
    },
  },

  // 그림자 쫓기: 창문 4개에 그림자가 잠깐씩 나타남 → 탭해서 쫓아냄. 10초 동안 12번, 4번 놓치면 실패
  //  기준 능력치(판단)가 높을수록 조금 더 오래 머묾. def.windows: [[x, y, w, h], ...] 사진 기준 %
  whack: {
    intro: '창문에 나타나는 그림자를 탭해서 쫓아내라!',
    photo: true,
    setup(body, def, ctx, api) {
      const wins = def.windows;
      const total = def.count || 12;
      const maxMiss = def.misses || 4;
      const stayMul = (0.85 + ctx.stat / 250) * (ctx.hard ? MG.hardTime : 1);
      body.innerHTML = mgPhotoHtml(def.image, wins.map((w, i) => `<button type="button" class="wh-win" data-i="${i}" style="left:${w[0] - w[2] / 2}%;top:${w[1] - w[3] / 2}%;width:${w[2]}%;height:${w[3]}%" aria-label="창문 ${i + 1}" disabled><i></i></button>`).join('')) + `
        <p class="run-time"></p>`;
      const btns = [...body.querySelectorAll('.wh-win')];
      const time = body.querySelector('.run-time');
      const live = new Map(); // 창문 번호 → 남은 시간(ms)
      let spawned = 0;
      let hits = 0;
      let misses = 0;
      let nextIn = 300;
      const gap = ((def.seconds || 10) * 1000 - 1400) / total;
      const draw = () => {
        btns.forEach((b, i) => b.classList.toggle('on', live.has(i)));
        api.game.dataset.on = [...live.keys()].join(',');
        time.textContent = `쫓아냄 ${hits} · 놓침 ${misses}/${maxMiss}`;
      };
      const check = () => {
        if (misses >= maxMiss) api.finish(false);
        else if (spawned >= total && live.size === 0) api.finish(true);
      };
      btns.forEach((b, i) => b.addEventListener('click', () => {
        if (!api.isLive() || !live.has(i)) return;
        live.delete(i);
        hits += 1;
        b.classList.remove('hit');
        void b.offsetWidth;
        b.classList.add('hit');
        draw();
        check();
      }));
      draw();
      let elapsed = 0;
      return () => {
        const id = setInterval(() => {
          if (!api.isLive() || timerPaused()) return;
          elapsed += MG.tickMs;
          api.setLeft((def.seconds || 10) * 1000 - elapsed);
          live.forEach((t, i) => {
            if (t - MG.tickMs <= 0) { live.delete(i); misses += 1; } else live.set(i, t - MG.tickMs);
          });
          nextIn -= MG.tickMs;
          if (nextIn <= 0 && spawned < total) {
            const free = wins.map((_, i) => i).filter((i) => !live.has(i));
            if (free.length) {
              live.set(free[Math.floor(Math.random() * free.length)], (800 + Math.random() * 400) * stayMul);
              spawned += 1;
            }
            nextIn = gap;
          }
          draw();
          check();
        }, MG.tickMs);
        api.onCleanup(() => clearInterval(id));
      };
    },
  },
});
MINIGAME_TYPES.hidden.photo = true;

/* ---------- 미니게임 첫 안내 ----------
 *  타입마다 처음 한 번: 설명 창 없이 화면 위에 손가락 시범 + 한 줄(line)만 띄우고 바로 시작 (본 기록은 localStorage, 새 판에도 유지)
 *  전체 설명(goal · how)은 ⚙️ [미니게임 설명 보기] 에서만 (openMgHelp)
 *  demo: 손가락이 어떻게 누르는지 (CSS 애니메이션)
 */
const TUT_KEY = 'zday-mg-seen';
const MG_GUIDE = {
  timing: { emoji: '⏱️', title: '타이밍', line: '초록일 때 탭!', goal: '움직이는 표시가 초록 구간에 왔을 때 탭!', how: '3번 모두 성공해야 통과 · PC는 스페이스바', demo: 'timing' },
  mash: { emoji: '👊', title: '연타', line: '빠르게 연타!', goal: '3초 안에 화면을 빠르게 연타해 게이지를 끝까지 채워라', how: '버튼을 빠르게 연타 · PC는 스페이스바', demo: 'mash' },
  run: { emoji: '🏃', title: '달리기', line: '좌우 번갈아 눌러라', goal: '왼쪽·오른쪽 버튼을 번갈아 눌러 달려라', how: '같은 쪽을 연달아 누르면 안 된다 · PC는 ← →', demo: 'run' },
  hold: { emoji: '🤫', title: '숨죽이기', line: '꾹 누르고 버텨라', goal: '화면을 꾹 누른 채 버텨라', how: '손을 떼는 순간 들킨다 · PC는 스페이스바를 누른 채', demo: 'hold' },
  swipe: { emoji: '✊', title: '줄 당기기', line: '아래로 쓸어내려라', goal: '화면을 아래로 계속 쓸어내려 줄을 끌어올려라', how: '아래로 쓸어내리기 · PC는 ↓', demo: 'swipe' },
  hidden: { emoji: '📸', title: '짐 싸기', line: '깜빡이는 물건을 탭!', goal: '먹을 것을 꼭 챙겨라. 라면 박스 · 생수가 며칠을 버티게 한다', how: '테두리가 깜빡이는 물건을 탭하면 가방에 들어간다 · 가방은 5칸, 큰 물건은 2칸', demo: 'hidden' },
  dial: { emoji: '📻', title: '주파수', line: '잡음이 사라지는 곳에서 멈춰라', goal: '다이얼을 좌우로 움직여 잡음이 사라지는 곳을 찾고, 그곳에서 잠시 멈춰라', how: '다이얼이나 주파수 띠를 끌기 · PC는 ← →', demo: 'dial' },
  drag: { emoji: '🪑', title: '바리케이드', line: '끌어서 문 앞에 놓아라', goal: '가구를 끌어서 현관문 앞 표시된 곳에 놓아라', how: '끌어다 놓기 · PC는 가구에서 Enter', demo: 'drag' },
  trace: { emoji: '🩹', title: '응급처치', line: '점선을 따라 그려라', goal: '점선을 따라 손가락으로 붕대를 감아라', how: '선을 벗어나면 멈춘다 · 멈춘 곳에서 다시 이어 그리기', demo: 'trace' },
  light: { emoji: '🔦', title: '어둠 속 찾기', line: '문질러 비추고, 초록 표시를 탭!', goal: '화면을 문질러 비추며 초록 비상구 표시를 찾아 탭하라', how: 'PC는 마우스로 비추거나 방향키, Enter 로 탭', demo: 'light' },
  stealth: { emoji: '🚦', title: '무궁화 꽃', line: '누르면 전진, 돌아보면 손을 떼라', goal: '[전진]을 누르는 동안 앞으로 간다', how: '좀비가 움찔하면 곧 돌아본다, 바로 손을 떼라 · PC는 스페이스바', demo: 'stealth' },
  balance: { emoji: '⚖️', title: '판자 건너기', line: '좌우로 끌어 중심을 잡아라', goal: '기우는 표시를 좌우로 끌어 가운데 초록 구간에 붙잡아 둬라', how: '좌우로 끌기 · PC는 ← →', demo: 'balance' },
  memory: { emoji: '🧠', title: '경로 기억', line: '화살표 순서를 기억하라', goal: '나타나는 화살표 순서를 기억했다가 똑같이 눌러라', how: '화살표 버튼 · PC는 방향키', demo: 'memory' },
  code: { emoji: '🔐', title: '자물쇠', line: '숫자 3자리를 맞혀라', goal: '숫자 3자리를 맞혀라. 기회는 5번', how: '🟩 숫자와 자리 모두 맞음 · 🟨 숫자는 있지만 자리가 다름 · ⬛ 없는 숫자', demo: 'code' },
  whack: { emoji: '🌙', title: '그림자 쫓기', line: '그림자가 보이면 탭!', goal: '창문에 그림자가 나타나면 바로 탭해서 쫓아내라', how: '4번 놓치면 실패', demo: 'whack' },
};

function loadSeen() {
  try { const s = JSON.parse(window.localStorage.getItem(TUT_KEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { /* 저장소 없음 */ }
  return {};
}
function markSeen(type) {
  const s = loadSeen();
  s[type] = 1;
  try { window.localStorage.setItem(TUT_KEY, JSON.stringify(s)); } catch (e) { /* 저장 실패는 무시 */ }
}
function resetSeen() {
  try { window.localStorage.removeItem(TUT_KEY); } catch (e) { /* 무시 */ }
}

// 시범 그림 (손가락 👆 이 어떻게 누르는지)
function demoHtml(kind) {
  const finger = '<i class="dm-finger" aria-hidden="true">👆</i>';
  const parts = {
    timing: '<span class="dm-bar"><i class="dm-zone"></i><i class="dm-mark"></i></span>',
    mash: '<span class="dm-gauge"><i></i></span>',
    run: '<span class="dm-pads"><b>◀</b><b>▶</b></span>',
    hold: '<span class="dm-gauge dm-slow"><i></i></span>',
    swipe: '<span class="dm-rope"></span>',
    hidden: '<span class="dm-photo"><i>💧</i><i>📻</i><i>🔦</i></span>',
    dial: '<span class="dm-knob"><i></i></span>',
    drag: '<span class="dm-drag"><i>🪑</i><b>🚪</b></span>',
    trace: '<svg class="dm-zig" viewBox="0 0 100 40"><polyline points="5,20 20,6 35,34 50,6 65,34 80,6 95,20"/></svg>',
    light: '<span class="dm-dark"><i class="dm-exit">🟩</i></span>',
    stealth: '<span class="dm-st"><i>🧟</i><b>🏃</b></span>',
    balance: '<span class="dm-plank"><i>🧍</i></span>',
    memory: '<span class="dm-arrows"><i>⬆️</i><i>➡️</i><i>⬇️</i></span>',
    code: '<span class="dm-code"><span>비번 <b>3 7 1</b></span><span>입력 <b>1 7 5</b> → 🟨🟩⬛</span></span>',
    whack: '<span class="dm-wins"><i></i><i class="on"></i><i></i><i></i></span>',
  };
  return `<div class="mg-tut-demo demo-${kind}" aria-hidden="true">${parts[kind] || ''}${kind === 'code' ? '' : finger}</div>`;
}

// 처음 만나는 타입이면 손가락 시범 + 한 줄을 잠깐 띄우고 바로 시작 → Promise<seen(본 적 있었는지)>
function mgTutorial(type) {
  const g = MG_GUIDE[type];
  if (!g || loadSeen()[type]) return Promise.resolve(true);
  markSeen(type);
  showMgCoach(g);
  return Promise.resolve(false);
}

// 화면 위 작은 안내 (누름을 막지 않음). 미니게임을 만지거나 몇 초 지나면 사라짐
const MG_COACH_MS = 3200;
function showMgCoach(g) {
  const old = document.getElementById('mgCoach');
  if (old) old.remove();
  const box = document.createElement('div');
  box.id = 'mgCoach';
  box.className = 'mg-coach';
  box.setAttribute('role', 'status');
  box.innerHTML = `${demoHtml(g.demo)}<p class="mg-coach-line">${esc(g.line || g.goal)}</p>`;
  document.body.appendChild(box);
  requestAnimationFrame(() => box.classList.add('on'));
  let gone = false;
  const hide = () => {
    if (gone) return;
    gone = true;
    document.removeEventListener('pointerdown', early, true);
    box.classList.remove('on');
    setTimeout(() => box.remove(), 400);
  };
  // 시작 직후의 누름은 무시 (이어폰 화면 · 선택지 탭이 바로 지우지 않게), 그 뒤 미니게임을 만지면 사라짐
  const armedAt = Date.now() + 900;
  const early = () => { if (Date.now() > armedAt) setTimeout(hide, 600); };
  document.addEventListener('pointerdown', early, true);
  setTimeout(hide, REDUCED_MOTION ? 2400 : MG_COACH_MS);
}

// ⚙️ 미니게임 설명 보기: 모든 타입의 시범 · 목표 · 방법
function openMgHelp() {
  const list = document.getElementById('mgHelpList');
  list.innerHTML = Object.values(MG_GUIDE).map((g) => `
    <div class="mg-help-card">
      <h3>${g.emoji} ${esc(g.title)}</h3>
      ${demoHtml(g.demo)}
      <p class="mg-tut-goal">${esc(g.goal)}</p>
      <p class="mg-tut-how">${esc(g.how)}</p>
    </div>`).join('');
  openSheet(document.getElementById('mgHelpPanel'));
}
