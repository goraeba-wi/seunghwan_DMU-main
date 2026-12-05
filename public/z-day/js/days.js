// Z-DAY · 하루의 흐름: 🌅 아침 → ☀️ 낮 → 🌙 밤 → 📓 일지 한 줄 (데이터는 data/days.js)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 끼니 ---------- */

function meals() {
  return Math.floor((state.bars.supply / MEAL) * 2) / 2;
}
function mealText(n) {
  return `${Number.isInteger(n) ? n : n.toFixed(1)}끼`;
}
// 오늘 먹을 입: 나 1 + 사람 동료 1씩 (편의점 무리에 합류했으면 무리가 챙김) + 고양이 · 콩이 0.5씩
function eaters() {
  const group = state.flags.includes('joinedGroup');
  const humans = group ? 0 : ['minjae', 'harin'].filter(partyWith).length;
  const animals = ['cat', 'kongi'].filter(partyWith).length;
  return 1 + humans + animals * MEALS.animal;
}
function daysLeft() {
  return Math.floor(meals() / eaters());
}
function eatMeals(n) {
  if (n > 0) changeBar('supply', -Math.round(n * MEAL));
}
function dayPeriod(step) {
  if (step && step.deck) return PERIOD_OF[step.deck] || 'home';
  const f = state.flags;
  if (f.includes('destStay')) return 'stay';
  if (!['destGym', 'destRiver', 'destCheckpoint'].some((x) => f.includes(x))) return 'home';
  return state.lastDeck === 'shelter' ? 'shelter' : 'road';
}
const MORNING_LOG = {
  all: '아침은 다 같이 먹었다.', skip: '아침에 내 몫은 남겨 두었다.', half: '아침은 반 그릇씩 나눠 먹었다.', none: '아침은 다 같이 굶었다.',
  eat: '아침을 챙겨 먹었다.', scrap: '남은 부스러기를 나눠 먹었다.', save: '아침은 거르고 끼니를 아꼈다.', starve: '먹을 것이 없어 굶었다.',
};

// 아침 버튼의 짧은 이름 (가로로 2~3개)
const MORNING_SHORT = {
  all: '다 같이 먹는다', skip: '나는 굶는다', half: '반씩', scrap: '나눠 먹는다', none: '다 같이 굶는다',
  eat: '먹는다', save: '아껴 둔다', starve: '굶는다',
};

