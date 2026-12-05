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
  // 헬기 두 자리: 주인공 + 사람 동료가 2를 넘으면 누군가를 남겨야 함 (동물은 자리를 차지하지 않음)
  const big = ['minjae', 'harin'].filter(partyWith).length >= 2; // 헬기 자리는 사람만 셈 (고양이는 가방, 콩이는 무릎)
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
  // 동료의 식량은 아침 끼니로 (js/days.js eaters)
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
  const msg = `${p.name} · ${PARTY_STATUS[st]}\n도움: ${p.perk}\n비용: ${p.cost}`;
  if (!REL[id]) { toast(msg); return; }
  // 관계 하트 (민재 5칸 · 하린이 3칸): 숨겨져 있던 마음을 동료 정보에 보여 줌
  const broken = id === 'minjae' && state.flags.includes('leftFriend');
  const v = broken ? 0 : relOf(id);
  const hearts = [...Array(REL[id].max)].map((_, i) => heartIco(i < v ? 'full' : 'empty')).join('');
  toast(msg);
  $toast.insertAdjacentHTML('beforeend', `<span class="toast-rel" aria-label="${p.name}의 마음 ${v}/${REL[id].max}">마음 ${hearts}</span>`);
});

function renderParty() {
  if (!state || !$hudParty) return;
  const ids = PARTY_ORDER.filter((id) => partyStatus(id));
  $hudParty.hidden = !ids.length;
  $hudParty.innerHTML = ids.map((id) => {
    const st = partyStatus(id);
    return `<button type="button" class="party-ico st-${st}" data-p="${id}" aria-label="${PARTY[id].name} · ${PARTY_STATUS[st]}">${partyIco(id)}<span class="party-name">${PARTY[id].name}</span></button>`;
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
  const needPick = exploreNeedBest(opts);
  const notes = [];
  if (state.catBack) { notes.push(PARTY_LINES.catBack); state.catBack = false; }
  if (partyStatus('cat') === 'away') notes.push(PARTY_LINES.catAway);
  const used2 = [];
  const cards = opts.map((l) => {
    const c = LOCATION_CARD[l.id] || {};
    let img = l.image;
    if (used2.includes(img) && c.alt) img = c.alt; // 같은 사진이 연달아 나오지 않게
    used2.push(img);
    return { l, c, img };
  });
  showScene(`
    <div class="day-card ex-head">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${ico('search')}탐색</span></p>
      <h2 class="q-text explore-q"><span class="q-line">어디로 갈까?${opts.length ? '' : ` ${EXPLORE.empty}`}</span></h2>
      ${notes.map((n) => `<p class="party-note">${n}</p>`).join('')}
    </div>
    ${opts.length ? `
    <div class="ex-carousel">
      <button type="button" class="ex-arrow prev" aria-label="이전 장소">‹</button>
      <div class="ex-track" id="exTrack" tabindex="0" aria-label="갈 수 있는 장소 ${opts.length}곳 (좌우로 넘기기)">
        ${cards.map(({ l, c, img }, i) => exCardHtml(l, c, img, i, opts.length, needPick === l.id)).join('')}
      </div>
      <button type="button" class="ex-arrow next" aria-label="다음 장소">›</button>
    </div>
    <p class="ex-dots" aria-hidden="true">${opts.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</p>` : ''}
    <button type="button" class="ex-rest ex-back">
      <b>${ico('back')}다른 일 하기</b>
      <span>보강 · 이야기 · 쉬기</span>
    </button>
    ${partySayHtml({ danger: opts.some((l) => l.risk >= 3) })}
  `, 'daycard explore ex-screen', {});
  clearScenePhoto();
  const track = document.getElementById('exTrack');
  if (track) exCarousel(track);
  const back = $app.querySelector('.ex-back');
  if (back) back.addEventListener('click', () => { if (!state.locked) renderDayMenu(step); });
  $app.querySelectorAll('.ex-go').forEach((b) => b.addEventListener('click', () => {
    if (state.locked) return;
    const id = b.dataset.loc;
    if (id === 'rest') { exploreRest(step); return; }
    used.push(id);
    const card = cards.find((x) => x.l.id === id);
    renderLocation(step, { ...card.l, image: card.img });
  }));
}

// 장소 카드 한 장: 사진 · 이름 · 분위기 · 위험/얻을 것(글자+색) · 중요한 능력 · 동료 제한 · [여기로 간다]
function exCardHtml(l, c, img, i, n, star) {
  const im = SCENE_IMAGES[img] || SCENE_IMAGES[l.image];
  const r = EX_RISK[l.risk];
  const food = l.loot.filter((x) => x === '🥫').length;
  const loot = [...(food ? [food >= 2 ? '🥫 식량 많이' : '🥫 식량 조금'] : []), ...[...new Set(l.loot.filter((x) => x !== '🥫'))].map((x) => EX_LOOT[x] || x)];
  const roll = l.choices.find((ch) => ch.roll);
  const stat = roll ? EX_STAT[statKey(roll.roll.stat)] : '🙂 누구나 해 볼 만하다';
  const warn = [l.risk >= 3 && partyWith('harin') ? '⚠️ 하린이는 데려갈 수 없다' : '', l.risk >= 2 && isWounded() ? '🤕 다친 몸으로는 위험하다' : ''].filter(Boolean).join('<br>');
  return `
    <article class="ex-card" data-i="${i}" aria-label="${i + 1}/${n} ${esc(l.name)}">
      <div class="ex-photo"><img src="${SCENE_IMG_BASE + im.file}" alt="${esc(im.alt)}" draggable="false" loading="${i ? 'lazy' : 'eager'}">${star ? NEED_TAG : ''}<span class="ex-count">${i + 1} / ${n}</span></div>
      <div class="ex-body">
        <h3 class="ex-name">${l.name}</h3>
        ${c.mood ? `<p class="ex-mood">${c.mood}</p>` : ''}
        <p class="ex-tags"><span class="ex-risk ${r.cls}">${ico('risk' + l.risk)}${stripEmoji(r.text)}</span>${loot.map((x) => `<span class="ex-loot">${stripEmoji(x)}</span>`).join('')}</p>
        <p class="ex-stat">${stripEmoji(stat)}</p>
        ${warn ? `<p class="ex-warn">${warn}</p>` : ''}
        <button type="button" class="btn ex-go" data-loc="${l.id}">여기로 간다</button>
      </div>
    </article>`;
}

// 좌우로 넘기기: 모바일은 스와이프(스크롤 스냅), PC 는 화살표 버튼 · ← → 키. 아래 점이 지금 장소
function exCarousel(track) {
  const cards = [...track.querySelectorAll('.ex-card')];
  const dots = [...document.querySelectorAll('.ex-dots i')];
  const prev = document.querySelector('.ex-arrow.prev');
  const nextB = document.querySelector('.ex-arrow.next');
  let at = 0;
  const sync = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    cards.forEach((c, i) => { if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = i; });
    at = best;
    dots.forEach((d, i) => d.classList.toggle('on', i === at));
    cards.forEach((c, i) => c.classList.toggle('on', i === at));
    if (prev) prev.disabled = at === 0;
    if (nextB) nextB.disabled = at === cards.length - 1;
  };
  const go = (i) => {
    const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
    const left = c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2;
    if (track.scrollTo) track.scrollTo({ left, behavior: 'smooth' }); else track.scrollLeft = left;
  };
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  if (prev) prev.addEventListener('click', () => go(at - 1));
  if (nextB) nextB.addEventListener('click', () => go(at + 1));
  const key = (e) => {
    if (!track.isConnected) { document.removeEventListener('keydown', key); return; }
    if (state.locked || (typeof jv !== 'undefined' && jv.open)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
  };
  document.addEventListener('keydown', key);
  cards.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== at && !e.target.closest('.ex-go')) { e.preventDefault(); go(i); } })); // 옆 카드를 누르면 그 카드로
  sync();
}

