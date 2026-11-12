// Z-DAY · 하루 카드 (집 · 길 · 거처), 강행군, 카드 일정
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 하루 카드 (이야기 장면이 없는 날) ----------
 *  카드 한 장 = 하루 (일정의 days 가 2 이상이면 "이틀이 흘렀다" 처럼 표시하고 그만큼 날짜가 지남)
 *  카드 속성: id, rare(희귀: 뽑힐 확률 약 10%), when(조건이 맞을 때만 후보), text(두세 줄), choices(2개)
 *  선택지 속성: text, effects, enabledIf + disabledText, addItem,
 *               result(결과 문구) log(일지 한 줄, 없으면 result 를 씀)
 *               roll: { stat, target, success: { effects, result, log, addItem }, fail: { ... } }
 *                 성공 확률 = 50% + (능력치 - target) × 2% (15% ~ 85%)
 */
const ROLL = { base: 0.5, perPoint: 0.02, min: 0.15, max: 0.85, waitMs: 1300 };
const RARE_CHANCE = 0.1; // 한 장 뽑을 때 희귀 카드가 나올 확률 (희귀 후보가 있을 때)

const CARD_DECKS = {
  home:   { label: '집',   image: 'door',  imageFocus: '50% 45%', place: 'home',    mood: 'unease' },
  road:   { label: '길',   image: 'escape', place: 'street', mood: 'chase' },
  group:  { label: '거처', image: 'store', place: 'store',   mood: 'warm' },
  solo:   { label: '거처', image: 'cough', place: 'hideout', mood: 'lonely' },
};

