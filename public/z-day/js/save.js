// Z-DAY · 자동 저장 · 이어하기 · 프롤로그 건너뛰기 · 콜드 오픈
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 자동 저장 (localStorage) ----------
 *  장면 · 일지 · 하루 카드가 시작될 때마다 그 시점 상태를 저장 (난수 상태 rng 포함)
 *  → 새로고침 후 이어하기를 누르면 같은 장면을 처음부터 같은 난수로 다시 시작 (미니게임 · 시간 제한 중이었어도 처음부터)
 *  엔딩(사망 포함)에 도달하면 삭제. 엔딩 도감 · 최고 기록 · 설정 · 프롤로그 선택은 따로 저장되어 남음
 */
const SAVE_KEY = 'zday-save';
const SAVE_VERSION = 6; // 단계 목록이 바뀌면 올림 (예전 저장은 무시). 6: 프롤로그 순서 (계단부터)
const PROLOGUE_KEY = 'zday-prologue'; // 지난 판의 프롤로그 선택 [{ key: 'P1', i: 선택지 번호 }]
const INTRO_KEY = 'zday-intro-seen';  // 콜드 오픈을 끝까지 본 적 있음 → [건너뛰기]
const DAY5_KEY = 'zday-day5'; // 떠날 결심(5일차) 직전 상태 스냅샷 (지난 판의 5일차부터 시작용)
const SEEN_KEY = 'zday-seen'; // 처음 보는 시스템 안내를 한 번만 보여 주기 위한 기록
const NO_SAVE_KINDS = ['ending', 'epilogue', 'result'];
// 저장하지 않는 상태 (다시 만들거나, 화면에만 쓰는 값)
const UNSAVED_KEYS = ['steps', 'locked', 'panicking', 'situation', 'dexResult'];

function storageGet(key) {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) { return null; }
}

function storageSet(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장 실패는 무시 */ }
}

function storageRemove(key) {
  try { window.localStorage.removeItem(key); } catch (e) { /* 무시 */ }
}

// 처음 보는 시스템(동료 · 하루 탐색 · 목적지 갈림길 · 필요 표시)을 한 번만 안내
function showOnce(id, text) {
  const seen = storageGet(SEEN_KEY) || {};
  if (seen[id]) return;
  seen[id] = 1;
  storageSet(SEEN_KEY, seen);
  toast(text);
}

function autoSave(step) {
  if (!state || state.died || NO_SAVE_KINDS.includes(step.kind)) return;
  const data = {};
  Object.keys(state).forEach((k) => { if (!UNSAVED_KEYS.includes(k)) data[k] = state[k]; });
  // 이어하기 버튼의 날짜: state.day 는 이 단계를 그릴 때 바뀌므로, 이어서 시작할 단계의 날짜를 따로 적어 둠
  let shownDay = null;
  try { shownDay = stepDay(step); } catch (e) { /* 날짜 없는 단계 */ }
  storageSet(SAVE_KEY, { v: SAVE_VERSION, at: Date.now(), rng: rngState, state: data, day: shownDay == null ? state.day : shownDay });
}

// 쓸 수 있는 저장이 있으면 돌려줌 (버전이 다르거나 깨졌으면 null)
function loadSave() {
  const s = storageGet(SAVE_KEY);
  if (!s || s.v !== SAVE_VERSION || !s.state || typeof s.state.index !== 'number') return null;
  if (s.state.index < 0 || s.state.index >= buildSteps().length) return null;
  return s;
}

function clearSave() {
  storageRemove(SAVE_KEY);
}

function resumeGame() {
  const s = loadSave();
  if (!s) return false;
  state = { ...newState(), ...s.state };
  state.steps = buildSteps();
  state.locked = false;
  state.panicking = false;
  rngState = s.rng >>> 0;
  gaEvent('game_start', { mode: state.day >= 5 ? 'continue_day5' : 'continue', start_day: state.day });
  renderStep();
  return true;
}

/* ---------- 지난 판의 5일차(떠날 결심)부터 다시 시작 ---------- */

// '떠날 결심' 단계에 처음 들어설 때 그 상태를 찍어 둠 (프롤로그~4일차 선택·아이템·동료·플래그 그대로)
function saveDay5Snapshot() {
  if (!state || state.died) return;
  const data = {};
  Object.keys(state).forEach((k) => { if (!UNSAVED_KEYS.includes(k)) data[k] = state[k]; });
  storageSet(DAY5_KEY, { v: SAVE_VERSION, state: data });
}

