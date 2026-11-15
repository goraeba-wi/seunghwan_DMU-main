// Z-DAY · 탈출 파트 미니게임: ⑤ 탈출 경로 · ⑥ 편의점 합류 · 편의점 창고 자물쇠 · 야간 경계
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  선택지 minigame: 선택 직후, 결과 문구 전에 진행. success / fail 은 선택지 속성을 덮어씀
//    (plus: 효과에 더함 · textAfter: 결과 문구 뒤에 붙임 · death: null → 사망 판정 없음 · variants 사용 가능)
//    lateHarder: lateStart 면 한 단계 어렵게 (×1.2) · lightItem: 이 아이템이 있으면 불빛 크게
'use strict';

const LATE_HARDER = 1.2;
const ESCAPE_SCENE = STEP3_SITUATIONS.find((q) => q.image === 'escape');
const STORE_SCENE = STEP3_SITUATIONS.find((q) => q.image === 'store');
const COUGH_SCENE = STEP3_SITUATIONS.find((q) => q.image === 'cough');

// ⑤ 탈출: 지하철 선로 → 🔦 비상구 찾기
ESCAPE_SCENE.choices[0].minigame = {
  type: 'light', stat: 'judgment', image: 'escape', lightItem: 'flashlight', lateHarder: true,
  fallback: { stat: '판단', min: 50 },
  success: { death: null },
  // 실패: 기존 "어둠" 사망 판정. 손전등이 있으면 사망 없이 ❤️ -10
  fail: { variants: [{ when: { items: ['flashlight'] }, death: null, plus: { health: -10 }, resultText: '넘어져 무릎을 깼다. 멈춰 선 열차 옆을 지나 다음 역 계단으로 빠져나왔다.' }] },
};
// ⑤ 큰길 → 무궁화 꽃이 피었습니다 (사진 속 좀비들 위에서)
ESCAPE_SCENE.choices[1].minigame = {
  type: 'stealth', stat: 'calm', image: 'escape', zombies: [[52, 44], [67, 44], [79, 44]], lateHarder: true,
  fallback: { stat: '침착', min: 50 },
  success: { death: null },
  // 실패: 기존 "추격" 사망 판정, 살면 ❤️ -10 · 🧠 -10
  fail: { death: { cause: 'chase', when: { below: { stamina: 35 } }, chance: 0.5, survivePenalty: false }, plus: { health: -10, mind: -10 } },
};
// ⑤ 옥상 → 판자 건너기
const ROOF_BALANCE = {
  type: 'balance', stat: 'calm', lateHarder: true,
  intro: '판자를 건너라! 좌우로 끌어서 중심을 잡아라',
  fallback: { stat: '침착', min: 50 },
  success: {},
  fail: { plus: { health: -10 }, resultText: '판자가 미끄러져 아래층 지붕으로 떨어졌다. 다행히 높지 않았다.' },
};
ESCAPE_SCENE.choices[2].minigame = ROOF_BALANCE;
ESCAPE_SCENE.choices[2].variants = [{ when: { flags: ['knowsGym'] }, tag: '📻 라디오에서 들은 길', minigame: { ...ROOF_BALANCE, slow: 0.7 } }];

// ⑥ 편의점: 합류 선택마다 (실패해도 합류는 그대로)
STORE_SCENE.choices.find((c) => c.text.startsWith('요리')).minigame = {
  type: 'timing', stat: 'prep', intro: '불 조절! 초록색일 때 탭',
  fallback: { stat: '준비', min: 50 },
  success: { plus: { coop: 5, mind: 5 } },
  fail: { resultText: '유통기한 지난 재료로 부대찌개를 끓였다. 조금 탔다. 강 사장이 말없이 먹었다.' },
};
STORE_SCENE.choices.find((c) => c.text.startsWith('짐 나르기')).minigame = {
  type: 'mash', stat: 'stamina', intro: '생수 박스를 들어라! 빠르게 연타',
  fallback: { stat: '체력', min: 50 },
  success: { plus: { supply: 5 }, textAfter: '한 병은 수고비래.' },
  fail: { plus: { coop: -5, health: -5 }, resultText: '박스를 떨어뜨렸다. 강 사장이 혀를 찼다.' },
};
STORE_SCENE.choices.find((c) => c.text.startsWith('탈출 계획')).minigame = {
  type: 'memory', stat: 'judgment', intro: '체육관 가는 길! 화살표 순서를 기억해라',
  fallback: { stat: '판단', min: 50 },
  success: { plus: { judgment: 5 } },
  fail: { plus: { coop: -5 }, resultText: '길을 헷갈렸다. 강 사장이 지도를 빼앗았다.' },
};

