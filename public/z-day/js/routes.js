// Z-DAY · 목적지 갈래의 장면: 🏠 밤 습격 · 구조 / 🛂 검문 / ⛴️ 승선 · 떠나는 배 뒤 마지막 달리기
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 긁힌 상처가 남아 있으면 마지막 관문에서 검역 (헬기 · 배 · 검문소)
function quarantineGate() {
  if (state.died || !state.status.includes('scratched')) return false;
  die('quarantine');
  endGame();
  return true;
}

// 글 몇 줄 + [다음] (사진 · 시각)
function routeScene(data, lines, extra = '') {
  state.time = data.time || '';
  setHud(3);
  setMood(data.mood || 'unease', data.moodFx || {});
  showScene(`
    <h2 class="q-text">${lines.map((l) => `<span class="q-line">${esc(l)}</span>`).join('')}</h2>
    ${extra}
    <div class="actions"><button class="btn" id="sceneNext">${TEXT.next}</button></div>
  `, '', { photo: data.image, cap: 0.42 });
  setScenePhoto(data.image);
  const b = document.getElementById('sceneNext');
  b.addEventListener('click', next, { once: true });
  revealButton(b);
}

/* ---------- 🏠 밤 습격 ---------- */
function renderRaid(step) {
  const r = RAIDS[step.i];
  const host = showGameScene({ ...r, text: storyLines(r.text) });
  // 베란다 칸막이를 봐 뒀으면(verandaChecked) 마지막 습격에서 숨겨진 선택지로 피할 수 있음
  if (step.i === 2 && state.flags.includes('verandaChecked')) {
    // 1401호가 습격에서 돌아오지 못했거나 이미 떠났으면 옆집 아주머니와
    const who = state.flags.includes('lost1401') || state.flags.includes('refused1401') ? '옆집 아주머니' : '박 씨 아저씨';
    host.insertAdjacentHTML('beforeend', `<button type="button" class="choice secret" id="verandaEscape">🔓 베란다 통로로 ${who}를 데리고 나온다</button>`);
    const escBtn = document.getElementById('verandaEscape');
    if (escBtn) escBtn.addEventListener('click', () => {
      addTo(state.flags, 'verandaEscape');
      addMemory('마지막 밤, 베란다 통로로 빠져나왔다.', 7);
      state.raidsWon = (state.raidsWon || 0) + 1;
      renderHudInv();
      if (host.isConnected) showSceneNext(host, `베란다 통로로 ${who}와 함께 빠져나왔다. 마지막 바리케이드까지 가지 않아도 됐다.`, true);
    }, { once: true });
  }
  const base = r.game || { ...DOOR_SCENE.choices.find((c) => c.setsFlag === 'barricade').minigame, intro: '가구를 끌어 현관을 막아라!' };
  const fortRecent = !!state.fort && state.fort.day >= state.day - 1;
  const easier = state.flags.includes('fortified') || fortRecent
    || (step.i === 0 && state.flags.includes('stairBlock'))
    || (step.i === 1 && state.flags.includes('helped1401'));
  const harder2 = step.i === 1 && state.flags.includes('refused1401');
  const valve = step.i === 0 && state.flags.includes('openedValve'); // 상황 꾸러미: 물탱크 밸브를 연 날의 이웃이 한 명 더 함께 버팀 (첫 습격)
  const thief = thiefHelps(); // 상황 꾸러미: 봐준 청년이 문을 붙잡음 (한 번)
  if (thief) state.thiefLine = false;
  const def = { ...base, harder: (easier ? 0.85 : harder2 ? 1.15 : 1) * (valve ? 0.9 : 1) * (thief ? THIEF_EASE : 1) };
  runMinigame(host, def).then((ok) => {
    const lines = [];
    if (valve) lines.push('물이 나오던 날 고맙다던 9층 아저씨가 함께 문을 밀었다.');
    if (thief) lines.push(THIEF_LINE);
    if (ok) {
      lines.push(r.success);
      if (partyWith('harin')) lines.push(RAID_LINES.harin[step.i]);
      if (partyWith('cat')) lines.push(RAID_LINES.cat[step.i]);
      if (state.flags.includes('fortified')) lines.push(RAID_LINES.fortified[step.i]);
      else if (fortRecent) lines.push(FORT_LINES.held);
      state.raidsWon = (state.raidsWon || 0) + 1;
    } else if (step.i === 0 && state.flags.includes('helped1401')) { // 1401호를 도왔으면 둘이서 다시 막아 냄 (부상)
      applyEffects({ health: -20 });
      lines.push(RAID_LINES.saved1401);
      addMemory('첫 습격, 박 씨 아저씨와 어깨로 문을 밀어 다시 닫았다.', 7);
    } else {
      applyEffects({ health: -15, mind: -10 });
      addTo(state.flags, 'raidLoss');
      if (step.i === 0) addTo(state.flags, 'lost1401'); // 첫 습격에서 박 씨 아저씨를 잃음 → 뒤의 1401호 문장이 나오지 않게
      lines.push(RAID_LINES.loss[step.i]);
      addMemory(['습격 날 밤, 박 씨 아저씨가 돌아오지 못했다.', '습격 날 밤, 14층 아저씨를 잃었다.', '마지막 습격에서 옆집 아주머니를 잃었다.'][step.i], 8);
    }
    renderHudInv();
    if (host.isConnected) showSceneNext(host, lines.join(' '), ok);
  });
}

