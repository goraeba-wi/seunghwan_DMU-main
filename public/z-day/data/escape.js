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
  success: { death: null, setsFlag: 'routeSubway' },
  // 실패: 기존 "어둠" 사망 판정. 손전등이 있으면 사망 없이 ❤️ -10
  fail: { variants: [{ when: { items: ['flashlight'] }, death: null, plus: { health: -20 }, resultText: '넘어져 무릎을 깼다. 멈춰 선 열차 옆을 지나 다음 역 계단으로 빠져나왔다.' }] },
};
// ⑤ 큰길 → 무궁화 꽃이 피었습니다 (사진 속 좀비들 위에서)
ESCAPE_SCENE.choices[1].minigame = {
  type: 'stealth', stat: 'calm', image: 'escape', zombies: [[52, 44], [67, 44], [79, 44]], lateHarder: true,
  fallback: { stat: '침착', min: 50 },
  success: { death: null, setsFlag: 'routeRoad' },
  // 실패: 기존 "추격" 사망 판정, 살면 ❤️ -10 · 🧠 -10
  fail: { death: { cause: 'chase', when: { below: { stamina: 35 } }, chance: 0.5, survivePenalty: false }, plus: { health: -20, mind: -10 } },
};
// ⑤ 옥상 → 판자 건너기
const ROOF_BALANCE = {
  type: 'balance', stat: 'calm', lateHarder: true, photo: 'plank',
  intro: '판자를 건너라! 좌우로 끌어서 중심을 잡아라',
  fallback: { stat: '침착', min: 50 },
  success: { setsFlag: 'routeRoof' },
  fail: { plus: { health: -20 }, resultText: '판자가 미끄러졌다. 아래층 지붕에 옆구리부터 떨어져 한동안 숨이 쉬어지지 않았다. 한참 뒤에야 판자가 땅에 부딪히는 소리가 들렸다.' },
};
ESCAPE_SCENE.choices[2].minigame = ROOF_BALANCE;
ESCAPE_SCENE.choices[2].variants = [{ when: { flags: ['knowsGym'] }, tag: '📻 체육관 방향을 안다', minigame: { ...ROOF_BALANCE, slow: 0.7 } }];

// ⑤ 미니게임에 성공한 경로마다 짧은 장면 (길 카드 전). 플래그 routeSubway · routeRoad · routeRoof
const ROUTE_SCENES = [
  {
    key: 'routeSubway', flag: 'routeSubway',
    day: 5, lateDay: 7, time: '오후 1시', image: 'station', place: 'subway', mood: 'lonely', photoDim: true,
    text: ['다음 역 대합실에 노인 한 명이 신문지를 덮고 누워 있었다. \'체육관? 하수도로 가면 큰길을 안 건너도 돼.\''],
    choices: [
      {
        text: '같이 가자고 한다', effects: { coop: 5, mind: 8, supply: -5 }, setsFlag: 'oldManMap', recall: '대합실의 노인에게 같이 가자고 했다.',
        resultText: '노인은 고개를 저었다. \'나는 여기서 기다릴 사람이 있어.\' 대신 손바닥에 길을 그려 줬다.',
      },
      {
        text: '지도만 받는다', setsFlag: 'oldManMap', recall: '대합실 노인에게 하수도 길을 받아 적었다.',
        resultText: '노인이 볼펜으로 신문지 귀퉁이에 길을 그려 줬다.',
      },
    ],
  },
  {
    key: 'routeRoad', flag: 'routeRoad',
    day: 5, lateDay: 7, time: '오후 1시', image: 'escape', place: 'street', mood: 'unease',
    text: ['문이 열린 경찰차 안에서 무전기가 지직거린다.'],
    choices: [
      {
        text: '무전을 켠다', setsFlag: ['knowsGym', 'knowsBoat'], recall: '경찰차 무전기에서 체육관 대피소 소식을 들었다.',
        variants: [{ when: { flags: ['knowsGym'] }, effects: { judgment: 5 } }], // 이미 알던 길이면 판단 +5
        resultText: '\'…체육관 대피소… 정오 전에 도착할 것… 한강 ○○ 선착장, 18일 정오, 부산행 마지막 배…\' 그 말만 남기고 무전이 끊겼다.',
      },
      {
        text: '트렁크를 연다', addItemPick: ['bat', 'firstAid'], recall: '경찰차 트렁크에서 하나를 골라 들었다.',
        resultText: '트렁크 안에 야구 배트 하나와 구급 가방이 있었다. 하나만 들고 갈 수 있었다.',
      },
    ],
  },
  {
    key: 'routeRoof', flag: 'routeRoof',
    day: 5, lateDay: 7, time: '오후 1시', image: 'tent', place: 'roof', mood: 'lonely', photoDim: true,
    text: ['건너편 옥상에 텐트 하나가 있었다. 사람은 없고, 침낭 위에 수첩 한 권이 놓여 있다.'],
    choices: [
      {
        text: '수첩을 읽는다', effects: { mind: -5 }, setsFlag: 'noonClue', recall: '빈 텐트의 수첩을 마지막 장까지 읽었다.',
        resultText: '마지막 장에 적혀 있었다. \'체육관 문은 정오에 닫힌다. 그 전에 가야 한다.\' 날짜는 사흘 전이었다.',
      },
      {
        text: '식량만 챙긴다', effects: { supply: 10 }, recall: '빈 텐트에서 통조림 두 개만 챙겼다.',
        resultText: '침낭 옆 통조림 두 개를 챙겼다. 수첩은 펼쳐 보지 않았다.',
      },
    ],
  },
];

