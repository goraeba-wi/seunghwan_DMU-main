// Z-DAY · 엔딩: 운명을 바꾼 순간 · 엔딩 판정 · 체육관 문 · 옥상 · 엔딩 연출 · 엔딩 도감
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 운명을 바꾼 순간 ---------- */

// tags: { flag, item, cat, scratch, discard, death, heli }
function addMoment(text, tags = {}) {
  state.moments.push({ day: state.day, seq: state.moments.length, text, tags });
}

function momentScore(m, endingId) {
  const t = m.tags;
  const keys = ENDING_KEYS[endingId] || [];
  if (t.death) return 10;
  if (t.heli) return 9;
  if ((t.flag && keys.includes(t.flag)) || (t.cat && keys.includes('cat')) || (t.scratch && keys.includes('scratch'))) return 6;
  if (t.item) return 4;
  if (t.discard) return 3;
  return 2;
}

// 최대 3개, 시간순
function pickMoments(endingId, max = 3) {
  return state.moments
    .map((m) => ({ ...m, score: momentScore(m, endingId) }))
    .sort((a, b) => b.score - a.score || a.seq - b.seq)
    .slice(0, max)
    .sort((a, b) => a.seq - b.seq);
}

/* ---------- 당신의 20일: 회상 카드 후보 ----------
 *  text: 1인칭 한 문장 · w: 고르는 순서 (헬기 10 · 사망 직전 9 · 엔딩/관계에 영향 6 · 엄마 5 · 판정이 크게 갈림 5 · 그 밖 4)
 *  photo: 그때 화면의 장면 사진
 */
function addMemory(text, w = 4) {
  if (!state || !text) return;
  if (!state.memories) state.memories = [];
  state.memories.push({ day: state.day, photo: bgPhoto.key || state.lastPhoto || null, text, w, seq: state.memories.length });
}

// 이번 판 목적지와 관련된 낱말이면 회상 카드에서 조금 더 우선
const DEST_RECALL_WORDS = {
  destGym: ['헬기', '체육관'],
  destRiver: ['배', '한강', '부산', '선착장'],
  destCheckpoint: ['검문소', '캠프'],
  destStay: ['15층', '이웃', '지킨다'],
};
function destRecallBoost(text) {
  const dest = ['destGym', 'destRiver', 'destCheckpoint', 'destStay'].find((f) => state.flags.includes(f));
  const words = DEST_RECALL_WORDS[dest] || [];
  return words.some((w) => text.includes(w)) ? 1 : 0;
}
// 이번 판에서 만나지 않은 인물(민재 · 하린이)의 선택은 빼고 고름
function recallMet(text) {
  if (text.includes('민재') && !partyStatus('minjae')) return false;
  if (text.includes('하린') && !partyStatus('harin')) return false;
  return true;
}

// 최대 5개: 이번 판 목적지·만난 인물을 우선해 무게 순으로 고른 뒤 시간순
function pickMemories(max = 5) {
  return (state.memories || []).filter((m) => recallMet(m.text)).slice()
    .sort((a, b) => (b.w + destRecallBoost(b.text)) - (a.w + destRecallBoost(a.text)) || b.seq - a.seq)
    .slice(0, max)
    .sort((a, b) => a.seq - b.seq);
}

/* ---------- 엔딩 ---------- */

// ⑨ 헬기 선택 → 엔딩 (all: 다 같이 · leave: 남겨진 자리 · yield: 진엔딩 또는 옥상의 밤 · timeout: 옥상의 밤)
function endingFor(rule) {
  if (rule === 'all') return 'allAboard';
  if (rule === 'leave') return 'seatLeft';
  // 진엔딩: 자리를 양보 + 하린이를 도왔고 + 민재의 신뢰 4 이상 + 🧠 50 이상
  if (rule === 'yield') return state.flags.includes('helpedKid') && relOf('minjae') >= 4 && state.bars.mind >= 50 ? 'nextHeli' : 'roofNight';
  return 'roofNight';
}