function renderStayEnd() {
  const alone = !PARTY_ORDER.some(partyWith);
  state.ending = state.flags.includes('raidLoss') ? 'lastBarricade' : alone ? 'alone15' : 'ourTown';
  state.endDay = RESCUE_DAY;
  addMemory(alone ? '아무도 없는 15층에서 끝까지 버텼다.' : '15층을 끝까지 지켜 냈다.', 10);
  // 마무리 장면: 세 번째 습격 다음 날 아침, 계단참. 대사 몇 줄 + 선택지 하나 → 엔딩
  const d = STAY_END[state.ending];
  const names = PARTY_ORDER.filter(partyWith).map((id) => PARTY[id].name);
  if (state.flags.includes('helped1401') && !state.flags.includes('lost1401')) names.push('박 씨 아저씨');
  const who = names.length ? `${names.join(', ')}, 그리고 나.` : '';
  const lines = d.lines.map((l) => l.replace('{who} ', who ? `${who} ` : ''));
  state.time = STAY_END.time;
  state.day = STAY_END.day;
  setHud(3);
  setMood('warm');
  showScene(`
    <h2 class="q-text">${lines.map((l) => `<span class="q-line">${esc(l)}</span>`).join('')}</h2>
    <div class="choices" id="choices"><button class="choice" id="stayChoice"><span class="choice-key" aria-hidden="true">A</span><span class="choice-body"><span>${esc(d.choice)}</span></span></button></div>
  `, '', { photo: STAY_END.image, cap: 0.42 });
  setScenePhoto(STAY_END.image);
  const c = document.getElementById('stayChoice');
  c.addEventListener('click', () => {
    if (state.locked) return;
    state.locked = true;
    c.classList.add('picked');
    c.disabled = true;
    showChoiceResult(esc(d.result));
    document.getElementById('choices').parentNode.insertAdjacentHTML('beforeend', `<div class="actions"><button class="btn" id="sceneNext">${TEXT.next}</button></div>`);
    const b = document.getElementById('sceneNext');
    b.addEventListener('click', () => { state.locked = false; next(); }, { once: true });
    revealButton(b);
  }, { once: true });
}