// ⑧ 숨겨진 선택지: 대합실 노인이 알려 준 하수도 길 (사망 없음 · 체육관 문 건너뜀)
STEP3_SITUATIONS.find((q) => q.image === 'gym').choices.push({
  text: '🚩 노인이 말한 하수도 길로 간다', recall: '노인이 그려 준 하수도 길로 체육관에 닿았다.', effects: { judgment: 5 },
  requires: { flags: ['oldManMap'] }, setsFlag: 'sewer', secretRank: 1,
  resultText: '하수도 냄새를 견디며 걸었다. 맨홀을 밀어 올리자 체육관 뒷마당이었다.',
  variants: [{ when: { not: { flags: ['leftFriend'] } }, resultText: '다리를 다친 민재를 부축하고, 하수도 냄새를 견디며 걸었다. 맨홀을 밀어 올리자 체육관 뒷마당이었다.' }],
});

// ⑥ 편의점: 합류 선택마다 (실패해도 합류는 그대로)
STORE_SCENE.choices.find((c) => c.text.startsWith('요리')).minigame = {
  type: 'timing', stat: 'prep', zoneScale: 1.25, intro: '불 조절! 초록색일 때 탭', // 3번 모두 성공 · 구간 25% 넓게
  fallback: { stat: '준비', min: 50 },
  success: { plus: { coop: 5, mind: 5 } },
  fail: { setsFlag: ['joinedGroup', 'shakyJoin'], resultText: '부대찌개가 조금 탔다. 강 사장이 말없이 다 먹고 나서야 "일손은 아쉬우니까."라고 했다.' },
};
STORE_SCENE.choices.find((c) => c.text.startsWith('짐 나르기')).minigame = {
  type: 'mash', stat: 'stamina', intro: '생수 박스를 들어라! 빠르게 연타',
  fallback: { stat: '체력', min: 50 },
  success: { plus: { supply: 5 }, textAfter: '한 병은 수고비래.' },
  fail: { plus: { coop: -5, health: -10 }, setsFlag: ['joinedGroup', 'shakyJoin'], resultText: '박스를 떨어뜨렸다. 강 사장이 혀를 찼지만 저녁 자리는 내줬다.' },
};
STORE_SCENE.choices.find((c) => c.text.startsWith('탈출 계획')).minigame = {
  type: 'memory', stat: 'judgment', intro: '체육관 가는 길! 화살표 순서를 기억해라',
  fallback: { stat: '판단', min: 50 },
  success: { plus: { judgment: 5 } },
  fail: { plus: { coop: -5 }, setsFlag: ['joinedGroup', 'shakyJoin'], resultText: '길을 헷갈렸다. 강 사장이 지도를 빼앗았다. "머릿수는 많을수록 좋지."' },
};