// 아침에 고를 수 있는 것 (남은 끼니 · 인원에 따라)
function morningOptions() {
  const m = meals();
  const e = eaters();
  const half = Math.ceil(e) / 2;
  const opts = [];
  if (m < 0.5) return [{ id: 'starve', text: '먹을 것이 없다', hint: `오늘은 굶는다 · 건강 ${MEALS.starveHealth} · 정신력 ${MEALS.starveMind}` }];
  if (e > 1) {
    if (m >= e) opts.push({ id: 'all', text: '다 같이 먹는다', hint: `${bowlText(e)} · 모두 든든하다` });
    if (m >= e - 1) opts.push({ id: 'skip', text: '나는 굶는다', hint: `${bowlText(e - 1)} · 내 건강 ${MEALS.skipHealth}, ${['minjae', 'harin'].some(partyWith) ? '동료가 고마워한다' : '동물들 몫은 남긴다'}` });
    if (m >= half) opts.push({ id: 'half', text: '다 같이 반씩 먹는다', hint: `${bowlText(half)} · 모두 정신력 ${MEALS.halfMind}` });
    if (m < half) opts.push({ id: 'scrap', text: '남은 것을 다 같이 나눠 먹는다', hint: `${bowlText(m)} · 모두 조금씩, 건강 -3 · 정신력 -3` });
    opts.push({ id: 'none', text: '오늘은 다 같이 굶는다', hint: `밥그릇을 아끼고 · 내 건강 ${MEALS.skipHealth} · 정신력 ${MEALS.halfMind}` });
  } else {
    if (m >= 1) opts.push({ id: 'eat', text: '먹는다', hint: `밥그릇 1개 · 건강 +${MEALS.fedHealth}` });
    else opts.push({ id: 'scrap', text: '남은 반 그릇을 먹는다', hint: '조금이라도 먹는다 · 건강 -3' });
    opts.push({ id: 'save', text: '아껴 둔다 (굶는다)', hint: `밥그릇을 아끼는 대신 건강 ${MEALS.skipHealth}` });
  }
  if (!opts.length) opts.push({ id: 'starve', text: '먹을 것이 없다', hint: `오늘은 굶는다 · 건강 ${MEALS.starveHealth} · 정신력 ${MEALS.starveMind}` });
  return opts;
}
// 아침 결과 적용 → { kind, fed }
function applyMorning(id) {
  const e = eaters();
  let fed = true;
  if (id === 'all') { eatMeals(e); changeBar('health', MEALS.fedHealth); }
  else if (id === 'skip') { eatMeals(e - 1); changeBar('health', MEALS.skipHealth); addRel({ minjae: partyWith('minjae') ? 1 : 0, harin: partyWith('harin') ? 1 : 0 }); fed = false; }
  else if (id === 'half') { eatMeals(Math.ceil(e) / 2); changeBar('mind', MEALS.halfMind); }
  else if (id === 'none') { changeBar('health', MEALS.skipHealth); changeBar('mind', MEALS.halfMind); fed = false; }
  else if (id === 'eat') { eatMeals(1); changeBar('health', MEALS.fedHealth); }
  else if (id === 'scrap') { eatMeals(meals()); changeBar('health', -3); if (eaters() > 1) changeBar('mind', MEALS.halfMind); }
  else if (id === 'save') { changeBar('health', MEALS.skipHealth); fed = false; }
  else {
    // 굶어 쓰러지기 전에는 꼭 한 번 경고: 이번 굶주림으로 쓰러질 몸이면 건강 5 에서 멈추고 경고 (다시 30 위로 회복하면 경고도 다시)
    if (state.bars.health + MEALS.starveHealth <= 0 && !state.brinkWarned) { state.bars.health = 5; state.brinkWarned = true; state.brinkNote = true; }
    else changeBar('health', MEALS.starveHealth);
    changeBar('mind', MEALS.starveMind); state.supplyHitZero = true; fed = false;
  }
  if (state.bars.health > 30) state.brinkWarned = false;
  state.hungerStreak = fed ? 0 : (state.hungerStreak || 0) + 1;
  state.mornDay = state.day;
  return { kind: id, fed };
}
// 이야기 장면이 있는 날: 자동으로 먹음 (넉넉하면 다 같이, 아니면 나만, 없으면 굶음)
function autoEat() {
  const m = meals();
  const e = eaters();
  if (m >= e) return applyMorning(e > 1 ? 'all' : 'eat');
  if (m >= 1) { eatMeals(1); changeBar('health', MEALS.fedHealth); if (e > 1) changeBar('mind', -2); state.hungerStreak = 0; state.mornDay = state.day; return { kind: 'eat', fed: true }; }
  return applyMorning('starve');
}
function morningSay(kind) {
  const k = { eat: 'all', save: 'none', starve: 'none' }[kind] || kind;
  const who = ['harin', 'minjae', 'kongi', 'cat'].filter(partyWith);
  if (!who.length) return '';
  const id = who[Math.floor(rand() * who.length)];
  const pool = MORNING_SAY[id][k] || MORNING_SAY[id].all;
  const line = pool[Math.floor(rand() * pool.length)];
  return ANIMAL[id] ? stripEmoji(line) : `<b>${PARTY[id].name}</b> "${line}"`;
}
// 사흘 연속 굶으면 한 번: 함께 있는 동료가 나섬
function hungerScene() {
  if (state.hungerSceneDone || (state.hungerStreak || 0) < MEALS.hungerDays) return null;
  const id = ['harin', 'minjae', 'kongi', 'cat'].find(partyWith) || 'alone';
  const h = HUNGER_SCENES[id];
  state.hungerSceneDone = true;
  state.hungerStreak = 0;
  applyEffects(h.effects);
  addMemory(h.log, 8);
  return h;
}

/* ---------- 하루의 시작: 빈 날 채우기 · 탐색 단계를 하루로 ---------- */

// renderStep 에서: 처리했으면 true
function dayFlow(step) {
  if (state.died || !state.unpacked || ['result', 'ending', 'epilogue'].includes(step.kind)) return false;
  const target = stepDay(step);
  if (target == null || target > RESCUE_DAY) return false;
  document.body.classList.add('in-game'); // 게임 중: 하단 사이트 메뉴 숨김
  syncParty();
  // 이야기 장면 사이의 빈 날은 화면 없이 건너뜀 → 다음 화면 맨 위에 한 줄 ("사흘 뒤 · 밥그릇 5개 → 2개")
  if (state.day >= 0 && state.day < target - 1) skipDays(target - 1);
  if (step.kind === 'card') {
    if (target < state.day || (target === state.day && state.dayDone === state.day)) { next(); return true; }
    renderDay(step);
    return true;
  }
  return false;
}

function startDay() {
  state.dayLog = { morning: '', day: '', night: '' };
  state.dayLogStart = state.pendingLog.length;
}