function setEnding(rule, label) {
  state.heliChoice = rule;
  state.ending = endingFor(rule);
  addMoment(rule === 'timeout' ? '헬기 앞에서 망설였다' : label, { heli: true });
  addMemory({
    all: '모두와 함께 헬기에 올랐다.',
    leave: '한 자리가 모자랐다.',
    yield: '내 자리를 양보하고 옥상에 남았다.',
    timeout: '헬기 앞에서 망설이다 놓쳤다.',
  }[rule], rule === 'leave' ? 6 : 10);
}

function endingId() {
  if (state.died) return DEATH_ALIAS[state.deathCause] || state.deathCause;
  return state.ending || 'roofNight';
}

function endingText(id) {
  let text = ENDINGS[id].text.replace('{when}', SCRATCH_WHEN[state.scratchFrom] || SCRATCH_WHEN.door);
  if (id === 'roofNight') text += ` ${roofNightReason()}`;
  // 남겨진 자리: 동물을 남겼으면 "손을 흔드는 얼굴" 대신
  if (id === 'seatLeft' && (state.seatLeft === 'cat' || state.seatLeft === 'kongi')) text = '옥상 끝까지 따라 달려온 작은 몸이 점점 작아졌다.';
  if (id === 'camp' && !PARTY_ORDER.some(partyWith)) {
    text = text.replace('같이 온 사람들은 다른 줄에 섰다.', '혼자 선 줄은 생각보다 길었다.');
  }
  if (id === 'petLeft') {
    if (state.flags.includes('petGiven')) text = '휴게소에 남긴 그 아이는 지금 어디서 누구와 있을까.';
    else if (state.flags.includes('petHideFail')) text = '방호복이 가방을 열었을 때, 나는 아무 말도 하지 못했다.';
  }
  return text;
}

// 옥상의 밤: 왜 헬기를 놓치고 남았는지 한 줄
function roofNightReason() {
  if (state.heliChoice === 'yield') {
    const who = state.flags.includes('withMinjae') ? '민재' : state.flags.includes('withHarin') ? '하린이' : '아이';
    return `${who}에게 자리를 내주고 남았다.`;
  }
  return '망설이는 사이 헬기는 떠났다.';
}

// 굶주림 사망: 마지막 날의 상황을 한 줄 반영
function starvationLine() {
  if (state.day >= 15) return '20일을 거의 다 채웠다. 음식이 하루만 더 있었다면.';
  if (state.day >= 8) return state.flags.includes('destStay') ? '지키기로 한 집의 부엌 바닥에서 멈췄다. 마지막으로 먹은 게 언제였는지 기억나지 않는다.' : '중간 어디쯤에서 멈췄다. 마지막으로 먹은 게 언제였는지 기억나지 않는다.';
  return '얼마 버티지 못했다. 짐을 더 챙겼어야 했다.';
}

function deathFinalText(cause) {
  if (state.deathText) return state.deathText; // 장소 · 장면마다 다른 마지막 문장
  const base = DEATH_CAUSES[cause].finalText;
  return cause === 'starvation' ? `${base} ${starvationLine()}` : base;
}

/* ---------- 닫히는 체육관 문 ---------- */

function renderGymDoor() {
  state.day = RESCUE_DAY;
  state.time = GYM_DOOR.time;
  setHud(3);
  setMood(GYM_DOOR.mood, GYM_DOOR.moodFx);
  const noon = state.flags.includes('noonClue') ? GYM_DOOR.noon : null;
  showScene(`
    <h2 class="q-text">${noon ? `<span class="q-line">${noon.text}</span>` : ''}<span class="q-line">${GYM_DOOR.text}</span></h2>
    <div id="gymBox"></div>
  `, '', { photo: GYM_DOOR.image, cap: 0.36 });
  setScenePhoto(GYM_DOOR.image);
  const box = document.getElementById('gymBox');
  const done = (ok, text) => {
    if (!box.isConnected) return;
    box.insertAdjacentHTML('beforeend', `
      <p class="gym-result" role="status">${esc(text)}</p>
      <div class="actions"><button class="btn" id="gymNext">${TEXT.next}</button></div>`);
    const b = document.getElementById('gymNext');
    b.addEventListener('click', next);
    revealButton(b);
  };
  const thief = thiefHelps(); // 상황 꾸러미: 봐준 청년이 문을 붙잡고 있음
  const outcome = (ok) => {
    if (thief) state.thiefLine = false;
    if (ok) {
      done(true, thief ? `${GYM_DOOR.success} ${THIEF_LINE}` : GYM_DOOR.success);
      return;
    }
    applyEffects(GYM_DOOR.fail.effects);
    addStatus(GYM_DOOR.fail.addStatus);
    renderHudInv();
    done(false, GYM_DOOR.fail.text);
  };
  if (state.flags.includes('radioCall')) {
    done(true, GYM_DOOR.radioText);
    return;
  }
  // 달리기 미니게임 (⚙️ 시간 제한 끄기면 💪 체력 판정)
  runMinigame(box, {
    type: 'run', stat: 'stamina',
    bat: state.items.includes('bat'),
    goalLabel: '체육관 문까지',
    bg: 'gym',
    intro: '체육관 문까지 달려라',
    goal: noon ? RUN_GAME.goal * noon.goalScale : undefined,
    harder: thief ? THIEF_EASE : 1,
    fallback: noon ? { ...GYM_DOOR.check, target: noon.target } : GYM_DOOR.check,
  }).then(outcome);
}