// 편의점 창고 (무리에 합류했을 때, ⑥ 다음): 번호 자물쇠 (state.lockCode). 단서가 있으면 첫 자리를 채워서 시작
const STOREROOM = {
  day: 8, time: '오후 9시', image: 'store', place: 'store', mood: 'warm',
  text: [
    '강 사장이 창고 문을 턱짓했다. 번호 자물쇠가 걸려 있다.',
    '"비번 아는 알바 놈이 사흘 전에 사라졌어. 손에 붕대 감고 다니던 놈."',
    '"열면 안에 있는 거, 반 나눠주지."',
    { when: { flags: ['hasClue'] }, text: '영수증 지도 구석의 숫자가 떠오른다. {code1}.' },
  ],
  game: { type: 'code', stat: 'judgment', untimed: true, intro: '자물쇠 번호 3자리. 기회는 5번' },
  success: { effects: { coop: 5, mind: 8 }, supply: 15, addItem: 'firstAid', setsFlag: 'openedStore', text: '철컥. 강 사장이 처음으로 웃었다.' },
  fail: { text: '자물쇠는 끝내 열리지 않았다. 강 사장이 어깨를 툭 쳤다. \'됐어, 원래 내 것도 아닌데.\'' },
};

// 야간 경계 (D+12, 일지 12 다음 · ⑦ 앞): 창문에 나타나는 그림자 쫓기 (day12-cough 사진의 아래쪽 창문 4개)
const NIGHT_WATCH = {
  day: 12, time: '밤 10시', image: 'cough', place: 'hideout', mood: 'lonely',
  text: [
    { when: { flags: ['joinedGroup'], not: { flags: ['leftFriend'] } }, text: '무리와 교대로 창가를 지키기로 했다. 오늘은 민재와 내 차례다.' },
    { when: { not: { flags: ['joinedGroup', 'leftFriend'] } }, text: '민재와 교대로 창가를 지키기로 했다.' },
    { when: { flags: ['leftFriend'] }, text: '혼자서 창가를 지키기로 했다.' },
    '창밖에서 무언가 움직인다.',
  ],
  game: {
    type: 'whack', stat: 'judgment', image: 'cough',
    windows: [[11, 31, 17, 22], [36.5, 31, 17, 22], [63, 31, 16, 22], [88.5, 31, 17, 22]], // [x, y, 폭, 높이] 사진 기준 %
    fallback: { stat: '판단', min: 50 },
  },
  success: { effects: { mind: 8 }, text: '새벽까지 아무것도 들어오지 못했다.' },
  fail: {
    effects: { health: -5, mind: -10 }, setsFlag: 'minjaeWorse',
    text: '그림자 하나가 유리창을 두드렸다. 민재가 뛰쳐나가 쫓아냈다. 돌아온 민재는 한참을 기침했다.',
  },
  failAlone: { effects: { health: -5, mind: -10 }, text: '그림자 하나가 유리창을 두드렸다. 날이 샐 때까지 떨었다.' },
};

// ⑦ 첫 줄: 야간 경계에서 민재가 무리했으면 바뀜
COUGH_SCENE.text[0] = { when: { not: { flags: ['minjaeWorse'] } }, text: COUGH_SCENE.text[0] };
COUGH_SCENE.text.splice(1, 0, { when: { flags: ['minjaeWorse'] }, text: '어젯밤 이후로 민재의 기침이 더 심해졌다. 열은 없어 보인다.' });