const CARDS = [
  // ---------- 집 카드 ----------
  {
    id: 'delivery', deck: 'home',
    text: ['휴대폰에 \'주문하신 치킨이 배달 중입니다\' 알림이 떴다.', '사흘 전 주문이다.'],
    choices: [
      {
        text: '문을 열고 확인한다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { supply: 15 }, result: '현관 앞에 식은 치킨이 놓여 있었다. 배달 기사는 없었다.' },
          fail: { effects: { health: -10, mind: -8 }, result: '복도에 서 있던 건 배달 기사가 아니었다. 간신히 문을 닫았다.' },
        },
      },
      { text: '무시한다', effects: { mind: -5 }, result: '밤새 치킨 냄새가 나는 것 같았다. 환청이다.' },
    ],
  },
  {
    id: 'leak', deck: 'home',
    text: ['윗집 천장에서 물이 샌다.', '깨끗한지는 모르겠다.'],
    choices: [
      { text: '양동이로 받아 끓인다', effects: { supply: 10, mind: -3 }, result: '물에서 쇠 맛이 났다. 그래도 물이다.' },
      { text: '천장을 막는다', effects: { health: -3, mind: 5 }, result: '의자 위에서 손을 베었다. 그래도 물소리가 멎자 마음이 놓였다.' },
    ],
  },
  {
    id: 'barter', deck: 'home',
    text: ['단톡방에 1401호 아저씨가 글을 올렸다.', '"약이랑 먹을 거 바꾸실 분."'],
    choices: [
      {
        text: '먹을 것을 내준다', effects: { supply: -10 }, addItem: 'firstAid',
        enabledIf: { atLeast: { supply: 10 } }, disabledText: '내줄 먹을 게 없다',
        result: '문틈으로 통조림을 내밀고 구급상자를 받았다.',
      },
      { text: '답하지 않는다', effects: { coop: -5 }, result: '단톡방에 읽음 표시만 하나 늘었다.' },
    ],
  },
  {
    id: 'lastNews', deck: 'home',
    text: ['정전 직전, TV가 마지막 뉴스를 내보낸다.'],
    choices: [
      { text: '끝까지 본다', effects: { mind: -8, judgment: 5 }, result: '앵커가 울고 있었다.' },
      { text: '끈다', effects: { mind: 5 }, result: '검은 화면에 내 얼굴이 비쳤다. 조용해서 좋았다.' },
    ],
  },
  {
    id: 'lettuce', deck: 'home',
    text: ['베란다에 상추 화분 세 개가 남아 있다.'],
    choices: [
      { text: '뜯어 먹는다', effects: { supply: 6 }, result: '상추 세 포기로 한 끼를 때웠다.' },
      { text: '물을 주며 키운다', effects: { mind: 8 }, result: '작은 초록색이 이상하게 위로가 됐다.' },
    ],
  },
  {
    id: 'knock', deck: 'home', rare: true,
    text: ['새벽, 벽 너머에서 소리가 난다.', '똑똑똑, 쉬고, 똑똑.'],
    choices: [
      { text: '같은 박자로 답한다', effects: { mind: 12, coop: 5 }, result: '벽 너머에서 다시 똑똑. 옆집에도 누군가 살아 있다.' },
      { text: '숨죽인다', effects: { mind: -5 }, result: '소리는 한참 뒤에 멎었다. 그 뒤로 잠이 오지 않았다.' },
    ],
  },
  {
    id: 'fridge', deck: 'home',
    text: ['정전 사흘째.', '냉장고 냄새가 심상치 않다.'],
    choices: [
      { text: '상한 걸 버린다', effects: { supply: -5, health: 5 }, result: '아까웠지만 다 버렸다. 속은 편했다.' },
      {
        text: '아까워서 먹는다', effects: { supply: 6 },
        roll: {
          stat: 'luck', target: 45,
          success: { result: '시큼했지만 무사히 넘어갔다.' },
          fail: { effects: { health: -12 }, result: '밤새 배를 움켜쥐었다.', log: '상한 반찬을 먹었다. 밤새 배가 아팠다.' },
        },
      },
    ],
  },
  {
    id: 'catCry', deck: 'home', when: { items: ['cat'] },
    text: ['고양이가 밤새 현관을 보며 운다.'],
    choices: [
      { text: '안아준다', effects: { mind: 10 }, result: '고양이의 심장 소리를 들으며 잠들었다.' },
      { text: '이불로 덮어 조용히 시킨다', effects: { mind: -3, calm: 5 }, result: '고양이가 조용해졌다. 나도 숨을 죽였다.' },
    ],
  },

  // ---------- 길 카드 ----------
  {
    id: 'mart', deck: 'road',
    text: ['셔터가 반쯤 열린 동네 슈퍼.'],
    choices: [
      {
        text: '들어간다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { supply: 15 }, result: '선반 아래에서 컵라면 한 상자를 찾았다.' },
          fail: { effects: { health: -12 }, result: '선반 뒤에 누가 있었다.', log: '동네 슈퍼에 들어갔다. 선반 뒤에 누가 있었다.' },
        },
      },
      { text: '지나친다', effects: { mind: -3 }, result: '돌아보니 셔터 안이 깜깜했다. 잘한 걸까.' },
    ],
  },
  {
    id: 'alarm', deck: 'road',
    text: ['옆 차의 경보가 갑자기 울린다.'],
    choices: [
      { text: '반대쪽으로 뛴다', effects: { health: -5 }, result: '숨이 넘어가도록 뛰었다. 무릎이 까졌다.' },
      {
        text: '차 밑으로 숨는다',
        roll: {
          stat: 'calm', target: 50,
          success: { effects: { mind: 5 }, result: '숨을 참고 기다렸다. 발소리가 지나갔다.' },
          fail: { effects: { health: -10, mind: -5 }, result: '숨소리가 새어 나갔다. 차 밑으로 손이 들어왔다.' },
        },
      },
    ],
  },
  {
    id: 'pharmacy', deck: 'road',
    text: ['셔터가 내려진 약국.', '자물쇠는 녹슬었다.'],
    choices: [
      {
        text: '셔터를 비틀어 연다',
        roll: {
          stat: 'stamina', target: 55,
          success: { addItem: 'firstAid', result: '셔터가 들렸다. 진열대에 구급상자가 하나 남아 있었다.' },
          fail: { effects: { health: -5 }, result: '셔터는 꿈쩍도 안 했다. 손바닥만 찢어졌다.' },
        },
      },
      { text: '포기한다', result: '약국 간판을 한 번 돌아보고 걸음을 옮겼다.' },
    ],
  },
  {
    id: 'graffiti', deck: 'road',
    text: ['벽에 붉은 글씨가 있다.', '\'체육관 → 3km 살아있음\''],
    choices: [
      { text: '화살표를 따라간다', effects: { mind: 8 }, result: '누군가 먼저 이 길을 갔다. 그것만으로 힘이 났다.' },
      { text: '함정일 수 있다, 돌아간다', effects: { judgment: 5, health: -3 }, result: '골목 세 개를 돌아갔다. 다리가 무거웠다.' },
    ],
  },
  {
    id: 'dog', deck: 'road',
    text: ['목줄을 단 개가 꼬리를 흔들며 따라온다.'],
    choices: [
      { text: '데려간다', effects: { mind: 10, supply: -5 }, result: '개에게 통조림 반을 나눠줬다. 밤에 발치가 따뜻했다.' },
      { text: '쫓아 보낸다', effects: { mind: -8 }, result: '개는 한참을 뒤에서 낑낑댔다.' },
    ],
  },
  {
    id: 'shower', deck: 'road',
    text: ['갑자기 비가 쏟아진다.'],
    choices: [
      { text: '빗물을 받는다', effects: { supply: 10, health: -5 }, result: '물통을 다 채웠다. 그날 밤 열이 났다.' },
      { text: '처마 밑에서 쉰다', effects: { health: 5, supply: -3 }, result: '빗소리를 들으며 오랜만에 깊이 잤다.' },
    ],
  },
  {
    id: 'swing', deck: 'road', rare: true,
    text: ['아무도 없는 놀이터.', '그네가 혼자 흔들린다.'],
    choices: [
      {
        text: '다가간다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { mind: 8 }, result: '그네 위에 고양이 한 마리가 앉아 있었다.' },
          fail: { effects: { mind: -10 }, result: '가까이 가자 그네가 멈췄다. 아무도 없었다.' },
        },
      },
      { text: '돌아간다', effects: { mind: -3 }, result: '뒤에서 그네 삐걱거리는 소리가 오래 따라왔다.' },
    ],
  },
  {
    id: 'bus', deck: 'road',
    text: ['문이 열린 채 서 있는 시내버스.'],
    choices: [
      {
        text: '버스에서 밤을 보낸다', effects: { health: 10 },
        roll: {
          stat: 'luck', target: 45,
          success: { result: '좌석에 누워 아침까지 잤다.' },
          fail: { effects: { mind: -10 }, result: '밤새 창문을 긁는 소리가 났다.' },
        },
      },
      { text: '계속 걷는다', effects: { health: -5 }, result: '밤새 걸었다. 발이 부었다.' },
    ],
  },

  // ---------- 거처 카드: 무리 (joinedGroup) ----------
  {
    id: 'ration', deck: 'group',
    text: ['오늘은 내가 배급 당번이다.'],
    choices: [
      { text: '똑같이 나눈다', effects: { coop: 5, mind: 5 }, result: '모두 같은 양을 받았다. 아무도 불평하지 않았다.' },
      {
        text: '몰래 하나 더 챙긴다', effects: { supply: 8 },
        roll: {
          stat: 'luck', target: 50,
          success: { result: '아무도 눈치채지 못했다.' },
          fail: { effects: { coop: -10, mind: -8 }, result: '강 사장이 말없이 내 가방을 봤다.' },
        },
      },
    ],
  },
  {
    id: 'birthday', deck: 'group',
    text: ['누군가 통조림에 초를 꽂았다.', '강 사장 생일이란다.'],
    choices: [
      { text: '노래를 부른다', effects: { mind: 12 }, result: '강 사장이 처음으로 웃었다.' },
      { text: '창가에서 경계를 선다', effects: { judgment: 5 }, result: '등 뒤로 작은 노랫소리가 들렸다.' },
    ],
  },
  {
    id: 'generator', deck: 'group',
    text: ['창고 구석에 녹슨 발전기가 있다.'],
    choices: [
      {
        text: '고쳐 본다',
        roll: {
          stat: 'judgment', target: 55,
          success: { effects: { mind: 10 }, result: '형광등이 깜빡이며 켜졌다. 누군가 박수를 쳤다.' },
          fail: { effects: { health: -5 }, result: '불꽃이 튀었다. 손등을 데었다.' },
        },
      },
      { text: '그냥 둔다', result: '발전기는 구석에서 계속 녹슬었다.' },
    ],
  },
  {
    id: 'supplyRun', deck: 'group',
    text: ['강 사장이 사람을 모은다.', '"대형마트 간다. 같이 갈 사람."'],
    choices: [
      {
        text: '따라간다',
        roll: {
          stat: 'stamina', target: 55,
          success: { effects: { supply: 20 }, result: '카트 두 대를 가득 채워 돌아왔다.' },
          fail: { effects: { health: -15 }, result: '돌아오는 길에 넘어져 무릎이 찢어졌다.' },
        },
      },
      { text: '남는다', effects: { mind: -5 }, result: '돌아오지 못한 사람이 한 명 있었다.' },
    ],
  },
  // ---------- 거처 카드: 둘만 ----------
  {
    id: 'vending', deck: 'solo',
    text: ['사무실 복도 끝에 자판기가 있다.'],
    choices: [
      {
        text: '부순다',
        roll: {
          stat: 'stamina', target: 50,
          success: { effects: { supply: 12 }, result: '유리가 깨지고 음료와 과자가 쏟아졌다.' },
          fail: { effects: { health: -5, mind: -5 }, result: '소리가 너무 컸다.' },
        },
      },
      { text: '참는다', effects: { mind: -3 }, result: '자판기 불빛을 보며 잠들었다.' },
    ],
  },
  {
    id: 'mimic', deck: 'solo',
    text: ['민재가 갑자기 회사 팀장님 성대모사를 한다.'],
    choices: [
      { text: '웃어 준다', effects: { mind: 10 }, result: '배가 아플 때까지 웃었다. 얼마 만인지 모르겠다.' },
      { text: '조용히 하라고 한다', effects: { calm: 5, coop: -5 }, result: '민재가 머쓱하게 입을 다물었다.' },
    ],
  },
  // ---------- 거처 카드: 공통 ----------
  {
    id: 'photo', deck: 'common', when: { not: { flags: ['leftFriend'] } },
    text: ['민재가 지갑에서 가족사진을 꺼냈다.'],
    choices: [
      { text: '이야기를 들어준다', effects: { mind: 8, coop: 5 }, result: '민재의 딸은 일곱 살이라고 했다.' },
      { text: '먼저 잠든다', effects: { health: 5 }, result: '오랜만에 꿈도 꾸지 않고 잤다.' },
    ],
  },
  {
    id: 'radioVoice', deck: 'common', rare: true,
    text: ['라디오에서 잡음 섞인 목소리가 들린다.', '"…여기는 부산…"'],
    choices: [
      { text: '답신을 보낸다', effects: { mind: 10 }, result: '대답은 없었다. 그래도 어딘가에 사람이 있다.' },
      { text: '끈다', result: '잡음이 끊기자 방이 더 조용해졌다.' },
    ],
  },
];

