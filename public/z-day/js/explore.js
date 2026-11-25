// Z-DAY · 동료 파티 (상태 · HUD · 효과) · 하루 탐색 (장소 고르기 → 장면 → 결과 → 가끔 밤 사건)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 동료 상태 ---------- */

function partyBook() {
  if (!state.party) state.party = {};
  return state.party;
}

// with · away · gone · dead · null(아직 못 만남)
function partyStatus(id) {
  const p = partyBook();
  if (p[id] === 'dead' || p[id] === 'gone') return p[id];
  const f = state.flags;
  if (id === 'minjae') return f.includes('leftFriend') ? 'gone' : p.minjae || null;
  if (id === 'harin') return f.includes('harinSent') ? 'gone' : f.includes('harinParty') ? 'with' : null;
  if (id === 'cat') {
    if (state.items.includes('cat')) return state.catAwayDay === state.day ? 'away' : 'with';
    return state.lostItems.includes('cat') ? 'gone' : null;
  }
  if (id === 'kongi') return f.includes('kongi') ? 'with' : null;
  return null;
}

function partyWith(id) {
  return partyStatus(id) === 'with';
}

// 장면 조건(when)에서 쓰도록 플래그로도 맞춰 둠: withMinjae · withHarin · withCat · withKongi
function syncParty() {
  if (!state || !state.flags) return;
  PARTY_ORDER.forEach((id) => {
    const flag = `with${id[0].toUpperCase()}${id.slice(1)}`;
    const on = partyWith(id);
    const has = state.flags.includes(flag);
    if (on && !has) state.flags.push(flag);
    if (!on && has) state.flags.splice(state.flags.indexOf(flag), 1);
  });
  // 헬기 세 자리: 주인공 + 동료가 3을 넘으면 누군가를 남겨야 함
  const big = PARTY_ORDER.filter(partyWith).length >= 3;
  if (big !== state.flags.includes('partyBig')) { if (big) state.flags.push('partyBig'); else state.flags.splice(state.flags.indexOf('partyBig'), 1); }
}

function partyJoin(id) {
  partyBook()[id] = 'with';
  syncParty();
  renderParty();
  const p = PARTY[id];
  toast(`${p.emoji} ${p.name} 합류 · ${p.perk} · ${p.cost}`);
  showOnce('party', '🤝 동료는 짐이 아니라 힘이 된다. 하루 식량이 조금 더 들지만, 저마다 도움이 된다.');
}

// 동물 동료를 잃음 (예고 문장을 먼저 보여 준 뒤에만 부름)
function partyLose(id, text) {
  partyBook()[id] = 'dead';
  if (id === 'cat') removeFrom(state.items, 'cat');
  addMemory(text, 8);
  syncParty();
  renderHudInv();
  return text;
}

// 가방 칸: 민재가 있으면 2칸 물건 하나를 대신 들어줌 (+1칸)
function bagCap() {
  return BAG_SLOTS + (state && partyWith('minjae') ? 1 : 0);
}

// 하루가 지날 때 동료 몫 (passDay 에서): 식량 추가 감소 · 하린이 🧠 · 고양이 외출
function partyDay() {
  // 무리(joinedGroup)에 합류하면 동료 몫은 공동 식량에 포함되어 추가 비용 없음
  if (!state.flags.includes('joinedGroup')) {
    const raw = Object.entries(PARTY_COST).reduce((s, [id, v]) => s + (partyWith(id) ? v : 0), 0);
    const cost = Math.min(raw, PARTY_COST_CAP);
    if (cost && state.bars.supply > 0) changeBar('supply', -cost);
  }
  if (partyWith('harin')) changeBar('mind', PARTY_FX.harinMind);
  if (state.items.includes('cat') && partyBook().cat !== 'dead') {
    if (state.catAwayDay === state.day - 1) state.catBack = true;
    if (rand() < PARTY_FX.catAway) { state.catAwayDay = state.day; state.catBack = false; } // 오늘 또 사라지면 "돌아왔다"는 말은 하지 않음
  }
  syncParty();
}