function loadDay5() {
  const s = storageGet(DAY5_KEY);
  if (!s || s.v !== SAVE_VERSION || !s.state || typeof s.state.index !== 'number') return null;
  return s;
}

// 엔딩을 한 번이라도 봤고, 5일차 스냅샷이 남아 있으면 시작 화면에 버튼을 보여줄 수 있음
function canStartDay5() {
  return foundCount(loadDex()) > 0 && !!loadDay5();
}

function startFromDay5() {
  const s = loadDay5();
  if (!s) return false;
  state = { ...newState(), ...s.state };
  state.steps = buildSteps();
  state.locked = false;
  state.panicking = false;
  gaEvent('game_start', { mode: 'day5_quickstart', start_day: state.day });
  renderStep();
  return true;
}

/* ---------- 프롤로그 선택 기록 · 건너뛰기 ---------- */

// 프롤로그(P1~P4) 에서 고른 선택지 번호를 기록
function recordProloguePick(step, choice) {
  if (!step || step.stage !== 1 || !/^P\d$/.test(step.key || '')) return;
  const i = step.data.choices.findIndex((c) => c.text === choice.text);
  if (i === -1) return;
  state.prologuePicks = (state.prologuePicks || []).filter((p) => p.key !== step.key);
  state.prologuePicks.push({ key: step.key, i });
}

// 프롤로그를 다 마쳤으면 다음 판 건너뛰기용으로 저장
function saveProloguePicks() {
  const picks = state.prologuePicks || [];
  if (picks.length === STEP1_QUESTIONS.length) storageSet(PROLOGUE_KEY, picks);
}

function prologueRecord() {
  const picks = storageGet(PROLOGUE_KEY);
  if (!Array.isArray(picks) || picks.length !== STEP1_QUESTIONS.length) return null;
  // 보여 주는 순서(계단부터)와 상관없이 P1~P4 가 모두 있으면 됨
  const ok = STEP1_QUESTIONS.every((q, n) => {
    const p = picks.find((x) => x && x.key === `P${n + 1}`);
    return !!p && !!q.choices[p.i];
  });
  return ok ? picks : null;
}

// 엔딩을 한 번이라도 봤고, 지난 판의 프롤로그 선택이 있으면 건너뛸 수 있음
function canSkipPrologue() {
  return foundCount(loadDex()) > 0 && !!prologueRecord();
}

const $skipPrologue = document.getElementById('skipPrologue');

// 프롤로그 단계(일지 1~4 · P1~P4)에서만 버튼 표시
function updateSkipPrologue() {
  const step = state && state.steps[state.index];
  const inPrologue = !!step && ((step.kind === 'question' && step.stage === 1) || (step.kind === 'journal' && !!step.data.prologue));
  $skipPrologue.hidden = !(inPrologue && canSkipPrologue() && !state.prologuePicks.length);
}

// 지난 판의 프롤로그 선택과 효과를 그대로 적용하고 긴급속보로
function skipPrologue() {
  const picks = prologueRecord();
  if (!picks || !state) return;
  clearTimeout(jrNoticeTimer);
  $jrNotice.classList.remove('show');
  if (jv.open) closeJournal(true);
  $wrap.removeAttribute('inert');
  state.journal = [];
  state.day = -1;
  state.steps.forEach((step, idx) => {
    if (step.kind === 'journal' && step.data.prologue) {
      const j = step.data;
      const shown = j.lines.filter((l) => typeof l === 'string' || meets(l.when));
      state.journal.push({
        date: j.date, weather: j.weather, dday: j.dday,
        lines: shown.map((l) => (typeof l === 'string' ? l : l.text)),
        kinds: shown.map((l) => (typeof l === 'string' ? '' : 'pen')),
        image: upcomingImage(idx + 1),
      });
    }
    if (step.kind === 'question' && step.stage === 1) {
      const pick = picks.find((p) => p.key === step.key);
      if (!pick) return; // 엄마의 문자는 기록하지 않음 (답장 안 한 것으로)
      const c = resolve(step.data.choices[pick.i]);
      applyEffects(c.effects);
      addTo(state.flags, c.setsFlag);
      addRel(c.rel);
      state.answered += 1;
    }
  });
  addTo(state.flags, 'met1402'); // 계단 숨죽이기는 성공 · 실패 모두 1402호 아저씨를 만남
  state.prologuePicks = picks.slice();
  state.journalUnread = true;
  $skipPrologue.hidden = true;
  state.index = state.steps.findIndex((s) => s.key === 'news');
  renderStep();
}