// 🥫 를 얻을 수 있는 장소 (선택지 · 판정 성공 · 하린이 틈)
function locationGivesFood(loc) {
  const gives = (o) => !!o && ((o.effects || {}).supply || 0) > 0;
  return loc.choices.some((c) => gives(c) || (c.roll && gives(c.roll.success))) || gives(loc.harinGap);
}

// 장소의 얻을 것 아이콘이 지금 필요한 것과 맞는지
function locationNeedScore(l) {
  const n = needState();
  return (n.food && l.loot.includes('🥫') ? 2 : 0) + (n.heal && (l.loot.includes('💊') || l.loot.includes('❤️')) ? 1.5 : 0) + (n.mind && l.loot.includes('🧠') ? 1 : 0) - l.risk * 0.1;
}
// 목록에서 ⭐ 를 붙일 하나 (장소 id 또는 'rest')
function exploreNeedBest(opts) {
  const n = needState();
  let best = null;
  let top = 0;
  opts.forEach((l) => { const s = locationNeedScore(l); if (s > top) { top = s; best = l.id; } });
  const rest = (n.heal ? 1.5 : 0) + (n.mind ? 1 : 0);
  if (rest > top) best = 'rest';
  return best;
}
function locationNeed(l) {
  const n = needState();
  return (n.food && l.loot.includes('🥫')) || (n.heal && (l.loot.includes('💊') || l.loot.includes('❤️'))) || (n.mind && l.loot.includes('🧠'));
}