/* ---------- HUD 동료 줄 ---------- */

const $hudParty = document.getElementById('hudParty');
$hudParty.addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  const id = b.dataset.p;
  const p = PARTY[id];
  const st = partyStatus(id);
  toast(`${p.emoji} ${p.name} · ${PARTY_STATUS[st]} — ${p.perk} (${p.cost})`);
});

function renderParty() {
  if (!state || !$hudParty) return;
  const ids = PARTY_ORDER.filter((id) => partyStatus(id));
  $hudParty.hidden = !ids.length;
  $hudParty.innerHTML = ids.map((id) => {
    const st = partyStatus(id);
    return `<button type="button" class="party-ico st-${st}" data-p="${id}" aria-label="${PARTY[id].name} · ${PARTY_STATUS[st]}">${PARTY[id].emoji}</button>`;
  }).join('');
}

/* ---------- 하루 탐색 ---------- */

const PERIOD_OF = { home: 'home', road: 'road', shelter: 'shelter', stay: 'stay' };
// 🏠 남아서 지킨다: 집 · 동네(거처 시기 장소) 를 함께

function exploreTarget(target) {
  return Math.round(target + Math.max(0, state.day - EXPLORE.startDay) * EXPLORE.perDay);
}

// 장소의 주된 판정 능력 (가장 먼저 나오는 roll 선택지 기준): 같은 위험도끼리도 다르게 보이도록
function locationStatHint(loc) {
  const c = loc.choices.find((ch) => ch.roll);
  if (!c) return RISK_HINTS[loc.risk];
  const st = statInfo(c.roll.stat);
  return `${st.emoji} ${st.label} 판정`;
}

