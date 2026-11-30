// Z-DAY · 시작
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 시작 ---------- */

friend = readFriendResult();
// 메인 사이트의 [생존 시작] → /z-day?start=1 : 타이틀을 건너뛰고 🎧 이어폰 화면 (새로고침하면 타이틀이 나오게 주소에서 뺌)
{
  const qs = new URLSearchParams(location.search);
  if (qs.get('start') === '1') {
    qs.delete('start');
    const rest = qs.toString();
    try { history.replaceState(null, '', `${location.pathname}${rest ? `?${rest}` : ''}${location.hash}`); } catch (e) { /* 주소를 못 바꿔도 진행 */ }
    renderEarphone();
  } else {
    renderStart();
  }
}

/* ---------- FAMILY SITE: 바깥 누름 · Esc 로 닫기 ---------- */
document.addEventListener('click', (e) => {
  const d = document.getElementById('familySite');
  if (d && d.open && !d.contains(e.target)) d.removeAttribute('open');
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const d = document.getElementById('familySite');
  if (d && d.open) d.removeAttribute('open');
});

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
