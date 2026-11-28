// Z-DAY · 능력치 · 생존 막대(건강·식량·정신력) · 음식 → 식량 수치
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* =====================================================================
 *  데이터 영역 — 문구·점수·확률은 여기만 고치면 됩니다.
 *  스탯 키: judgment(판단력) stamina(체력) calm(침착성)
 *           prep(준비성) coop(협동성) luck(운)
 * ===================================================================== */

// 스탯 목록 (이 순서가 동점일 때 우선순위)
const STATS = [
  { key: 'judgment', label: '판단력', emoji: '🧠' },
  { key: 'stamina',  label: '체력',   emoji: '💪' },
  { key: 'calm',     label: '침착성', emoji: '😐' },
  { key: 'prep',     label: '준비성', emoji: '🎒' },
  { key: 'coop',     label: '협동성', emoji: '🤝' },
  { key: 'luck',     label: '운',     emoji: '🍀' },
];

// 시작값과 범위
const STAT_RULES = {
  start: 50,
  luckStart: [40, 60], // 운만 이 범위의 랜덤 정수
  min: 0,
  max: 100,
};

// 생존 점수 가중치
const SCORE_WEIGHTS = {
  judgment: 0.25, stamina: 0.2, calm: 0.2, prep: 0.15, coop: 0.1, luck: 0.1,
};

// 생존 막대 3개 (화면에 보이는 막대. 위 성격 능력치 6개는 판정에만 씀)
//  effects 에 health / supply / mind 키로 넣으면 막대가 바뀜 (예: { mind: -10, coop: 5 })
//  color: 결과 화면 꺾은선 색 (어두운 배경에서 색약 구분 검증을 통과한 3색)
const BARS = [
  { key: 'health', label: '건강',   emoji: '❤️', start: 80, color: '#ec4f8c' },
  { key: 'supply', label: '끼니',   emoji: '🍚', start: 0,  color: '#b08a12', desc: '먹을 것 (1끼 = 6)' },
  { key: 'mind',   label: '정신력', emoji: '🧠', start: 70, color: '#3a9cd2' },
];
const BAR_KEYS = BARS.map((b) => b.key);

// 위험한 실패: 처음엔 중상(❤️ 크게 감소 · 하루마다 덧남), 중상인 채 또 실패하면 사망. 쉬거나 며칠 지나면 나음
const WOUND = {
  extra: -15,  // 실패 대가에 더해지는 ❤️
  bleed: -4,   // 중상인 동안 하루마다 ❤️
  days: 4,     // 이만큼 지나면 저절로 아묾
  text: '🤕 크게 다쳤다. 쉬지 않으면 상처가 덧난다. 한 번 더 당하면 버티지 못한다.',
  warn: '🤕 다친 몸이다. 여기서 또 당하면 끝이다.',
  heal: '상처가 아물기 시작했다.',
};
const SURVIVAL = {
  dailySupply: 6,       // 하루가 지날 때마다 🥫 감소
  dailySupplyEarly: 3,  // 떠날 결심 전(아파트에서 버티는 0~5일차)
  dailySupplyLong: 5,   // 🚁 체육관 · 🏠 남아서 지킨다 갈래 (긴 경로)
  dailySupplyGroup: 3,  // joinedGroup 이면 이만큼만
  dailyMind: 4,         // 하루가 지날 때마다 🧠 감소
  dailyMindGroup: 2,    // joinedGroup 이면 이만큼만
  foodFirstAt: 20,      // 🥫이 이 값 이하면 다음 하루 카드는 음식을 얻을 기회가 있는 카드를 먼저 뽑음
  starveHealth: 12,     // 하루가 지날 때 🥫이 0이면 ❤️ 감소
  lowAt: 25,            // 이 값 이하면 막대가 천천히 깜빡이고 다음 일지에 경고 줄
  warnSupplyAt: 30,     // 일지의 '먹을 게 바닥나고 있다'는 🥫 이 값 이하일 때만
  panicReset: 15,       // 패닉이 지나간 뒤 🧠 회복값
  bigIcon: 15,          // 선택지의 막대 아이콘: 변화량이 이 값 이상이면 크게
  flashMs: 400,
  panicMs: 1400,        // 패닉 문구를 보여 준 뒤 선택지를 무작위로 고름
  panicText: '패닉! 손이 제멋대로 움직인다',
  warnings: {           // 25 이하일 때 다음 일지에 붙는 경고 줄
    supply: '먹을 게 바닥나고 있다.',
    health: '몸이 말을 듣지 않는다.',
    mind: '자꾸 손이 떨린다.',
  },
};

// 음식 아이템 → 🥫 식량 (짐 풀기 이후 얻는 음식은 가방 대신 바로 🥫)
const FOOD_SUPPLY = { ramen: 30, water: 18, can: 12 }; // 라면 박스 5끼 · 생수 3끼 · 통조림 2끼 (1끼 = MEAL 6)
const HOME_SUPPLY = 24; // 밥그릇 4개: 털린 집 찬장 깊숙이 남은 것 (아무것도 못 챙겨도 나흘은 버팀)

// 기존 상태 → 막대 (예전 '부상' 상태는 ❤️ -10 으로 대체)
const STATUS_TO_BAR = { injured: { health: -15 } };


// 본문(text) 은 줄 배열. 각 줄은 문자열 또는 { when: 조건, text, effects }
//  조건 줄은 조건이 맞을 때만 보이고, 보일 때 effects 가 적용됨
