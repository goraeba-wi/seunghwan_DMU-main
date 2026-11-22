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
  const base = r.game || { ...DOOR_SCENE.choices.find((c) => c.setsFlag === 'barricade').minigame, intro: '가구를 끌어 현관을 막아라!' };
  const def = { ...base, harder: state.flags.includes('fortified') ? 0.85 : 1 };
  runMinigame(host, def).then((ok) => {
    const lines = [];
    if (ok) {
      lines.push(r.success);
      if (partyWith('harin')) lines.push(RAID_LINES.harin[step.i]);
      if (partyWith('cat')) lines.push(RAID_LINES.cat[step.i]);
      if (state.flags.includes('fortified')) lines.push(RAID_LINES.fortified[step.i]);
      state.raidsWon = (state.raidsWon || 0) + 1;
    } else {
      applyEffects({ health: -15, mind: -10 });
      addTo(state.flags, 'raidLoss');
      lines.push(RAID_LINES.loss[step.i]);
      addMemory(['습격 날 밤, 1401호 아저씨가 돌아오지 못했다.', '습격 날 밤, 14층 아저씨를 잃었다.', '마지막 습격에서 옆집 아주머니를 잃었다.'][step.i], 8);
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
  routeScene(STAY_END, [STAY_END.text]);
}

/* ---------- 🛂 검문 ---------- */
function renderCheckpoint() {
  if (quarantineGate()) return;
  const c = CHECKPOINT;
  const pets = ['cat', 'kongi'].filter(partyWith);
  const lines = [...c.text];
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
  lines.push(c.pass);
  if (partyWith('minjae') || partyWith('harin')) lines.push(c.others);
  state.endDay = state.day;
  syncParty();
  renderHudInv();
  routeScene({ ...c, mood: 'warm' }, lines);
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
  routeScene({ ...r, mood: 'warm' }, [r.board]);
}

function renderLastRun() {
  const L = LAST_RUN;
  state.time = L.time;
  setHud(3);
  setMood(L.mood, L.moodFx);
  showScene(`<h2 class="q-text"><span class="q-line">${L.text}</span></h2><div id="gymBox"></div>`, '', { photo: L.image, cap: 0.36 });
  setScenePhoto(L.image);
  const box = document.getElementById('gymBox');
  runMinigame(box, { type: 'run', stat: 'stamina', bat: state.items.includes('bat'), goalLabel: '🚪 체육관 문까지', intro: '좌우 버튼을 번갈아 눌러 달려라!', fallback: GYM_DOOR.check }).then((ok) => {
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
