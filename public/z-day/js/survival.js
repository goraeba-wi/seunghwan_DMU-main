// Z-DAY · 생존 루프: 막대 · 짐 풀기 · 하루 카드 · 강행군 · ❤️ 0 사망 · 랜덤 이벤트
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 생존 막대 ---------- */

// 막대 변화. opts.delay(Promise): 획득 연출이 막대에 닿을 때 깜빡이게 (값은 바로 바뀜)
function changeBar(key, delta, opts = {}) {
  if (!delta) return;
  const before = state.bars[key];
  const after = key === 'supply' ? Math.max(0, Math.min(SUPPLY_MAX, before + delta)) : clamp(before + delta);
  state.bars[key] = after;
  if (key === 'supply' && after === 0 && state.unpacked) state.supplyHitZero = true;
  if (key === 'mind' && after === 0 && before > 0) state.panicPending = true;
  if (after === before) return;
  const flash = after > before ? 'up' : 'down';
  if (opts.delay) opts.delay.then(() => renderBars({ [key]: flash }));
  else renderBars({ [key]: flash });
}

function setBar(key, value) {
  changeBar(key, value - state.bars[key]);
}

function snapshotBars() {
  return { health: state.bars.health, supply: state.bars.supply, mind: state.bars.mind };
}

// 하루가 지날 때: 🥫이 이미 0이면 ❤️ -12, 아니면 🥫 -5 · 🧠 -4 (무리와 함께면 -3 · -2)
// opts.autoEat: false 면 아침 화면에서 직접 고름 (js/days.js). 이야기 장면이 있는 날은 자동으로 먹음
function passDay(opts = {}) {
  state.day += 1;
  const hp0 = state.bars.health;
  if (state.unpacked) {
    if (opts.autoEat !== false) autoEat();
    // 정신력: 매일 고정 감소 대신 혼자일 때만 조금 (굶주림 · 위험 · 이야기 · 쉬기가 따로 움직임)
    if (!PARTY_ORDER.some(partyWith) && !state.flags.includes('joinedGroup')) changeBar('mind', MEALS.aloneMind);
    // 이틀 더 버틴 날: 물 없이 버틴 대가
    if (state.flags.includes('lateStart') && DECISION.lateStay.days.includes(state.day)) {
      Object.entries(DECISION.lateStay.effects).forEach(([k, v]) => changeBar(k, v));
    }
    partyDay(); // 동료: 식량 추가 감소 · 하린이 🧠 · 고양이 외출 (js/explore.js)
    // 중상: 하루마다 덧나고, 며칠 지나면 아묾
    if (state.status.includes('wounded') && state.flags.includes('strangerDoctor') && !state.doctorUsed) { // 상황 꾸러미: 그 의사가 중상을 한 번 치료
      state.doctorUsed = true;
      removeFrom(state.status, 'wounded');
      cardLog('그 의사가 상처를 꿰매 주었다.');
      if (typeof toast === 'function') toast('그 의사가 상처를 봐 주었다. 중상이 나았다.');
    }
    if (state.status.includes('wounded')) {
      changeBar('health', WOUND.bleed);
      if (state.day - (state.woundDay || 0) >= WOUND.days) removeFrom(state.status, 'wounded');
    }
    // 굶주림 · 덧난 상처로 저절로 쓰러지기 전에는 꼭 한 번 경고 (건강 5 에서 멈춤. 다시 30 위로 회복하면 경고도 다시)
    if (hp0 > 0 && state.bars.health <= 0 && !state.brinkWarned) { state.bars.health = 5; state.brinkWarned = true; state.brinkNote = true; }
    if (state.bars.health > 30) state.brinkWarned = false;
  }
  state.history[state.day] = snapshotBars();
}

// 이 단계의 날짜까지 하루씩 넘김 ("이틀/사흘이 흘렀다"도 하루씩). 중간에 ❤️ 0 이면 그날에서 멈춤
function advanceTo(day) {
  if (day == null) return;
  if (day <= state.day) return;
  if (state.day < 0) state.day = Math.min(day, 0); // 프롤로그 → Z-DAY 는 막대 변화 없음
  while (state.day < day && state.bars.health > 0) passDay();
}

