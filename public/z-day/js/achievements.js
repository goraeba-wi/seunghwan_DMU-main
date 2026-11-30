// Z-DAY · 도전 과제 (localStorage) · 시작 화면 목록 · 결과 화면 "새 업적"
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  이번 판의 진행 상태는 state.ach (이어하기 저장에 함께 들어감)
//   { judgeFails, mgPlayed, mgFailed, harin, darkTry, newly: [이번 판에 새로 딴 id] }
'use strict';

function newAchProgress() {
  return { judgeFails: 0, mgPlayed: 0, mgFailed: 0, harin: 0, darkTry: false, newly: [] };
}

function loadAch() {
  try {
    const a = JSON.parse(window.localStorage.getItem(ACH_KEY) || 'null');
    if (a && a.got && typeof a.got === 'object') return { got: a.got };
  } catch (e) { /* 저장소를 못 쓰면 이번 판만 */ }
  return { got: {} };
}

function saveAch(a) {
  try { window.localStorage.setItem(ACH_KEY, JSON.stringify(a)); } catch (e) { /* 저장 실패는 무시 */ }
}

function achCount(a = loadAch()) {
  return ACHIEVEMENTS.filter((x) => a.got[x.id]).length;
}

// 진행 상태 (예전 저장에는 없을 수 있음)
function achState() {
  if (!state) return newAchProgress();
  if (!state.ach) state.ach = newAchProgress();
  return state.ach;
}

// 업적 달성: 처음이면 저장하고 이번 판 "새 업적" 목록에 넣음
function unlockAch(id) {
  if (!ACHIEVEMENTS.some((x) => x.id === id)) return;
  const a = loadAch();
  if (a.got[id]) return;
  a.got[id] = new Date().toISOString().slice(0, 10);
  saveAch(a);
  const p = achState();
  if (!p.newly.includes(id)) p.newly.push(id);
}

// 게임 중 기록 (판정 실패 · 미니게임 결과 · 하린이의 도움)
function achNoteJudge(ok) { if (!ok) achState().judgeFails += 1; }
function achNoteMinigame(ok) { const p = achState(); p.mgPlayed += 1; if (!ok) p.mgFailed += 1; }

// 이야기가 끝났을 때 확인하는 업적 (결과 화면에서 한 번)
function checkEndAchievements(endingId, dex) {
  const p = achState();
  if (p.checked) return;
  p.checked = true;
  const result = ENDINGS[endingId].result;
  const rescued = result === 'rescued';
  const has = (f) => state.flags.includes(f);
  if (p.darkTry && state.deathCause !== 'darkness') unlockAch('darkPass');
  if (rescued && p.judgeFails === 0) unlockAch('steadyHand');
  if (rescued && state.items.includes('cat')) unlockAch('withCat');
  if (p.harin + (has('harinTunnel') ? 1 : 0) >= 2) unlockAch('harinDebt');
  if (state.day >= RESCUE_DAY && !state.supplyHitZero) unlockAch('wellFed');
  if (rescued && state.panics > 0) unlockAch('afterPanic');
  if (p.mgPlayed > 0 && p.mgFailed === 0) unlockAch('flawless');
  if (rescued && has('lateStart')) unlockAch('dryDays');
  if (foundCount(dex) >= ENDING_ORDER.length) unlockAch('allEndings');
}

// 결과 화면: 이번 판에 새로 딴 업적
function newAchHtml() {
  const ids = achState().newly;
  if (!ids.length) return '';
  return `
    <div class="card ach-new" role="status">
      <p class="card-title">새 업적</p>
      ${ids.map((id) => { const x = ACHIEVEMENTS.find((a) => a.id === id); return `<p class="ach-row got"><i aria-hidden="true">${ico('star')}</i><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></p>`; }).join('')}
    </div>`;
}

// 시작 화면 목록: 딴 것은 설명, 못 딴 것은 이름과 흐릿한 힌트
function achListHtml() {
  const a = loadAch();
  return ACHIEVEMENTS.map((x) => {
    const got = !!a.got[x.id];
    // 못 딴 것은 이름을 숨기고 힌트 한 줄만
    return `<p class="ach-row${got ? ' got' : ''}"><i aria-hidden="true">${got ? ico('star') : ico('lock')}</i><b>${got ? esc(x.name) : '???'}</b><span>${esc(got ? x.desc : x.hint)}</span></p>`;
  }).join('');
}

function openAchPanel() {
  document.getElementById('achCap').textContent = `${achCount()}/${ACHIEVEMENTS.length}`;
  document.getElementById('achList').innerHTML = achListHtml();
  openSheet(document.getElementById('achPanel'));
}