/* ---------- 옥상으로 ---------- */

function renderRoof() {
  state.day = RESCUE_DAY;
  state.time = ROOF.time;
  setHud(3);
  setMood(ROOF.mood);
  showScene(`
    <h2 class="q-text">${ROOF.text}</h2>
    <div class="actions"><button class="btn" id="roofNext">${TEXT.next}</button></div>
  `, '', { photo: ROOF.image, cap: 0.42 });
  setScenePhoto(ROOF.image);
  const b = document.getElementById('roofNext');
  b.addEventListener('click', next);
  revealButton(b);
}

/* ---------- 엔딩 연출: 전환 → 일지 마지막 장 + 도장 → 그 후… → 결과 ---------- */

const $endFx = document.getElementById('endFx');

function playEndFx(result) {
  const ms = REDUCED_MOTION ? 300 : result === 'dead' ? 2600 : 1900;
  $endFx.className = `end-${result}`;
  $endFx.innerHTML = result === 'dead'
    ? '<svg class="ecg" viewBox="0 0 420 90" aria-hidden="true"><path class="beat" d="M0 45 H90 L105 20 L120 70 L135 10 L150 80 L165 45 H230 L240 32 L250 58 L260 45"/><path class="flat" d="M260 45 H420"/></svg>'
    : '';
  void $endFx.offsetWidth;
  $endFx.classList.add('on');
  return new Promise((resolve) => {
    let over = false;
    const end = () => { if (over) return; over = true; document.removeEventListener('pointerdown', end, true); resolve(); setTimeout(() => { $endFx.classList.remove('on'); }, 200); };
    setTimeout(end, ms);
    document.addEventListener('pointerdown', end, true); // 탭하면 바로
  });
}

// 사망 문구는 문장 중간에서 끊김
function cutSentence(text) {
  text = tr(text); // 번역한 뒤에 끊음 (끊긴 한국어 조각은 사전에 없음)
  const at = text.indexOf(' ', Math.floor(text.length * 0.55));
  return at === -1 ? text.slice(0, Math.ceil(text.length * 0.6)) : text.slice(0, at);
}

// 엔딩 · 도감 · 업적 · 최고 기록을 엔딩(사망 포함)에 닿는 순간 저장 (한 번만). 결과 화면은 이 결과를 다시 씀
function commitEnding() {
  if (!state || state.endRecord) return state && state.endRecord;
  const id = state.endingId || endingId();
  if (!ENDINGS[id]) return null;
  state.endingId = id;
  const days = state.died ? Math.max(0, state.day) : (state.endDay || RESCUE_DAY);
  const { dex, isNew } = recordEnding(id, days);
  markSeenEnding(); // 엔딩을 한 번 본 기기 → 다음 판은 [짐 싸기부터] (js/quickstart.js)
  checkEndAchievements(id, dex);
  state.endRecord = { isNew, found: foundCount(dex) };
  return state.endRecord;
}