/* ---------- 🛂 검문 ---------- */
function renderCheckpoint() {
  const c = CHECKPOINT;
  const f = state.flags;
  const pre = [];
  if (f.includes('pleaded')) pre.push(c.soldier);
  if (f.includes('cpHelped')) pre.push(c.front);
  // 상처가 있으면 검역. 정문의 그 군인 · 알림 · 앞자리면 그냥 넘어갈 수도 있음
  if (!state.died && state.status.includes('scratched')) {
    const pass = Math.min(0.8, (f.includes('pleaded') ? 0.5 : 0) + (f.includes('cpReported') ? 0.3 : 0) + (f.includes('cpHelped') ? 0.2 : 0));
    if (pass > 0 && rand() < pass) { removeFrom(state.status, 'scratched'); pre.push(c.lucky); } else if (quarantineGate()) return;
  }
  const lines = [...c.text, ...pre];
  if (!state.petResolved) { // 이별 장면에서 이미 정했으면(ending·기억 포함) 다시 묻지 않음
    const pets = ['cat', 'kongi'].filter(partyWith);
    if (pets.length) {
      const who = pets.map((p) => c.petsWho[p]).join('와 ');
      lines.push(c.petBye.replace('{who}', who).replace('{을}', objParticle(who)));
      pets.forEach((id) => {
        partyBook()[id] = 'gone';
        if (id === 'cat') { removeFrom(state.items, 'cat'); addTo(state.lostItems, 'cat'); }
      });
      state.ending = 'petLeft';
      addMemory(`철조망 밖에 ${who}${objParticle(who)} 두고 검문소에 들어갔다.`, 10);
    } else {
      state.ending = 'camp';
      addMemory('검문을 통과해 격리 캠프에 들어갔다.', 10);
    }
  }
  lines.push(c.pass);
  // 격리 첫날
  lines.push(PARTY_ORDER.some(partyWith)
    ? `같이 온 사람들은 다른 줄로 불려 갔다. 텐트 사이로 ${PARTY_ORDER.filter(partyWith).map((id) => PARTY[id].name).join('·')}가 손을 흔들었다.`
    : '하얀 텐트 안에서 처음으로 신발을 벗고 잤다.');
  state.endDay = state.day;
  syncParty();
  renderHudInv();
  routeScene({ ...c, mood: 'warm' }, lines);
}

/* ---------- 이별 장면 (검문 직전, 동물 동료가 있을 때만) ---------- */
const PET_FAREWELL_LINES = {
  give: { cat: '휴게소에 남겠다는 노부부가 고양이를 받아 안았다.', kongi: '휴게소에 남겠다는 노부부가 콩이의 목줄을 받아 쥐었다.' },
  free: '뒤돌아보지 않으려고 했다. 세 걸음 만에 뒤를 돌아봤다.',
  hideOk: '가방 속에서 작게 우는 소리를 모두 못 들은 척해 주었다.',
  hideFail: { cat: '방호복이 가방을 열었다. 고양이가 품에서 떨어져 나갔다.', kongi: '방호복이 가방을 열었다. 콩이가 품에서 떨어져 나갔다.' },
};

function renderPetFarewell() {
  if (!['cat', 'kongi'].some(partyWith)) { next(); return; }
  const id = partyWith('cat') ? 'cat' : 'kongi';
  const d = PET_FAREWELL;
  state.time = d.time;
  setHud(3);
  setMood(d.mood);
  showScene(`
    <h2 class="q-text">${storyLines(d.text).map((l) => `<span class="q-line">${l}</span>`).join('')}</h2>
    <div class="choices" id="choices">
      <button class="choice" data-c="give">휴게소 사람에게 맡긴다</button>
      <button class="choice" data-c="free">철조망 밖에 풀어 준다</button>
      <button class="choice" data-c="hide">몰래 가방에 숨긴다</button>
    </div>
  `, '', { photo: d.image, cap: 0.42 });
  setScenePhoto(d.image);
  document.getElementById('choices').addEventListener('click', (e) => {
    const b = e.target.closest('.choice');
    if (!b || state.locked) return;
    state.locked = true;
    $app.querySelectorAll('.choice').forEach((x) => { x.disabled = true; });
    resolvePetFarewell(id, b.dataset.c);
  });
}

