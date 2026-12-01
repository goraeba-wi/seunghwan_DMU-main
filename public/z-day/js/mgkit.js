// Z-DAY · 미니게임 공통 연출 규칙 (MG KIT). 새로 만들거나 고치는 미니게임은 모두 이 파일의 부품을 쓴다
// (일반 script 태그로 index.html 의 순서대로 로드. minigames.js 보다 먼저. 모양은 css/mgkit.css)
'use strict';

/* ---------- 규칙 ----------
 *  1. 이모지 금지. 사물 · 좀비 · 사람은 회색 실루엣 SVG(MGK_SIL), 아이콘은 js/icons.js 의 선 아이콘(ico)
 *  2. 1인칭: 장면에 맞는 기존 사진을 어둡게 깐 배경(mgkStage 의 photo) + 원근감. 화면 아래 가장자리에 손 · 어두운 소매(hand).
 *     주인공의 몸은 그리지 않는다
 *  3. 빈 상자 테두리 금지. 사진과 섞이는 화면: 비네팅 · 은은한 빛
 *  4. 상태 색: 진행 중 중립(--mgk-ink) · 성공 호박색(--mgk-amber) · 실패 검붉은색(--mgk-ox).
 *     판정 구간은 화면에 보이는 위치와 실제 판정이 정확히 같아야 한다 (보이는 값 = 판정하는 값. CSS 전환으로 늦게 따라가게 하지 않음)
 *  5. 남은 시간은 숫자 대신 화면 위쪽 얇은 줄이 줄어든다(mgkTimer). 음수 · 0.0 같은 숫자는 띄우지 않는다
 *  6. 실패: 화면 흔들림 + 가장자리가 검붉게 번짐 / 성공: 짧은 호박색 빛 (mgkResult, 엔진이 kit 타입이면 자동으로)
 *  7. 버튼은 어둡고 얇은 선(.mgk-btn). 입력은 터치 · 버튼 · 키보드 모두
 *  8. 피 · 상처 표현 없음
 */

const MGK = {
  ink: '#c9c4bc', amber: '#d4a24c', ox: '#7a2222',
};

// 회색 실루엣 (viewBox 0 0 100 100, fill = currentColor). 손 · 소매는 화면 아래 가장자리용 (viewBox 0 0 200 120)
const MGK_SIL = {
  chair: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M14 66 76 56l3 8-62 11z M22 74l-7 20h6l8-19z M68 63l9 26 6-2-8-25z M56 58 52 26l7-1 5 32z M51 27l30-7 2 7-30 7z M40 70l-2 18h5l3-18z"/></svg>',
  hand: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M0 44c18-1 34 1 48 4l2 12c-16 3-32 6-50 8z"/><ellipse cx="57" cy="54" rx="11" ry="9.5" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"><path d="M64 47 81 37M67 51 88 45M67 57 88 59M63 62 79 70M54 46 58 34"/></g></svg>',
  bike: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="66" r="15"/><circle cx="74" cy="66" r="15"/><path d="M27 66 45 44h22l7 22M45 44l7 22H27M52 66l15-22M42 37h9M64 37l4 7"/></g></svg>',
  door: '<svg viewBox="0 0 100 140" aria-hidden="true"><rect x="10" y="6" width="80" height="132" rx="2" fill="currentColor"/><rect x="16" y="12" width="68" height="126" fill="rgba(0,0,0,.35)"/><circle cx="74" cy="78" r="3.5" fill="rgba(255,255,255,.25)"/><rect x="36" y="30" width="28" height="12" rx="1.5" fill="rgba(255,255,255,.18)"/><text x="50" y="39.5" text-anchor="middle" font-size="9" font-family="sans-serif" fill="rgba(20,20,20,.75)" class="mgk-doornum">1502</text></svg>',
  crate: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 38l12-8h52l-12 8z" fill="#3a4530"/><path d="M82 38l12-8v44l-12 8z" fill="#1f2619"/><rect x="18" y="38" width="64" height="44" rx="2" fill="#2c3624"/><path d="M31 38v44M69 38v44" stroke="#1c2315" stroke-width="3.2"/><path d="M18 38h64" stroke="#46523b" stroke-width="1"/></svg>',
  chute: '<svg viewBox="0 0 120 80" aria-hidden="true"><path fill="#8d8f8c" fill-opacity=".55" d="M8 40C20 8 100 8 112 40c-6-6-14-6-20 2-6-8-16-8-22 0-6-8-16-8-22 0-6-8-16-8-22 0-6-8-12-8-18-2z"/><g stroke="#9b9d99" stroke-opacity=".5" stroke-width="1"><path d="M14 38 52 78M36 40l18 38M60 40v38M84 40 66 78M106 38 68 78"/></g></svg>',
  // 1인칭 손: 손전등을 든 오른손 (화면 오른쪽 아래)
  handTorch: '<svg viewBox="0 0 200 120" aria-hidden="true"><path fill="#0f1114" d="M200 120V66l-40-6-40 30 10 30z"/><path fill="#1b1e23" d="M158 58l9 11-37 27-10-8z"/><path fill="#2e3239" d="M58 56l44 20-6 13-44-20z"/><path fill="#3c4149" d="M46 49l15 7-7 15-15-7z"/><path d="M41 52l-3 9" stroke="#9aa0a8" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><path fill="#252930" d="M96 76c3-10 15-15 25-10l11 5c6 3 6 12 0 15l-11 7c-10 5-23 1-25-8z"/><path d="M104 74q7-3 13 1M101 81q7-3 13 1M102 88q7-3 13 1" stroke="#1a1d22" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  // 1인칭 손: 달리는 소매 (화면 왼쪽 아래)
  handSleeve: '<svg viewBox="0 0 200 120" aria-hidden="true"><path fill="#14161a" d="M0 120V70c14-6 30-4 42 6l20 22c6 7 4 16-4 22z"/><path fill="#22252a" d="M44 78c8-8 22-8 28 2 4 7-1 14-8 15l-12 2z"/></svg>',
  // 1인칭 손: 줄을 움켜쥔 두 손 (가운데 아래)
  handsRope: '<svg viewBox="0 0 200 120" aria-hidden="true"><path fill="#0f1114" d="M0 120V82l56-24 32 18-30 44zM200 120V82l-56-24-32 18 30 44z"/><path fill="#1a1d22" d="M54 58l8-4 30 18-6 8zM146 58l-8-4-30 18 6 8z"/><rect x="74" y="56" width="28" height="34" rx="11" transform="rotate(-10 88 73)" fill="#262a30"/><rect x="98" y="62" width="28" height="34" rx="11" transform="rotate(10 112 79)" fill="#262a30"/><g stroke="#1a1d22" stroke-width="2" fill="none" stroke-linecap="round"><path d="M79 62q8-4 16-1M78 70q8-4 16-1M78 78q8-4 16-1" transform="rotate(-10 88 73)"/><path d="M105 68q8-3 16 1M105 76q8-3 16 1M105 84q8-3 16 1" transform="rotate(10 112 79)"/></g></svg>',
};