// 오늘은 어디로? 장소 2~3곳 + [쉰다]
function renderExplore(step) {
  state.time = '';
  state.situation = null;
  setHud(3);
  const d = deckInfo(step.deck);
  setMood(d.mood);
  showOnce('explore', '🧭 오늘 어디로 갈지 골라보자. 위험할수록 얻는 것도 크다.');
  const period = PERIOD_OF[step.deck] || 'home';
  const used = state.visited || (state.visited = []);
  const pool = LOCATIONS.filter((l) => (period === 'stay' ? ['home', 'shelter'].includes(l.period) : l.period === period) && !used.includes(l.id));
  const count = Math.min(pool.length, 2 + (rand() < 0.5 ? 1 : 0));
  const opts = [];
  const left = pool.slice();
  // 🥫 이 바닥나기 직전이면 식량을 얻을 수 있는 장소를 하나는 꼭 (남은 장소 중에)
  if (count && state.bars.supply <= SURVIVAL.foodFirstAt) {
    const food = left.filter(locationGivesFood);
    if (food.length) opts.push(left.splice(left.indexOf(food[Math.floor(rand() * food.length)]), 1)[0]);
  }
  while (opts.length < count) opts.push(left.splice(Math.floor(rand() * left.length), 1)[0]);
  const passed = DAYS_PASSED[step.days];
  const notes = [];
  if (state.catBack) { notes.push(PARTY_LINES.catBack); state.catBack = false; }
  if (partyStatus('cat') === 'away') notes.push(PARTY_LINES.catAway);
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>탐색</span>${passed ? `<b>${passed}${barDeltaText(state.dayDelta) ? ` · ${barDeltaText(state.dayDelta)}` : ''}</b>` : ''}</p>
      <h2 class="q-text explore-q"><span class="q-line">오늘은 어디로 갈까?${opts.length ? '' : ` ${EXPLORE.empty}`}</span></h2>
      ${notes.map((n) => `<p class="party-note">${n}</p>`).join('')}
    </div>
    ${opts.length <= 2 ? partySayHtml({ danger: opts.some((l) => l.risk >= 3) }) : ''}
    <div class="choices explore-list" id="choices">
      ${opts.map((l, i) => `
        <button class="choice explore-loc" data-loc="${l.id}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body">
            <span class="loc-name">${l.emoji} ${l.name}</span>
            <span class="loc-meta"><b class="loc-risk" aria-label="위험도 ${l.risk}">${'☠'.repeat(l.risk)}</b><span class="loc-loot" aria-label="얻을 것">${l.loot.join('')}</span>${locationNeed(l) ? NEED_TAG : ''}<span class="loc-hint">${locationStatHint(l)}</span></span>
            ${l.risk >= 3 && partyWith('harin') ? '<span class="choice-note">👧 하린이는 데려갈 수 없다</span>' : ''}
          </span>
        </button>`).join('')}
      <button class="choice explore-rest" data-loc="rest">
        <span class="choice-key" aria-hidden="true">💤</span>
        <span class="choice-body"><span class="loc-name">쉰다</span><span class="choice-why">${(needState().heal || needState().mind) ? NEED_TAG : ''}${CHOICE_HINTS['쉰다']}</span></span>
      </button>
    </div>
  `, 'daycard explore', { photo: d.image, cap: 0.42 });
  setScenePhoto(d.image, d.imageFocus);
  $app.querySelectorAll('.explore-list .choice').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    const id = b.dataset.loc;
    if (id === 'rest') { exploreRest(step); return; }
    used.push(id);
    renderLocation(step, LOCATIONS.find((l) => l.id === id));
  }));
}

// 🥫 를 얻을 수 있는 장소 (선택지 · 판정 성공 · 하린이 틈)
function locationGivesFood(loc) {
  const gives = (o) => !!o && ((o.effects || {}).supply || 0) > 0;
  return loc.choices.some((c) => gives(c) || (c.roll && gives(c.roll.success))) || gives(loc.harinGap);
}

// 장소의 얻을 것 아이콘이 지금 필요한 것과 맞는지
function locationNeed(l) {
  const n = needState();
  return (n.food && l.loot.includes('🥫')) || (n.heal && (l.loot.includes('💊') || l.loot.includes('❤️'))) || (n.mind && l.loot.includes('🧠'));
}

// 연속으로 쉬는 날은 한 화면에서 며칠 쉴지 고름 (1~3일)
const REST_DAY_WORD = { 2: '이틀', 3: '사흘' };

function exploreRest(step) {
  state.locked = true;
  $app.querySelectorAll('.choice').forEach((b) => { b.disabled = true; });
  const box = document.getElementById('choices');
  box.insertAdjacentHTML('afterend', `
    <p class="q-text rest-ask" role="status">며칠 쉴까?</p>
    <div class="choices" id="restDays">
      ${[1, 2, 3].map((n) => `<button class="choice rest-day" data-n="${n}">${n}일</button>`).join('')}
    </div>`);
  const host = document.getElementById('restDays');
  revealButton(host);
  host.querySelectorAll('.rest-day').forEach((b) => b.addEventListener('click', () => doRest(step, Number(b.dataset.n))));
}

function doRest(step, n) {
  const ask = document.querySelector('.rest-ask');
  const picker = document.getElementById('restDays');
  if (ask) ask.remove();
  if (picker) picker.remove();
  const before = snapshotBars();
  for (let i = 1; i < n; i += 1) passDay();
  const scale = 1 + (n - 1) * 0.6;
  changeBar('health', Math.round(EXPLORE.rest.health * scale));
  changeBar('mind', Math.round(EXPLORE.rest.mind * scale));
  const delta = { supply: state.bars.supply - before.supply, health: state.bars.health - before.health };
  const text = n === 1 ? EXPLORE.rest.text : `${REST_DAY_WORD[n]} 동안 꼬박 쉬었다. 숨죽인 채 몸을 추슬렀다.`;
  cardLog(text);
  exploreResult(step, `${text}${barDeltaText(delta) ? ` (${barDeltaText(delta)})` : ''}`, null, []);
}

// 장소 장면: 본문 → 선택 2개 (하린이가 있으면 숨겨진 선택지) → 결과
function renderLocation(step, loc) {
  state.locked = false;
  const harinLeft = loc.risk >= 3 && partyWith('harin');
  const lines = [...storyLines(loc.text)];
  if (loc.period === 'road' && state.flags.includes('oldManMap') && !state.oldManLinked) {
    state.oldManLinked = true;
    lines.unshift('노인이 그려 준 길을 따라 걸었다.');
  }
  const pre = [];
  if (harinLeft) pre.push(PARTY_LINES.harinStays);
  const choices = loc.choices.map(resolve);
  const gap = partyWith('harin') && !harinLeft && loc.harinGap ? loc.harinGap : null;
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${loc.emoji} ${loc.name}</span><span class="loc-risk">${'☠'.repeat(loc.risk)}</span></p>
      ${pre.map((n) => `<p class="party-note">${n}</p>`).join('')}
      <h2 class="q-text">${lines.map((l) => `<span class="q-line">${l}</span>`).join('')}</h2>
    </div>
    ${partySayHtml({ danger: loc.risk >= 2 })}
    <div class="choices" id="choices">
      ${choices.map((c, i) => `
        <button class="choice" data-i="${i}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body"><span>${c.text}</span>${choiceMetaHtml(c)}</span>
          ${choiceBarsHtml(c)}${checkIconHtml(c.roll && c.roll.stat)}
        </button>`).join('')}
      ${gap ? `
        <button class="choice secret" data-i="gap">
          <span class="choice-key" aria-hidden="true">👧</span>
          <span class="choice-body"><span class="choice-secret">🔓 동료</span><span>하린이가 좁은 틈으로 들어간다</span>${choiceMetaHtml({ text: '하린이가 좁은 틈으로 들어간다', ...gap })}</span>
        </button>` : ''}
    </div>
  `, 'daycard', { photo: loc.image, cap: 0.42 });
  setScenePhoto(loc.image, loc.imageFocus);
  $app.querySelectorAll('#choices .choice').forEach((b) => b.addEventListener('click', () => {
    const c = b.dataset.i === 'gap' ? { text: '하린이가 좁은 틈으로 들어간다', ...gap, gap: true } : choices[Number(b.dataset.i)];
    onLocationChoose(step, loc, c, b, harinLeft);
  }));
  if (state.panicPending) runPanic(choices, (c, b) => onLocationChoose(step, loc, c, b, harinLeft));
}