// 떠날 결심에서 이틀 더 버티면, 길 카드 1장 대신 강행군 (⑥ 바로 앞)
const MARCH = {
  day: 8, deck: 'road', title: '🥾 강행군',
  text: '쉬지 않고 걸었다. 발바닥이 터졌다.',
  effects: { health: -15 },
};

// 카드 일정. after: 이 장면 뒤에 들어감 (s4 = 상황 ④, decision = 떠날 결심, s6 뒤는 이벤트 다음)
//  deck: home | road | shelter(joinedGroup 이면 무리+공통, 아니면 둘만+공통)
//  days: 이 카드로 지나가는 날 수 (2 이상이면 "이틀이 흘렀다")
//  when: 조건이 맞을 때만 (lateStart 분기)
const CARD_SCHEDULE = [
  { after: 's4', deck: 'home', day: 4 },
  { after: 'decision', deck: 'home', day: 5, when: { flags: ['lateStart'] } },
  { after: 'decision', deck: 'home', day: 6, when: { flags: ['lateStart'] } },
  { after: 's5', deck: 'road', day: 6, when: { not: { flags: ['lateStart'] } } },
  { after: 's5', deck: 'road', day: 7 },
  { after: 's5', kind: 'march', day: 8, when: { flags: ['lateStart'] } },
  { after: 's6', deck: 'shelter', day: 9 },
  { after: 's6', deck: 'shelter', day: 11, days: 2 },
  { after: 's7', deck: 'shelter', day: 14, days: 2 },
  { after: 's7', deck: 'shelter', day: 16, days: 2 },
  { after: 's7', deck: 'shelter', day: 19, days: 3 },
];
const DAYS_PASSED = { 2: '이틀이 흘렀다', 3: '사흘이 흘렀다' };