// ❤️ 0 → 사망. 🥫이 0인 상태였으면 굶주림, 아니면 탈진
function healthDeathCause() {
  return meals() < 1 ? 'starvation' : 'exhaustion';
}

/* ---------- 짐 풀기 (15층 계단 직후) ---------- */

// 계단에서 라면 절반을 두고 왔으면 라면 박스는 🥫 +10
function foodValue(id) {
  return id === 'ramen' && state.flags.includes('ramenHalf') ? 10 : FOOD_SUPPLY[id];
}

// 가방 속 음식이 🥫 막대로 날아가 바뀜. 이후 음식은 가방에 안 들어감
function renderUnpack() {
  state.day = UNPACK.day;
  state.time = UNPACK.time;
  setHud(3);
  setMood(UNPACK.mood);
  const foods = state.items.filter((id) => FOOD_SUPPLY[id]);
  const rows = [
    ...foods.map((id) => ({ emoji: ITEMS[id].emoji, name: id === 'ramen' && state.flags.includes('ramenHalf') ? `${ITEMS[id].name} (절반)` : ITEMS[id].name, v: foodValue(id) })),
    { emoji: '🏠', name: UNPACK.homeLabel, v: HOME_SUPPLY },
  ];
  showScene(`
    <h2 class="q-text">${UNPACK.title}</h2>
    <div class="unpack-list">
      ${rows.map((r, i) => `<p class="unpack-row" style="animation-delay:${0.2 + i * 0.15}s"><span aria-hidden="true">${ico('bowl')}</span> ${esc(r.name)} <b>→ ${bowlText(r.v / MEAL)}</b></p>`).join('')}
    </div>
    <p class="unpack-note">${foods.length ? UNPACK.note : UNPACK.noteEmpty}</p>
    <div class="actions">
      <button class="btn" id="unpackNext" disabled>${TEXT.next}</button>
    </div>
  `, '', { photo: UNPACK.image, cap: 0.42 });
  setScenePhoto(UNPACK.image, UNPACK.imageFocus);

  state.unpacked = true;
  const $btn = document.getElementById('unpackNext');
  $btn.disabled = false; // 연출을 기다리지 않고 바로 넘길 수 있음
  $btn.addEventListener('click', next);
  (async () => {
    await wait(REDUCED_MOTION ? 0 : 500);
    // 음식 아이템 → 🥫 (한 개씩), 마지막으로 집에 있던 것
    let last = Promise.resolve();
    foods.forEach((id) => { last = itemToSupply(id, foodValue(id)); });
    last = gainSupply('🏠', UNPACK.homeLabel, HOME_SUPPLY);
    await last;
    state.history[0] = snapshotBars();
    $btn.disabled = false;
    revealButton($btn);
    $btn.focus({ preventScroll: true });
  })();
}

/* ---------- 하루 카드 ---------- */

// 한 게임에서 같은 카드는 한 번만. 희귀 카드는 한 장 뽑을 때 약 10%
function drawCard(deck) {
  const decks = deck === 'shelter'
    ? [state.flags.includes('joinedGroup') ? 'group' : 'solo', 'common']
    : [deck];
  let pool = CARDS.filter((c) => decks.includes(c.deck) && !state.usedCards.includes(c.id) && meets(c.when));
  // 길 카드는 ⑤ 에서 고른 경로에 맞는 것만 (선로 · 큰길 · 옥상)
  if (deck === 'road') pool = pool.filter((c) => (c.routes || ['road']).includes(state.path || 'road'));
  if (state.unpacked && state.bars.supply <= SURVIVAL.foodFirstAt) {
    const food = pool.filter(cardGivesFood);
    if (food.length) pool = food; // 남은 음식 카드가 없으면 평소대로
  }
  const normal = pool.filter((c) => !c.rare);
  const rare = pool.filter((c) => c.rare);
  let list = normal;
  if (rare.length && (!normal.length || rand() < RARE_CHANCE)) list = rare;
  if (!list.length) return null;
  const card = list[Math.floor(rand() * list.length)];
  state.usedCards.push(card.id);
  return card;
}

