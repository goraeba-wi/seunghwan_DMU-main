// Z-DAY · 짐 싸기부터 (엔딩을 한 번이라도 본 사람)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//
//  [생존 시작] → 엔딩을 본 적 있으면 [짐 싸기부터](강조) / [처음부터] 두 갈래. 없으면 지금처럼 바로 시작
//  짐 싸기부터: 한 화면짜리 "그날 무엇을 했나" (회의 · 가방 · 엄마의 문자, 한 번씩 탭) → 긴급속보 다음의 짐 싸기
//  도입부에서 정해지는 값은 고른 답 + 처음부터 했을 때 가장 흔한 값으로 채움 (판정 · 확률은 그대로)
'use strict';

const SEEN_ENDING_KEY = 'zday-seen-ending'; // 어떤 엔딩이든 한 번 봤음 { at: 'YYYY-MM-DD' }

// 엔딩에 닿는 순간 기록 (commitEnding 이 부름). 예전 판으로 도감만 있는 사람도 본 것으로
function markSeenEnding() {
  if (!storageGet(SEEN_ENDING_KEY)) storageSet(SEEN_ENDING_KEY, { at: new Date().toISOString().slice(0, 10) });
}
function hasSeenEnding() {
  return !!storageGet(SEEN_ENDING_KEY) || foundCount(loadDex()) > 0;
}

// 빠른 선택 문항: 이야기에 남는 것만 (P1 회의 → 민재 SOS · 관계, P4 가방 → 보조배터리, 엄마 → repliedMom)
const QUICK_PROLOGUE = [
  { key: 'P1', q: () => STEP1_QUESTIONS[0].text[0], choices: () => STEP1_QUESTIONS[0].choices },
  { key: 'P4', q: () => STEP1_QUESTIONS[3].text[STEP1_QUESTIONS[3].text.length - 1], choices: () => STEP1_QUESTIONS[3].choices },
  { key: 'mom', q: () => MOM_SCENE.text[0], choices: () => MOM_SCENE.choices },
];
// 나머지: 처음부터 했을 때 가장 흔한 값 (P2 길 잃음 → 길을 묻는다, P3 계단 → 쉬면서 천천히) · 미니게임은 성공
const QUICK_DEFAULT_PICKS = { P2: 1, P3: 1 };

// 갈래 단추 (시작 화면 · 이어폰 화면이 같이 씀)
function introForkHtml() {
  return `
    <div class="intro-fork" id="introFork">
      <button type="button" class="btn btn-pulse brush-btn" id="forkSkip"><span class="brush-label">짐 싸기부터</span></button>
      <button type="button" class="start-new" id="forkFull">처음부터</button>
      <p class="intro-fork-note">엔딩을 본 적이 있어 도입부를 건너뛸 수 있다.</p>
    </div>`;
}
function bindIntroFork(onFull) {
  document.getElementById('forkSkip').addEventListener('click', () => {
    gaEvent('intro_skip', { skip: 1 });
    Sound.unlock();
    Depth.unlock();
    renderQuickPrologue();
  }, { once: true });
  document.getElementById('forkFull').addEventListener('click', () => {
    gaEvent('intro_skip', { skip: 0 });
    onFull();
  }, { once: true });
  document.getElementById('forkSkip').focus({ preventScroll: true });
}

// "그날 무엇을 했나": 세 문항 모두 고르면 [짐 싸기 시작]
function renderQuickPrologue() {
  clearSave();
  state = null;
  hideHud();
  setMood(null);
  setScenePhoto(null);
  document.body.classList.add('in-game');
  const ans = {};
  show(`
    <div class="quick-pro">
      <p class="quick-date">${dateLabel(-1)}</p>
      <h2 class="quick-title">그날 무엇을 했나</h2>
      ${QUICK_PROLOGUE.map((q, n) => `
        <fieldset class="quick-q" data-key="${q.key}">
          <legend>${esc(q.q())}</legend>
          <div class="quick-opts">${q.choices().map((c, i) => `<button type="button" class="quick-opt" data-i="${i}" aria-pressed="false">${esc(c.text)}</button>`).join('')}</div>
        </fieldset>`).join('')}
      <div class="actions"><button type="button" class="btn" id="quickGo" disabled>짐 싸기 시작</button></div>
    </div>`, 'quick-screen');
  const go = document.getElementById('quickGo');
  $app.querySelectorAll('.quick-q').forEach((fs) => {
    fs.querySelectorAll('.quick-opt').forEach((b) => b.addEventListener('click', () => {
      fs.querySelectorAll('.quick-opt').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      ans[fs.dataset.key] = Number(b.dataset.i);
      go.disabled = QUICK_PROLOGUE.some((q) => ans[q.key] == null);
      if (!go.disabled) revealButton(go);
    }));
  });
  go.addEventListener('click', () => startFromPacking(ans), { once: true });
}

// 도입부(콜드 오픈 · 계단 · 일지 1~4 · 회의실 · 골목 · 엄마의 문자 · 가방 · 긴급속보)를 지나온 것처럼 상태를 채우고 짐 싸기로
function startFromPacking(ans) {
  clearSave();
  state = newState();
  const picks = [0, 1, 2, 3].map((n) => {
    const key = `P${n + 1}`;
    return { key, i: key in ans ? ans[key] : QUICK_DEFAULT_PICKS[key] };
  });
  state.journal = [];
  state.day = -1;
  state.steps.forEach((step, idx) => {
    if (step.kind === 'journal' && step.data.prologue) { // 프롤로그 일지: 고른 값 기준으로 보이는 줄
      const j = step.data;
      const shown = j.lines.filter((l) => typeof l === 'string' || meets(l.when));
      state.journal.push({
        date: j.date, weather: j.weather, dday: j.dday,
        lines: shown.map((l) => (typeof l === 'string' ? l : l.text)),
        kinds: shown.map((l) => (typeof l === 'string' ? '' : 'pen')),
        image: upcomingImage(idx + 1),
      });
    }
    if (step.kind !== 'question' || step.stage !== 1) return;
    const i = step.key === 'mom' ? ans.mom : (picks.find((p) => p.key === step.key) || {}).i;
    const raw = step.data.choices[i];
    if (!raw) return;
    const c = resolve(raw);
    applyEffects(c.effects);
    addTo(state.flags, c.setsFlag);
    addRel(c.rel);
    if (c.recall) addMemory(c.recall, c.recallW || (c.rel ? 6 : 4));
    state.answered += 1;
    // 장면 미니게임은 성공한 것으로 (P1 USB 다시 꽂기 · P3 계단 숨죽이기)
    const mg = step.data.minigame;
    if (mg && mg.success) { applyEffects(mg.success.effects); addTo(state.flags, mg.success.setsFlag); }
  });
  addTo(state.flags, 'met1402'); // 계단 숨죽이기는 성공 · 실패 모두 1402호 아저씨를 만남
  state.prologuePicks = picks;
  state.skippedIntro = true;
  // 긴급속보가 정하는 값 (날짜 · 시간 · 구조 카운트다운)
  state.day = NEWS.day;
  state.time = NEWS.time;
  state.countdownOn = true;
  state.journalUnread = true;
  state.index = state.steps.findIndex((s) => s.key === 'packing');
  gaEvent('game_start', { mode: 'skip_to_packing', start_day: state.day });
  renderStep();
}