// 효과 다듬기: 콩이(식량 +30%) · 고양이(하루 한 번 피해 절반)
function exploreEffects(eff, notes) {
  if (!eff) return eff;
  const e = { ...eff };
  if (e.supply > 0) e.supply = Math.round(e.supply * EXPLORE.foodScale * (partyWith('kongi') ? PARTY_FX.kongiFood : 1));
  if (e.health < 0 && partyWith('cat') && state.catWarnDay !== state.day) {
    state.catWarnDay = state.day;
    e.health = Math.round(e.health / 2);
    notes.push(PARTY_LINES.catWarn);
  }
  return e;
}

// ☠☠☠ 에서 함께 간 동물 동료 (예고 대상)
function riskyCompanions() {
  return ['kongi', 'cat'].filter(partyWith);
}

function onLocationChoose(step, loc, choice, btn, harinLeft) {
  if (state.locked) return;
  state.locked = true;
  updateJournalBtn();
  btn.classList.add('picked');
  $app.querySelectorAll('.choice').forEach((b) => { b.disabled = true; if (b !== btn) b.classList.add('dim'); });
  const notes = [];
  applyEffects(exploreEffects(choice.effects, notes));
  addTo(state.flags, choice.setsFlag);
  addRel(choice.rel);
  state.answered += 1;
  (async () => {
    if (choice.addItem) await gainItems(choice.addItem);
    if (choice.recall) addMemory(choice.recall, 4);
    const finish = (out, ok) => {
      const text = out.result || '';
      if (text) cardLog(text);
      exploreResult(step, text, ok, notes, harinLeft);
    };
    if (!choice.roll) { finish(choice, null); return; }
    const roll = { ...choice.roll, target: exploreTarget(choice.roll.target) };
    let ok = rollCheck(roll);
    if (!ok && partyWith('minjae')) ok = rollCheck(roll); // 민재: 탐색 판정 실패하면 한 번 더 (더 좋은 쪽)
    const out = ok ? roll.success : roll.fail;
    await judgeBelowChoices(roll.stat, ok);
    if (!ok && out.game && !settings.noTimer) {
      const game = { ...out.game, harder: state.day >= EXPLORE.hardFrom ? 1.2 : 1 };
      const host = document.getElementById('choices');
      if (!host) return;
      const at = loc.risk >= 3 ? riskyCompanions() : [];
      if (at.length) { // 예고: 실패하면 잃을 수도 있다
        const who = at.map((id) => PARTY[id].name).join('와 ');
        host.insertAdjacentHTML('afterend', `<p class="party-note danger" role="status">${PARTY_LINES.danger.replace('{who}', who).replace('{가}', objSubject(who))}</p>`);
      }
      const box = document.createElement('div');
      box.className = 'judge-host';
      (host.parentNode.querySelector('.party-note.danger') || host).after(box);
      if (game.image) setScenePhoto(game.image);
      revealButton(box);
      const won = await runMinigame(box, game);
      if (!box.isConnected) return;
      box.remove();
      const g = won ? game.success : game.fail;
      applyEffects(exploreEffects(g.effects, notes));
      if (!won && at.length && rand() < PARTY_FX.deathChance) {
        const id = at[0];
        notes.push(partyLose(id, id === 'kongi' ? PARTY_LINES.kongiDead : PARTY_LINES.catDead));
      }
      finish(g, won);
      return;
    }
    applyEffects(exploreEffects(out.effects, notes));
    if (out.addItem) await gainItems(out.addItem);
    finish(out, ok);
  })();
}

