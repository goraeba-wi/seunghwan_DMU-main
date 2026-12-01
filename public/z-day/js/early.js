// Z-DAY · 앞부분 이벤트 화면: 본문 뒤 미니게임(P1 USB) · 15층 계단 · 옥상 보급 상자 · 글 자리표시
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 창고 비번 · 글 자리표시 ---------- */

// 서로 다른 숫자 3개 (시드)
function makeLockCode() {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const code = [];
  while (code.length < 3) code.push(digits.splice(Math.floor(rand() * digits.length), 1)[0]);
  return code.join('');
}

// 숫자를 읽었을 때 받침이 있는지 (영 일 삼 육 칠 팔)
const DIGIT_BATCHIM = '013678';
function hasBatchim(word) {
  const ch = String(word).slice(-1);
  if (/\d/.test(ch)) return DIGIT_BATCHIM.includes(ch);
  const c = ch.charCodeAt(0);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
}

// {code1} {supplyItem} {item} → 값, 바로 뒤 {을} {이} → 받침에 맞는 조사
function fillText(text, vars = {}) {
  if (!text || !text.includes('{')) return text;
  const values = {
    code1: state && state.lockCode ? state.lockCode[0] : '',
    supplyItem: state ? state.supplyItem : '',
    ...vars,
  };
  return text.replace(/\{(\w+)\}(?:\{(을|이)\})?/g, (m, key, josa) => {
    if (!(key in values)) return m;
    const v = String(values[key]);
    if (!josa) return v;
    const b = hasBatchim(v);
    return v + (josa === '을' ? (b ? '을' : '를') : (b ? '이' : '가'));
  });
}

/* ---------- 공통: 본문 + 미니게임 자리 ---------- */

// 사진은 그대로 두고, 글 영역 자리에 본문과 미니게임
function showGameScene(data, extra = '') {
  state.day = data.day;
  state.time = data.time || '';
  setHud(3);
  setMood(data.mood);
  const lines = storyLines(data.text);
  showScene(`
    <h2 class="q-text">${lines.map((l) => `<span class="q-line">${fillText(l)}</span>`).join('')}</h2>
    <div class="mg-host" id="mgHost"></div>
    ${extra}
  `, 'mg-scene', { photo: data.image, cap: 0.42 });
  setScenePhoto(data.image, data.imageFocus);
  return document.getElementById('mgHost');
}

// 결과 문구 + [다음]
function showSceneNext(host, text, ok) {
  const tag = ok == null ? '' : `<b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> `;
  host.insertAdjacentHTML('afterend', `
    <p class="choice-result" role="status">${tag}${esc(text)}</p>
    <div class="actions"><button class="btn" id="sceneNext">${TEXT.next}</button></div>`);
  const b = document.getElementById('sceneNext');
  b.addEventListener('click', next);
  b.focus({ preventScroll: true });
  revealButton(b);
}

/* ---------- 본문 뒤 미니게임 (P1 USB) ---------- */

function renderQuestionGame(step, q) {
  const host = showGameScene({ ...q, day: state.day });
  if (q.image === 'handle') { // ④ 새벽 현관: 손잡이 · 노크 · 문 긁는 소리
    setTimeout(() => Sound.sfx('knock'), 300);
    setTimeout(() => Sound.sfx('scratch'), 1500);
  }
  setHud(step.stage);
  runMinigame(host, q.minigame).then((ok) => {
    const out = (ok ? q.minigame.success : q.minigame.fail) || {};
    applyEffects(out.effects);
    addTo(state.flags, out.setsFlag);
    renderHudInv();
    state.mgDone[step.key] = true;
    const go = () => {
      if (!host.isConnected) return;
      state.locked = false;
      renderQuestion(step);
    };
    if (!out.text) { go(); return; }
    // 결과 한 줄을 잠깐 보여준 뒤 선택지로
    host.insertAdjacentHTML('afterend', `<p class="choice-result" role="status"><b class="judge-tag ${ok ? 'ok' : 'fail'}">${ok ? '성공' : '실패'}</b> ${esc(out.text)}</p>`);
    if (!ok && out.chase) { // 문이 부서지고 추격 (이 장면의 선택지는 건너뜀)
      setTimeout(() => {
        if (!host.isConnected) return;
        host.parentNode.insertAdjacentHTML('beforeend', `<p class="choice-result door-break" role="status">${esc(out.breakText)}</p>`);
        revealButton(host.parentNode.querySelector('.door-break'));
        setScenePhoto('zombie'); // 부서진 문 너머의 그것
        Sound.sfx('doorBreak');
        shakeScreen(0); // 0.3초 (#app.shake-now)
        setTimeout(() => { if (host.isConnected) runZombieChase(null, { fromRun: true }); }, REDUCED_MOTION ? 900 : 1600);
      }, REDUCED_MOTION ? 1000 : 1800);
      return;
    }
    setTimeout(go, REDUCED_MOTION ? 1200 : 1800);
  });
}

/* ---------- 🏃 15층 계단 ---------- */