// 🥫이 늘어나는 선택지(판정 성공 포함)나 음식 아이템을 주는 선택지가 있는 카드
function cardGivesFood(card) {
  const gives = (o) => !!o && (((o.effects || {}).supply || 0) > 0 || toList(o.addItem).some((id) => FOOD_SUPPLY[id]));
  return card.choices.some((c) => gives(c) || (c.roll && gives(c.roll.success)));
}

// 11월 3일이 D+0
function dateLabel(day) {
  return `11월 ${3 + day}일`;
}

function cardLog(text) {
  state.pendingLog.push(`${dateLabel(state.day)}. ${text}`);
}

// 결과 대신 그날을 돌아보는 한 줄 (장소 · 막대 변화)
function dayFeel(eff = {}) {
  if ((eff.health || 0) <= -10) return '몸 여기저기가 욱신거린다.';
  if ((eff.supply || 0) > 0) return '오늘은 조금 배를 채웠다.';
  if ((eff.mind || 0) < 0) return '마음이 무겁다.';
  if ((eff.mind || 0) > 0) return '조금 숨이 쉬어졌다.';
  if ((eff.health || 0) > 0) return '몸이 조금 나아졌다.';
  return '별일 없이 하루가 갔다.';
}
function sumEffects(...list) {
  const out = {};
  list.filter(Boolean).forEach((e) => Object.entries(e).forEach(([k, v]) => { out[k] = (out[k] || 0) + v; }));
  return out;
}
function journalDay(place, eff) {
  cardLog(`${place ? `${place}에 다녀왔다. ` : ''}${dayFeel(eff)}`);
}

// 판정 성공 확률: 50% + (능력치 - 목표) × 2%, 15% ~ 85%
function rollChance(roll) {
  const mods = chanceMods(roll).reduce((sum, m) => sum + m.d, 0);
  const p = ROLL.base + (val(roll.stat) - roll.target) * ROLL.perPoint + mods;
  return Math.max(ROLL.min, Math.min(ROLL.max, p));
}

// 판정 확률 보정: 몸 상태 · 물건 · 동료 → [{ d: 확률 변화, text: 이유 한 줄 }] (가능성 표시와 실제 판정이 같은 표를 씀)
//  중상 -15%p (구급상자가 있으면 상쇄, 실제 판정 때 하나 씀) · 그 밖에 하트 2개 이하 -10%p · 오늘 굶음 -5%p · 정신력 "공포" -10%p
//  손전등: 어둠 · 밤 판정 +10%p · 배트: 체력(싸움 · 도망) 판정 +10%p · 민재: 판단 판정 +10%p
function chanceMods(roll) {
  const out = [];
  const stat = statKey(roll.stat);
  const M = CHANCE_MODS;
  if (isWounded()) {
    if (state.items.includes('firstAid')) out.push({ d: 0, text: '구급상자로 상처를 감싸 버팀', aid: true });
    else out.push({ d: M.wounded, text: '다친 몸이라 낮아짐' });
  } else if (state.bars.health <= M.weakAt) out.push({ d: M.weak, text: '몸이 지쳐 낮아짐' });
  if (state.mornDay === state.day && (state.hungerStreak || 0) > 0) out.push({ d: M.hungry, text: '오늘 굶어서 낮아짐' });
  if (moodLevel(state.bars.mind) >= 3) out.push({ d: M.fear, text: '겁에 질려 낮아짐' });
  const dark = roll.dark || /밤|새벽/.test(state.time || '') || !!(state.situation && state.situation.mood === 'dread');
  if (dark && state.items.includes('flashlight')) out.push({ d: M.item, text: '손전등이 있어 높아짐' });
  if (stat === 'stamina' && state.items.includes('bat')) out.push({ d: M.item, text: '배트가 있어 높아짐' });
  if (stat === 'judgment' && partyWith('minjae')) out.push({ d: PARTY_FX.minjaeJudge, text: '민재가 도와 높아짐' });
  return out;
}

