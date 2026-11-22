// Z-DAY · 탈출 파트 화면: 선택지 미니게임 공통 · 편의점 창고 자물쇠 · 야간 경계
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 선택지 미니게임 (선택 직후, 결과 문구 전) ----------
 *  선택지 목록 자리에서 진행 → 결과에 따라 success / fail 을 선택지에 덮어쓴 뒤 평소처럼 결과 처리 (onChoose)
 */
function playChoiceMinigame(picked) {
  const mg = picked.minigame;
  const choices = document.getElementById('choices');
  choices.hidden = true;
  choices.insertAdjacentHTML('afterend', '<div class="mg-host" id="mgHost"></div>');
  const host = document.getElementById('mgHost');
  revealButton(host);
  const def = {
    ...mg,
    harder: mg.lateHarder && state.flags.includes('lateStart') ? LATE_HARDER : 1,
    bigLight: !!mg.lightItem && state.items.includes(mg.lightItem),
  };
  if (def.type === 'light' && !def.bigLight) achState().darkTry = true; // 도전 과제: 손전등 없이 선로
  return runMinigame(host, def).then((ok) => {
    choices.hidden = false;
    host.remove();
    return { ok, picked: mergeOutcome(picked, ok ? mg.success : mg.fail) };
  });
}

// 선택지 + 결과 덮어쓰기 (plus 는 효과에 더하고, textAfter 는 결과 문구 뒤에 붙임)
function mergeOutcome(picked, over) {
  const o = resolve(over || {});
  const out = { ...picked, ...o, minigame: null, variants: null };
  if (o.plus) {
    out.effects = { ...(picked.effects || {}), ...(o.effects || {}) };
    Object.entries(o.plus).forEach(([k, v]) => { out.effects[k] = (out.effects[k] || 0) + v; });
  }
  if (o.textAfter) out.resultText = [out.resultText, o.textAfter].filter(Boolean).join(' ');
  return out;
}

/* ---------- 편의점 창고 자물쇠 ---------- */

function renderStoreroom() {
  const s = STOREROOM;
  const host = showGameScene(s);
  runMinigame(host, { ...s.game, code: state.lockCode, prefill: state.flags.includes('hasClue') }).then(async (ok) => {
    state.locked = false;
    updateJournalBtn();
    const mg = host.querySelector('.mg');
    if (ok && mg && Number(mg.dataset.used) <= 2) unlockAch('safeCracker'); // 두 번 안에 열기
    const out = ok ? s.success : s.fail;
    addMemory(ok ? '편의점 창고 자물쇠를 열었다.' : '창고 자물쇠는 끝내 열리지 않았다.', ok ? 5 : 3);
    applyEffects(out.effects);
    addTo(state.flags, out.setsFlag);
    if (out.supply) gainSupply('🥫', '창고 통조림', out.supply);
    if (out.addItem) await gainItems(out.addItem); // 가방이 차 있으면 버리기 흐름
    renderHudInv();
    if (host.isConnected) showSceneNext(host, out.text, ok);
  });
}

/* ---------- 야간 경계 ---------- */

function renderWatch() {
  const w = NIGHT_WATCH;
  const host = showGameScene(resolve(w));
  runMinigame(host, w.game).then((ok) => {
    const out = ok ? w.success : w.fail;
    addMemory(ok ? '민재와 밤새 창가를 지켰다.' : '그림자를 놓쳤다. 민재가 대신 뛰쳐나갔다.', 4);
    applyEffects(out.effects);
    addTo(state.flags, out.setsFlag);
    addRel(out.rel);
    renderHudInv();
    showSceneNext(host, out.text, ok);
  });
}