// 빈 날 건너뛰기: 하루씩 자동으로 먹고, 굶어도 이 사이에는 쓰러지지 않음 (건강 MEALS.skipFloor 아래로는 안 내려감)
function skipDays(to) {
  const n = to - state.day;
  if (n <= 0) return;
  const m0 = meals();
  const h0 = state.bars.health;
  const extra = [];
  let hungry = 0;
  const ride = state.carRide && n > 0; // 상황 꾸러미: 차로 하루를 벌었으면 그 하루는 먹지 않고 지나감
  if (ride) { state.carRide = false; extra.push('차로 달린 덕에 하루를 벌었다.'); }
  for (let i = 0; i < n; i += 1) {
    const hb = state.bars.health;
    passDay({ autoEat: false });
    if (!(ride && i === 0) && !skipEat()) hungry += 1;
    const h = hungerScene();
    if (h) extra.push(h.log);
    const floor = Math.min(hb, MEALS.skipFloor);
    if (state.bars.health < floor) state.bars.health = floor;
    state.history[state.day] = snapshotBars();
  }
  const pool = QUICK_DAY_LINES[dayPeriod()] || QUICK_DAY_LINES.home;
  cardLog(`${pool[state.day % pool.length]}.${hungry ? ` ${hungry === n ? '내내' : `${hungry}일은`} 배를 곯았다.` : ''}${extra.length ? ` ${extra.join(' ')}` : ''}`);
  state.skipNote = { n, m0, m1: meals(), dh: state.bars.health - h0, hungry, extra };
}
// 빈 날의 끼니: 조용한 날은 다 같이 반씩 아껴 먹음 (근처를 뒤져 조금씩 보탬). 그것도 없으면 굶음 (조금 덜 아픔)
function skipEat() {
  const m = meals();
  const need = Math.ceil(eaters()) / 2 * MEALS.skipRation;
  if (m >= need) { eatMeals(need); state.hungerStreak = 0; return true; }
  if (m >= 0.5) { eatMeals(m); changeBar('mind', -2); state.hungerStreak = 0; return true; }
  if (m > 0) eatMeals(m);
  changeBar('health', MEALS.skipStarve);
  changeBar('mind', -3);
  state.supplyHitZero = true;
  state.hungerStreak = (state.hungerStreak || 0) + 1;
  return false;
}
const DAY_AFTER = ['', '하루 뒤', '이틀 뒤', '사흘 뒤', '나흘 뒤', '닷새 뒤', '엿새 뒤', '이레 뒤', '여드레 뒤', '아흐레 뒤'];
// show() 가 부름: 건너뛴 날 · 아침 결과를 새 화면 맨 위에 한 줄로
function topNoteHtml() {
  const out = [];
  const k = state.skipNote;
  if (k) {
    const food = k.m0 === k.m1 ? bowlText(k.m1) : `밥그릇 ${bowlCount(k.m0)} → ${bowlCount(k.m1)}`;
    const hurt = k.hungry ? ` · 굶은 날 ${k.hungry}일` : '';
    out.push(`<p class="top-note">${ico('clock')}<b>${DAY_AFTER[k.n] || `${k.n}일 뒤`}</b> ${food}${hurt}${k.extra.length ? `<br>${esc(k.extra.join(' '))}` : ''}</p>`);
    state.skipNote = null;
  }
  if (state.brinkNote) {
    out.push(meals() < 1
      ? `<p class="top-note brink">${ico('warn')}<b>굶주림이 한계에 왔다.</b> 다음에 또 굶으면 쓰러진다. 무엇이든 먹을 것을 구해야 한다.</p>`
      : `<p class="top-note brink">${ico('warn')}<b>몸이 한계에 왔다.</b> 이대로면 다음에는 쓰러진다. 쉬어서 몸을 추슬러야 한다.</p>`);
    state.brinkNote = false;
  }
  if (state.mornNote) { out.push(`<p class="top-note">${ico('bowl')}${state.mornNote}</p>`); state.mornNote = null; }
  return out.join('');
}

// 하루 (탐색 단계): 아침 → 낮 메뉴
function renderDay(step) {
  state.inDay = step;
  state.lastDeck = step.deck;
  if (state.day < step.day) { passDay({ autoEat: false }); startDay(); }
  if (!state.dayLog) startDay();
  if (state.bars.health <= 0) { die(healthDeathCause()); renderDeath(); return; }
  if (step.deck === 'road' && state.flags.includes('savedCourier') && !state.courierSeen) { // 상황 꾸러미: 엘리베이터의 배달 기사
    state.courierSeen = true;
    changeBar('supply', MEAL);
    state.mornNote = `${state.mornNote ? `${state.mornNote}<br>` : ''}길가에서 오토바이 한 대가 멈췄다. 그 배달 기사였다. 손을 흔들고, 물 한 병을 던져 주고 갔다.`;
    cardLog('엘리베이터에서 꺼내 준 배달 기사를 길에서 다시 만났다.');
  }
  if (state.mornDay !== state.day) {
    showOnce('morning', '밥그릇 하나가 하루치. 동료가 늘면 그만큼 더 먹는다.'); // 첫 아침 식사
    // 누구를 먹일지 고를 사람 동료가 있고, 먹을 것도 있을 때만 아침 화면. 아니면 자동으로 먹고 낮 화면 맨 위에 한 줄
    if (['minjae', 'harin'].some(partyWith) && !state.flags.includes('joinedGroup') && meals() >= 0.5) { renderMorning(step, false); return; }
    autoMorning();
    if (state.bars.health <= 0) { die(healthDeathCause()); renderDeath(); return; }
  }
  renderDayMenu(step);
}
// 자동 아침: 혼자 · 동물만 · 무리와 함께 · 먹을 것이 없을 때
function autoMorning() {
  const r = autoEat();
  state.dayLog.morning = MORNING_LOG[r.kind];
  const h = hungerScene();
  const left = `남은 ${bowlText(meals())}`;
  state.mornNote = r.fed ? `아침을 먹었다 · ${left}` : `<b class="warn">먹을 것이 없어 굶었다</b> · 건강 ${MEALS.starveHealth}`;
  if (h) { state.mornNote += `<br>${esc(h.text)}`; state.dayLog.morning += ` ${h.log}`; }
  renderHudInv();
}

