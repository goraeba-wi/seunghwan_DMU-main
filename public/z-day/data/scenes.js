// Z-DAY · 장면과 선택지: 프롤로그 P1~P4, 긴급속보, 짐 싸기, 짐 풀기, 상황 ②~⑧, 떠날 결심
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 프롤로그 (STEP 1): Z-DAY 하루 전. 배열 순서 = 키 P1~P4 (지난 판 기록과 맞춤), 보여 주는 순서는 engine.js 의 PROLOGUE_ORDER
//  P3 계단(숨죽이기) → 일지 "오늘 하루를 돌아보면…" → P1 회의실 · P2 골목 (낮의 기억) → 엄마의 문자 → P4
//  질문 속성: day(-1 → 'Z-DAY -1' 로 표시) time text choices
//  선택지 속성은 아래 STEP 3 설명과 같음
const STEP1_QUESTIONS = [
  {
    // 그날 낮의 기억 ① (계단 다음, 일지 "오늘 하루를 돌아보면…" 뒤)
    day: -1, time: '낮의 기억 · 오후 2시 55분', image: 'p1', imageFocus: '50% 40%', place: 'office', mood: 'daily',
    text: [
      '발표 5분 전. 본부장님 앞에서 꽂은 USB가 인식되지 않았다.',
    ],
    // 미니게임(다시 꽂기)이 끝난 뒤 본문에 이어 붙음 (js/scenes.js textAfterGame)
    textAfterGame: [
      '\'파일이 손상되었습니다.\' 옆자리 민재가 콜록거렸다.',
    ],
    choices: [
      {
        text: '머리가 하얘진다', effects: { calm: -20 },
        resultText: '본부장님이 시계를 봤다. 그 3초가 30분 같았다.',
      },
      {
        text: '민재에게 SOS를 친다', recall: '민재에게 SOS를 쳤다.', effects: { coop: 10, calm: -5 }, setsFlag: 'sosMinjae', rel: { minjae: 1 },
        resultText: '민재가 말없이 자기 노트북을 내밀었다. 빚이 하나 생겼다.',
      },
      {
        text: '슬라이드 없이 말로 한다', effects: { calm: 15 },
        resultText: '15분 동안 말로만 버텼다. 끝나고 박수가 나왔다.',
      },
      {
        text: '메일함에서 백업본을 찾는다', effects: { judgment: 10, prep: 10 },
        resultText: '어젯밤 나에게 보낸 메일이 있었다. 과거의 나, 고맙다.',
      },
    ],
  },
  {
    // 그날 낮의 기억 ②
    day: -1, time: '낮의 기억 · 저녁 9시', image: 'p2', imageFocus: '55% 45%', place: 'alley', mood: 'daily', moodFx: { ambulance: true },
    text: [
      '회식 2차, 처음 와 본 동네. 배터리 0%. 골목마다 구급차 사이렌.',
      '막차까지 40분.',
    ],
    choices: [
      {
        text: '걷다 보면 어떻게든 나오겠지', effects: { judgment: -15, luck: 5 },
        resultText: '한참을 헤맸는데, 기적처럼 버스 정류장이 나타났다.',
      },
      {
        text: '지나가는 사람에게 길을 묻는다', effects: { coop: 10 }, setsFlag: 'hasClue',
        resultText: '편의점 알바생이 영수증 뒷면에 지도를 그려 줬다. 지도 구석에 숫자 {code1}{이} 적혀 있었다. 그는 손등에 붕대를 감고 있었다.',
      },
      {
        text: '왔던 길을 기억해서 되짚어 간다', effects: { judgment: 15 },
        resultText: '약국, 빨간 간판, 공사장. 정확히 되짚어 역에 도착했다.',
      },
      {
        text: '근처 카페에 들어가 충전부터 한다', effects: { prep: 10, judgment: 5 },
        resultText: '충전 20%. 카페 TV 아래로 자막이 지나갔다. "원인 불명 발열 환자 급증"',
      },
    ],
  },
  {
    // 콜드 오픈 바로 다음, 게임의 첫 장면 (engine.js PROLOGUE_ORDER). 본문 뒤 🤫 숨죽이기 → 선택지 (data/early.js)
    // 세로 27%: 35% 로 두면 모바일에서 오른쪽 벽 그림자의 머리가 HUD 뒤로 가려짐
    day: -1, time: '밤 10시 40분', image: 'p3', imageFocus: '65% 27%', place: 'lobby', mood: 'unease', moodFx: { flicker: 'strong' },
    text: [
      '11월 2일 밤 10시 40분. 엘리베이터는 점검 중. 15층까지 계단.',
      '위층 어딘가에서 누군가 천천히 내려오는 발소리.',
      '발소리가 가까워진다. 계단참 구석에 몸을 붙였다.',
    ],
    // 숨죽이기가 끝난 뒤 (9층에서 1402호 아저씨가 지나간 뒤) 본문에 이어 붙음
    textAfterGame: [
      '발소리가 아래층으로 멀어졌다. 아직 여섯 층. 양손의 마트 봉지가 무겁다.',
    ],
    // 선택지 순서 · 효과는 예전 P3 그대로 (지난 판의 프롤로그 기록과 맞춤). met1402 는 숨죽이기에서 모두 얻음
    choices: [
      {
        text: '1층 편의점으로 돌아가 점검이 끝나길 기다린다', effects: { stamina: -15, calm: 5 }, setsFlag: 'cupRamen',
        resultText: '점검은 새벽 1시에 끝났다. 컵라면은 세 개째다.',
      },
      {
        text: '층마다 쉬면서 천천히 올라간다', effects: {},
        resultText: '층마다 숨을 골랐다. 위층은 다시 조용했다.',
      },
      {
        text: '봉지를 꽉 쥐고 한 번에 올라간다', effects: { stamina: 15 },
        resultText: '숨이 조금 찼지만 무난하게 도착했다.',
      },
      {
        text: '두 칸씩 뛰어 올라간다. 이 정도는 운동이지', effects: { stamina: 25, judgment: -5 },
        resultText: '13층에서 봉지가 터졌다. 계란은 무사하지 못했다.',
      },
    ],
  },
  {
    // 엄마의 문자 다음 (engine.js PROLOGUE_ORDER)
    day: -1, time: '밤 11시 50분', image: 'p4', imageFocus: '55% 35%', place: 'home', mood: 'daily',
    text: [
      '휴대폰을 내려놓고, 내일 출근 가방을 챙긴다.',
      '뉴스 앵커: "원인 불명의 발열 환자가 늘고 있습니다. 과도한 불안은 자제해 주십시오."',
      '아파트 단톡방에는 마스크를 어디서 샀냐는 얘기만 올라온다.',
      '당신의 가방에는 늘 이게 들어 있다.',
    ],
    choices: [
      {
        text: '휴대폰 하나면 충분하다', effects: { prep: -15, calm: 10 },
        resultText: '가방이 가볍다. 마음도 가볍다. 아직은.',
      },
      {
        text: '보조배터리', effects: { prep: 5, judgment: 5 }, setsFlag: 'prologuePower',
        resultText: '100% 충전해서 넣어뒀다. 오늘 밤 유일하게 잘한 일이다.',
      },
      {
        text: '물티슈, 밴드, 간식까지 전부', effects: { prep: 20, stamina: -5 },
        resultText: '가방이 벽돌 같다. 그래도 왠지 든든하다.',
      },
      {
        text: '가방은 안 들고 다닌다', effects: { prep: -10, stamina: 10 },
        resultText: '주머니 두 개면 충분하다. 양손이 자유롭다.',
      },
    ],
  },
];

