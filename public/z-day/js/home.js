// Z-DAY · 집 안 파트: 사진 속 짐 싸기 · 📻 라디오 주파수 · 선택지 미니게임(바리케이드) · ④ 추격 · 🩹 응급처치
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 짐 싸기 v2: 사진 속 물건을 직접 탭 ----------
 *  15초 · 가방 5칸 · 2칸 아이템 · 다시 누르면 빼기 · [출발]. 가방 바의 아이템을 누르면 빼기
 *  [목록으로 보기] → 예전 카드 방식 (타이머는 계속)
 */
function renderPacking(step) {
  state.day = PACKING.day;
  state.time = PACKING.time;
  state.packing = true; // 타이머 중엔 📓 · ⚙️ 비활성화 (가방 바는 빼기용으로 열어 둠)
  setHud(step.stage);
  setMood(PACKING.mood);

  const ids = Object.keys(PACKING.spots);
  const spots = ids.map((id) => ({ x: PACKING.spots[id][0], y: PACKING.spots[id][1], label: `${ITEMS[id].name} (${ITEMS[id].size}칸)` }));
  const packed = [];
  const endAt = Date.now() + PACKING.seconds * 1000;
  let view = 'photo';
  let finished = false;
  let lineTimer = null;

  const left = () => PACKING.slots - bagUsed(packed);
  const $ = (id) => document.getElementById(id);

  // 화면 갱신 (지금 보기 방식에 맞춰)
  const sync = () => {
    renderBag(packed);
    if (view === 'photo') {
      document.querySelectorAll('#app .spot').forEach((b) => {
        const on = packed.includes(ids[Number(b.dataset.i)]);
        b.classList.toggle('packed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const l = $('packLeft');
      if (l) l.textContent = `남은 칸 ${left()}`;
    } else {
      const used = bagUsed(packed);
      $('packSlotRow').innerHTML = Array.from({ length: PACKING.slots }, (_, i) => `<i class="${i < used ? 'full' : ''}"></i>`).join('');
      $('packSlotText').textContent = `남은 칸 ${left()}`;
      $app.querySelectorAll('.pack-item').forEach((card) => {
        const isIn = packed.includes(card.dataset.id);
        card.setAttribute('aria-pressed', String(isIn));
        card.disabled = !isIn && ITEMS[card.dataset.id].size > left();
      });
    }
  };

  const say = (text, warn) => {
    const l = $('packLine');
    if (!l) return;
    l.textContent = text;
    l.classList.toggle('warn', !!warn);
    clearTimeout(lineTimer);
    if (warn) lineTimer = setTimeout(() => { if (l.isConnected) { l.textContent = PACKING.photoLine; l.classList.remove('warn'); } }, 1400);
  };

  // 챙기기 / 빼기. from: 날아가기 시작할 요소 (사진 속 핫스팟)
  const toggle = (id, from) => {
    if (finished) return;
    if (packed.includes(id)) {
      removeFrom(packed, id);
      sync();
      return;
    }
    if (ITEMS[id].size > left()) {
      say(PACKING.fullLine, true);
      if (from) { from.classList.remove('nope'); void from.offsetWidth; from.classList.add('nope'); }
      return;
    }
    packed.push(id);
    sync();
    if (from) flyToBag(id, from);
  };

  // 가방 바의 아이템을 누르면 빼기
  packBagRemove = (id) => { if (packed.includes(id)) toggle(id); };
  updateJournalBtn();

  const renderPhoto = () => {
    view = 'photo';
    clearScenePhoto();
    show(`
      <div class="pk2">
        <div class="pk2-photo" id="pkPhoto">${spotPicHtml(PACKING.image, spots)}</div>
        <button type="button" class="pk2-list" id="packList">📋 ${PACKING.listButton}</button>
        <div class="pk2-foot">
          <div class="pk2-row">
            <div class="pack-timer" id="packTimer"><b id="packSec">${Math.max(0, Math.ceil((endAt - Date.now()) / 1000))}</b>초</div>
            <span class="pk2-left" id="packLeft"></span>
            <button class="btn" id="packGo">${PACKING.goButton}</button>
          </div>
          <p class="pk2-line" id="packLine" role="status">${PACKING.photoLine}</p>
        </div>
      </div>`, 'scene packing2');
    const pic = $app.querySelector('.spot-pic');
    $app.querySelectorAll('.spot').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    bindSpotPic(pic, spots, (i, btn) => {
      if (btn) { btn.classList.remove('glow'); void btn.offsetWidth; btn.classList.add('glow'); }
      toggle(ids[i], btn);
    });
    $('packGo').addEventListener('click', finish);
    $('packList').addEventListener('click', renderList);
    layoutPack();
    loadImage(PACKING.image).then(() => { if (pic.isConnected) { pic.style.setProperty('--ar', String(imgRatio[PACKING.image] || 0.747)); layoutPack(); } });
    sync();
  };

  const renderList = () => {
    view = 'list';
    showScene(`
      <h2 class="q-text">${storyText(PACKING.text)}</h2>
      <p class="pack-urge">${PACKING.urge}</p>
      <div class="pack-bar">
        <div class="pack-timer" id="packTimer"><b id="packSec">${Math.max(0, Math.ceil((endAt - Date.now()) / 1000))}</b>초</div>
        <div class="pack-slots">
          <span class="pack-slot-row" id="packSlotRow" aria-hidden="true"></span>
          <span id="packSlotText"></span>
        </div>
      </div>
      <div class="pack-grid" id="packGrid">
        ${PACKING.items.map((id) => {
          const it = ITEMS[id];
          return `
          <button type="button" class="pack-item" data-id="${id}" aria-pressed="false">
            <span class="pack-emoji" aria-hidden="true">${it.emoji}</span>
            <span class="pack-info">
              <span class="pack-name">${esc(it.name)} <small>${it.size}칸</small></span>
              <span class="pack-desc">${esc(it.desc)}</span>
            </span>
          </button>`;
        }).join('')}
      </div>
      <div class="actions">
        <button class="btn" id="packGo">${PACKING.goButton}</button>
      </div>
    `, 'packing', { photo: PACKING.image, cap: 0.28 });
    setScenePhoto(PACKING.image, PACKING.imageFocus);
    $('packGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.pack-item');
      if (card && !card.disabled) toggle(card.dataset.id);
    });
    $('packGo').addEventListener('click', finish);
    sync();
  };

  // 3초마다 아직 안 챙긴 물건 하나가 살짝 반짝임 (연출용 난수)
  const hint = setInterval(() => {
    if (view !== 'photo' || finished) return;
    const rest = [...$app.querySelectorAll('.spot:not(.packed)')];
    if (!rest.length) return;
    const b = rest[Math.floor(Math.random() * rest.length)];
    b.classList.remove('hint');
    void b.offsetWidth;
    b.classList.add('hint');
  }, PACKING.hintMs);

  const timer = setInterval(() => {
    const sec = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const s = $('packSec');
    if (s) s.textContent = sec;
    const t = $('packTimer');
    if (t) t.classList.toggle('warn', sec <= PACKING.warnAt);
    if (sec <= 0) finish();
  }, 200);

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    clearInterval(hint);
    clearTimeout(lineTimer);
    packBagRemove = null;
    window.removeEventListener('resize', layoutPack);
    state.packing = false;
    addTo(state.items, packed);
    if (packed.includes('cat')) addMoment('🐱 15초 짐 싸기에서 반려묘를 가방에 넣었다', { cat: true });
    state.answered += 1;
    renderHudInv();
    next(); // 정문 봉쇄
  }

  window.addEventListener('resize', layoutPack);
  renderPhoto();
}