// 편의점 창고 (무리에 합류했을 때, ⑥ 다음): 번호 자물쇠 (state.lockCode). 단서가 있으면 첫 자리를 채워서 시작
const STOREROOM = {
  day: 8, time: '오후 9시', image: 'store', place: 'store', mood: 'warm',
  text: [
    '강 사장이 창고 문을 턱짓했다. 번호 자물쇠가 걸려 있다.',
    '"비번 아는 알바 놈이 사흘 전에 사라졌어. 손에 붕대 감고 다니던 놈."',
    { when: { flags: ['hasClue'] }, text: '그날 밤 길을 알려 준 그 알바생이었다.' },
    '"열면 안에 있는 거, 반 나눠 주지."',
    { when: { flags: ['hasClue'] }, text: '영수증 지도 구석의 숫자가 떠오른다. {code1}.' },
  ],
  game: { type: 'code', stat: 'judgment', untimed: true, intro: '자물쇠 번호 3자리. 기회는 5번' },
  success: { effects: { coop: 5, mind: 8 }, supply: 15, addItem: 'firstAid', setsFlag: 'openedStore', text: '철컥. 강 사장이 피식 웃었다.' },
  fail: { text: '자물쇠는 끝내 열리지 않았다. 강 사장이 어깨를 툭 쳤다. "됐어, 원래 내 것도 아닌데."' },
};

// 야간 경계 (D+12, 일지 12 다음 · ⑦ 앞): 창문에 나타나는 그림자 쫓기 (day12-cough 사진의 아래쪽 창문 4개)
const NIGHT_WATCH = {
  day: 12, time: '밤 10시', image: 'cough', place: 'hideout', mood: 'lonely',
  variants: [{ when: { flags: ['joinedGroup'] }, image: 'store', place: 'store' }], // 장면 사진만 (창문 미니게임 사진은 그대로)
  text: [
    { when: { flags: ['joinedGroup'] }, text: '무리와 교대로 창가를 지키기로 했다. 오늘은 민재와 내 차례다.' },
    { when: { not: { flags: ['joinedGroup'] } }, text: '민재와 교대로 창가를 지키기로 했다.' },
    '창밖에서 무언가 움직인다.',
  ],
  game: {
    type: 'whack', stat: 'judgment', image: 'cough',
    windows: [[11, 31, 17, 22], [36.5, 31, 17, 22], [63, 31, 16, 22], [88.5, 31, 17, 22]], // [x, y, 폭, 높이] 사진 기준 %
    fallback: { stat: '판단', min: 50 },
  },
  success: { effects: { mind: 8 }, rel: { minjae: 1 }, text: '새벽까지 아무것도 들어오지 못했다.' },
  fail: {
    effects: { health: -10, mind: -10 }, setsFlag: 'minjaeWorse',
    text: '그림자 하나가 유리창을 두드렸다. 민재가 뛰쳐나가 쫓아냈다. 돌아온 민재는 한참을 기침했다.',
  },
};

// ⑦ 첫 줄: 야간 경계에서 민재가 무리했으면 바뀜
COUGH_SCENE.text[0] = { when: { not: { flags: ['minjaeWorse'] } }, text: COUGH_SCENE.text[0] };
COUGH_SCENE.text.splice(1, 0, { when: { flags: ['minjaeWorse'] }, text: '어젯밤 이후로 민재의 기침이 더 심해졌다. 열은 없어 보인다.' });

// 상황 꾸러미 (마지막 충전): 하린이에게 게임을 가르쳐 줬으면 무리 합류 장면에 한 줄
STORE_SCENE.text.push({ when: { flags: ['harinGamer', 'withHarin'] }, text: '게임기는 하린이가 들고 있었다. 무리의 아이들이 하린이 주위로 모였다.' });