// STEP 2: 긴급속보 (선택지 없음, 재난문자는 타자기 효과)
const NEWS = {
  day: 0, time: '오전 6시 12분', image: 'alert', imageFocus: '50% 45%', place: 'home', mood: 'unease',
  alertTitle: '긴급재난문자',
  message: '원인 불명의 감염 확산. 모든 시민은 외출을 자제하고 실내에 머무르십시오.',
  lines: [
    '창밖에서 연기가 오르고 있다. 사이렌이 끊이지 않는다.',
    '어젯밤 그 발소리가 떠오른다.',
    '정부는 20일 안에 구조 작전을 완료하겠다고 밝혔다.',
  ],
};

// 상황 ①: 짐 싸기 (아이템 ID 는 아래 ITEMS)
const PACKING = {
  day: 0, time: '오전 7시',
  image: 'packing', imageFocus: '50% 55%', place: 'home',          // 짐 싸기 화면
  mood: 'unease',       // 짐 싸기 (다음 장면은 정문 봉쇄: data/early.js 의 GATE)
  text: [
    '관리실 방송이 울린다.',
    '"주민 여러분, 정문 앞에서 대피 버스가 곧 출발합니다! 지금 바로 내려오십시오!"',
  ],
  urge: '15초 안에 챙기세요!',
  seconds: 15,
  warnAt: 5, // 이 초부터 타이머가 빨갛게 깜빡임
  slots: 5,
  items: ['ramen', 'water', 'can', 'flashlight', 'radio', 'toolbox', 'firstAid', 'powerbank', 'bat', 'cat', 'gameConsole'],
  goButton: '출발',
  blinkMs: 4000, // 시작 뒤 이 시간 동안 물건 테두리가 깜빡임 (먹을 것은 끝까지 옅게 표시)
};