// 사진 키 → 주소 (SCENE_IMAGES)
function mgkPhotoUrl(key) {
  const im = SCENE_IMAGES[key] || SCENE_IMAGES.p2;
  return SCENE_IMG_BASE + im.file;
}

// 공통 무대: 어둡게 깐 사진 · 비네팅 · 위쪽 얇은 시간 줄. inner 는 무대 위에 얹을 것, hand 는 MGK_SIL 의 손 키
//  size · focus: 사진의 일부만 쓸 때 (사진 속 손 · 물건이 미니게임의 실루엣과 겹치지 않게 잘라 씀)
function mgkStage({ cls = '', photo, focus = '50% 50%', size = 'cover', inner = '', hand = '' }) {
  return `
    <div class="mgk-stage ${cls}">
      <div class="mgk-photo" style="background-image:url('${mgkPhotoUrl(photo)}');background-position:${focus};background-size:${size}"></div>
      ${inner}
      <div class="mgk-vignette"></div>
      ${hand ? `<div class="mgk-hand mgk-hand-${hand}">${MGK_SIL[hand]}</div>` : ''}
      <div class="mgk-time" aria-hidden="true"><i></i></div>
    </div>`;
}

// 남은 시간 줄 (숫자 없음). total: ms. 엔진 countdown 의 left 를 그대로 넘김
function mgkTimer(stage) {
  const bar = stage.querySelector('.mgk-time i');
  return (left, total) => {
    const f = Math.max(0, Math.min(1, left / total));
    bar.style.transform = `scaleX(${f.toFixed(3)})`;
    bar.parentElement.classList.toggle('low', f <= 0.25);
  };
}

// 성공 · 실패 연출 (엔진 finish 가 kit 타입이면 부름)
function mgkResult(game, ok) {
  const stage = game.querySelector('.mgk-stage');
  if (!stage) return;
  stage.classList.remove('mgk-win', 'mgk-lose');
  void stage.offsetWidth;
  stage.classList.add(ok ? 'mgk-win' : 'mgk-lose');
}

// 한 번 반짝 (맞게 피함 · 당김) / 한 번 흔들림 (부딪힘 · 미끄러짐)
function mgkPulse(stage, kind) {
  const cls = kind === 'bad' ? 'mgk-bump' : 'mgk-good';
  stage.classList.remove(cls);
  void stage.offsetWidth;
  stage.classList.add(cls);
}

// 얇은 선 화살표 (← → ↑ ↓)
function mgkArrow(dir) {
  const d = { L: 'M19 12H5m6-6-6 6 6 6', R: 'M5 12h14m-6-6 6 6-6 6', U: 'M12 19V5m-6 6 6-6 6 6', D: 'M12 5v14m-6-6 6 6 6-6' }[dir];
  return `<svg class="mgk-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