// 실제 판정 직전: 다친 몸 + 구급상자 → 하나 써서 보정을 상쇄
function useAidForRoll(roll) {
  if (!chanceMods(roll).some((m) => m.aid)) return;
  removeFrom(state.items, 'firstAid');
  if (typeof toast === 'function') toast('💊 구급상자로 상처를 감싸고 버텼다');
  if (typeof renderHudInv === 'function') renderHudInv();
  state.aidRollPending = true; // 이번 판정만 중상 보정 없이
}

// 습격 · 위험한 선택 앞의 경고 (동료 말 또는 묘사) · 습격 때 동물이 먼저 깨워 줌
function cardWarnHtml(card, choices) {
  const risky = card.raid || choices.some((c) => c.game || (c.roll && c.roll.fail && c.roll.fail.game));
  if (!risky) return '';
  const wake = card.raid && petWakes() ? `<p class="party-note">${partyWith('kongi') ? '콩이가 먼저 낑낑거려 깨워 줬다. 몇 초 먼저 일어났다.' : '고양이가 얼굴을 밟고 지나가 먼저 깼다. 몇 초 먼저 일어났다.'}</p>` : '';
  return wake + dangerWarnHtml(card.warn || '잘못되면 크게 다칠 수 있다.');
}

function renderCard(step, forced) { // forced: 밤 사건 카드 (js/explore.js)
  state.time = '';
  state.situation = null;
  setHud(3);
  const d = deckInfo(step.deck);
  setMood(d.mood);
  const drawn = forced || drawCard(step.deck);
  const card = drawn && resolve(drawn); // 카드 variants (조건에 따라 본문이 바뀜)
  if (!card) { // 뽑을 카드가 없으면 하루만 흘려보냄
    next();
    return;
  }
  const passed = forced ? '' : DAYS_PASSED[step.days];
  // 대합실 노인의 길을 받았으면 첫 길 카드 맨 앞에 한 줄
  let cardText = card.text;
  if (!forced && step.deck === 'road' && state.flags.includes('oldManMap') && !state.oldManLinked) {
    state.oldManLinked = true;
    cardText = ['노인이 그려 준 길을 따라 걸었다.', ...toList(card.text)];
  }
  const choices = card.choices.map(resolve);
  state.curCard = card;
  setNeedBest(choices);
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${forced ? (forced.period ? `${ico('sun')}낮` : `${ico('moon')}밤`) : stripEmoji(d.label)}</span>${passed ? `<b>${passed}${barDeltaText(state.dayDelta) ? ` · ${barDeltaText(state.dayDelta)}` : ''}</b>` : ''}</p>
      <h2 class="q-text">${storyLines(cardText).map((l) => `<span class="q-line">${l}</span>`).join('')}</h2>
    </div>
    ${cardWarnHtml(card, choices) || partySayHtml(sceneContext({ mood: d.mood }, choices))}
    <div class="choices" id="choices">
      ${choices.map((c, i) => {
        const short = foodShort(c);
        const locked = !meets(c.enabledIf) || short;
        return `
        <button class="choice${locked ? ' locked' : ''}${riskyChoice(c) ? ' risky' : ''}" data-i="${i}"${locked ? ' disabled' : ''}>
          <span class="choice-key" aria-hidden="true">${locked ? ico('lock') : String.fromCharCode(65 + i)}</span>
          <span class="choice-body">
            <span>${c.text}</span>
            ${locked && (c.disabledText || short) ? `<span class="choice-note">${short ? FOOD_SHORT_NOTE : stripEmoji(c.disabledText)}</span>` : ''}
            ${locked ? '' : choiceMetaHtml(c)}
          </span>
          ${riskyMark(c)}${choiceItemIcons(c)}
        </button>`;
      }).join('')}
    </div>
  `, 'daycard', { photo: card.image || d.image, cap: 0.42 });
  // 카드마다 장면에 맞는 사진 (card.image), 없으면 덱 사진
  document.body.classList.toggle('photo-dim', !!card.photoDim); // 상황 꾸러미: 어둡게 쓰는 사진
  if (card.image) setScenePhoto(card.image, card.imageFocus);
  else setScenePhoto(d.image, d.imageFocus);
  $app.querySelectorAll('.choice:not(.locked)').forEach((btn) => {
    btn.addEventListener('click', () => onCardChoose(choices[Number(btn.dataset.i)], btn));
  });
  if (state.panicPending) runPanic(choices, (c, btn) => onCardChoose(c, btn, true));
}

function onCardChoose(choice, btn, forced) {
  if (state.locked || (state.panicking && !forced)) return;
  state.locked = true;
  if (typeof choice.pick === 'function') choice = { ...choice, ...choice.pick() }; // 상황 꾸러미: 누른 순간 결과를 정함
  updateJournalBtn();
  btn.classList.add('picked');
  $app.querySelectorAll('.choice').forEach((b) => {
    b.disabled = true;
    if (b !== btn) b.classList.add('dim');
  });
  applyEffects(choice.effects);
  gainItems(choice.addItem);
  if (choice.removeItem) { removeFrom(state.items, choice.removeItem); renderHudInv(); }
  if (choice.carRide) state.carRide = true;
  addTo(state.flags, choice.setsFlag);
  addRel(choice.rel);
  if (choice.recall) addMemory(choice.recall, choice.rel ? 5 : 4);
  syncParty(); // 밤 사건으로 동료가 합류하면 HUD 바로
  renderParty();
  state.answered += 1;

  const finish = (outcome) => {
    const text = outcome.result || '';
    if (outcome.log) cardLog(outcome.log);
    else if (text) cardLog(`밤에 ${dayFeel(sumEffects(choice.effects, outcome !== choice && outcome.effects))}`);
    return text;
  };

  if (choice.game) { // 밤 습격: 고르자마자 미니게임 (고양이 · 콩이가 먼저 깨워 주면 조금 쉬움)
    applyEffects(choice.effects);
    const fort = fortToday('barricade') ? 0.75 : fortToday() ? 0.9 : state.curCard && state.curCard.raid ? 1.15 : 1; // 낮에 보강했으면 쉬움, 안 했으면 습격이 어려움
    const thief = state.curCard && state.curCard.raid && thiefHelps() ? THIEF_EASE : 1; // 상황 꾸러미: 봐준 청년이 문을 붙잡음 (한 번)
    playCardGame({ ...choice.game, harder: (choice.game.harder || 1) * (petWakes() ? 0.8 : 1) * fort * thief }, finish);
    return;
  }
  if (!choice.roll) {
    const text = finish(choice);
    showCardResult(text);
    return;
  }
  // 판정: "💪 체력 판정…" → 성공 / 실패 → 결과 글
  const roll = choice.roll;
  const ok = rollCheck(roll);
  let outcome = ok ? roll.success : roll.fail;
  if (typeof outcome.pick === 'function') outcome = { ...outcome, ...outcome.pick() };
  judgeBelowChoices(roll.stat, ok).then(() => {
    // 판정 실패로 위험을 만나면 미니게임으로 겪음 (⚙️ 시간 제한 끄기면 판정 결과 그대로)
    if (!ok && outcome.game && !settings.noTimer) {
      playCardGame(outcome.game, finish);
      return;
    }
    applyEffects(outcome.effects);
    gainItems(outcome.addItem);
    addTo(state.flags, outcome.setsFlag); // 상황 꾸러미: 결과의 플래그 · 관계 · 그날 밤 습격 · 차로 하루 벌기
    addRel(outcome.rel);
    if (outcome.raid) state.raidTonight = true;
    if (outcome.carRide) state.carRide = true;
    let text = finish(outcome);
    if (outcome.danger) text = dangerFail(outcome.danger) ? `${text} 💀 ${outcome.danger.text || deathFinalText(outcome.danger.cause)}` : `${text} ${WOUND.text}`; // 실패하면 중상, 이미 중상이면 사망
    renderHudInv();
    if (!document.getElementById('choices')) return;
    showCardResult(text, ok);
  });
}

// 미니게임 종류별 기본 사인 (game.danger 가 없을 때)
const GAME_DANGER = { run: 'chase', stealth: 'chase', balance: 'chase', mash: 'curiosity', hold: 'darkness', light: 'darkness', timing: 'curiosity' };
// 밤 습격에서 고양이 · 콩이가 먼저 깨워 줌
function petWakes() {
  return partyWith('cat') || partyWith('kongi');
}

// 하루 카드 미니게임: game = { type, stat, intro, image(장면 사진 키), fallback, success: { effects, result }, fail: { ... } }
function playCardGame(game, finish) {
  const choices = document.getElementById('choices');
  if (!choices) return;
  choices.insertAdjacentHTML('afterend', '<div class="judge-host"></div>');
  const host = choices.nextElementSibling;
  if (game.image) setScenePhoto(game.image);
  revealButton(host);
  runMinigame(host, game).then((won) => {
    if (!host.isConnected) return;
    host.remove(); // 사진은 결과 글까지 그대로 둠 (다음 카드가 자기 사진으로 바꿈)
    const out = won ? game.success : game.fail;
    applyEffects(out.effects);
    gainItems(out.addItem);
    let text = finish(out);
    // 위험한 순간의 실패: 처음엔 중상, 이미 중상이면 사망 (game.danger 가 없으면 미니게임 종류로 사인)
    const raid = state.curCard && state.curCard.raid;
    if (won && raid && fortToday('barricade')) text = `${FORT_LINES.held} ${text}`;
    if (raid && state.thiefLine) { text = `${text} ${THIEF_LINE}`; state.thiefLine = false; }
    if (!won && raid && fortToday('trap')) text = `${text} ${FORT_LINES.trap}`; // 깡통 함정: 먼저 깨서 중상은 피함
    else if (!won) {
      const d = game.danger || { cause: GAME_DANGER[game.type] || 'chase' };
      if (raid && !state.fort) text = `${text} ${FORT_LINES.none}`;
      text = dangerFail(d) ? `${text} 💀 ${deathFinalText(d.cause)}` : `${text} ${WOUND.text}`;
    }
    if (document.getElementById('choices')) showCardResult(text, won ? 'fled' : false);
  });
}

function showCardResult(text, ok) {
  const tag = ok == null ? '' : ok === 'fled' ? '<b class="judge-tag fled">도망쳤다 · 빈손</b> ' : `<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> `;
  showChoiceResult(`${tag}${esc(text || '하루가 지나갔다.')}`);
  document.getElementById('choices').parentNode.insertAdjacentHTML('beforeend',
    `<div class="actions"><button class="btn" id="cardNext">${TEXT.next}</button></div>`);
  const b = document.getElementById('cardNext');
  b.addEventListener('click', () => {
    if (state.died) { renderDeath(); return; }
    if (state.inDay && state.raidTonight) { // 상황 꾸러미: 소리가 새어 그날 밤 습격형 밤 사건
      state.raidTonight = false;
      const id = SIT_RAID[situationPeriod(state.inDay)] || 'raidDoor';
      state.locked = false;
      renderCard(state.inDay, CARDS.find((c) => c.id === id));
      return;
    }
    if (state.inDay) dayEnd(state.inDay, state.curCard); else next();
  });
  b.focus({ preventScroll: true });
  revealButton(b);
}

// 결과 버튼이 화면 아래(가방 바 뒤)에 가려지지 않게 가운데로 스크롤
function revealButton(b) {
  if (!b || !b.scrollIntoView) return;
  const r = b.getBoundingClientRect();
  const bagTop = $bag.hidden ? window.innerHeight : $bag.getBoundingClientRect().top;
  if (r.bottom > bagTop - 8) b.scrollIntoView({ block: 'center', behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
}

// 강행군 (lateStart: 길 카드 1장 대신)
function renderMarch(step) {
  state.time = '';
  setHud(3);
  const d = deckInfo(MARCH.deck);
  setMood(d.mood);
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${d.label}</span></p>
      <p class="event-title march-title">${MARCH.title}</p>
      <h2 class="q-text">${MARCH.text}</h2>
    </div>
    <div class="actions"><button class="btn" id="marchNext">${TEXT.next}</button></div>
  `, 'daycard', { photo: d.image, cap: 0.42 });
  setScenePhoto(d.image, d.imageFocus);
  applyEffects(MARCH.effects);
  cardLog('발바닥이 아직 욱신거린다. 그래도 걸었다.');
  document.getElementById('marchNext').addEventListener('click', next);
  revealButton(document.getElementById('marchNext'));
}