// 짐 풀기 (15층 계단 직후, 계단은 data/early.js 의 STAIRS): 가방 속 음식 → 🥫 식량 (값은 FOOD_SUPPLY, HOME_SUPPLY)
const UNPACK = {
  day: 0, time: '오전 8시', image: 'robbed', imageFocus: '50% 55%', place: 'home', mood: 'unease',
  title: '부엌에 짐을 풀었다.',
  homeLabel: '찬장 깊숙이 남은 것',
  note: '도둑이 놓친 찬장 맨 안쪽에 통조림과 라면이 조금 남아 있었다. 가방 속 먹을 것도 찬장에 옮겼다. 이제 먹을 것은 밥그릇 수로 센다.',
  noteEmpty: '도둑이 놓친 찬장 맨 안쪽에 통조림과 라면이 조금 남아 있었다. 챙겨 온 먹을 것은 없다. 이제 먹을 것은 밥그릇 수로 센다.',
};

// 낮의 기억(P1 · P2) 다음, P4 앞: 엄마의 문자 (짧은 장면. 사진 p4)
const MOM_SCENE = {
  day: -1, time: '밤 11시 30분', image: 'p4', imageFocus: '55% 35%', place: 'home', mood: 'daily',
  text: ['씻고 나오니 휴대폰이 울렸다. 엄마였다. \'이번 주말엔 내려오니? 김치 보내놨다.\''],
  choices: [
    {
      text: '답장한다', setsFlag: 'repliedMom', recall: '엄마에게 "응, 주말에 갈게."라고 답장했다.', recallW: 5,
      resultText: '\'응, 주말에 갈게.\' 보내고 나서야 잠이 왔다.',
    },
    {
      text: '내일 하지 뭐', recall: '엄마의 문자에 답장하지 않고 잠들었다.', recallW: 5,
      resultText: '알림을 밀어 두고 눈을 감았다. 내일 하면 된다고 생각했다.',
    },
  ],
};

// 15층 계단 다음, 짐 풀기 전: 집이 털려 있다 (사진 day0-packing 을 어둡게)
const ROBBED_SCENE = {
  day: 0, time: '오전 7시 50분', image: 'robbed', imageFocus: '50% 55%', place: 'home', mood: 'dread', photoDim: true,
  text: [
    '15층에 올라서니 현관문이 열려 있었다. 누군가 집을 뒤지고 갔다. 가방에 넣은 것 말고는 거의 남아 있지 않았다.',
    { when: { not: { items: ['cat'] } }, text: '소파 위에 있던 고양이도 보이지 않았다. 열린 문으로 나간 것 같았다.' },
  ],
  choices: [
    {
      text: '현관문부터 고친다', effects: { mind: 5 }, variants: [{ when: { not: { items: ['cat'] } }, setsFlag: 'catLeft' }],
      resultText: '부서진 걸쇠를 테이프로 감았다. 그래도 문이 잠기는 소리에 마음이 놓였다.',
    },
    {
      text: '베란다 탈출로를 확인한다', setsFlag: 'verandaChecked', recall: '털린 집에서 베란다 칸막이부터 두드려 봤다.',
      variants: [{ when: { not: { items: ['cat'] } }, setsFlag: ['verandaChecked', 'catLeft'] }],
      resultText: '옆집과의 경량 칸막이를 두드려 봤다. 발로 차면 뚫릴 것 같았다.',
    },
  ],
};

