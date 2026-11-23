// Z-DAY · 시작
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 시작 ---------- */

friend = readFriendResult();
renderStart();

/* ---------- 탭을 닫기 직전: 마지막 장면 지점 기록 ---------- */
function reportQuitPoint() {
  if (!state || !state.steps) return;
  const step = state.steps[state.index];
  if (!step || step.kind === 'result') return;
  gaEvent('quit_point', { scene_id: step.key || step.kind, day: state.day });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') reportQuitPoint();
});
window.addEventListener('pagehide', reportQuitPoint);