// 받침에 따라 이/가
function objSubject(word) {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? '이' : '가';
}

function exploreResult(step, text, ok, notes, harinLeft) {
  renderHudInv();
  const box = document.getElementById('choices');
  if (!box) return;
  const tag = ok == null ? '' : `<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> `;
  showChoiceResult(`${tag}${esc(text || '하루가 지나갔다.')}`);
  const extra = [...notes, ...(harinLeft ? [PARTY_LINES.harinWaiting] : [])];
  box.parentNode.insertAdjacentHTML('beforeend', `
    ${extra.map((n) => `<p class="party-note">${esc(n)}</p>`).join('')}
    <div class="actions"><button class="btn" id="cardNext">${TEXT.next}</button></div>`);
  const b = document.getElementById('cardNext');
  b.addEventListener('click', () => afterExplore(step), { once: true });
  revealButton(b);
}

// 탐색 뒤 밤: 가끔 이야기 카드 하나 (길 시기에 아직 개를 못 만났으면 개가 먼저)
function afterExplore(step) {
  if (state.died) { next(); return; }
  const period = PERIOD_OF[step.deck] || 'home';
  const group = state.flags.includes('joinedGroup');
  const ids = (NIGHT_EVENTS[period] || NIGHT_EVENTS.home).filter((id) => !state.usedCards.includes(id));
  const pool = ids.map((id) => CARDS.find((c) => c.id === id)).filter((c) => c && meets(c.when)
    && !(c.deck === 'group' && !group) && !(c.deck === 'solo' && group));
  const dog = pool.find((c) => c.id === 'dog' && !state.flags.includes('kongi'));
  let card = null;
  if (dog && rand() < EXPLORE.dogChance) card = dog;
  else if (pool.length && rand() < EXPLORE.nightChance) card = pool[Math.floor(rand() * pool.length)];
  if (!card) { next(); return; }
  state.usedCards.push(card.id);
  state.locked = false;
  renderCard(step, card);
}