// 사진 크기: 세로 화면은 화면 높이의 70% 이상 (폭보다 넓으면 좌우로 밀어서 봄), 가로 화면은 남는 높이 전부
function layoutPack() {
  const box = document.getElementById('pkPhoto');
  if (!box) return;
  const pic = box.querySelector('.spot-pic');
  const foot = $app.querySelector('.pk2-foot');
  const ar = imgRatio[PACKING.image] || 0.747;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const bagH = $bag.hidden ? 0 : $bag.getBoundingClientRect().height;
  const avail = H - hudHeight() - bagH - (foot ? foot.offsetHeight : 0) - 6;
  let h;
  if (isPortrait()) h = Math.min(avail, Math.max(H * 0.7, W / ar));
  else h = Math.min(avail, (W * 0.9) / ar);
  h = Math.max(200, Math.round(h));
  pic.style.height = `${h}px`;
  pic.style.width = `${Math.round(h * ar)}px`;
  box.style.height = `${h}px`;
  box.scrollLeft = Math.max(0, (box.scrollWidth - box.clientWidth) / 2);
}

// 탭한 물건이 빛나며 가방 바의 칸으로 날아감 (짐 싸기는 빨라야 해서 일반 획득 연출 대신)
function flyToBag(id, from) {
  const slot = [...$bagSlots.querySelectorAll(`.slot[data-id="${id}"]`)].pop();
  if (!slot || !from || REDUCED_MOTION) return;
  const a = from.getBoundingClientRect();
  const b = slot.getBoundingClientRect();
  const fly = document.createElement('div');
  fly.className = 'pk-fly';
  fly.textContent = ITEMS[id].emoji;
  fly.style.left = `${a.left + a.width / 2}px`;
  fly.style.top = `${a.top + a.height / 2}px`;
  document.body.appendChild(fly);
  slot.classList.add('incoming');
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const done = () => { fly.remove(); slot.classList.remove('incoming'); };
  if (!fly.animate) { done(); return; }
  fly.animate([
    { transform: 'translate(-50%, -50%) scale(1.4)', opacity: 1, filter: 'brightness(1.8)' },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 0.9, filter: 'brightness(1)' },
  ], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.7, 1)' }).finished.then(done, done);
}