// STEP 3: 상황 선택 (상황 ② 부터. ① 은 짐 싸기)
//  상황 속성:   day(날짜) time(시간대) text chat(메신저 말풍선) choices variants
//               deathChance([{ when: 조건, times: 0.5 }] 조건이 맞으면 이 상황의 사망 확률에 곱함)
//  상황 속성 (사진): image(SCENE_IMAGES 키) imageFocus('50% 40%' 모바일에서 양옆이 잘릴 때 기준점, 없으면 50% 50%)
//               place(장소 이름. 장소가 바뀌는 장면 전환에서 걷는 연출)
//  상황 속성 (분위기): mood(daily unease dread chase warm lonely)
//               moodFx({ ambulance, flicker: 'strong', rain, chatChoices, pulse: 'weak'|'strong',
//                        shakeOn: '문장 일부', intensity: 'max' })
//               timeLimit({ seconds, effects, resultText, fallback: 선택지 id }) 시간 제한 선택지
//  선택지 속성: effects(스탯 변화) gamble(도박 선택지)
//               extras([{ when, chance, addItem, loseItem, text, textDeclined }] 살아남으면 조건·확률에 따라 적용,
//                       text 는 resultText 뒤에 붙음. 가방이 가득 차서 아이템을 포기하면 textDeclined)
//               requires(조건이 맞아야 보이는 숨겨진 선택지)
//               enabledIf + disabledText(조건이 안 맞으면 회색으로 보이고 이유 표시)
//               tag(선택지 아래 작은 꼬리표)
//               setsFlag addItem removeItem addStatus removeStatus (문자열 또는 배열)
//               death({ cause: 사인 ID, when: 조건, chance: 0~1 (없으면 1) } 고르기 직전 상태로 판정)
//               memoryText(고른 직후 상단 알림) variants
//               resultText(고른 직후 선택지 아래에 잠깐 보여줄 문구, 프롤로그에서도 사용 가능)
//  조건 (requires, enabledIf, variants 의 when, death 의 when):
//    { items: [...], flags: [...], status: [...], minDay: 3,
//      below: { stamina: 40 }   (스탯이 이 값 미만),
//      atLeast: { luck: 60 }    (스탯이 이 값 이상),
//      not: { items: [...], ... } }
//    적힌 것을 모두 만족해야 통과. not 안의 것은 하나라도 가지고 있으면 실패.
//  variants: [{ when: 조건, ...덮어쓸 속성 }]
//    조건이 맞는 첫 번째 variant의 속성이 원래 값을 덮어씀
//    (상황은 화면을 그릴 때, 선택지는 고르는 순간의 상태로 판단)
// ⑥ 무리에 합류하면 강 사장이 주는 선물 (라디오가 없으면 📻, 있으면 💊, 둘 다 있으면 말만)
const GROUP_GIFT = [
  { when: { not: { items: ['radio'] } }, addItem: 'radio', text: '강 사장이 무언가를 던져 줬다. "신입 선물이야."' },
  { when: { items: ['radio'], not: { items: ['firstAid'] } }, addItem: 'firstAid', text: '강 사장이 무언가를 던져 줬다. "신입 선물이야."' },
  { when: { items: ['radio', 'firstAid'] }, text: '강 사장이 내 가방을 힐끗 보더니 어깨를 툭 쳤다. "챙길 건 다 챙겼네. 신입 환영해."' }, // 둘 다 있으면 줄 게 없음
];