/* ---------- 🌅 아침 ---------- */

function renderMorning(step, quick, pair = false) {
  state.time = '아침';
  state.situation = null;
  setHud(3);
  const period = dayPeriod(step);
  setMood(period === 'road' ? 'unease' : 'lonely');
  showOnce('morning', '밥그릇 하나가 하루치. 동료가 늘면 그만큼 더 먹는다.');
  // 아침: 화면 맨 위 작은 한 줄 + 버튼 2~3개 가로 (큰 그림 · 긴 문장 없이). 동료 반응은 고른 뒤 결과에 한 줄
  const opts = morningOptions().slice(0, 3);
  const e = eaters();
  const need = e > 1 ? ` · ${pair ? '하루에' : '오늘'} ${bowlCount(e)} 필요` : '';
  showScene(`
    <div class="morning-line" role="heading" aria-level="2">
      <span class="ml-when">${ico('sunrise')}아침</span>
      <span>${tr(`${bowlText(meals())} 남음`)}${tr(need)}${pair ? tr(' · 이틀 모두') : ''}</span>
    </div>
    <div class="choices morning-acts" id="choices">
      ${opts.map((o, i) => `
        <button class="choice" data-i="${i}"${i === 0 ? ' data-pref="1"' : ''} aria-label="${esc(`${MORNING_SHORT[o.id] || o.text} · ${o.hint}`)}">
          <span class="ma-text">${esc(MORNING_SHORT[o.id] || stripEmoji(o.text))}</span>
          <span class="ma-cost">${esc(tr(o.hint).split(' · ')[0])}</span>
        </button>`).join('')}
    </div>
  `, 'daycard morning-screen', {});
  clearScenePhoto();
  $app.querySelectorAll('#choices .choice').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    state.locked = true;
    b.classList.add('picked');
    $app.querySelectorAll('#choices .choice').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
    const r = applyMorning(opts[Number(b.dataset.i)].id);
    state.dayLog.morning = MORNING_LOG[r.kind];
    renderHudInv();
    const lines = [];
    const say = morningSay(r.kind);
    if (say) lines.push(`<p class="party-say${say.startsWith('<b>') ? '' : ' animal'}">${say}</p>`);
    const h = hungerScene();
    if (h) { lines.push(`<p class="choice-result hunger">${esc(h.text)}</p>`); state.dayLog.morning += ` ${h.log}`; }
    if (state.bars.health <= 0) {
      die(healthDeathCause());
      setTimeout(renderDeath, 900);
      return;
    }
    let extra = '';
    const quickDay = () => { // 빠른 날 하나: 한 줄 + 밤 + 일지
      const pool2 = QUICK_DAY_LINES[dayPeriod(step)] || QUICK_DAY_LINES.home;
      const dayLine = pool2[(state.day + 1) % pool2.length];
      const night = quietNight();
      const journal = `${state.dayLog.morning} ${dayLine}. ${night}`;
      finishDayLog(journal);
      return { dayLine, night, journal };
    };
    if (quick && pair) { // 둘째 날: 같은 방식으로 먹음 (모자라면 가능한 첫 번째)
      const d1 = quickDay();
      const day1 = dateLabel(state.day);
      passDay({ autoEat: false });
      startDay();
      const opts2 = morningOptions();
      const id = opts[Number(b.dataset.i)].id;
      const r2 = applyMorning(opts2.some((o) => o.id === id) ? id : opts2[0].id);
      state.dayLog.morning = MORNING_LOG[r2.kind];
      const h2 = hungerScene();
      if (h2) { lines.push(`<p class="choice-result hunger">${esc(h2.text)}</p>`); state.dayLog.morning += ` ${h2.log}`; }
      renderHudInv();
      if (state.bars.health <= 0) { die(healthDeathCause()); setTimeout(renderDeath, 900); return; }
      const d2 = quickDay();
      extra = `<p class="day-line"><b>${day1}</b> ${d1.dayLine}. ${d1.night}</p><p class="day-line"><b>${dateLabel(state.day)}</b> ${d2.dayLine}. ${d2.night}</p><p class="day-journal">${ico('journal')}${esc(d1.journal)}<br>${esc(d2.journal)}</p>`;
    } else if (quick) {
      const d1 = quickDay();
      extra = `<p class="day-line">${ico('sun')}${d1.dayLine}.</p><p class="day-line">${ico('moon')}${d1.night}</p><p class="day-journal">${ico('journal')}${esc(d1.journal)}</p>`;
    }
    $app.querySelector('#choices').insertAdjacentHTML('afterend', `${lines.join('')}${extra}
      <div class="actions"><button class="btn" id="${quick ? 'dayNext' : 'mornNext'}">${quick ? '다음 날' : '오늘 할 일'}</button></div>`);
    const nb = document.getElementById(quick ? 'dayNext' : 'mornNext');
    nb.addEventListener('click', () => {
      state.locked = false;
      if (quick) { state.inDay = null; state.dayDone = state.day; renderStep(); } else renderDayMenu(step);
    }, { once: true });
    revealButton(nb);
    autoSave(state.steps[state.index]);
  }));
}