// 쉴 수 있는 날: 다음 이야기 장면(탐색이 아닌 단계)의 날짜를 넘지 않게, 최대 3일
function restLimit() {
  for (let i = state.index + 1; i < state.steps.length; i += 1) {
    const s = state.steps[i];
    if (stepSkipped(s) || s.kind === 'card' || s.kind === 'journal') continue;
    const d = stepDay(s);
    if (d != null) return Math.max(1, Math.min(3, d - state.day));
  }
  return 3;
}

// 연속으로 쉬는 날은 한 화면에서 며칠 쉴지 고름 (1~3일)
const REST_DAY_WORD = { 2: '이틀', 3: '사흘' };

function exploreRest(step) {
  state.locked = true;
  $app.querySelectorAll('.ex-go, .ex-rest, .ex-arrow').forEach((b) => { b.disabled = true; });
  const box = document.querySelector('.ex-rest');
  box.insertAdjacentHTML('afterend', `
    <p class="q-text rest-ask" role="status">며칠 쉴까?</p>
    <div class="choices" id="restDays">
      ${[1, 2, 3].filter((n) => n <= restLimit()).map((n) => `<button class="choice rest-day" data-n="${n}">${n}일</button>`).join('')}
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
  state.exBefore = { bars: before, items: state.items.slice(), party: PARTY_ORDER.filter(partyWith), loc: null };
  step.restTitle = '😴 하루를 쉬었다';
  if (state.status.includes('wounded')) { removeFrom(state.status, 'wounded'); state.exHealed = true; } // 쉬면 중상이 나음
  if (state.dayLog) state.dayLog.day = '하루 종일 누워 쉬었고';
  const scale = 1 + (n - 1) * 0.6;
  changeBar('health', Math.round(EXPLORE.rest.health * scale));
  changeBar('mind', Math.round(EXPLORE.rest.mind * scale));
  const text = n === 1 ? EXPLORE.rest.text : `${REST_DAY_WORD[n]} 동안 꼬박 쉬었다. 숨죽인 채 몸을 추슬렀다.`;
  cardLog(n === 1 ? '하루를 쉬었다. 몸이 조금 나아졌다.' : `${REST_DAY_WORD[n]}을 쉬었다. 몸이 조금 나아졌다.`);
  exploreResult(step, text, null, []);
}

// 장소 장면: 본문 → 선택 2개 (하린이가 있으면 숨겨진 선택지) → 결과
// 같은 장소라도 판마다 장면이 조금 다르게: 시드로 둘 중 하나 (alt: 다른 본문 + 첫 선택지의 얻을 것). 게임 난수는 쓰지 않음
function locVariant(loc) {
  if (!loc.alt) return loc;
  const h = [...loc.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  if ((((state.seed >>> 0) + h) % 2) === 0) return loc;
  const choices = loc.choices.slice();
  if (loc.alt.first) choices[0] = { ...choices[0], ...loc.alt.first };
  return { ...loc, text: loc.alt.text || loc.text, choices };
}

function renderLocation(step, loc) {
  loc = locVariant(loc);
  state.locked = false;
  const harinLeft = loc.risk >= 3 && partyWith('harin');
  const lines = [...storyLines(loc.text)];
  if (loc.period === 'road' && state.flags.includes('oldManMap') && !state.oldManLinked) {
    state.oldManLinked = true;
    lines.unshift('노인이 그려 준 길을 따라 걸었다.');
  }
  const pre = [];
  if (harinLeft) pre.push(PARTY_LINES.harinStays);
  const warn = dangerWarnHtml(LOCATION_DANGER[loc.id] && loc.risk >= 2 ? LOCATION_DANGER[loc.id].warn : '');
  const choices = loc.choices.map(resolve);
  setNeedBest(choices);
  const gap = partyWith('harin') && !harinLeft && loc.harinGap ? loc.harinGap : null;
  showScene(`
    <div class="day-card">
      <p class="day-card-head"><span>${loc.name}</span><span class="loc-risk r${loc.risk}">${ico('risk' + loc.risk)}${stripEmoji(EX_RISK[loc.risk].text)}</span></p>
      ${pre.map((n) => `<p class="party-note">${n}</p>`).join('')}
      <h2 class="q-text">${lines.map((l) => `<span class="q-line">${l}</span>`).join('')}</h2>
    </div>
    ${warn || partySayHtml({ danger: loc.risk >= 2 })}
    <div class="choices" id="choices">
      ${choices.map((c, i) => {
        const shut = foodShort(c) || (c.requires && !meets(c.requires)); // 특별 선택지: 동료 · 물건이 있어야 열림
        const open = c.special && !shut;
        return `
        <button class="choice${riskyChoice(c, loc) ? ' risky' : ''}${shut ? ' locked' : ''}${open ? ' secret' : ''}" data-i="${i}"${shut ? ' disabled' : ''}>
          <span class="choice-key" aria-hidden="true">${shut ? ico('lock') : String.fromCharCode(65 + i)}</span>
          <span class="choice-body">${open ? '<span class="choice-secret">🔓 특별</span>' : ''}<span>${c.text}</span>${shut ? `<span class="choice-note">${foodShort(c) ? FOOD_SHORT_NOTE : esc(stripEmoji(c.lockedHint || '무언가 있다면…'))}</span>` : choiceMetaHtml(c, c.hint || stakeHint(c, loc))}${c.roll && !foodShort(c) ? oddsHtml({ ...c.roll, target: exploreTarget(c.roll.target) }, { retry: partyWith('minjae'), late: exploreTarget(c.roll.target) - c.roll.target >= 4 }) : ''}</span>
          ${riskyMark(c, loc)}${choiceItemIcons(c)}
        </button>`;
      }).join('')}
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

// 장소 선택지: "무엇을 걸고 → 무엇을 얻는지" 한 줄
// 위험한 선택 직전의 경고: 함께 있는 동료의 말, 없으면 묘사 한 줄. 중상이면 한 줄 더
function dangerWarnHtml(desc) {
  if (!desc && !isWounded()) return '';
  const who = PARTY_ORDER.filter(partyWith);
  const lines = [];
  if (desc) {
    if (who.length) {
      const id = who[Math.floor(rand() * who.length)];
      const say = PARTY_WARN[id][Math.floor(rand() * PARTY_WARN[id].length)];
      lines.push(ANIMAL[id] ? stripEmoji(say) : `<b>${PARTY[id].name}</b> "${say}"`);
    } else lines.push(desc);
  }
  if (isWounded()) lines.push(stripEmoji(WOUND.warn));
  return lines.map((l) => `<p class="party-note danger" role="note">${ico('warn')}<span>${l}</span></p>`).join('');
}

function stakeHint(c, loc) {
  const join = (arr) => arr.join(' · ');
  const deadly = loc && loc.risk >= 2 && LOCATION_DANGER[loc.id];
  if (c.roll) {
    const st = statInfo(c.roll.stat);
    const g = gainWords(c.roll.success).concat(gainWords(c));
    const f = c.roll.fail || {};
    const l = lossWords(f);
    if (f.game) l.push('들키면 도망쳐야 한다');
    if (deadly) l.push(isWounded() ? '💀 목숨이 위험하다' : '크게 다칠 수 있다');
    return `${st.emoji} ${tr(`${TRAIT[st.key]}${objParticle(TRAIT[st.key])} 걸고`)} → ${tr(g.length ? join(g) : '일이 잘 풀린다')}${tr(l.length ? ` · 실패하면 ${l.join(', ')}` : ' · 실패하면 빈손')}`; // 조각마다 번역
  }
  const g = gainWords(c);
  const l = lossWords(c);
  if (!g.length) return l.length ? `${l.join(', ')} · 대신 판정 없이 지나간다` : `🛡️ 걸 것 없이 → ${traitWords(c) || '무사히 지나간다'}`;
  return `${l.length ? `${l.join(', ')} 대신` : '🛡️ 걸 것 없이'} → ${join(g)}`;
}

// 효과 다듬기: 콩이(식량 +30%) · 고양이(하루 한 번 피해 절반)
function exploreEffects(eff, notes) {
  if (!eff) return eff;
  const e = { ...eff };
  if (e.supply > 0) e.supply = Math.round(e.supply * EXPLORE.foodScale * (partyWith('kongi') ? PARTY_FX.kongiFood : 1) * (1 + MEALS.carry * ['minjae', 'harin'].filter(partyWith).length));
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
  state.exBefore = { bars: snapshotBars(), items: state.items.slice(), party: PARTY_ORDER.filter(partyWith), loc };
  state.exTried = [];
  if (state.dayLog) state.dayLog.day = `${loc.name}에 다녀왔고`;
  applyEffects(exploreEffects(choice.effects, notes));
  addTo(state.flags, choice.setsFlag);
  addRel(choice.rel);
  state.answered += 1;
  (async () => {
    if (choice.addItem) await gainTracked(choice.addItem);
    if (choice.recall) addMemory(choice.recall, 4);
    const finish = (out, ok) => {
      const text = out.result || '';
      if (text) journalDay(loc.name, sumEffects(choice.effects, out !== choice && out.effects));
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
      if (!won) exploreDanger(loc, notes);
      finish(g, won ? 'fled' : false);
      return;
    }
    applyEffects(exploreEffects(out.effects, notes));
    if (out.addItem) await gainTracked(out.addItem);
    if (!ok) exploreDanger(loc, notes);
    finish(out, ok);
  })();
}

// 위험한 장소의 실패: 처음엔 중상, 이미 중상이면 사망 (사인 · 마지막 문장은 LOCATION_DANGER)
function exploreDanger(loc, notes) {
  const d = loc.risk >= 2 && LOCATION_DANGER[loc.id];
  if (!d) return;
  if (dangerFail(d)) notes.push(`💀 ${d.text}`);
  else notes.push(WOUND.text);
}

// 탐색에서 받는 물건: 이미 있는 것(겹쳐 못 가짐) · 가방이 가득 차 두고 온 것도 결과 카드에 남김
async function gainTracked(ids) {
  for (const id of toList(ids)) {
    const it = ITEMS[id];
    const dup = !!it && !it.stack && state.items.includes(id) && !(state.unpacked && FOOD_SUPPLY[id]);
    const got = dup ? false : await gainItem(id);
    (state.exTried = state.exTried || []).push({ id, dup, got });
  }
}

// 받침에 따라 이/가
function objSubject(word) {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? '이' : '가';
}

function exploreResult(step, text, ok, notes, harinLeft) {
  renderHudInv();
  const before = state.exBefore || { bars: snapshotBars(), items: state.items.slice(), party: PARTY_ORDER.filter(partyWith) };
  const loc = before.loc;
  state.exBefore = null;
  const gain = [];
  const loss = [];
  const d = (k) => state.bars[k] - before.bars[k];
  const heartWords = (v) => { const h = Math.round((Math.abs(v) / 20) * 2) / 2; return h <= 0.5 ? '하트 반 개' : Number.isInteger(h) ? `하트 ${h}개` : `하트 ${Math.floor(h)}개 반`; };
  const DAY_WORD = ['', '하루', '이틀', '사흘', '나흘', '닷새'];
  const foodWords = (m) => bowlText(m);
  const line = (icon, text) => `<span class="rl">${icon}${text}</span>`;
  { const sv = d('supply'); const m = Math.abs(sv) / MEAL; if (sv > 0 && m >= 0.5) gain.push(line(ico('bowl'), foodWords(m))); else if (sv < 0 && m >= 0.5) loss.push(line(ico('bowl'), foodWords(m))); }
  { const v = d('health'); if (v > 0) gain.push(line(heartIco('half'), `${heartWords(v)} 회복`)); else if (v < 0) loss.push(line(heartIco('half'), `${heartWords(v)}`)); }
  { const v = d('mind'); if (v > 0) gain.push(line(faceIco(80), '마음이 조금 놓였다')); else if (v < 0) loss.push(line(faceIco(30), '마음이 무거워졌다')); }
  state.items.filter((id) => !before.items.includes(id)).forEach((id) => ITEMS[id] && gain.push(line(itemIco(id), ITEMS[id].name)));
  before.items.filter((id) => !state.items.includes(id)).forEach((id) => ITEMS[id] && loss.push(line(itemIco(id), ITEMS[id].name)));
  before.party.filter((id) => !partyWith(id) && partyStatus(id) !== 'away').forEach((id) => loss.push(line(partyIco(id), PARTY[id].name)));
  (state.exTried || []).forEach((t) => { if (!ITEMS[t.id] || t.got) return; if (t.dup) gain.push(line(itemIco(t.id), `${ITEMS[t.id].name} (이미 가방에 있다)`)); else notes.push(`가방이 가득 차 ${ITEMS[t.id].name}${objParticle(ITEMS[t.id].name)} 두고 왔다.`); });
  state.exTried = null;
  const tag = ok == null ? '' : ok === 'fled' ? '<b class="judge-tag fled">도망쳤다 · 빈손</b> ' : `<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> `;
  const extra = [...notes, ...(harinLeft ? [PARTY_LINES.harinWaiting] : [])];
  if (state.exHealed) { extra.push(`🩹 ${WOUND.heal}`); state.exHealed = false; }
  const mood = loss.some((x) => x.includes('heart')) ? 'bad' : gain.length ? 'good' : 'empty';
  const who = PARTY_ORDER.filter(partyWith);
  const react = who.length ? who[Math.floor(rand() * who.length)] : null;
  const sayLine = react ? PARTY_REACT[react][mood][Math.floor(rand() * PARTY_REACT[react][mood].length)] : '';
  const title = loc ? `${loc.name}에서 돌아왔다` : stripEmoji(step.restTitle || '쉬었다');
  const nightActs = nightActionsHtml(step);
  showScene(`
    <div class="day-card ex-result">
      <p class="day-card-head"><span>${dateLabel(state.day)}</span><span>${loc ? '탐색' : '휴식'}</span></p>
      <h2 class="ex-res-title">${title}</h2>
      <p class="ex-res-text">${tag}${esc(text || '하루가 지나갔다.')}</p>
      <div class="ex-res-cols">
        <div class="ex-res-col gain"><b>얻은 것</b>${gain.length ? `<ul>${gain.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="ex-empty">빈손으로 돌아왔다</p>'}</div>
        <div class="ex-res-col loss"><b>잃은 것</b>${loss.length ? `<ul>${loss.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="ex-empty">없음</p>'}</div>
      </div>
      ${extra.map((n) => `<p class="party-note${n.startsWith('💀') || n.startsWith('🤕') ? ' danger' : ''}">${esc(stripEmoji(n))}</p>`).join('')}
      ${sayLine && !state.died ? (ANIMAL[react] ? `<p class="party-say animal">${esc(stripEmoji(sayLine))}</p>` : `<p class="party-say"><b>${PARTY[react].name}</b> "${esc(sayLine)}"</p>`) : ''}
    </div>
    ${nightActs.html}
  `, 'daycard ex-result-screen', loc ? { photo: loc.image, cap: 0.34 } : {});
  if (loc) setScenePhoto(loc.image, loc.imageFocus); else clearScenePhoto();
  const b = document.getElementById('cardNext');
  b.addEventListener('click', () => (state.died ? renderDeath() : afterExplore(step)), { once: true });
  revealButton(b);
}

// 탐색 뒤 밤: 가끔 이야기 카드 하나 (길 시기에 아직 개를 못 만났으면 개가 먼저)
function afterExplore(step) {
  if (state.died) { next(); return; }
  const card = nightCard(step);
  if (!card) { dayEnd(step, null); return; }
  state.locked = false;
  renderCard(step, card);
}
// 오늘 밤: 사건 카드 하나 또는 null (조용한 밤). 고른 카드는 쓴 것으로 표시
function nightCard(step) {
  if (state.nightPick && state.nightPick.day === state.day) return state.nightPick.card;
  const period = PERIOD_OF[step.deck] || 'home';
  const group = state.flags.includes('joinedGroup');
  const ids = (NIGHT_EVENTS[period] || NIGHT_EVENTS.home).filter((id) => !state.usedCards.includes(id));
  const pool = ids.map((id) => CARDS.find((c) => c.id === id)).filter((c) => c && meets(c.when)
    && !(c.deck === 'group' && !group) && !(c.deck === 'solo' && group));
  const dog = pool.find((c) => c.id === 'dog' && !state.flags.includes('kongi'));
  let card = null;
  const cat = pool.find((c) => c.id === 'catKnows');
  const radio = pool.find((c) => c.id === 'wallRadio');
  const raid = pool.filter((c) => c.raid);
  // 같은 종류의 화면이 세 번 이어지지 않게: 탐색이 두 번 연달아 이어졌으면 밤 사건이나 짧은 장면을 꼭 끼움
  const force = (state.exStreak || 0) >= 2;
  if (dog && rand() < EXPLORE.dogChance) card = dog;
  else if (raid.length && rand() < EXPLORE.raidChance) card = raid[Math.floor(rand() * raid.length)];
  else if (cat && rand() < 0.5) card = cat;
  else if (radio && rand() < 0.5) card = radio;
  else if (pool.length && rand() < EXPLORE.nightChance) card = pool[Math.floor(rand() * pool.length)];
  if (!card && force) card = pool.length ? pool[Math.floor(rand() * pool.length)] : INTERLUDES.find((c) => !state.usedCards.includes(c.id) && meets(c.when));
  if (!card) state.exStreak = (state.exStreak || 0) + 1;
  else { state.exStreak = 0; state.usedCards.push(card.id); }
  state.nightPick = { day: state.day, card };
  return card;
}
// 낮 결과 화면 아래: 조용한 밤이면 한 줄 + [다음 날] (밤 화면을 따로 띄우지 않음), 사건이 있으면 [밤으로]
function nightActionsHtml(step) {
  if (state.died || !state.inDay) return { html: `<div class="actions"><button class="btn" id="cardNext">${TEXT.next}</button></div>`, quiet: false };
  const card = nightCard(step);
  if (card) return { html: '<div class="actions"><button class="btn" id="cardNext">밤으로</button></div>', quiet: false };
  const line = quietNight();
  state.quietLine = line;
  return { html: `<p class="day-line night-line">${ico('moon')}${esc(line)}</p><div class="actions"><button class="btn" id="cardNext">다음 날</button></div>`, quiet: true };
}

// "이틀이 흘렀다" 같은 자동 경과에 붙는 이유 한 줄 (최대 3일)
function passReason() {
  if (state.bars.health <= 35) return '열이 내릴 때까지 누워 있었다.';
  if (state.bars.mind <= 30) return '아무것도 할 수가 없어서, 그냥 시간을 보냈다.';
  if (state.bars.supply <= 15) return '움직일 힘을 아끼려고 최대한 누워 있었다.';
  const pool = ['비가 그칠 때까지 움직이지 않았다.', '근처를 맴도는 좀비 떼가 지나갈 때까지 숨어 있었다.', '밤마다 바깥이 시끄러워 낮에만 잠깐씩 움직였다.'];
  return pool[state.day % pool.length];
}