/* ---------- 📻 라디오 주파수 ---------- */

function renderRadio() {
  const r = RADIO;
  const host = showGameScene(r);
  const pb = state.items.includes('powerbank');
  runMinigame(host, { ...r.game, extraSeconds: pb ? r.powerbankSeconds : 0, note: pb ? r.powerbankText : '' }).then((ok) => {
    const out = ok ? r.success : r.fail;
    applyEffects(out.effects);
    addTo(state.flags, out.setsFlag);
    renderHudInv();
    showSceneNext(host, out.text, ok);
  });
}

/* ---------- 선택지 미니게임 (예: [공구함] 바리케이드 쌓기) ----------
 *  성공: 선택지 원래 효과 · 플래그 · 결과 + minigame.success / 실패: minigame.fail 만 (플래그 없음)
 */
function runChoiceMinigame(picked, btn) {
  const mg = picked.minigame;
  const choices = document.getElementById('choices');
  choices.hidden = true;
  choices.insertAdjacentHTML('afterend', '<div class="mg-host" id="mgHost"></div>');
  const host = document.getElementById('mgHost');
  revealButton(host);
  runMinigame(host, mg).then((ok) => {
    choices.hidden = false;
    host.remove();
    let text;
    if (ok) {
      applyChoice(picked, btn);
      applyEffects(mg.success && mg.success.effects);
      text = (mg.success && mg.success.resultText) || picked.resultText;
    } else {
      applyEffects(mg.fail && mg.fail.effects);
      text = mg.fail && mg.fail.resultText;
    }
    renderHudInv();
    recordChoiceMoment(ok ? picked : { ...picked, setsFlag: null }, false);
    state.answered += 1;
    showChoiceResult(`<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> ${esc(text || '')}`);
    setTimeout(next, RESULT_TEXT_MS);
  });
}