const STEP3_SITUATIONS = [
  {
    day: 1, time: '밤 11시', image: 'chat', place: 'home', mood: 'unease', moodFx: { rain: true, chatChoices: true },
    chat: [
      { who: '박 씨 아저씨 (1401호)', text: '정문에서 다들 1402호 얘기하던데… 아저씨 어제부터 좀 이상하지 않았어요?' },
      { who: '1201호', text: '새벽에 계단에서 문 긁는 소리 들었어요' },
      { who: '1402호', text: '저희 남편 그냥 감기예요. 오해하지 마세요.' },
      { who: '박 씨 아저씨 (1401호)', text: '손에 물린 자국 봤다는 사람 있던데요?' },
    ],
    text: [
      { when: { flags: ['met1402'] }, text: '그날 밤 계단에서 인사를 받지 않던 얼굴이 떠오른다.' },
      { when: { not: { flags: ['met1402'] } }, text: '빗소리 사이로 단톡방 알림이 계속 울린다.' },
    ],
    choices: [
      {
        text: '격리하자고 투표를 올린다', recall: '1402호를 격리하자고 투표를 올렸다.', effects: { judgment: 10, coop: -10 },
        setsFlag: 'reporter', memoryText: '1402호가 이 일을 기억할 것입니다.',
        resultText: '찬성 11, 반대 3. 1402호 아주머니가 단톡방을 나갔다.',
      },
      {
        text: '직접 확인하러 간다', effects: { coop: 10, luck: -10 },
        death: { cause: 'neighbor', when: { below: { stamina: 40 } }, chance: 0.4 },
        resultText: '문 너머로 거친 숨소리만 들렸다. 아주머니가 울면서 문을 닫았다.',
      },
      {
        text: '조용히 단톡방을 나간다', setsFlag: 'leftChat', effects: { calm: 5, coop: -15, mind: -5 },
        resultText: '알림이 멈췄다. 조용하다. 너무 조용하다.',
      },
      {
        text: '"확인 안 된 얘기 퍼뜨리지 맙시다"', effects: { calm: 10, coop: 5, judgment: -5, mind: 5 },
        resultText: '1402호 아주머니가 개인톡으로 "고맙습니다" 한마디를 보냈다.',
      },
    ],
  },
  {
    day: 2, time: '오후 4시', image: 'door', imageFocus: '50% 45%', place: 'home', mood: 'dread', moodFx: { pulse: 'weak' },
    text: [
      '작게, 조심스럽게 문을 두드리는 소리. 1503호 하린이다.',
      '"엄마가 병원에 간다고 했는데… 안 와요. 배고파요."',
      { when: { atLeast: { supply: 31 } }, text: '찬장에 라면이 아직 남아 있다. 언제까지 버틸지는 모른다.' },
      { when: { below: { supply: 31 } }, text: '찬장은 이미 텅 비어 가고 있다.' },
    ],
    choices: [
      {
        text: '라면을 끓여 준다', recall: '하린이에게 라면을 끓여 줬다.', effects: { coop: 15, prep: -10, supply: -15, mind: 8 }, rel: { harin: 1 },
        enabledIf: { atLeast: { supply: 15 } }, disabledText: '내줄 먹을 게 없다',
        setsFlag: ['helpedKid', 'neighborBond'], memoryText: '하린이가 이 일을 기억할 것입니다.',
        resultText: '하린이는 국물까지 다 마시고 "고맙습니다"를 세 번 했다.',
      },
      {
        text: '반씩 나눠 먹는다', recall: '하린이와 라면을 반씩 나눠 먹었다.', setsFlag: ['sharedKid', 'neighborBond'], effects: { coop: 5, prep: -5, calm: 5, supply: -8, mind: 8 }, rel: { harin: 1 },
        enabledIf: { atLeast: { supply: 15 } }, disabledText: '내줄 먹을 게 없다',
        resultText: '둘이 나눠 먹는 라면은 생각보다 맛있었다.',
      },
      {
        text: '문을 열지 않는다', recall: '문 두드리는 소리에 끝내 대답하지 않았다.', effects: { prep: 5, calm: -10, mind: -8 },
        setsFlag: 'ignoredKid', memoryText: '하린이가 이 일을 기억할 것입니다.',
        resultText: '문 두드리는 소리가 한참 이어지다 멈췄다.',
      },
      {
        text: '집에 들여 같이 엄마를 기다린다', recall: '하린이를 집에 들여 함께 엄마를 기다렸다.', effects: { coop: 10, stamina: -5, mind: 8 }, rel: { harin: 2 },
        setsFlag: ['helpedKid', 'neighborBond'], memoryText: '하린이가 이 일을 기억할 것입니다.',
        resultText: '병원에 전화를 스무 통 걸었다. 연결은 안 됐지만, 하린이가 처음으로 웃었다.',
      },
    ],
  },
  {
    day: 3, time: '새벽 2시 13분', image: 'handle', place: 'home', mood: 'dread', moodFx: { pulse: 'strong', shakeOn: '다시 돈다' },
    timeLimit: {
      seconds: 10, effects: { calm: -10, mind: -10 },
      resultText: '몸이 굳어 아무것도 할 수 없었다. 소리는 새벽 4시쯤 멈췄다.',
    },
    text: [
      '현관 손잡이가 천천히 돌아간다. 잠겨 있다. 다시 돈다.',
      '그리고 문을 긁는 소리.',
      { when: { items: ['cat'] }, text: '고양이가 문 쪽을 보며 꼬리를 살랑거린다. 이상하게 겁먹지 않았다.' },
      { when: { flags: ['harinParty'] }, text: '하린이가 이불 속에서 내 손을 꽉 잡는다.' },
    ],
    choices: [
      { text: '문을 열어본다', gamble: true },
      {
        text: '월패드로 현관 카메라를 확인한다', effects: { judgment: 10, calm: 5 },
        resultText: '화면 속 1402호 아저씨가 비틀거리며 계단 쪽으로 사라졌다.',
      },
      {
        text: '이불 속에서 숨죽이고 버틴다', effects: { calm: 10, mind: -5 },
        resultText: '소리는 새벽 4시쯤 멈췄다. 해가 뜰 때까지 눈을 감지 못했다.',
      },
      {
        text: '베란다 탈출로를 확인한다', effects: { prep: 10, judgment: 5 }, setsFlag: 'verandaChecked',
        variants: [{ when: { flags: ['verandaChecked'] }, text: '베란다 칸막이를 다시 확인한다' }],
        resultText: '옆집과의 경량 칸막이를 확인했다. 발로 차면 뚫린다.',
      },
      {
        text: '🧰 문에 바리케이드를 친다', recall: '신발장으로 현관을 막았다.', effects: { prep: 10, calm: 10, mind: 5 },
        requires: { items: ['toolbox'] }, setsFlag: 'barricade',
        resultText: '식탁과 신발장으로 현관을 막았다. 그제야 잠이 왔다.',
      },
    ],
  },
  {
    day: 5, time: '오전 9시', image: 'escape', place: 'street', mood: 'chase',
    text: [
      '아파트 정문을 나섰다. 철조망은 반쯤 쓰러져 있다. 어디로 갈지는 큰길 사거리에서 정한다.',
      { when: { flags: ['helpedKid'], not: { flags: ['harinParty'] } }, text: '하린이는 1301호 가족과 체육관 대피소로 간다.' },
      { when: { flags: ['harinSent'] }, text: '하린이는 1301호 가족과 먼저 체육관으로 떠났다.' },
      { when: { flags: ['withHarin'] }, text: '하린이가 내 가방 끈을 붙잡고 따라나선다.' },
      { when: { flags: ['sharedKid'] }, text: '1301호 가족을 따라가던 하린이가 라면 값이라며 사탕 하나를 쥐여 줬다.' },
    ],
    // 떠날 결심에서 이틀 더 버티면 D+7 에 떠남
    lateDay: 7,
    variants: [{
      when: { flags: ['lateStart'] },
      text: [
        '사흘 전 전기가 끊겼다. 물 없이 이틀을 더 버텼다. 더는 안 된다.',
        '아파트 정문을 나섰다. 어디로 갈지는 큰길 사거리에서 정하기로 했다.',
        { when: { flags: ['helpedKid'], not: { flags: ['harinParty'] } }, text: '하린이는 1301호 가족과 체육관 대피소로 간다.' },
      { when: { flags: ['harinSent'] }, text: '하린이는 1301호 가족과 먼저 체육관으로 떠났다.' },
      { when: { flags: ['withHarin'] }, text: '하린이가 내 가방 끈을 붙잡고 따라나선다.' },
      { when: { flags: ['sharedKid'] }, text: '1301호 가족을 따라가던 하린이가 라면 값이라며 사탕 하나를 쥐여 줬다.' },
      ],
    }],
    choices: [
      {
        text: '지하철 선로로 간다 (짧지만 칠흑같이 어둡다)', path: 'subway', uses: ['flashlight'], effects: { judgment: 5, luck: -5 },
        death: { cause: 'darkness', when: { not: { items: ['flashlight'] }, below: { luck: 45 } }, chance: 0.3 },
        variants: [{ when: { items: ['flashlight'] }, tag: '🔦 손전등 덕분에' }],
        resultText: '멈춰 선 열차 옆을 지나 다음 역 계단으로 빠져나왔다.',
      },
      {
        text: '큰길로 간다 (밝지만 좀비가 많다)', path: 'road', effects: { stamina: 10, calm: -5 },
        death: { cause: 'chase', when: { below: { stamina: 35 } }, chance: 0.5 },
        resultText: '버려진 차들 사이로 세 시간을 뛰었다. 심장이 아직도 뛴다.',
        extras: [
          { addItem: 'can', text: '버려진 차 조수석 사물함에서 통조림을 찾았다.', textDeclined: '버려진 차 조수석 사물함에서 통조림을 찾았지만, 두고 왔다.' },
          { when: { items: ['cat'] }, chance: 0.5, loseItem: 'cat', text: '그 와중에 고양이가 가방에서 뛰쳐나가 골목으로 사라졌다.' },
        ],
      },
      {
        text: '건물 옥상을 따라 간다', path: 'roof', effects: { judgment: 10, stamina: -10 },
        resultText: '건물 사이 판자를 건널 때마다 아래를 보지 않으려 애썼다.',
      },
    ],
  },
  {
    day: 8, time: '오후 6시', image: 'store', place: 'store', mood: 'warm',
    text: [
      '셔터가 반쯤 내려진 편의점. 안에 생존자 일곱 명이 있다.',
      '편의점 사장 강 씨가 팔짱을 낀다. "여긴 공짜 없어. 쓸모를 증명해."',
      '구석에서 민재가 손을 든다. "회식 날 왔던 우리 동네잖아. 기억나?"',
      { when: { flags: ['reporter'] }, text: '무리 속에 1402호 아주머니가 있다. 당신을 똑바로 쳐다본다.', effects: { coop: -10 } },
      { when: { flags: ['withHarin'] }, text: '하린이가 내 뒤에 숨어 손을 꼭 잡는다.' },
      { when: { flags: ['withKongi'] }, text: '콩이가 낮게 으르렁거리자 강 사장이 한 발 물러섰다. "개는 밖에 묶어 둬."' },
      { when: { flags: ['ignoredKid'] }, text: '13층 아주머니의 귓속말을 들은 강 사장이 눈을 가늘게 뜬다. "애 하나 문 안 열어 줬다던 사람, 당신이야?"' },
    ],
    choices: [
      {
        text: '요리를 해 보인다', recall: '편의점 사람들에게 요리를 해 보였다.', effects: { prep: 10, coop: 5, mind: 5 }, setsFlag: 'joinedGroup', extras: GROUP_GIFT,
        enabledIf: { not: { flags: ['ignoredKid'] } }, disabledText: '강 사장이 당신 음식은 안 먹겠다고 한다',
        resultText: '유통기한 지난 재료로 부대찌개를 끓였다. 강 사장이 두 그릇을 비웠다.',
      },
      {
        text: '짐 나르기를 자청한다', recall: '편의점 무리의 짐을 날랐다.', effects: { stamina: 10, health: -5 }, setsFlag: 'joinedGroup', extras: GROUP_GIFT,
        resultText: '생수 서른 박스를 옮겼다. 다음 날 팔이 올라가지 않았다.',
      },
      {
        text: '탈출 계획을 제안한다', recall: '강 사장에게 탈출 계획을 내밀었다.', effects: { judgment: 10, coop: -5 }, setsFlag: 'joinedGroup', extras: GROUP_GIFT,
        resultText: '지도를 펼쳐 체육관까지 경로를 짰다. 강 사장이 마지못해 고개를 끄덕였다.',
      },
      {
        text: '"됐어요, 혼자 갈게요"', effects: { calm: 5, coop: -10, mind: 5 },
        setsFlag: 'wentAlone', resultText: '돌아서는데 민재가 따라 나왔다. "나도 갈게. 혼자는 무리야." 말릴 틈도 없이 민재가 먼저 가방을 멨다.',
      },
      {
        text: '🎮 게임기를 꺼내 보인다', recall: '게임기 하나로 편의점 무리에 끼었다.', effects: { coop: 15 }, setsFlag: ['joinedGroup', 'consoleJoin'], extras: GROUP_GIFT,
        requires: { items: ['gameConsole'] },
        resultText: '강 사장의 눈이 반짝였다. "그거… 한정판이야?" 쓸모없을 줄 알았던 게임기가 입장권이 됐다.',
      },
    ],
  },
  {
    day: 12, time: '밤', image: 'cough', place: 'hideout', mood: 'lonely',
    variants: [{ when: { flags: ['joinedGroup'] }, image: 'store', place: 'store' }],
    text: [
      '민재가 사흘째 기침을 한다. 열은 없어 보인다.',
      { when: { flags: ['joinedGroup'] }, text: '무리 사람들이 수군거리기 시작했다.' },
      { when: { flags: ['withHarin'] }, text: '하린이가 민재 아저씨 이마에 젖은 수건을 얹어 주었다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '둘뿐인 빈 사무실에, 기침 소리만 울린다.' },
    ],
    choices: [
      {
        text: '신경 쓰지 않는다', effects: { coop: 5, judgment: -5 },
        resultText: '그냥 감기였다. 아마도.',
      },
      {
        text: '솔직하게 물어본다', recall: '기침하는 민재에게 솔직하게 물었다.', effects: { coop: 10, calm: -5, mind: 8 }, rel: { minjae: 1 },
        resultText: '"물린 적 없어. 맹세해." 민재가 소매를 걷어 팔을 보여 줬다.',
      },
      {
        text: '몰래 거리를 둔다', recall: '기침하는 민재에게서 몰래 멀어졌다.', effects: { judgment: 10, coop: -10, mind: -8 },
        setsFlag: 'leftFriend', memoryText: '민재가 이 일을 눈치챘습니다.',
        resultText: '다음 날 아침, 민재의 자리가 비어 있었다. 쪽지 한 장. "먼저 갈게."',
      },
      {
        text: '💊 내 약을 나눠 준다', recall: '민재에게 내 약을 나눠 줬다.', effects: { coop: 10, prep: -10, mind: 8 }, rel: { minjae: 2 },
        requires: { items: ['firstAid'] }, removeItem: 'firstAid', setsFlag: 'gaveMeds',
        resultText: '이틀 뒤 기침이 멎었다. 민재가 말했다. "이 빚은 꼭 갚을게."',
      },
    ],
  },
  {
    day: 20, time: '오전 9시 30분', image: 'gym', place: 'gym', mood: 'chase', moodFx: { intensity: 'max' },
    // 시간 초과 → 효과 적용 후 fallback(id) 선택지와 같은 결과로 진행
    timeLimit: {
      seconds: 8, effects: { judgment: -10, calm: -10, mind: -10 },
      resultText: '망설이는 사이 좀비들이 코앞까지 왔다. 버스 아래로 몸을 던지자 아스팔트에 턱이 갈렸다. 바로 옆으로 맨발들이 끌리며 지나갔다.',
      fallback: 'hide',
    },
    text: [
      '체육관이 보인다. 옥상에 헬기 착륙 표시가 그려져 있다. 남은 거리 200m.',
      '그때 골목에서 찢어진 출근복들이 쏟아져 나온다.',
      '민재가 넘어졌다. 발목이 이상한 방향으로 꺾였다.',
      { when: { flags: ['joinedGroup'] }, text: '강 사장 무리가 반대편 건물에서 냄비를 두드리며 시선을 끈다.' },
      { when: { flags: ['withHarin'] }, text: '하린이가 내 옷자락을 꽉 쥔다.' },
      { when: { flags: ['withKongi'] }, text: '콩이가 이빨을 드러낸다. 머뭇거리면 콩이까지 위험하다.' },
    ],
    variants: [{
      when: { flags: ['leftFriend'] },
      text: [
        '혼자 체육관 앞에 섰다. 남은 거리 200m. 골목에서 좀비들이 쏟아져 나온다.',
        { when: { flags: ['joinedGroup'] }, text: '강 사장 무리가 반대편 건물에서 냄비를 두드리며 시선을 끈다.' },
        { when: { flags: ['withHarin'] }, text: '하린이가 내 옷자락을 꽉 쥔다.' },
        { when: { flags: ['withKongi'] }, text: '콩이가 이빨을 드러낸다. 머뭇거리면 콩이까지 위험하다.' },
      ],
    }],
    deathChance: [{ when: { flags: ['joinedGroup'] }, times: 0.5 }],
    secretMax: 2, // 숨겨진 선택지는 secretRank 순으로 2개까지 (8초 제한 · 한 화면)
    choices: [
      {
        text: '민재를 업고 달린다', recall: '민재를 업고 달렸다.', effects: { coop: 15, stamina: -10 }, rel: { minjae: 2 },
        requires: { not: { flags: ['leftFriend'] } },
        resultText: '200m가 2km 같았다. 체육관 문이 닫히기 직전, 둘이 굴러 들어갔다.',
      },
      {
        text: '민재와 같이 숨는다', effects: { judgment: 10, coop: -5 }, id: 'hide',
        requires: { not: { flags: ['leftFriend'] } },
        resultText: '버려진 버스 아래서 두 시간을 버텼다. 무리가 지나갔다.',
      },
      {
        text: '내가 미끼가 된다', recall: '민재 대신 미끼가 되었다.', effects: { coop: 10, stamina: 10, luck: -10 }, rel: { minjae: 1 },
        requires: { not: { flags: ['leftFriend'] } },
        death: { cause: 'loyalty', when: { below: { stamina: 60 } }, chance: 0.5 },
        resultText: '소리를 지르며 반대편 골목으로 달렸다. 돌아왔을 때, 민재가 문 앞에서 기다리고 있었다.',
      },
      {
        text: '혼자 달린다', recall: '민재를 두고 혼자 달렸다.', setsFlag: 'ranAlone', effects: { stamina: 10, coop: -15 }, rel: { minjae: -2 },
        death: { cause: 'unfit', when: { below: { stamina: 50 } } },
        resultText: '뒤를 돌아보지 않았다. 한 번도.',
      },
      {
        text: '혼자 숨는다', effects: { calm: 10 }, id: 'hide',
        requires: { flags: ['leftFriend'] },
        resultText: '버려진 버스 아래서 두 시간을 버텼다. 무리가 지나갔다.',
      },
      {
        text: '📻 라디오로 구조 요청', recall: '라디오로 구조를 요청했다.', effects: { judgment: 10 },
        requires: { items: ['radio'] }, setsFlag: 'radioCall', secretRank: 3,
        resultText: "'체육관 앞 생존자 있음!' 잠시 뒤, 옥상에서 조명탄이 올라갔다.",
      },
      {
        text: '🏏 맞서 싸운다', effects: { stamina: 10 },
        requires: { items: ['bat'] }, removeItem: 'bat', secretRank: 4,
        resultText: '배트가 부러질 때까지 길을 열었다. 사회인 야구 한 번 나간 보람이 있었다. 배트는 손잡이만 남았다.',
      },
      {
        text: '🚩 건너편 창문에서 누군가 손짓한다', recall: '하린이를 따라 지하 통로로 들어갔다.', effects: { coop: 10 }, rel: { harin: 1 },
        requires: { flags: ['helpedKid'], not: { flags: ['withHarin'] } }, setsFlag: 'harinTunnel', secretRank: 2,
        resultText: '하린이였다. 하린이가 알려 준 지하주차장 통로로, 1301호 가족이 문을 열어 줬다.',
      },
    ],
  },
];

// 떠날 결심 (D+5 아침, 일지 10 과 ⑤ 사이)
const DECISION = {
  day: 5, time: '아침', image: 'chat', place: 'home', mood: 'unease',
  text: [
    '마지막 재난문자: "○○고등학교 체육관 대피소 운영 중. 20일차 구조 헬기 투입 예정."',
    '체육관까지 4km. 언제 떠날까?',
  ],
  // 이틀 더 버티면 그 이틀(D+6 · D+7) 동안 하루마다 추가로 깎임
  lateStay: { days: [6, 7], effects: { health: -5, supply: -3 } },
  choices: [
    { text: '오늘 떠난다', resultText: '오늘 간다.' },
    {
      text: '이틀 더 버틴다', recall: '이틀을 더 버텼다.', effects: { mind: 10 }, setsFlag: 'lateStart',
      // ❤️ 40 이하면 붉은 경고 (8일차 강행군)
      warn: { when: { below: { health: 41 } }, text: '⚠ 지금 몸 상태로는 강행군이 위험하다' },
      resultText: '문을 다시 잠갔다. 이틀만 더 숨을 고르자. 물 없이 버텨야 한다.',
    },
  ],
};