function renderEnding() {
  commitEnding();
  const id = endingId();
  const e = ENDINGS[id];
  state.endingId = id;
  gaEvent('ending', {
    ending_id: id,
    survival_days: state.died ? state.day : (state.endDay || RESCUE_DAY),
    destination: state.flags.find((f) => f && f.startsWith('dest')) || null,
  });
  clearSave(); // 엔딩(사망 포함)에 도달하면 이어하기 저장 삭제 (도감 · 최고 기록 · 설정 · 프롤로그 선택은 유지)
  stopChoiceTimer();
  hideHud();
  setMood(null);
  setScenePhoto(null);
  show('<p class="sr-only" role="status">이야기가 끝났다.</p>', 'ending-blank');
  const text = state.died && DEATH_CAUSES[state.deathCause] ? (state.deathText || DEATH_CAUSES[state.deathCause].finalText) : endingText(id); // 묶인 사인도 그 사인의 문장
  state.pendingLog.splice(0); // 지난 날의 기록은 다시 쓰지 않음
  const logs = [];
  const dead = e.result === 'dead';
  // 생존 계열 엔딩: 마지막 문구 앞에 관계 한 줄씩 (민재 · 하린이)
  const rel = dead ? [] : [...relationJournalLines(), ...momLines(id)];
  const lines = dead && id !== 'quarantine'
    ? [cutSentence(text)]
    : [text, ...rel, id === 'quarantine' ? FINAL_JOURNAL.quarantineLine : FINAL_JOURNAL.survivedLine];
  const kinds = dead && id !== 'quarantine' ? ['cut'] : ['', ...rel.map(() => ''), 'pen'];
  // 검문소 · 배는 20일보다 일찍 끝남 (state.endDay)
  const day = state.died ? state.day : (state.endDay || RESCUE_DAY);
  // 마지막 장 사진: 끝난 곳 (배를 놓치고 체육관 헬기를 탔으면 헬기)
  //  (결과 이미지 카드 js/resultcard.js 의 photo 와 같은 기준. 옥상의 밤은 헬기를 못 탔으니 체육관)
  const endImage = id === 'boatGone' ? 'heli' : id === 'roofNight' ? 'gym' : ({ river: 'pier', checkpoint: 'checkpoint', stay: 'robbed' }[e.dest] || 'heli');
  state.journal.push({
    date: fullDate(day),
    weather: state.died ? '' : '맑음',
    dday: `D+${day}`,
    lines: [...logs, ...lines],
    kinds: [...logs.map(() => 'log'), ...kinds],
    image: dead ? null : endImage,
    stamp: { text: FINAL_JOURNAL.stamps[e.result], tone: e.result },
  });
  playEndFx(e.result).then(() => openJournal(true));
}

function renderEpilogue() {
  const e = ENDINGS[state.endingId];
  const dead = e.result === 'dead';
  const lines = dead ? momLines(state.endingId) : epilogueLines();
  if (!lines.length) {
    next();
    return;
  }
  document.body.classList.add('epilogue-on');
  const step = REDUCED_MOTION ? 0.2 : dead ? 2 : 1.2;
  show(`
    <div class="epilogue${dead ? ' epi-dead' : ''}">
      ${dead ? '' : '<p class="epi-title">그 후…</p>'}
      ${lines.map((l, i) => `<p class="epi-line" style="animation-delay:${(0.5 + i * step).toFixed(1)}s">${esc(l)}</p>`).join('')}
      <div class="actions" style="animation-delay:${(0.5 + lines.length * step).toFixed(1)}s">
        <button class="btn" id="epiNext">${TEXT.next}</button>
      </div>
    </div>
  `, 'epilogue-screen');
  document.getElementById('epiNext').addEventListener('click', () => {
    document.body.classList.remove('epilogue-on');
    next();
  });
}

/* ---------- 엔딩 도감 (localStorage) ---------- */

function loadDex() {
  try {
    const d = JSON.parse(window.localStorage.getItem(DEX_KEY) || 'null');
    if (d && typeof d === 'object') {
      const found = {};
      Object.entries(d.found && typeof d.found === 'object' ? d.found : {}).forEach(([k, v]) => { // 예전 엔딩 → 새 엔딩
        const id = OLD_ENDINGS[k] || k;
        if (ENDINGS[id] && !found[id]) found[id] = v;
      });
      return { found, best: Number(d.best) || 0 };
    }
  } catch (e) { /* 저장소를 못 쓰면 이번 판만 */ }
  return { found: {}, best: 0 };
}