/* ---------- ④ 문을 열어봤는데 좀비: 뿌리치기 → 달리기 → 도망칠 곳 → 숨죽이기 ---------- */

// 앞에서부터 불러지는 사진 키 (파일이 없으면 다음 것)
function firstImage(keys) {
  const list = keys.filter((k) => SCENE_IMAGES[k]);
  return list.reduce((p, k) => p.then((got) => got || loadImage(k).then((ok) => (ok ? k : null))), Promise.resolve(null));
}

// 추격 장면 한 칸: 사진 · 무드 · 본문 + 미니게임 자리
function chasePhase(ph) {
  setMood(ph.mood, ph.moodFx || {});
  showScene(`
    <h2 class="q-text"><span class="q-line">${ph.text}</span></h2>
    <div class="mg-host" id="mgHost"></div>
  `, 'mg-scene', { photo: ph.image[0], cap: 0.42 });
  firstImage(ph.image).then((k) => { if (k) setScenePhoto(k); });
  return document.getElementById('mgHost');
}

// 결과 한 줄 + [계속] → Promise
function chaseResult(host, text, ok) {
  return new Promise((resolve) => {
    const tag = ok == null ? '' : `<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> `;
    host.insertAdjacentHTML('afterend', `
      <p class="choice-result" role="status">${tag}${esc(text)}</p>
      <div class="actions"><button class="btn" id="chaseNext">${TEXT.next}</button></div>`);
    const b = document.getElementById('chaseNext');
    b.addEventListener('click', () => resolve(), { once: true });
    b.focus({ preventScroll: true });
    revealButton(b);
  });
}

function applyOut(out) {
  applyEffects(out.effects);
  addStatus(out.addStatus);
  renderHudInv();
}

async function runZombieChase(staminaBefore) {
  const z = ZOMBIE_CHASE;
  state.locked = true;
  updateJournalBtn();
  // 1. 뿌리치기
  let host = chasePhase(z.grab);
  let ok = await runMinigame(host, z.grab.game);
  if (!ok && staminaBefore < z.deathBelow) {
    applyEffects(z.grab.fail.effects);
    die(z.deathCause);
    addMoment(`💀 ${dateLabel(state.day)} · 문을 열어본다`, { death: true });
    renderHudInv();
    host.insertAdjacentHTML('afterend', `<p class="choice-result death" role="status">💀 ${DEATH_CAUSES[z.deathCause].finalText}</p>`);
    setTimeout(endGame, DEATH_TEXT_MS);
    return;
  }
  applyOut(ok ? z.grab.success : z.grab.fail);
  await chaseResult(host, (ok ? z.grab.success : z.grab.fail).text, ok);
  addTo(state.flags, z.flag);
  // 2. 달리기
  host = chasePhase(z.run);
  ok = await runMinigame(host, z.run.game);
  applyOut(ok ? z.run.success : z.run.fail);
  await chaseResult(host, (ok ? z.run.success : z.run.fail).text, ok);
  // 3. 도망칠 곳 (3초, 넘기면 계단 아래로)
  const safe = await chaseEscape();
  // 4. 숨죽이기 (1301호로 갔으면 건너뜀)
  if (!safe) {
    host = chasePhase(z.hide);
    ok = await runMinigame(host, z.hide.game);
    applyOut(ok ? z.hide.success : z.hide.fail);
    await chaseResult(host, (ok ? z.hide.success : z.hide.fail).text, ok);
  }
  // 5. 집으로
  setMood('unease');
  showScene(`
    <h2 class="q-text"><span class="q-line">${z.end}</span></h2>
    <div class="actions"><button class="btn" id="sceneNext">${TEXT.next}</button></div>
  `, '', { photo: 'handle', cap: 0.42 });
  setScenePhoto('handle');
  state.answered += 1;
  const b = document.getElementById('sceneNext');
  b.addEventListener('click', next);
  revealButton(b);
}