function heavyItems() {
  return state.items.filter((id) => itemSize(id) >= 2);
}

function renderStairs() {
  const host = showGameScene(STAIRS);
  const heavy = heavyItems().length;
  const s = STAIRS;
  const game = {
    ...s.game,
    scene: 'stairs',
    floors: s.floors,
    penalty: Math.max(0.2, 1 - heavy * s.heavyPenalty),
    goalLabel: `${s.floors}층까지`,
    fallback: () => state.stats.stamina - heavy * s.fallbackPerHeavy >= s.fallbackMin,
    fallbackStat: 'stamina',
  };
  runMinigame(host, game).then((ok) => {
    if (ok) {
      if (heavy >= 2) unlockAch('porter'); // 2칸 아이템 두 개를 들고 계단 성공
      showSceneNext(host, s.success, true);
      return;
    }
    applyEffects(s.fail.effects);
    // 멈춘 층 = 미니게임 화면의 층 표시 · 진행 막대 (시간 제한 끄기의 대체 판정이면 기본 11층)
    const floor = String(Math.max(2, Math.min(s.floors - 1, (game.result && game.result.floor) || 11)));
    // 2칸 물건을 통째로 잃지 않음: 라면 박스는 절반을 두고 옴(짐 풀기 때 식량 반), 그 밖의 2칸 물건은 끌고 올라오느라 ❤️ -5
    const heavyNow = heavyItems();
    let text = fillText(s.fail.textEmpty, { floor });
    if (heavyNow.includes('ramen')) {
      addTo(state.flags, 'ramenHalf');
      text = fillText(s.fail.textHalf, { floor });
    } else if (heavyNow.length) {
      const it = info(ITEMS, heavyNow[0]);
      applyEffects({ health: -5 });
      text = fillText(s.fail.textHeavy, { item: it.name, floor });
    }
    renderHudInv();
    showSceneNext(host, text, false);
  });
}

/* ---------- 📦 옥상 보급 상자 ---------- */

// 후보: 가지고 있지 않은 도구 + 음식 → 시드로 섞어서 n장
function supplyCandidates(n) {
  const b = SUPPLY_BOX;
  const pool = [
    ...Object.keys(b.tools).filter((id) => !state.items.includes(id))
      .map((id) => ({ key: id, emoji: ITEMS[id].emoji, name: ITEMS[id].name, can: b.tools[id] })),
    ...Object.entries(b.foods).map(([key, f]) => ({ key, emoji: f.emoji, name: f.name, can: `${bowlText(f.supply / MEAL)}`, supply: f.supply })),
  ];
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}

function renderSupply() {
  const b = SUPPLY_BOX;
  const host = showGameScene(b);
  runMinigame(host, b.game).then((ok) => {
    if (ok) unlockAch('firstSupply');
    const cards = supplyCandidates(ok ? 3 : 1);
    state.locked = false;
    updateJournalBtn();
    host.insertAdjacentHTML('afterend', `
      ${ok ? '' : `<p class="choice-result" role="status"><b class="judge-tag fail">실패</b> ${esc(b.spillText)}</p>`}
      <p class="supply-title">${ok ? b.pickTitle : b.spillTitle}</p>
      <div class="supply-cards" id="supplyCards">
        ${cards.map((c, i) => `
          <button type="button" class="supply-card" data-i="${i}">
            <span class="supply-emoji" aria-hidden="true">${ITEM_ICON[c.key] ? itemIco(c.key) : ico(c.supply ? 'bowl' : 'item')}</span>
            <b>${esc(c.name)}</b>
            <span class="supply-can"><small>할 수 있는 것</small>${esc(c.can)}</span>
          </button>`).join('')}
      </div>
      <div class="actions"><button type="button" class="btn btn-ghost" id="supplySkip">${b.skip}</button></div>`);
    const $cards = document.getElementById('supplyCards');
    const skip = document.getElementById('supplySkip');
    revealButton(skip);
    let done = false;
    const finish = (text) => {
      $cards.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      skip.closest('.actions').remove();
      renderHudInv();
      showSceneNext($cards, text);
    };
    const take = async (c, btn) => {
      if (done || state.locked) return;
      done = true;
      state.locked = true;
      updateJournalBtn();
      btn.classList.add('picked');
      let got = true;
      if (c.supply) gainSupply(c.emoji, c.name, c.supply);
      else got = (await gainItems(c.key)).every(Boolean); // 가방이 차 있으면 버리기 흐름
      state.locked = false;
      updateJournalBtn();
      if (!got) {
        finish(b.skipText);
        return;
      }
      addTo(state.flags, 'tookSupply');
      state.supplyItem = `${c.emoji} ${c.name}`;
      finish(fillText(b.tookText, { item: state.supplyItem }));
    };
    $cards.querySelectorAll('.supply-card').forEach((x) => x.addEventListener('click', () => take(cards[Number(x.dataset.i)], x)));
    skip.addEventListener('click', () => {
      if (done || state.locked) return;
      done = true;
      finish(b.skipText);
    });
  });
}