$skipPrologue.addEventListener('click', skipPrologue);

/* ---------- 콜드 오픈 (새 게임의 [생존 시작] 직후, 약 8초) ---------- */

const COLD_OPEN = {
  image: 'gym',
  lines: ['2026년 11월 23일.', '구조 헬기까지 200m.', '뒤에서 발소리가 들린다.'],
  flashback: '…21일 전',
  charMs: 55,      // 한 글자
  lineGapMs: 700,  // 줄 사이
  startMs: 1300,   // 심장박동 · 사진이 밝아지는 시간
  flashMs: 200,
  flashbackMs: 2000,
};

function runColdOpen(onDone) {
  if (document.getElementById('coldOpen')) return; // 두 번 눌러도 하나만
  const seen = !!storageGet(INTRO_KEY);
  const im = SCENE_IMAGES[COLD_OPEN.image];
  const box = document.createElement('div');
  box.id = 'coldOpen';
  box.className = 'cold-open';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '오프닝');
  box.innerHTML = `
    <div class="co-photo" style="background-image:url('${SCENE_IMG_BASE + im.file}')" aria-hidden="true"></div>
    <div class="co-beat" aria-hidden="true"></div>
    <div class="co-lines" aria-live="polite">${COLD_OPEN.lines.map(() => '<p class="co-line"></p>').join('')}</div>
    <p class="co-flashback" hidden>${COLD_OPEN.flashback}</p>
    <div class="co-flash" aria-hidden="true"></div>
    ${seen ? '<button type="button" class="co-skip">건너뛰기 ▶▶</button>' : ''}
    <p class="co-hint">화면을 탭하면 빨리 넘어갑니다</p>`;
  document.body.appendChild(box);
  hideHud();
  Sound.heart('cold', 84);
  if (navigator.vibrate) { try { navigator.vibrate([90, 140, 90]); } catch (e) { /* 진동 없음 */ } }

  const lineEls = [...box.querySelectorAll('.co-line')];
  let line = 0;
  let chars = 0;
  let timer = null;
  let phase = 'start'; // start → typing → flash → back → done
  const fast = REDUCED_MOTION;
  const clear = () => { clearTimeout(timer); timer = null; };
  const later = (fn, ms) => { clear(); timer = setTimeout(fn, fast ? Math.min(ms, 150) : ms); };

  const finish = () => {
    if (phase === 'done') return;
    phase = 'done';
    clear();
    Sound.heart('cold', 0);
    storageSet(INTRO_KEY, 1);
    box.remove();
    onDone();
  };
  const flashback = () => {
    phase = 'back';
    box.classList.add('dark');
    box.querySelector('.co-flashback').hidden = false;
    later(finish, COLD_OPEN.flashbackMs);
  };
  const flash = () => {
    phase = 'flash';
    box.classList.add('flash');
    later(flashback, COLD_OPEN.flashMs);
  };
  const typeNext = () => {
    phase = 'typing';
    const text = tr(COLD_OPEN.lines[line]);
    chars += 1;
    lineEls[line].textContent = text.slice(0, chars);
    if (chars < text.length) { later(typeNext, COLD_OPEN.charMs); return; }
    line += 1;
    chars = 0;
    if (line < COLD_OPEN.lines.length) later(typeNext, COLD_OPEN.lineGapMs);
    else later(flash, COLD_OPEN.lineGapMs + 300);
  };
  // 탭: 지금 줄을 바로 완성 → 다음 줄
  const skipAhead = () => {
    if (phase === 'start') { typeNext(); return; }
    if (phase === 'typing') {
      if (line < COLD_OPEN.lines.length && chars > 0) {
        lineEls[line].textContent = COLD_OPEN.lines[line];
        line += 1;
        chars = 0;
        if (line < COLD_OPEN.lines.length) later(typeNext, 120);
        else later(flash, 350);
      } else if (line < COLD_OPEN.lines.length) {
        typeNext();
      } else {
        flash();
      }
      return;
    }
    if (phase === 'back') finish();
  };
  box.addEventListener('click', (e) => {
    if (e.target.closest('.co-skip')) { finish(); return; }
    skipAhead();
  });
  requestAnimationFrame(() => box.classList.add('on'));
  later(typeNext, COLD_OPEN.startMs);
}