function resolvePetFarewell(id, choice) {
  let text;
  const letGo = () => {
    partyBook()[id] = 'gone';
    if (id === 'cat') { removeFrom(state.items, 'cat'); addTo(state.lostItems, 'cat'); }
  };
  if (choice === 'give') {
    letGo();
    addTo(state.flags, 'petGiven');
    state.ending = 'petLeft';
    addMemory(`${PARTY[id].name}${objParticle(PARTY[id].name)} 휴게소에 맡기고 검문소로 향했다.`, 10);
    text = PET_FAREWELL_LINES.give[id];
  } else if (choice === 'free') {
    letGo();
    addTo(state.flags, 'petFreed');
    state.ending = 'petLeft';
    addMemory(`철조망 밖에 ${PARTY[id].name}${objParticle(PARTY[id].name)} 풀어 주고 검문소에 들어갔다.`, 10);
    text = PET_FAREWELL_LINES.free;
  } else {
    const ok = rollCheck({ stat: 'calm', target: 55 });
    addTo(state.flags, 'petHidden');
    if (ok) {
      state.ending = 'camp';
      addMemory('가방 속에 숨겨 함께 검문소를 통과했다.', 10);
      text = PET_FAREWELL_LINES.hideOk;
    } else {
      letGo();
      addTo(state.flags, 'petHideFail');
      state.ending = 'petLeft';
      addMemory(`가방을 연 방호복에게 ${PARTY[id].name}${objParticle(PARTY[id].name)} 빼앗겼다.`, 10);
      text = PET_FAREWELL_LINES.hideFail[id];
    }
  }
  state.petResolved = true;
  syncParty();
  renderHudInv();
  showChoiceResult(esc(text)); // 일지에는 다시 쓰지 않음 (결말 일지 · 회상 카드에 남음)
  document.getElementById('choices').parentNode.insertAdjacentHTML('beforeend', `<div class="actions"><button class="btn" id="petNext">${TEXT.next}</button></div>`);
  const b = document.getElementById('petNext');
  b.addEventListener('click', next, { once: true });
  revealButton(b);
}

/* ---------- ⛴️ 승선 · 떠나는 배 ---------- */
function renderRiverBoard() {
  const r = RIVER_BOARD;
  const slow = ['lateStart', 'riverSlow', 'riverSlow2'].filter((f) => state.flags.includes(f)).length;
  if (slow >= 2) { // 정오에 늦음 → 체육관 헬기로 마지막 기회
    addTo(state.flags, 'boatMissed');
    addMemory('부산행 배를 눈앞에서 놓쳤다.', 9);
    routeScene({ ...r, mood: 'lonely' }, [r.missed, r.missedNext]);
    return;
  }
  if (quarantineGate()) return;
  state.ending = state.flags.includes('repliedMom') ? 'kimchi' : partyWith('kongi') ? 'kongiSea' : 'lateReply';
  state.endDay = r.day;
  addMemory('부산행 마지막 배에 올랐다.', 10);
  const lines = [r.board];
  if (state.flags.includes('heardMomVoice')) lines.push('다음 날 아침, 부산 부두에서 들은 목소리는 음성 메시지와 똑같았다.');
  routeScene({ ...r, mood: 'warm' }, lines);
}

function renderLastRun() {
  const L = LAST_RUN;
  state.time = L.time;
  setHud(3);
  setMood(L.mood, L.moodFx);
  showScene(`<h2 class="q-text"><span class="q-line">${L.text}</span></h2><div id="gymBox"></div>`, '', { photo: L.image, cap: 0.36 });
  setScenePhoto(L.image);
  const box = document.getElementById('gymBox');
  runMinigame(box, { type: 'run', stat: 'stamina', bat: state.items.includes('bat'), goalLabel: '체육관 문까지', bg: 'gym', intro: '체육관 문까지 달려라', fallback: GYM_DOOR.check }).then((ok) => {
    if (!box.isConnected) return;
    if (!ok) {
      die('chase');
      box.insertAdjacentHTML('afterend', `<p class="choice-result death" role="status">💀 ${DEATH_CAUSES.chase.finalText}</p>`);
      setTimeout(endGame, DEATH_TEXT_MS);
      return;
    }
    if (quarantineGate()) return;
    state.ending = 'boatGone';
    addMemory('배를 놓치고 닷새를 걸어 체육관 헬기에 올랐다.', 10);
    box.insertAdjacentHTML('beforeend', `<p class="gym-result" role="status">${esc(L.success)}</p><div class="actions"><button class="btn" id="gymNext">${TEXT.next}</button></div>`);
    const b = document.getElementById('gymNext');
    b.addEventListener('click', next, { once: true });
    revealButton(b);
  });
}