function chaseEscape() {
  const e = ZOMBIE_CHASE.escape;
  setMood(e.mood);
  const choices = e.choices.filter((c) => meets(c.requires));
  showScene(`
    <h2 class="q-text"><span class="q-line">${e.text}</span></h2>
    <div class="choices" id="choices">
      ${choices.map((c, i) => `
        <button class="choice${c.requires ? ' secret' : ''}" data-i="${i}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body"><span>${c.text}</span></span>
          ${choiceBarsHtml(c)}${checkIconHtml(c.check && c.check.stat)}
        </button>`).join('')}
    </div>
  `, '', { photo: e.image[0], cap: 0.42 });
  firstImage(e.image).then((k) => { if (k) setScenePhoto(k); });
  return new Promise((resolve) => {
    let done = false;
    const pick = async (i) => {
      if (done) return;
      done = true;
      stopChoiceTimer();
      const c = choices[i];
      const btns = [...$app.querySelectorAll('.choice')];
      btns.forEach((b, k) => { b.disabled = true; b.classList.add(k === i ? 'picked' : 'dim'); });
      let ok = true;
      if (c.check) {
        ok = rollCheck(c.check);
        await judgeBelowChoices(c.check.stat, ok);
      }
      const out = ok ? c.success : c.fail;
      applyEffects(c.safe ? c.effects : null);
      applyOut(out);
      await chaseResult(document.getElementById('choices'), out.text, c.check ? ok : null);
      resolve(!!c.safe);
    };
    $app.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.i))));
    startChoiceTimer(e.seconds * 1000, () => pick(0));
  });
}

/* ---------- 🩹 응급처치 ----------
 *  긁힌 상처가 생겼을 때 💊 가 있으면 다음 단계로 넘어가기 전에 이 화면 (게임 전체 공통, renderStep 에서)
 *  붕대 경로 따라 그리기 2번 기회. 성공: 상처 제거 · 💊 소모 · ❤️ +5 / 모두 실패: 💊 소모 · 상처 남음
 */
async function renderFirstAid() {
  const f = FIRST_AID;
  setHud(3);
  showScene(`
    <h2 class="q-text"><span class="q-line">${f.text}</span></h2>
    <div class="mg-host" id="mgHost"></div>
  `, 'mg-scene', { photo: bgPhoto.key, cap: 0.36 });
  let host = document.getElementById('mgHost');
  let ok = false;
  for (let t = 0; t < f.tries && !ok; t += 1) {
    if (t > 0) {
      host.insertAdjacentHTML('beforebegin', `<p class="choice-result" role="status"><b class="judge-tag fail">실패</b> ${esc(f.retryText)}</p>`);
      host.innerHTML = '';
    }
    ok = await runMinigame(host, f.game);
    if (!host.isConnected) return;
  }
  state.firstAidPending = false;
  useItem('firstAid', null);
  if (ok) {
    removeFrom(state.status, 'scratched');
    applyEffects(f.success.effects);
    addMoment(`💊 ${dateLabel(state.day)} · ${f.success.text}`, { item: true });
  } else {
    addMoment(state.scratchFrom === 'gym' ? '🩸 닫히는 체육관 문틈에 팔을 긁혔다' : `🩸 ${dateLabel(state.day)} 새벽 · 팔에 긁힌 상처가 남았다`, { scratch: true });
  }
  renderHudInv();
  host.insertAdjacentHTML('afterend', `
    <p class="choice-result" role="status"><b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> ${esc(ok ? f.success.text : f.fail.text)}</p>
    <div class="actions"><button class="btn" id="aidNext">${TEXT.next}</button></div>`);
  const b = document.getElementById('aidNext');
  b.addEventListener('click', () => renderStep());
  b.focus({ preventScroll: true });
  revealButton(b);
}