function quietNight() {
  const pools = [QUIET_NIGHT.base];
  ['harin', 'minjae', 'cat', 'kongi'].filter(partyWith).forEach((id) => pools.push(QUIET_NIGHT[id]));
  const pool = pools[Math.floor(rand() * pools.length)];
  return pool[Math.floor(rand() * pool.length)];
}

/* ---------- ☀️ 낮: 오늘 할 일 ---------- */

function talkOptions() {
  return Object.entries(TALK_PEOPLE).filter(([, p]) => p.when())
    .map(([id, p]) => ({ id, p, t: TALKS[id][(state.talkIdx || {})[id] || 0] }))
    .filter((x) => x.t);
}

function renderDayMenu(step) {
  state.inDay = step;
  state.time = '낮';
  state.locked = false;
  const sit = pickSituation(step); // 상황 꾸러미: 이틀에 한 번 정도 "낮 할 일" 자리에 (data/situations.js)
  if (sit) { renderCard(step, sit); return; }
  setHud(3);
  const d = deckInfo(step.deck);
  setMood(d.mood);
  showOnce('daymenu', '낮에는 한 가지를 한다. 탐색 · 보강 · 이야기 · 쉬기.');
  const talks = talkOptions();
  const n = needState();
  const items = [
    { id: 'explore', key: ico('search'), text: '탐색한다', hint: '위험한 곳일수록 많이 얻는다', star: n.food },
    { id: 'fortify', key: ico('hammer'), text: '보강한다', hint: '오늘 밤 습격에 대비한다' },
    ...talks.map((x) => ({ id: `talk:${x.id}`, key: ico('chat'), text: `${x.p.name}${topicAnd(x.p.name)} 이야기한다`, hint: `${x.t.hint} · 사이가 가까워진다`, star: n.mind })),
    { id: 'rest', key: ico('sleep'), text: '쉰다', hint: isWounded() ? '상처가 아문다' : '건강과 정신력 회복', star: n.heal },
  ];
  // 먹을 것이 모자라면 언제나: 위험을 무릅쓰고 먹을 것 찾기 (탐색 장소가 바닥나도 할 수 있는 일)
  const short = meals() < eaters() * 2;
  if (short) items.splice(1, 0, { id: 'forage', key: ico('warn'), text: '위험을 무릅쓰고 먹을 것을 찾는다', hint: isWounded() ? FORAGE.hintWounded : FORAGE.hint, star: n.food, risky: true });
  // 굶주림 경고: 오늘도 굶으면 쓰러질 몸
  const brink = meals() < 1 && state.bars.health <= -MEALS.starveHealth * 2; // 굶주림 경고 (상처 경고는 맨 위 한 줄)
  if (brink) items.forEach((x) => { x.star = x.id === 'forage'; });
  let starred = false;
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${ico('sun')}낮</span></p>
      ${brink ? `<p class="brink-warn">${ico('warn')}<b>굶주림이 한계에 왔다.</b> 오늘도 먹을 것을 못 구하면 다음에는 쓰러진다.</p>` : ''}
      <h2 class="q-text"><span class="q-line">오늘은 무엇을 할까?</span></h2>
    </div>
    <div class="choices" id="choices">
      ${items.map((it, i) => {
        const star = it.star && !starred ? (starred = true) : false;
        return `
        <button class="choice day-act${it.risky ? ' risky' : ''}" data-act="${it.id}"${i === 0 ? ' data-pref="1"' : ''}>
          <span class="choice-key" aria-hidden="true">${it.key}</span>
          <span class="choice-body"><span>${it.text}</span><span class="choice-why">${star ? NEED_TAG : ''}${esc(it.hint)}</span></span>
        </button>`;
      }).join('')}
    </div>
  `, 'daycard', { photo: d.image, cap: 0.3 });
  setScenePhoto(d.image, d.imageFocus);
  $app.querySelectorAll('.day-act').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    const a = b.dataset.act;
    if (a === 'explore') renderExplore(step);
    else if (a === 'fortify') renderFortify(step);
    else if (a === 'rest') { state.locked = true; doRest(step, 1); }
    else if (a === 'forage') { state.locked = true; doForage(step, b); }
    else renderTalk(step, a.slice(5));
  }));
}

/* ---------- 위험한 먹을 것 찾기 ---------- */

function doForage(step, btn) {
  btn.classList.add('picked');
  $app.querySelectorAll('#choices .choice').forEach((x) => { x.disabled = true; if (x !== btn) x.classList.add('dim'); });
  const chance = FORAGE.chance + (partyWith('minjae') ? FORAGE.minjaeBonus : 0) + (partyWith('kongi') ? FORAGE.kongiBonus : 0);
  const ok = rand() < chance;
  const pool = FORAGE.places[dayPeriod(step)] || FORAGE.places.home;
  const place = pool[state.day % pool.length];
  let text;
  if (ok) {
    const n = rand() < 0.5 ? 1 : 2;
    changeBar('supply', MEAL * n);
    changeBar('mind', 3);
    text = `${place.ok} 밥그릇 ${n}개만큼 챙겨 돌아왔다.`;
    state.dayLog.day = `${place.name}에서 먹을 것을 구했고`;
  } else {
    const dead = dangerFail({ cause: place.cause, text: place.dead });
    text = dead ? place.dead : `${place.fail} ${stripEmoji(WOUND.text)}`;
    state.dayLog.day = `${place.name}에서 크게 다쳤고`;
  }
  renderHudInv();
  if (state.died) {
    showChoiceResult(esc(text));
    const box = document.getElementById('choices');
    box.parentNode.insertAdjacentHTML('beforeend', '<div class="actions"><button class="btn" id="cardNext">다음</button></div>');
    const b = document.getElementById('cardNext');
    b.addEventListener('click', () => renderDeath(), { once: true });
    revealButton(b);
    return;
  }
  nightButton(step, text);
}

/* ---------- 🔨 보강 ---------- */

function renderFortify(step) {
  state.locked = false;
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${ico('hammer')}보강</span></p>
      <h2 class="q-text"><span class="q-line">해가 지기 전에 무엇을 해 둘까?</span></h2>
    </div>
    <div class="choices" id="choices">
      ${FORTIFY.map((f, i) => `
        <button class="choice" data-i="${i}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body"><span>${f.text}</span><span class="choice-why">${esc(f.hint)}</span></span>
        </button>`).join('')}
      <button class="choice ex-back-choice" data-i="back"><span class="choice-key" aria-hidden="true">←</span><span class="choice-body"><span>다른 일 하기</span></span></button>
    </div>
  `, 'daycard', {});
  $app.querySelectorAll('#choices .choice').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    if (b.dataset.i === 'back') { renderDayMenu(step); return; }
    state.locked = true;
    const f = FORTIFY[Number(b.dataset.i)];
    b.classList.add('picked');
    $app.querySelectorAll('#choices .choice').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
    applyEffects(f.effects);
    if (f.id !== 'water') state.fort = { id: f.id, day: state.day };
    state.dayLog.day = f.log;
    renderHudInv();
    nightButton(step, f.result);
  }));
}
// 오늘 보강했는지 (밤 사건 · 습격에 씀)
function fortToday(id) {
  return !!state.fort && state.fort.day === state.day && (!id || state.fort.id === id);
}

