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
  const roll = { stat: statKey(check.stat), target: check.min != null ? check.min : check.target, dark: check.dark };
  useAidForRoll(roll);
  let p = rollChance(roll);
  if (state.aidRollPending) { p = Math.min(ROLL.max, p - CHANCE_MODS.wounded); state.aidRollPending = false; } // 구급상자를 쓴 판정: 중상 -15 를 되돌림
  return rand() < p;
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
// kitIntroMs · kitHintMs: MG KIT 타입의 설명 시간 (처음: 손가락 안내가 떠 있는 동안 · 본 적 있음: 설명 판만). 이 시간이 끝나야 시작 · 제한 시간이 흐름
const MG = { kitIntroMs: 3000, kitHintMs: 2300, hintMs: 1500, introMs: 700, verdictMs: 900, tickMs: 100, hardTime: 0.9, hardGain: 0.85, hardAt: 30, shakyAt: 30 };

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
  ctx.photoKey = curScene.key || bgPhoto.key || null; // 장면 사진 (MG KIT 무대의 배경)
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
      <div class="mg mg-${def.type}${type.kit ? ' mg-kit' : ''}${type.photo ? ' mg-photo' : ''}${shaky ? ' mg-shaky' : ''}${ctx.hard ? ' mg-hard' : ''}" data-type="${def.type}" data-stat="${statKey(def.stat || 'luck')}" data-left="">
        ${type.kit // MG KIT: 어두운 판 위 밝은 글씨 · 조작 단어는 호박색 (js/mgkit.js mgkKeyHtml)
    ? `<p class="mg-intro" data-i18n-skip>${mgkKeyHtml(type.introFor ? type.introFor(def) : (seen && guide ? guide.goal : (def.intro || type.intro)))}</p>`
    : `<p class="mg-intro">${esc(type.introFor ? type.introFor(def) : seen && guide ? `${guide.emoji} ${guide.goal}` : (def.intro || type.intro))}</p>`}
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
        vibrate(ok ? [30, 40, 30] : 200);
        if (type.kit) mgkResult(game, ok); // 공통 연출: 성공 호박색 빛 · 실패 흔들림과 검붉은 가장자리 (js/mgkit.js)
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
      // MG KIT: 첫 손가락 안내는 설명 시간에만. 시작하면 걷어서 번호 · 보낼 말 · 버튼을 가리지 않게
      const coach = type.kit && document.getElementById('mgCoach');
      if (coach && coach.mgHide) coach.mgHide();
      start();
    }, type.kit ? (seen ? MG.kitHintMs : MG.kitIntroMs) : REDUCED_MOTION ? 300 : (seen ? MG.hintMs : MG.introMs));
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

  // 연타 (MG KIT · js/mgkit.js): 정해진 시간 안에 연타로 게이지 100. 탭당 6 + 기준 능력치/10, 게이지는 조금씩 줄어듦 (판정은 예전 그대로)
  //  문 · 셔터 장면(def.scene 'door' 또는 안내에 '문' · '셔터'): 현관문을 안쪽에서 두 손으로 밀어 막는 1인칭. 진행 = 문틈 너비,
  //  문틈 사이로 회색 손들이 비집고 들어옴. 그 밖(뿌리치기 · 들어 올리기 등)은 장면 사진 위에서 두 손에 힘을 주는 화면
  mash: {
    kit: true,
    photo: true,
    intro: '빠르게 연타!',
    setup(body, def, ctx, api) {
      const gain = ((def.base || 6) + ctx.stat / 10) * (ctx.hard ? MG.hardGain : 1);
      const decay = def.decay || 25; // 초당
      const door = def.scene === 'door' || /문|셔터/.test(def.intro || '');
      const total = (def.seconds || 3) * 1000 * (ctx.hard ? MG.hardTime : 1);
      body.innerHTML = `${mgkStage({
        cls: `mgk-mash ${door ? 'ms-doorway' : 'ms-strain'}`,
        photo: def.image || ctx.photoKey || (door ? 'handle' : 'zombie'),
        hand: 'handsPush',
        inner: door ? `
          <div class="ms-light"></div>
          <div class="ms-gap"><span class="ms-claw c1">${MGK_SIL.hand}</span><span class="ms-claw c2">${MGK_SIL.hand}</span><span class="ms-claw c3">${MGK_SIL.hand}</span></div>
          <div class="ms-door"><i class="ms-knob"></i></div>` : '<div class="ms-strain-line"><i></i></div>',
      })}
        <div class="mgk-pads"><button type="button" class="mgk-btn mgk-wide mg-btn ms-btn" disabled>${door ? '밀기' : '힘껏'}</button></div>`;
      const stage = body.querySelector('.mgk-stage');
      const timer = mgkTimer(stage);
      let g = 0;
      const draw = () => { stage.style.setProperty('--g', (Math.min(100, g) / 100).toFixed(3)); }; // 문틈 너비 · 손 위치 = 게이지
      const tap = () => {
        if (!api.isLive()) return;
        g += gain;
        draw();
        stage.classList.remove('ms-shove'); void stage.offsetWidth; stage.classList.add('ms-shove');
        Sound.sfx('thud');
        vibrate(20);
        if (g >= 100) api.finish(true);
      };
      onPress(body.querySelector('.ms-btn'), tap);
      stage.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
      api.keys((k) => { if (k === ' ' || k === 'Enter') { tap(); return true; } return false; });
      draw();
      timer(total, total);
      return () => api.countdown(total, (left) => {
        g = Math.max(0, g - decay * (MG.tickMs / 1000));
        draw();
        timer(left, total);
      }, () => api.finish(g >= 100));
    },
  },

  // 피하며 달리기 (MG KIT · js/mgkit.js): 1인칭으로 저절로 달림. 장애물(넘어진 의자 · 뻗어 오는 손 · 쓰러진 자전거)이
  //  어둠 속에서 작게 나타나 점점 커지며 다가옴 → 옆에 잠깐 뜨는 화살표 쪽으로 밀어 피함 (스와이프 ← → ↑ · 아래 버튼 · 방향키)
  //  맞게 피하면 속도 유지, 틀리거나 늦으면 잠깐 느려짐. 능력치 차이는 속도 · 다가오는 시간 · 간격에 조금씩만 (RUN_GAME)
  //  def.scene 'stairs': 어두운 계단 · 손전등 · 큰 층 표시(1F → floors F). 그 밖은 골목(def.bg 사진) · 남은 거리
  //  def: seconds, goal, penalty(짐 무게: 속도 배수), bat(배트로 장애물 하나 쳐내기 1회), scene, floors, bg, goalLabel
  //  끝나면 def.result = { pct, floor } (결과 문장의 층수 = 화면의 층 표시 = 진행 막대)
  run: {
    kit: true,
    photo: true,
    introFor(def) {
      return def.scene === 'stairs'
        ? `${def.floors || 15}층까지 뛰어올라라. 장애물이 보이면 화살표 방향 쪽을 눌러라`
        : `${runGoalName(def)} 달려라. 장애물이 보이면 화살표 방향 쪽을 눌러라`;
    },
    setup(body, def, ctx, api) {
      const R = RUN_GAME;
      const stairs = def.scene === 'stairs';
      const floors = def.floors || 15;
      const goal = def.goal || R.goal;
      const ds = ctx.stat - 50;
      const speed = R.speed * (1 + ds * R.speedStat) * (def.penalty == null ? 1 : def.penalty) * (ctx.hard ? R.lowHealthMul : 1); // 초당 거리
      // 제한 시간: 기본 시간과, 모두 피했을 때 도착하는 시간 × (1 + 여유) 중 긴 쪽 → 다 피하면 항상 성공.
      //  여유(실수해도 되는 정도)는 짐이 무거울수록 줄어듦 (perfectSlack × 짐 배수, 최소 minSlack)
      const slack = Math.max(R.minSlack, R.perfectSlack * (def.penalty == null ? 1 : def.penalty));
      const total = Math.max((def.seconds || R.seconds) * 1000 * R.dodgeTime, (goal / speed) * 1000 * (1 + slack));
      const windowMs = (R.dodgeWindow * (1 + ds * R.windowStat)) / ctx.harder; // 장애물이 다가오는 시간 (이 안에 피해야 함)
      const nextGap = () => (R.gapBase + Math.random() * R.gapRand) * (1 - ds * R.gapStat); // 연출용 난수
      const meters = def.meters || 60;
      body.innerHTML = `${mgkStage({
        cls: `mgk-run ${stairs ? 'run-stairs' : 'run-street'}`,
        photo: def.bg || (stairs ? 'p3' : (ctx.photoKey || 'p2')),
        focus: stairs ? '100% 0%' : '50% 35%', // 계단: p3 사진 오른쪽 위 계단참만 (사진 속 손 · 봉지는 잘라 냄)
        size: stairs ? 'auto 260%' : 'auto 170%',
        hand: stairs ? 'handTorch' : 'handSleeve',
        inner: `
          <div class="run-floorplane"><i></i></div>
          <svg class="run-rails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${stairs
            ? '<path d="M-4 100 L41 36 M104 100 L59 36 M-4 78 L41 30 M104 78 L59 30"/>'
            : '<path d="M8 100 L44 40 M92 100 L56 40"/>'}</svg>
          <div class="run-beam"></div>
          <div class="run-door" aria-hidden="true">${MGK_SIL.door}</div>
          <div class="run-obs" hidden><span class="run-sil"></span><span class="run-cue"></span></div>
          <div class="run-hud"><b class="run-big"></b><span class="run-sub"></span><div class="run-prog"><i></i></div></div>`,
      })}
        <div class="mgk-pads" role="group" aria-label="피할 방향">
          <button type="button" class="mgk-btn dz-pad" data-dir="L" disabled aria-label="왼쪽으로 피하기">${mgkArrow('L')}</button>
          <button type="button" class="mgk-btn dz-pad" data-dir="U" disabled aria-label="뛰어넘기">${mgkArrow('U')}</button>
          <button type="button" class="mgk-btn dz-pad" data-dir="R" disabled aria-label="오른쪽으로 피하기">${mgkArrow('R')}</button>
        </div>
        ${def.bat ? '<button type="button" class="mgk-btn mgk-wide run-bat" disabled>배트로 쳐내기 (한 번)</button>' : ''}
        <p class="sr-only run-sr" aria-live="polite"></p>`;
      const stage = body.querySelector('.mgk-stage');
      const big = body.querySelector('.run-big');
      const sub = body.querySelector('.run-sub');
      const prog = body.querySelector('.run-prog');
      const obsEl = body.querySelector('.run-obs');
      const silEl = body.querySelector('.run-sil');
      const cueEl = body.querySelector('.run-cue');
      const sr = body.querySelector('.run-sr');
      const bat = body.querySelector('.run-bat');
      const timer = mgkTimer(stage);
      let dist = 0;
      let slowLeft = 0;
      let obs = null; // { dir, left, kind, from, tickAt }
      let gap = R.firstGap + Math.random() * 400;
      let lastFloor = 1;
      let sinceStep = 0;
      let sinceBreath = 0;
      const pct = () => Math.min(100, (dist / goal) * 100);
      const floorNow = () => Math.min(floors, 1 + Math.floor((pct() / 100) * (floors - 1) + 1e-9));
      const progress = () => (stairs ? ((floorNow() - 1) / (floors - 1)) * 100 : pct()); // 진행 막대 = 층 표시와 같은 값
      const record = () => { def.result = { pct: pct(), floor: floorNow() }; };
      const draw = () => {
        const p = progress();
        prog.firstElementChild.style.transform = `scaleX(${(p / 100).toFixed(3)})`;
        if (stairs) {
          const f = floorNow();
          big.textContent = `${f}F`;
          sub.textContent = f >= floors ? '도착' : `${floors}층까지`;
          if (f !== lastFloor) { // 층참을 지날 때: 숫자가 바뀌며 화면이 살짝 위로 넘어감
            lastFloor = f;
            stage.classList.remove('run-landing'); void stage.offsetWidth; stage.classList.add('run-landing');
            sr.textContent = `${f}층`;
          }
        } else {
          const left = Math.max(0, Math.ceil(meters * (1 - p / 100)));
          big.textContent = left ? `${left}m` : '도착';
          sub.textContent = runGoalName(def);
        }
        record();
      };
      const spawn = () => {
        const o = RUN_OBSTACLES[Math.floor(Math.random() * RUN_OBSTACLES.length)];
        const dir = o.dirs[Math.floor(Math.random() * o.dirs.length)];
        const from = o.kind === 'hand' ? (dir === 'L' ? 'R' : 'L') : 'C'; // 손은 피할 쪽 반대편 난간 · 벽에서 뻗어 나옴
        obs = { dir, left: windowMs, kind: o.kind, from, tickAt: performance.now() };
        obsEl.hidden = false;
        obsEl.dataset.from = from;
        obsEl.dataset.kind = o.kind;
        silEl.innerHTML = MGK_SIL[o.kind];
        cueEl.innerHTML = mgkArrow(dir);
        cueEl.dataset.dir = dir;
        obsEl.style.setProperty('--t', '0');
        obsEl.classList.add('cue-on');
        sr.textContent = o.name[dir];
        api.game.dataset.cue = dir;
        Sound.heart('run', 96 + floorNow() * 4);
      };
      const clearObs = () => { obs = null; obsEl.hidden = true; obsEl.classList.remove('cue-on'); api.game.dataset.cue = ''; gap = nextGap(); Sound.heart('run', 0); };
      const hit = () => {
        slowLeft = R.slowMs;
        mgkPulse(stage, 'bad');
        Sound.sfx('thud');
        vibrate(120);
        clearObs();
      };
      const dodge = (dir) => {
        if (!api.isLive()) return;
        const pad = body.querySelector(`.dz-pad[data-dir="${dir}"]`);
        if (pad) { pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); }
        if (!obs) return; // 장애물이 없을 때는 헛걸음 (손해 없음)
        if (dir !== obs.dir) { hit(); return; }
        mgkPulse(stage, 'good');
        Sound.sfx('whoosh');
        vibrate(25);
        clearObs();
      };
      body.querySelectorAll('.dz-pad').forEach((p) => onPress(p, () => dodge(p.dataset.dir)));
      // 스와이프: 무대 어디서든
      let sw = null;
      stage.style.touchAction = 'none';
      stage.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
      stage.addEventListener('pointerup', (e) => {
        if (!sw) return;
        const dx = e.clientX - sw.x;
        const dy = e.clientY - sw.y;
        sw = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
        if (Math.abs(dx) > Math.abs(dy)) dodge(dx < 0 ? 'L' : 'R');
        else if (dy < 0) dodge('U');
      });
      const end = (ok) => {
        record();
        if (ok) stage.classList.add('run-arrived');
        else if (stairs) stage.classList.add('torch-off');
        api.finish(ok);
      };
      const swing = () => {
        if (!api.isLive() || !bat || bat.dataset.used) return;
        bat.dataset.used = '1';
        bat.disabled = true;
        if (obs) { clearObs(); mgkPulse(stage, 'good'); }
        dist += R.batBoost;
        Sound.sfx('doorBreak');
        vibrate(60);
        draw();
        if (dist >= goal) end(true);
      };
      if (bat) onPress(bat, swing);
      api.keys((k) => {
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') { dodge('L'); return true; }
        if (k === 'ArrowRight' || k === 'd' || k === 'D') { dodge('R'); return true; }
        if (k === 'ArrowUp' || k === 'w' || k === 'W') { dodge('U'); return true; }
        if ((k === 'b' || k === 'B') && bat) { swing(); return true; }
        return false;
      });
      // 장애물이 다가오는 모습: 화면 갱신마다 (판정은 남은 시간만 보므로 모양과 어긋나지 않음)
      let raf = 0;
      const paint = () => {
        if (obs) {
          const t = Math.max(0, Math.min(1, 1 - (obs.left - (timerPaused() ? 0 : performance.now() - obs.tickAt)) / windowMs));
          obsEl.style.setProperty('--t', t.toFixed(3));
          if (t > R.cueShow) obsEl.classList.remove('cue-on'); // 화살표는 나타날 때 잠깐만
        }
        raf = requestAnimationFrame(paint);
      };
      api.onCleanup(() => { cancelAnimationFrame(raf); Sound.heart('run', 0); });
      draw();
      timer(total, total);
      return () => {
        paint();
        api.countdown(total, (left) => {
          const dt = MG.tickMs;
          dist += ((speed * dt) / 1000) * (slowLeft > 0 ? R.slowMul : 1);
          slowLeft = Math.max(0, slowLeft - dt);
          stage.classList.toggle('run-slow', slowLeft > 0);
          stage.style.setProperty('--pace', `${(slowLeft > 0 ? 0.9 : 0.5 - Math.min(0.2, floorNow() * 0.012)).toFixed(2)}s`);
          if (obs) {
            obs.left -= dt;
            obs.tickAt = performance.now();
            if (obs.left <= 0) hit(); // 늦음
          } else {
            gap -= dt;
            if (gap <= 0 && dist < goal * 0.95) spawn();
          }
          // 발소리 · 숨소리: 층이 오를수록 빨라짐
          sinceStep += dt;
          sinceBreath += dt;
          const stepMs = Math.max(180, 380 - floorNow() * 12) * (slowLeft > 0 ? 1.6 : 1);
          if (sinceStep >= stepMs) { sinceStep = 0; Sound.sfx('step'); }
          if (sinceBreath >= Math.max(900, 1900 - floorNow() * 60)) { sinceBreath = 0; Sound.sfx('breath'); }
          draw();
          timer(left, total);
          if (dist >= goal) end(true);
        }, () => end(dist >= goal));
      };
    },
  },

  // 숨 고르기 (20261201c 이전 화면으로 되돌림 · 초록 → 호박색 · 위쪽 얇은 시간 줄): 원이 커질 때 누르고(들이쉬기), 작아질 때 떼기(내쉬기). 박자를 놓치면 소음 게이지가 참 → 가득 차면 들킴
  //  문 밖 발소리가 가까워질수록 박자가 빨라짐 · 심장 소리와 맞춤. 침착할수록 소음이 덜 참. 끝까지 버티면 성공
  //  def: seconds(버티는 시간 기준), noise(초당 소음), idleMs(처음에 봐주는 시간)
  hold: {
    intro: '원이 커질 때 누르고, 작아질 때 떼라',
    setup(body, def, ctx, api) {
      const total = ((def.seconds || 5) * 1000 * BREATH.timeMul) / (ctx.hard ? MG.hardTime : 1);
      const noiseRate = (def.noise || BREATH.noise) * (1.25 - ctx.stat / 200) * (ctx.hard ? 1 / MG.hardGain : 1) * ctx.harder;
      const grace = Math.min(BREATH.graceMax, (def.idleMs || 3000) / 2.5); // 시작 직후 봐주는 시간
      body.innerHTML = `
        <div class="mgk-time br-time" aria-hidden="true"><i></i></div>
        <div class="br-stage" aria-hidden="true"><i class="br-ring"></i><i class="br-circle"></i><b class="br-cue">들이쉬기</b></div>
        <div class="br-meters">
          <span>발소리</span><div class="mg-gauge br-near"><i></i></div>
          <span>소음</span><div class="mg-gauge br-noise"><i></i></div>
        </div>
        <button type="button" class="mg-btn mg-big mg-hold" disabled>꾹 (커질 때)</button>`;
      const stage = body.querySelector('.br-stage');
      const circle = body.querySelector('.br-circle');
      const cue = body.querySelector('.br-cue');
      const near = body.querySelector('.br-near i');
      const noiseEl = body.querySelector('.br-noise i');
      const btn = body.querySelector('.mg-hold');
      const timer = mgkTimer(body); // 남은 시간: 숫자 없이 위쪽 얇은 줄
      let down = false;
      let noise = 0;
      let elapsed = 0;
      let ph = 0; // 숨 박자 (0~1 들이쉬기, 1~2 내쉬기, 반복)
      let lastHalf = 0;
      let sinceFlip = 0;
      let warned = 0;
      const press = () => { if (api.isLive()) { down = true; btn.classList.add('down'); stage.classList.add('down'); } };
      const release = () => { down = false; btn.classList.remove('down'); stage.classList.remove('down'); };
      [btn, stage].forEach((el) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); }));
      const up = () => release();
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
      api.onCleanup(() => { document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); });
      api.keys((k) => { if (k === ' ' || k === 'ArrowUp') { press(); return true; } return false; }, (k) => { if (k === ' ' || k === 'ArrowUp') { release(); return true; } return false; });
      api.onCleanup(() => { document.body.classList.remove('mg-holding'); document.body.style.removeProperty('--hold'); Sound.heart('hold', 0); });
      api.game.dataset.breath = 'in';
      return () => {
        timer(total, total);
        api.countdown(total, (left) => {
          timer(left, total);
          const dt = MG.tickMs;
          elapsed += dt;
          const t = Math.min(1, elapsed / total);
          const period = (BREATH.periodStart + (BREATH.periodEnd - BREATH.periodStart) * t) / ctx.harder; // 들이쉬고 내쉬는 한 번
          ph += dt / (period / 2);
          const half = Math.floor(ph);
          const inhale = half % 2 === 0;
          if (half !== lastHalf) { lastHalf = half; sinceFlip = 0; if (inhale) Sound.sfx('step'); } else sinceFlip += dt;
          const frac = ph - half;
          const scale = inhale ? 0.5 + 0.5 * frac : 1 - 0.5 * frac;
          circle.style.transform = `scale(${scale.toFixed(3)})`;
          stage.dataset.breath = inhale ? 'in' : 'out';
          cue.textContent = inhale ? '들이쉬기' : '내쉬기';
          api.game.dataset.breath = inhale ? 'in' : 'out';
          const right = inhale ? down : !down;
          if (elapsed > grace && sinceFlip > BREATH.flipGrace) {
            if (right) noise = Math.max(0, noise - (BREATH.recover * dt) / 1000);
            else noise += (noiseRate * dt) / 1000;
          }
          stage.classList.toggle('wrong', !right && elapsed > grace);
          noiseEl.style.width = `${Math.min(100, noise)}%`;
          near.style.width = `${Math.round(t * 100)}%`;
          api.game.dataset.noise = String(Math.round(noise));
          if (noise >= 50 && warned < 1) { warned = 1; Sound.sfx('warn'); vibrate(60); }
          if (noise >= 80 && warned < 2) { warned = 2; Sound.sfx('warn'); vibrate([60, 60, 60]); }
          document.body.classList.add('mg-holding');
          document.body.style.setProperty('--hold', t.toFixed(2));
          Sound.heart('hold', Math.round((60000 / period) * 1.6));
          if (noise >= 100) api.finish(false);
        }, () => api.finish(noise < 100));
      };
    },
  },

  // 줄 당기기 (MG KIT · js/mgkit.js): 옥상 난간 밖에 걸린 보급 상자. 줄이 바람에 팽팽해졌다 느슨해지기를 반복하고,
  //  당길 때(판정 구간)는 줄이 호박색으로 빛남 → 탭 · 스페이스 · 엔터 · 아래 [당기기]. 3번 성공하면 상자가 난간을 넘어옴
  //  판정 구간 밖에서 당기면 줄이 미끄러짐 (def.slips 번이면 실패). 기준 능력치(체력)가 높을수록 구간이 넓음
  //  보이는 줄 · 얇은 게이지의 값 = 판정하는 값 (100ms 마다 계산하고, 그 사이는 같은 식으로 이어 그림: shown)
  swipe: {
    kit: true,
    photo: true,
    introFor() { return '줄이 호박색으로 빛날 때 당겨라. 세 번이면 끌어올린다'; },
    setup(body, def, ctx, api) {
      const need = def.pulls || 3;
      const zone = Math.min(42, (18 + ctx.stat * 0.18) * (ctx.hard ? MG.hardGain : 1));
      const z0 = 62 - zone / 2;
      const z1 = 62 + zone / 2;
      body.innerHTML = `${mgkStage({
        cls: 'mgk-rope',
        photo: def.bg || 'supply',
        focus: '30% 0%', // 보급 사진의 위쪽(하늘 · 연기 · 아파트)만. 사진 속 상자 · 손은 잘라 냄
        size: 'auto 280%',
        hand: 'handsRope',
        inner: `
          <div class="rp-sky"></div>
          <div class="rp-smoke"><i></i><i></i><i></i></div>
          <div class="rp-load" style="--lvl:0">
            <div class="rp-chute">${MGK_SIL.chute}</div>
            <div class="rp-crate">${MGK_SIL.crate}</div>
            <div class="rp-spill"><i></i><i></i><i></i></div>
          </div>
          <svg class="rp-rope" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="rp-line" d="M50 100 L50 70"/></svg>
          <div class="rp-rail"><i></i><i></i><i></i></div>
          <div class="rp-gauge" aria-hidden="true"><i class="rp-zone" style="bottom:${z0}%;height:${zone}%"></i><i class="rp-mark"></i></div>`,
      })}
        <div class="mgk-pads"><button type="button" class="mgk-btn mgk-wide mg-swipe" disabled>당기기</button></div>`;
      const stage = body.querySelector('.mgk-stage');
      const load = body.querySelector('.rp-load');
      const crate = body.querySelector('.rp-crate');
      const line = body.querySelector('.rp-line');
      const mark = body.querySelector('.rp-mark');
      const timer = mgkTimer(stage);
      const total = (def.seconds || 7) * 1000 * (ctx.hard ? MG.hardTime : 1);
      let prev = 20; // 지난 계산의 긴장
      let cur = 20; // 이번 계산의 긴장
      let tickAt = performance.now();
      let vel = 0;
      let pulls = 0;
      let slips = 0;
      let glowing = false;
      let sinceWind = 0;
      let sway = 0;
      // 지금 화면에 보이는 긴장 = 판정에 쓰는 값 (다음 계산까지 직선으로 이어짐)
      const shown = () => {
        const f = timerPaused() ? 0 : Math.max(0, Math.min(1, (performance.now() - tickAt) / MG.tickMs));
        return prev + (cur - prev) * f;
      };
      const inZone = (v) => v >= z0 && v <= z1;
      const paintRope = (v) => {
        const slack = (100 - v) / 100;
        // 상자에 묶인 끝: 화면에 그려진 상자의 위쪽 가운데 (끌려올수록 난간 쪽으로 가까워짐)
        const sr = stage.getBoundingClientRect();
        const cr = crate.getBoundingClientRect();
        const ex = sr.width ? ((cr.left + cr.width / 2 - sr.left) / sr.width) * 100 : 50;
        const ey = sr.height ? ((cr.top + cr.height * 0.36 - sr.top) / sr.height) * 100 : 40;
        const mx = (50 + ex) / 2 + slack * 9;
        const my = (71 + ey) / 2 + slack * 10;
        line.setAttribute('d', `M50 100 L50 71 Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
        mark.style.bottom = `${v.toFixed(2)}%`;
        const on = inZone(v);
        stage.classList.toggle('rp-glow', on);
        stage.classList.toggle('rp-taut', v >= 80);
        if (on && !glowing && api.isLive()) Sound.sfx('creak'); // 당길 타이밍: 짧게 삐걱
        glowing = on;
      };
      let raf = 0;
      let t0 = performance.now();
      const paint = () => {
        sway = Math.sin((performance.now() - t0) / 700) * (4 - (pulls / need) * 2.5); // 바람에 흔들림 (연출)
        load.style.setProperty('--sway', sway.toFixed(2));
        paintRope(shown());
        raf = requestAnimationFrame(paint);
      };
      api.onCleanup(() => cancelAnimationFrame(raf));
      const fail = () => { stage.classList.add('rp-drop'); api.finish(false); }; // 줄이 손에서 빠지고 상자가 기울며 안의 것이 떨어짐
      const tap = () => {
        if (!api.isLive()) return;
        if (inZone(shown())) {
          pulls += 1;
          load.style.setProperty('--lvl', String(pulls / need));
          stage.classList.remove('rp-wind'); void stage.offsetWidth; stage.classList.add('rp-wind'); // 손이 줄을 한 번 감아쥠
          mgkPulse(stage, 'good');
          Sound.sfx('pull');
          Sound.sfx('breath');
          vibrate(30);
          prev = 28; cur = 28; tickAt = performance.now(); // 당기면 줄이 조금 느슨해짐
          vel = 0.8;
          paintRope(cur);
          if (pulls >= need) { stage.classList.add('rp-over'); Sound.sfx('thud'); api.finish(true); }
        } else {
          slips += 1;
          stage.classList.remove('rp-slip'); void stage.offsetWidth; stage.classList.add('rp-slip');
          mgkPulse(stage, 'bad');
          Sound.sfx('lose');
          vibrate(90);
          if (slips >= (def.slips || 4)) fail();
        }
      };
      onPress(body.querySelector('.mg-swipe'), tap);
      stage.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
      api.keys((k) => { if (k === ' ' || k === 'ArrowDown' || k === 'Enter') { tap(); return true; } return false; });
      timer(total, total);
      paintRope(cur);
      return () => {
        t0 = performance.now();
        paint();
        api.countdown(total, (left) => {
          // 100ms 마다 바람에 흔들리듯 오르내림 (연출용 난수)
          let v = cur;
          for (let k = 0; k < 3; k += 1) {
            vel += (Math.random() - 0.45) * 0.9;
            vel = Math.max(-2.2, Math.min(2.6, vel)) * 0.97;
            v += vel * ((def.speed || 1) / (ctx.hard ? MG.hardTime : 1));
            if (v >= 100) { v = 100; vel = -Math.abs(vel); }
            if (v <= 0) { v = 0; vel = Math.abs(vel) + 0.6; }
          }
          prev = cur; // 화면은 지난 값에서 이번 값까지 이어 그림
          cur = v;
          tickAt = performance.now();
          api.game.dataset.inzone = inZone(prev) ? '1' : '0'; // 지금 보이는 값 기준 (자동 시험용)
          sinceWind += MG.tickMs;
          if (sinceWind >= 2400) { sinceWind = 0; Sound.sfx('wind'); }
          timer(left, total);
        }, () => { if (pulls >= need) api.finish(true); else fail(); });
      };
    },
  },

  // 단어 조각 입력 (MG KIT · js/mgkit.js): 보낼 말을 조각 버튼으로 순서대로. 배터리 · 신호가 줄어드는 동안. 틀리면 시간이 줄어듦 (판정은 예전 그대로)
  //  phone: 금 간 휴대폰을 쥔 손 · 어두운 메시지 화면 · 깜빡이는 낮은 배터리 · 키보드 위 추천 단어 줄
  //  radio: 경찰차 무전기 송화기를 쥔 손 · 잡음 · 신호 세기 · 아래쪽 어두운 버튼 줄
  //  def: seq ['엄마', '나', '살아 있어'], decoys ['미안해', ...], seconds, device('phone' | 'radio'), label(입력 칸 문구), to(받는 사람). PC 는 숫자키
  words: {
    kit: true,
    photo: true,
    intro: '조각을 순서대로 눌러 보내라!',
    setup(body, def, ctx, api) {
      const L = (def.lang && def.lang[LANG]) || null; // 다른 언어: 그 언어의 조각 · 그 언어로 판정
      const seq = L ? L.seq : def.seq;
      const radio = def.device === 'radio';
      const chips = [...seq, ...((L ? L.decoys : def.decoys) || [])]
        .map((w) => ({ w, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.w); // 연출용 난수
      const total = (def.seconds || 9) * 1000 * (ctx.hard ? MG.hardTime : 1) * (0.9 + ctx.stat / 500);
      const chipHtml = chips.map((w, i) => `<button type="button" class="wd-chip" data-w="${esc(w)}" disabled><small aria-hidden="true">${i + 1}</small>${esc(w)}</button>`).join('');
      const label = esc(def.label || (radio ? '무전 송신' : '보낼 메시지'));
      const device = radio ? `
          <div class="wd-device wd-radio">
            <div class="wd-grill" aria-hidden="true"></div>
            <div class="wd-lcd"><span class="wd-sig" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p class="wd-out" aria-live="polite"><span class="wd-text"></span><i class="wd-caret"></i></p><span class="wd-ph">${label}</span></div>
            <i class="wd-ptt" aria-hidden="true"></i>
          </div>` : `
          <div class="wd-device wd-phone">
            <div class="wd-screen">
              <div class="wd-top"><b>${esc(def.to || '엄마')}</b><span class="wd-batt" aria-hidden="true"><i></i></span></div>
              <div class="wd-msgs"><p class="wd-inmsg">${esc(def.inbox || '음성 메시지 1건')}</p><p class="wd-out" aria-live="polite"><span class="wd-text"></span><i class="wd-caret"></i></p><span class="wd-ph">${label}</span></div>
              <div class="wd-chips wd-suggest">${chipHtml}</div>
              <div class="wd-keys" aria-hidden="true">${'<i></i>'.repeat(26)}</div>
            </div>
            <svg class="wd-crack" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><path d="M70 0 62 30 74 44 58 70M62 30 40 38M74 44 96 56M58 70 66 96M58 70 34 84"/></svg>
          </div>`;
      body.innerHTML = `${mgkStage({
        cls: `mgk-words ${radio ? 'wd-is-radio' : 'wd-is-phone'}`,
        photo: def.bg || ctx.photoKey || (radio ? 'escape' : 'chat'),
        hand: radio ? 'handRadio' : 'handPhone',
        inner: device,
      })}
        ${radio ? `<div class="wd-chips wd-row">${chipHtml}</div>` : ''}`;
      const stage = body.querySelector('.mgk-stage');
      const out = body.querySelector('.wd-text');
      const level = body.querySelector(radio ? '.wd-sig' : '.wd-batt');
      const btns = [...body.querySelectorAll('.wd-chip')];
      const timer = mgkTimer(stage);
      let at = 0;
      let penalty = 0;
      const want = () => { const i = chips.indexOf(seq[at]); api.game.dataset.want = String(i); };
      const pick = (btn) => {
        if (!api.isLive() || btn.classList.contains('used')) return;
        if (btn.dataset.w === seq[at]) {
          btn.classList.add('used');
          out.textContent = L && L.out ? L.out[at] : seq.slice(0, at + 1).join(' ');
          stage.classList.add('wd-typing');
          at += 1;
          Sound.sfx('tap');
          vibrate(12);
          if (at >= seq.length) { Sound.sfx('send'); api.finish(true); return; }
          want();
        } else {
          btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
          mgkPulse(stage, 'bad');
          penalty += 700;
          Sound.sfx('buzz');
          vibrate(70);
        }
      };
      btns.forEach((b) => onPress(b, () => pick(b)));
      api.keys((k) => { const n = Number(k); if (n >= 1 && n <= btns.length) { pick(btns[n - 1]); return true; } return false; });
      if (radio) api.onCleanup(() => Sound.static(0));
      want();
      timer(total, total);
      return () => api.countdown(total, (left) => {
        const l = Math.max(0, left - penalty);
        const f = Math.max(0, l / total);
        level.style.setProperty('--lv', f.toFixed(3)); // 배터리 잔량 · 신호 세기 (남은 시간과 같은 값)
        level.classList.toggle('low', f < 0.3);
        if (radio) Sound.static(0.25 + (1 - f) * 0.6); // 잡음: 신호가 약해질수록 커짐
        timer(l, total);
        if (l <= 0) api.finish(false);
      }, () => api.finish(false));
    },
  },

  // 떨리는 키패드 (MG KIT · js/mgkit.js): 비상구 옆 낡은 금속 키패드를 바로 앞에서 보는 1인칭 · 떨리는 손가락
  //  문에 적힌 번호를 누름. 손이 떨려 버튼이 조금씩 흔들림. 틀리면 처음부터 (판정은 예전 그대로). 입력 표시는 작은 호박색 LED
  //  def: code(없으면 4자리 연출용 난수), seconds, sign(번호가 적힌 곳 문구). PC 는 숫자키
  keypad: {
    kit: true,
    photo: true,
    intro: '번호를 눌러 문을 열어라!',
    setup(body, def, ctx, api) {
      const code = def.code || String(1000 + Math.floor(Math.random() * 9000));
      const shake = Math.max(2, 9 - ctx.stat / 12) * (ctx.hard ? 1.3 : 1);
      const total = (def.seconds || 7) * 1000 * (ctx.hard ? MG.hardTime : 1);
      body.innerHTML = `${mgkStage({
        cls: 'mgk-keypad',
        photo: def.bg || ctx.photoKey || 'station',
        hand: 'handPoint',
        inner: `
          <p class="kp-sign">${esc(def.sign || '벽에 적힌 번호')} <b>${code.split('').join(' ')}</b></p>
          <div class="kp-panel">
            <div class="kp-leds" aria-hidden="true">${code.split('').map(() => '<i></i>').join('')}</div>
            <div class="kp-pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].map((d) => (d ? `<button type="button" class="kp-key" data-d="${d}" disabled>${d}</button>` : '<span></span>')).join('')}</div>
            <i class="kp-screw s1"></i><i class="kp-screw s2"></i><i class="kp-screw s3"></i><i class="kp-screw s4"></i>
          </div>
          <p class="sr-only kp-in" aria-live="polite"></p>`,
      })}`;
      const stage = body.querySelector('.mgk-stage');
      const leds = [...body.querySelectorAll('.kp-leds i')];
      const inEl = body.querySelector('.kp-in');
      const keys = [...body.querySelectorAll('.kp-key')];
      const timer = mgkTimer(stage);
      let typed = '';
      api.game.dataset.want = code[0];
      const showLeds = () => leds.forEach((l, i) => l.classList.toggle('on', i < typed.length));
      const press = (d) => {
        if (!api.isLive()) return;
        const key = keys.find((b) => b.dataset.d === d);
        if (key) { key.classList.remove('pressed'); void key.offsetWidth; key.classList.add('pressed'); }
        stage.classList.remove('kp-jolt'); void stage.offsetWidth; stage.classList.add('kp-jolt'); // 누를 때 미세한 흔들림
        Sound.sfx('tap');
        if (d === code[typed.length]) {
          typed += d;
          api.game.classList.remove('kp-wrong'); // 다시 맞게 누르면 붉은 불은 꺼짐
          showLeds();
          inEl.textContent = `${typed.length}자리 입력`;
          Sound.sfx('beep');
          vibrate(10);
          if (typed === code) { api.finish(true); return; }
        } else {
          typed = '';
          showLeds();
          inEl.textContent = '틀렸다. 처음부터';
          api.game.classList.remove('kp-wrong'); void api.game.offsetWidth; api.game.classList.add('kp-wrong');
          mgkPulse(stage, 'bad');
          Sound.sfx('buzz');
          vibrate(90);
        }
        api.game.dataset.want = code[typed.length];
      };
      keys.forEach((b) => onPress(b, () => press(b.dataset.d)));
      api.keys((k) => { if (/^[0-9]$/.test(k)) { press(k); return true; } return false; });
      timer(total, total);
      return () => {
        const id = setInterval(() => {
          if (!api.isLive()) return;
          keys.forEach((b) => { b.style.translate = `${((Math.random() - 0.5) * shake).toFixed(1)}px ${((Math.random() - 0.5) * shake).toFixed(1)}px`; });
        }, 120);
        api.onCleanup(() => clearInterval(id));
        api.countdown(total, (left) => timer(left, total), () => api.finish(false));
      };
    },
  },
};

// 피하며 달리기 장애물: dirs 중 하나 (← 왼쪽으로 · → 오른쪽으로 · ↑ 뛰어넘기)
const RUN_OBSTACLES = [
  { kind: 'chair', dirs: ['U'], name: { U: '넘어진 의자. 뛰어넘어라' } },
  { kind: 'hand', dirs: ['L', 'R'], name: { L: '오른쪽에서 손이 뻗어 온다. 왼쪽으로', R: '왼쪽에서 손이 뻗어 온다. 오른쪽으로' } },
  { kind: 'bike', dirs: ['L', 'R', 'U'], name: { L: '쓰러진 자전거. 왼쪽으로', R: '쓰러진 자전거. 오른쪽으로', U: '쓰러진 자전거. 뛰어넘어라' } },
];
// 달리기 목표 이름 ("골목까지"): goalLabel 에서 이모지를 뺀 것
function runGoalName(def) {
  return stripEmojiAll(def.goalLabel || '목표까지').trim() || '목표까지';
}
// 숨 고르기 박자 (ms) · 소음 (초당 %) · 박자가 바뀐 직후 봐주는 시간
const BREATH = { periodStart: 2600, periodEnd: 1500, noise: 90, recover: 10, flipGrace: 150, graceMax: 1600, timeMul: 1.5 };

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
          <div class="dg-items">${items.map((it, i) => `<button type="button" class="dg-item" data-i="${i}" disabled aria-label="${esc(it.name)} 옮기기"><span class="dg-emoji" aria-hidden="true">${it.emoji}</span><small>${esc(it.name)}</small></button>`).join('')}</div>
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
        placedEl.insertAdjacentHTML('beforeend', `<span class="dg-snap">${btn.firstElementChild.textContent}</span>`);
        zoneEl.classList.remove('snap'); void zoneEl.offsetWidth; zoneEl.classList.add('snap');
        Sound.sfx('thud');
        vibrate(40);
        placed += 1;
        if (placed >= items.length) api.finish(true);
      };
      // 문 근처(문 칸을 넓혀서)에 놓으면 착 붙음
      const nearZone = (x, y) => {
        const z = zoneEl.getBoundingClientRect();
        const pad = Math.max(40, z.width * 0.45);
        return x >= z.left - pad && x <= z.right + pad && y >= z.top - pad && y <= z.bottom + pad;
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
          zoneEl.classList.toggle('over', nearZone(e.clientX, e.clientY));
        });
        const drop = (e) => {
          if (!start) return;
          start = null;
          btn.classList.remove('dragging');
          zoneEl.classList.remove('over');
          if (e && nearZone(e.clientX, e.clientY)) place(btn);
          else { btn.style.transform = ''; if (e) { Sound.sfx('lose'); vibrate(30); } }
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

// 무궁화 꽃: 좀비 실루엣 (등 → 고개가 돌아감 → 몸 전체가 돌아봄. CSS 가 .mg-pic[data-phase] 로 움직임)
const ZOMBIE_SVG = `<svg class="st-z" viewBox="0 0 40 92" aria-hidden="true">
  <g class="st-body"><path d="M11 31 Q20 25 29 31 L31 58 L27 90 L22.5 90 L20 66 L17.5 90 L13 90 L9 58 Z"/><path class="st-arm l" d="M11 34 L4 60 L6 61 L13 40 Z"/><path class="st-arm r" d="M29 34 L36 60 L34 61 L27 40 Z"/></g>
  <g class="st-head"><ellipse cx="20" cy="17" rx="8" ry="10"/><g class="st-eyes"><circle cx="16.8" cy="16" r="1.7"/><circle cx="23.2" cy="16" r="1.7"/></g></g>
</svg>`;
const STEALTH_TWITCH_MS = 650; // 돌아보기 전 고개가 돌아가는 시간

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

  // 무궁화 꽃이 피었습니다 (MG KIT · js/mgkit.js): [전진] 을 누르는 동안 전진. 좀비가 1~3초 간격으로 돌아봄 (등 → 고개 → 몸 전체)
  //  돌아본 순간 누르고 있으면 들킴: 1번은 경고, 2번째에 실패. 제한 시간 안에 끝까지 가면 성공 (판정은 예전 그대로)
  //  사진은 어둡게, 좀비는 꺾인 자세의 회색 실루엣. 움직이면 안 될 때(고개 · 몸이 돌아갈 때) 가장자리가 살짝 조여듦
  stealth: {
    kit: true,
    photo: true,
    intro: '좀비가 돌아볼 때는 멈춰라! [전진]을 누르고 있으면 앞으로',
    setup(body, def, ctx, api) {
      const zs = def.zombies || [];
      const total = (def.seconds || 8) * 1000 * (ctx.hard ? MG.hardTime : 1);
      body.innerHTML = `${mgkStage({
        cls: 'mgk-stealth',
        photo: def.image || ctx.photoKey || 'escape',
        inner: `
          ${zs.map((z) => `<span class="st-zombie" style="left:${z[0]}%;top:${z[1]}%">${MGK_SIL.zombie}</span>`).join('')}
          <div class="st-squeeze"></div>
          <div class="st-prog" aria-hidden="true"><i></i></div>
          <p class="st-alert" aria-live="assertive"></p>`,
      })}
        <div class="mgk-pads"><button type="button" class="mgk-btn mgk-wide st-go" disabled>전진 (누르고 있기)</button></div>`;
      const stage = body.querySelector('.mgk-stage');
      const prog = body.querySelector('.st-prog i');
      const alertEl = body.querySelector('.st-alert');
      const btn = body.querySelector('.st-go');
      const timer = mgkTimer(stage);
      const per = (100 / (def.moveSeconds || 3.6)) * (MG.tickMs / 1000) * (ctx.hard ? MG.hardGain : 1);
      let pos = 0;
      let down = false;
      let caught = 0;
      let phase = 'back';
      const turnIn = () => (1000 + Math.random() * 2000) / ctx.harder; // 돌아보기까지 (연출용 난수)
      let wait = turnIn();
      let look = 0;
      const press = () => { if (api.isLive()) { down = true; btn.classList.add('down'); stage.classList.add('moving'); } };
      const release = () => { down = false; btn.classList.remove('down'); stage.classList.remove('moving'); };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, release));
      api.keys((k) => { if (k === ' ' || k === 'ArrowUp') { press(); return true; } return false; }, (k) => { if (k === ' ' || k === 'ArrowUp') { release(); return true; } return false; });
      const setPhase = (p) => {
        if (p === 'look') { Sound.sfx('whoosh'); vibrate(40); }
        if (p === 'twitch') Sound.sfx('step');
        phase = p; stage.dataset.phase = p; api.game.dataset.phase = p;
      };
      setPhase('back');
      timer(total, total);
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
              mgkPulse(stage, 'bad');
              Sound.sfx('lose');
              vibrate(120);
              look = 0;
            }
            if (look <= 0) { setPhase('back'); wait = turnIn(); }
            return;
          }
          wait -= MG.tickMs;
          if (wait <= STEALTH_TWITCH_MS && phase === 'back') setPhase('twitch'); // 고개가 돌아가기 시작 (확실히 보이게)
          if (wait <= 0) { setPhase('look'); look = 900; return; }
          if (down) {
            pos = Math.min(100, pos + per);
            prog.style.transform = `scaleX(${(pos / 100).toFixed(3)})`;
            stage.style.setProperty('--pos', (pos / 100).toFixed(3));
            api.game.dataset.pos = String(Math.round(pos));
            if (pos >= 100) api.finish(true);
          }
        }, MG.tickMs);
        api.onCleanup(() => clearInterval(id));
        api.countdown(total, (left) => timer(left, total), () => api.finish(pos >= 100));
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
  mash: { emoji: '👊', title: '연타', line: '빠르게 연타해 밀어라', goal: '정해진 시간 안에 빠르게 연타해 문을 끝까지 밀어 닫아라 (문이 아닌 곳에서는 끝까지 힘을 줘라)', how: '버튼을 빠르게 연타 · PC는 스페이스바', demo: 'mash' },
  run: { emoji: '🏃', title: '피하며 달리기', line: '장애물이 오면 화살표 방향 쪽을 눌러라', goal: '저절로 달린다. 의자 · 손 · 자전거가 나타나면 화살표 방향(← → ↑) 쪽을 눌러 피하라', how: '틀리거나 늦으면 잠깐 느려진다 · 짐이 무거우면 느리다 · PC는 방향키, 배트는 B', demo: 'run' },
  hold: { emoji: '🤫', title: '숨 고르기', line: '원이 커질 때 누르고, 작아질 때 떼라', goal: '원이 커질 때 꾹 누르고(들이쉬기), 작아질 때 떼라(내쉬기). 박자를 놓치면 소음이 찬다', how: '발소리가 가까워질수록 박자가 빨라진다 · 소음이 가득 차면 들킨다 · PC는 스페이스바', demo: 'hold' },
  swipe: { emoji: '🪢', title: '줄 당기기', line: '초록 구간일 때 탭해서 당겨라', goal: '오르내리는 줄의 긴장이 초록 구간에 왔을 때 탭해서 당겨라. 3번 성공하면 끌어올린다', how: '초록 밖에서 당기면 줄이 미끄러진다 (4번이면 실패) · PC는 스페이스바', demo: 'swipe' },
  hidden: { emoji: '📸', title: '짐 싸기', line: '깜빡이는 물건을 탭!', goal: '먹을 것을 꼭 챙겨라. 라면 박스 · 생수가 며칠을 버티게 한다', how: '테두리가 깜빡이는 물건을 탭하면 가방에 들어간다 · 가방은 5칸, 큰 물건은 2칸', demo: 'hidden' },
  dial: { emoji: '📻', title: '주파수', line: '잡음이 사라지는 곳에서 멈춰라', goal: '다이얼을 좌우로 움직여 잡음이 사라지는 곳을 찾고, 그곳에서 잠시 멈춰라', how: '다이얼이나 주파수 띠를 끌기 · PC는 ← →', demo: 'dial' },
  drag: { emoji: '🪑', title: '바리케이드', line: '끌어서 문 앞에 놓아라', goal: '가구를 끌어서 현관문 앞 표시된 곳에 놓아라', how: '끌어다 놓기 · PC는 가구에서 Enter', demo: 'drag' },
  trace: { emoji: '🩹', title: '응급처치', line: '점선을 따라 그려라', goal: '점선을 따라 손가락으로 붕대를 감아라', how: '선을 벗어나면 멈춘다 · 멈춘 곳에서 다시 이어 그리기', demo: 'trace' },
  light: { emoji: '🔦', title: '어둠 속 찾기', line: '문질러 비추고, 초록 표시를 탭!', goal: '화면을 문질러 비추며 초록 비상구 표시를 찾아 탭하라', how: 'PC는 마우스로 비추거나 방향키, Enter 로 탭', demo: 'light' },
  stealth: { emoji: '🚦', title: '무궁화 꽃', line: '누르면 전진, 돌아보면 손을 떼라', goal: '[전진]을 누르는 동안 앞으로 간다', how: '좀비가 움찔하면 곧 돌아본다, 바로 손을 떼라 · PC는 스페이스바', demo: 'stealth' },
  balance: { emoji: '⚖️', title: '판자 건너기', line: '좌우로 끌어 중심을 잡아라', goal: '기우는 표시를 좌우로 끌어 가운데 초록 구간에 붙잡아 둬라', how: '좌우로 끌기 · PC는 ← →', demo: 'balance' },
  memory: { emoji: '🧠', title: '경로 기억', line: '화살표 순서를 기억하라', goal: '나타나는 화살표 순서를 기억했다가 똑같이 눌러라', how: '화살표 버튼 · PC는 방향키', demo: 'memory' },
  code: { emoji: '🔐', title: '자물쇠', line: '숫자 3자리를 맞혀라', goal: '숫자 3자리를 맞혀라. 기회는 5번', how: '🟩 숫자와 자리 모두 맞음 · 🟨 숫자는 있지만 자리가 다름 · ⬛ 없는 숫자', demo: 'code' },
  words: { emoji: '⌨️', title: '보내기', line: '조각을 순서대로 눌러 보내라', goal: '보낼 말을 단어 조각으로 순서대로 눌러라. 배터리 · 신호가 다 닳기 전에', how: '틀린 조각을 누르면 배터리 · 신호가 더 빨리 준다 · PC는 숫자키', demo: 'words' },
  keypad: { emoji: '🔢', title: '번호 누르기', line: '적힌 번호를 눌러라', goal: '떨리는 손으로 적힌 번호를 차례로 눌러라. 맞게 누를 때마다 작은 불이 켜진다', how: '틀리면 처음부터 · PC는 숫자키', demo: 'keypad' },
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
  const finger = `<i class="dm-finger" aria-hidden="true">${MGK_SIL.finger}</i>`;
  const parts = {
    timing: '<span class="dm-bar"><i class="dm-zone"></i><i class="dm-mark"></i></span>',
    mash: '<span class="dm-door mgk-demo-door"><i></i></span>',
    run: `<span class="dm-dodge mgk-demo">${MGK_SIL.chair}${mgkArrow('U')}</span>`,
    hold: '<span class="dm-breath"><i></i></span>',
    swipe: '<span class="dm-tension"><i class="z"></i><i class="m"></i></span>',
    words: '<span class="dm-words"><b>엄마</b><b>나</b><b>살아 있어</b></span>',
    keypad: '<span class="dm-keys"><b>1</b><b>4</b><b>0</b><b>2</b></span>',
    hidden: '<span class="dm-photo"><i>💧</i><i>📻</i><i>🔦</i></span>',
    dial: '<span class="dm-knob"><i></i></span>',
    drag: '<span class="dm-drag"><i>🪑</i><b>🚪</b></span>',
    trace: '<svg class="dm-zig" viewBox="0 0 100 40"><polyline points="5,20 20,6 35,34 50,6 65,34 80,6 95,20"/></svg>',
    light: '<span class="dm-dark"><i class="dm-exit">🟩</i></span>',
    stealth: `<span class="dm-st mgk-demo">${MGK_SIL.zombie}</span>`,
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
  showMgCoach(g, type);
  return Promise.resolve(false);
}

// 화면 위 작은 안내 (누름을 막지 않음). 미니게임을 만지거나 몇 초 지나면 사라짐
const MG_COACH_MS = 3200;
function showMgCoach(g, type) {
  const old = document.getElementById('mgCoach');
  if (old) old.remove();
  const box = document.createElement('div');
  box.id = 'mgCoach';
  const kit = !!(MINIGAME_TYPES[type] && MINIGAME_TYPES[type].kit); // MG KIT 타입: 크게 · 밝게 · 조작 단어 호박색
  box.className = kit ? 'mg-coach mg-coach-kit' : 'mg-coach';
  box.setAttribute('role', 'status');
  box.innerHTML = `${demoHtml(g.demo)}${kit
    ? `<p class="mg-coach-line" data-i18n-skip>${mgkKeyHtml(g.line || g.goal)}</p>`
    : `<p class="mg-coach-line">${esc(g.line || g.goal)}</p>`}`;
  document.body.appendChild(box);
  requestAnimationFrame(() => {
    // MG KIT: 무대 사진의 위쪽에 얹음 (설명 판 · 버튼을 가리지 않고, 화면이 내려가도 무대와 함께 움직임)
    const stage = kit && document.querySelector('.mg-kit .mgk-stage');
    if (stage) { box.classList.add('in-stage'); stage.appendChild(box); }
    box.classList.add('on');
  });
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
  box.mgHide = hide; // MG KIT: 미니게임이 시작될 때 엔진이 걷음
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