/* ---------- ❤️ 0: 사망 ---------- */

function renderDeath() {
  setHud(3);
  setMood('lonely');
  const cause = DEATH_CAUSES[state.deathCause];
  state.history[state.day] = snapshotBars();
  show(`
    <div class="event event-bad death-card">
      <p class="event-title">${esc(cause.name)}</p>
      <div class="event-icon" aria-hidden="true">${ico('skull')}</div>
      <p class="event-text">${esc(deathFinalText(state.deathCause))}</p>
    </div>
    <div class="actions">
      <button class="btn" id="deathNext">${TEXT.next}</button>
    </div>
  `);
  desaturate();
  document.getElementById('deathNext').addEventListener('click', endGame);
  revealButton(document.getElementById('deathNext'));
}

/* ---------- 랜덤 이벤트 ---------- */

function renderEvent() {
  setHud(3);
  setScenePhoto(null);

  const isGood = rand() < EVENTS.goodChance;
  const pool = isGood ? EVENTS.good : EVENTS.bad;
  // 이미 나온 이벤트는 제외 · 문장은 지금 있는 곳(집 · 길 · 거처)에 맞게
  const candidates = pool.items.filter((e) => !state.usedEvents.includes(e.id));
  const ev = candidates[randInt(0, candidates.length - 1)];
  state.usedEvents.push(ev.id);
  const where = state.day >= 8 ? 'shelter' : state.unpacked && state.day >= 5 ? 'road' : 'home';
  const evText = ev.text[where] || ev.text.home;

  // 막아 주는 아이템이 있으면 효과 없음
  const blocker = ev.negatedBy && state.items.includes(ev.negatedBy.item) ? ev.negatedBy : null;
  if (!blocker) applyEffects(ev.effects);

  show(`
    <div class="event ${isGood ? 'event-good' : 'event-bad'}">
      <p class="event-title">${pool.title}</p>
      <div class="event-icon" aria-hidden="true">${ev.icon}</div>
      <p class="event-text">${evText}</p>
      ${blocker ? `<p class="event-note">${ITEMS[blocker.item].emoji} ${blocker.text}</p>` : ''}
    </div>
    <div class="actions">
      <button class="btn" id="eventNext">${TEXT.next}</button>
    </div>
  `);
  document.getElementById('eventNext').addEventListener('click', next);
  revealButton(document.getElementById('eventNext'));
  gainItems(ev.addItem);
}

/* ---------- 상황 꾸러미의 "나중에" (data/situations.js) ---------- */
const THIEF_EASE = 0.85;
const THIEF_LINE = '그 청년이 문을 붙잡고 있었다.';
// 봐준 청년(sparedThief)이 다음 습격 · 체육관 문 달리기를 한 번 쉽게 해 줌
function thiefHelps() {
  if (!state.flags.includes('sparedThief') || state.thiefUsed) return false;
  state.thiefUsed = true;
  state.thiefLine = true;
  return true;
}