/* ---------- 💬 이야기 ---------- */

function renderTalk(step, id) {
  state.locked = false;
  const p = TALK_PEOPLE[id];
  const idx = (state.talkIdx || {})[id] || 0;
  const t = TALKS[id][idx];
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${ico('chat')}${p.name}</span></p>
      <h2 class="q-text">${t.lines.map((l) => `<span class="q-line">${l}</span>`).join('')}</h2>
    </div>
    <div class="choices" id="choices">
      ${t.choices.map((c, i) => `
        <button class="choice" data-i="${i}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body"><span>${c.text}</span></span>
        </button>`).join('')}
    </div>
  `, 'daycard', {});
  $app.querySelectorAll('#choices .choice').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    state.locked = true;
    const c = t.choices[Number(b.dataset.i)];
    b.classList.add('picked');
    $app.querySelectorAll('#choices .choice').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
    state.talkIdx = { ...(state.talkIdx || {}), [id]: idx + 1 };
    addTo(state.flags, t.flag);
    if (REL[id]) addRel({ [id]: 1 });
    changeBar('mind', 5);
    addMemory(t.echo, 5);
    state.dayLog.day = `${p.name}${topicAnd(p.name)} 오래 이야기했고`;
    renderHudInv();
    nightButton(step, c.result);
  }));
}
function topicAnd(word) {
  const ch = word.charCodeAt(word.length - 1);
  return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 !== 0 ? '과' : '와';
}

// 낮 일의 결과 + [밤으로] 또는 조용한 밤 한 줄 + [다음 날]
function nightButton(step, text) {
  showChoiceResult(esc(text));
  const box = document.getElementById('choices');
  box.parentNode.insertAdjacentHTML('beforeend', nightActionsHtml(step).html);
  const b = document.getElementById('cardNext');
  b.addEventListener('click', () => afterExplore(step), { once: true });
  revealButton(b);
}

/* ---------- 🌙 밤 끝 · 📓 일지 한 줄 ---------- */

function finishDayLog(line) {
  if (state.dayLogStart != null) state.pendingLog.length = Math.min(state.pendingLog.length, state.dayLogStart);
  cardLog(line);
  state.dayLog = null;
  state.dayLogStart = null;
}

// 하루 끝: 일지 한 줄만 남기고 바로 다음 단계 (밤 화면은 따로 없음. 조용한 밤 문장은 낮 결과 화면에 이미 나옴)
function dayEnd(step, card) {
  const quiet = card ? '' : (state.quietLine || quietNight());
  state.quietLine = null;
  const night = card ? (card.raid ? '밤에는 문이 덜컹거렸다.' : '밤에는 잠을 설쳤다.') : quiet;
  const log = state.dayLog || { morning: '', day: '' };
  const journal = [log.morning, log.day ? `${log.day} ${night}` : night].filter(Boolean).join(' ');
  finishDayLog(journal);
  state.inDay = null;
  state.dayDone = state.day;
  autoSave(step);
  next();
}

/* ---------- 🌙 쉬어 가는 카드 (하루가 끝날 때마다) ----------
 *  "11월 9일 · 7일차 생존" + 오늘 있었던 일 한 줄 + [다음 날로] / [여기까지 하기]
 *  [여기까지 하기]: 저장 → "이어서 하기는 언제든" → 타이틀. 이어하기는 다음 날 아침부터 (state.restDay 로 카드를 다시 띄우지 않음)
 *  이야기 흐름이 끊기면 안 되는 곳(습격 · 위기 · 추격 · 엔딩 직전 · 마지막 날)에는 띄우지 않음
 */
const REST_NO_KINDS = ['raid', 'ending', 'epilogue', 'result', 'gymdoor', 'roof', 'farewell', 'lastRun', 'riverBoard', 'checkpoint', 'stayEnd', 'petFarewell'];

function restCardDue(step) {
  if (!state || state.died || state.day < 0 || state.restDay === state.day) return false;
  if (REST_NO_KINDS.includes(step.kind) || /^crisis|^cpQueue|^heli|^seatPick/.test(step.key || '')) return false;
  const target = stepDay(step);
  if (target == null || target <= state.day || target >= RESCUE_DAY) return false; // 마지막 날(구조) 전에는 쉬지 않음
  // 도착 전날 밤의 위기 · 검문 전날 밤 바로 다음 아침은 이어서 (밤과 아침이 한 장면)
  let i = state.index - 1;
  while (i > 0 && stepSkipped(state.steps[i])) i -= 1;
  const prev = state.steps[i];
  if (prev && /^crisis|^cpQueue/.test(prev.key || '')) return false;
  return true;
}

// 오늘 있었던 일 한 줄: 오늘 남은 기억 → 오늘 일지 줄 → 막대로 짐작한 한 줄
function restLine() {
  const mem = (state.memories || []).filter((m) => m.day === state.day).pop();
  if (mem) return mem.text;
  const pre = `${dateLabel(state.day)}. `;
  const log = state.pendingLog.filter((l) => l.startsWith(pre)).pop()
    || state.journal.map((j) => j.lines[j.lines.length - 1]).filter(Boolean).pop();
  if (log) return jrPlain(log.startsWith(pre) ? log.slice(pre.length) : log);
  return '별일 없이 하루가 갔다.';
}

function renderRestCard(step) {
  state.time = '밤'; // HUD 표시만 (state.situation 은 건드리지 않음: 사망 확률 계산에 쓰임)
  setHud(3);
  setMood('lonely');
  const left = Math.max(0, RESCUE_DAY - state.day);
  showScene(`
    <div class="rest-card" id="restCard">
      <p class="rest-date">${dateLabel(state.day)} · ${state.day + 1}일차 생존</p>
      <p class="rest-line">${esc(restLine())}</p>
      ${state.countdownOn ? `<p class="rest-left">${ico('clock')}구조까지 ${left}일</p>` : ''}
      <div class="actions rest-actions">
        <button class="btn" id="restNext">다음 날로</button>
        <button type="button" class="start-new" id="restStop">여기까지 하기</button>
      </div>
      <div class="rest-saved" id="restSaved" hidden>
        <p><b>저장했습니다.</b> 이어서 하기는 언제든.</p>
        <button class="btn btn-ghost" id="restHome">타이틀로</button>
      </div>
    </div>
  `, 'rest-screen', {});
  clearScenePhoto();
  const nb = document.getElementById('restNext');
  revealButton(nb);
  nb.addEventListener('click', () => {
    state.restDay = state.day;
    renderStep();
  }, { once: true });
  document.getElementById('restStop').addEventListener('click', () => {
    state.restDay = state.day; // 이어하기: 이 카드를 건너뛰고 다음 날 아침부터
    autoSave(step);
    gaEvent('rest_stop', { day: state.day });
    $app.querySelector('.rest-actions').hidden = true;
    const saved = document.getElementById('restSaved');
    saved.hidden = false;
    const home = document.getElementById('restHome');
    home.focus({ preventScroll: true });
    home.addEventListener('click', () => {
      state = null;
      renderStart();
    }, { once: true });
  }, { once: true });
}

/* ---------- 결말 일지 · 에필로그에 대화가 돌아옴 ---------- */

function talkEchoLines() {
  return Object.keys(TALKS).map((id) => {
    const n = (state.talkIdx || {})[id] || 0;
    return n ? TALKS[id][n - 1].echo : null;
  }).filter(Boolean);
}
(function wrapEndingLines() {
  const rel = relationJournalLines;
  // 회수 줄(작은 선택 ECHO_LINES · 대화 · "살아 있어" 문자)은 한 결말에 모두 합쳐 CALLBACK_MAX 줄까지
  //  "살아 있어" 문자는 에필로그(그 후…)에서 회수되므로 한 자리를 차지. 대화 한 줄을 먼저, 남는 자리에 최근 작은 선택
  relationJournalLines = function relationJournalLinesWithTalks() {
    let base = rel();
    if (state.flags.includes('destStay')) base = base.filter((l) => l !== ECHO_LINES.openedValve); // 남아서 지킨다: 물탱크는 습격에서 돌아옴
    if (base.some((l) => /민재의 기침/.test(l))) base = base.filter((l) => l !== ECHO_LINES.strangerDoctor); // "의심" 줄은 민재 기침 줄과 겹치면 하나만
    const echoSet = new Set(Object.values(ECHO_LINES));
    const cap = Math.max(0, CALLBACK_MAX - (state.flags.includes('sentAlive') ? 1 : 0));
    const talk = talkEchoLines().slice(-1);
    const small = base.filter((l) => echoSet.has(l)).slice(-Math.max(0, cap - talk.length));
    const keep = [...talk, ...small].slice(0, cap);
    return [...base.filter((l) => !echoSet.has(l) || keep.includes(l)), ...talk.filter((l) => keep.includes(l))];
  };
  const ep = companionEpilogue;
  companionEpilogue = function companionEpilogueWithTalks(id) {
    const out = ep(id);
    const m = (state.talkIdx || {}).minjae || 0;
    const h = (state.talkIdx || {}).harin || 0;
    if (m >= 5 && partyStatus('minjae') && partyStatus('minjae') !== 'gone') out.push('민재는 서연이의 운동회에 갔다. 맨 앞줄에서, 꼴찌로 들어오는 딸에게 제일 크게 손뼉을 쳤다고 했다.');
    if (h >= 5 && partyStatus('harin') && partyStatus('harin') !== 'gone') out.push('하린이 엄마의 떡볶이는 정말 하나도 맵지 않았다. 새끼손가락 약속을 지켰다.');
    if ((state.talkIdx || {}).kang >= 3) out.push('강 사장은 대구에서 손주를 처음 안았다. 편의점 이야기는 하지 않았다고 했다.');
    return out;
  };
})();

/* ---------- 상황 꾸러미 (data/situations.js) ---------- */

// 이 날의 시기: 아파트(D+5 까지) · 길 위 · 거처(체육관 무리 · 남아서 지킨다)
function situationPeriod(step) {
  const deck = step && step.deck;
  if (deck === 'home') return state.day <= 5 ? 'home' : null;
  if (deck === 'road') return 'road';
  if (deck === 'shelter' || deck === 'stay') return 'shelter';
  return null;
}
// 오늘 낮에 나올 상황 (없으면 null). 한 판에 같은 상황은 한 번 · 할 일 있는 날이 이어지면 하루는 쉼 · 먹을 것이 모자란 날은 나오지 않음
function pickSituation(step) {
  if (state.sitDay === state.day) return state.sitToday || null;
  state.sitDay = state.day;
  state.sitToday = null;
  const period = situationPeriod(step);
  if (!period || typeof SITUATIONS === 'undefined') return null;
  if (meals() < eaters()) return null; // 오늘 먹을 것도 모자란 날: 탐색 · 먹을 것 찾기를 남김
  if (state.sitLast != null && state.day - state.sitLast <= 1 && period !== 'home') return null; // 이틀에 한 번 정도
  const used = state.sitUsed || [];
  const pool = SITUATIONS.filter((x) => x.period === period && !used.includes(x.id) && meets(x.when) && (x.maxDay == null || state.day <= x.maxDay));
  if (!pool.length || rand() > SIT_CHANCE[period]) return null;
  const pickd = resolve(pool[Math.floor(rand() * pool.length)]);
  state.sitUsed = [...used, pickd.id];
  state.sitLast = state.day;
  state.sitToday = pickd;
  if (state.dayLog) state.dayLog.day = pickd.log || '';
  return pickd;
}