function saveDex(dex) {
  try {
    window.localStorage.setItem(DEX_KEY, JSON.stringify(dex));
  } catch (e) { /* 저장 실패는 무시 */ }
}

// 이번 엔딩을 도감에 기록 (한 판에 한 번). { dex, isNew }
function recordEnding(id, days) {
  if (state.dexResult) return state.dexResult;
  const dex = loadDex();
  const isNew = !dex.found[id];
  if (isNew) dex.found[id] = new Date().toISOString().slice(0, 10);
  dex.best = Math.max(dex.best, days);
  saveDex(dex);
  state.dexResult = { dex, isNew };
  return state.dexResult;
}

// 목적지 엔딩 12칸 중 찾은 칸 수 (사망 기록은 세지 않음)
function foundCount(dex) {
  return ENDING_ORDER.filter((slot) => slotFound(dex, slot)).length;
}
function deathCount(dex) {
  return DEATH_ORDER.filter((id) => dex.found[id]).length;
}

// 엔딩 도감: 목적지별 3칸 × 4 + 사망 기록 6칸 (못 찾은 칸은 ??? · 관련 인물/장소 · 희귀도 · 결과 색). mine: 이번 판 엔딩
function dexGridHtml(dex, mine) {
  const mineSlot = mine ? endingSlot(mine) : null;
  const cell = (eid, got, variants = []) => {
    const x = ENDINGS[eid];
    const vNames = variants.filter((v) => dex.found[v]).map((v) => ENDINGS[v].name);
    return `<div class="dex-cell r-${x.result}${got ? '' : ' unknown'}${eid === mineSlot ? ' mine' : ''}">
      <i aria-hidden="true">${got ? x.emoji : '❔'}</i><b>${got ? esc(dex.found[eid] ? x.name : vNames[0] || x.name) : '???'}</b>${got && vNames.length && dex.found[eid] ? `<span class="dex-var">${esc(vNames.join(' · '))}</span>` : ''}${got ? '' : `<span class="dex-tease">${esc(ENDING_TEASE[eid] || '')}</span>`}<small aria-label="희귀도 ${x.stars}">${starText(x.stars)}</small></div>`;
  };
  const groups = DEX_GROUPS.map((g) => `<p class="dex-sec">${g.label}</p>${g.ids.map((eid) => cell(eid, slotFound(dex, eid), Object.keys(ENDING_VARIANT).filter((v) => ENDING_VARIANT[v] === eid))).join('')}`).join('');
  const deaths = `<p class="dex-sec">💀 사망 기록 ${deathCount(dex)}/${DEATH_ORDER.length}</p>${DEATH_ORDER.map((eid) => cell(eid, !!dex.found[eid])).join('')}`;
  return groups + deaths;
}

function starText(n) {
  return '⭐'.repeat(n);
}

/* ---------- ⑨ 헬기 작별 장면 ---------- */
// 사진 day20-heli · 프로펠러 소리는 멀어지고 따뜻한 배경음이 커짐 · 한 줄씩 천천히 · 마지막에 버튼 하나
function renderFarewell() {
  const key = state.died ? null : farewellKey();
  if (!key) { next(); return; }
  const f = farewellOf(key); // 민재의 신뢰에 따라 줄 · 버튼이 달라짐
  const lines = storyLines(f.lines);
  state.time = HELI.time;
  setHud(3);
  setMood('warm', { heli: true }); // 아직 프로펠러
  setTimeout(() => { if (document.querySelector('#app .farewell')) setMood('warm'); }, 900); // 1초 교차 페이드로 멀어짐
  const step = REDUCED_MOTION ? 0.3 : 1.6;
  showScene(`
    <div class="farewell">
      ${lines.map((l, i) => `<p class="fw-line" style="animation-delay:${(0.6 + i * step).toFixed(1)}s">${esc(l)}</p>`).join('')}
      <div class="actions fw-actions" style="animation-delay:${(0.6 + lines.length * step).toFixed(1)}s">
        <button class="btn" id="fwNext">${esc(f.button)}</button>
      </div>
    </div>
  `, 'farewell-screen', { photo: 'heli', cap: 0.5 });
  setScenePhoto('heli');
  const b = document.getElementById('fwNext');
  b.addEventListener('click', next, { once: true });
}
