// Z-DAY · 목적지 네 갈래: 🚁 체육관 헬기 · ⛴️ 한강 구조선 · 🛂 군 검문소 · 🏠 남아서 지킨다
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  🏠 은 떠날 결심에서, 나머지 셋은 ⑤ 를 지나 갈림길(DEST_SCENE)에서 고름. 단계마다 when: { flags: ['destGym'] } 처럼 갈래를 나눔
'use strict';

/* ---------- 목적지를 아는 단서 (플래그) ----------
 *  knowsBoat: 라디오 주파수 성공 · 경찰차 무전 · 밤 사건 "먼 목소리" 에서 답신
 *  knowsCheckpoint: 정문에서 군인에게 사정함 · 철조망 밖을 봄
 *  neighborBond: 하린이를 데리고 있음 · 주민 항의 · 1401호 물물교환 · 새벽 노크에 답함
 */
const BOAT_NEWS = '…한강 ○○ 선착장, 18일 정오, 부산행 마지막 배…';

// 떠날 결심에 붙는 세 번째 선택 (data/scenes.js 의 DECISION.choices 에 추가)
DECISION.choices.push({
  text: '🏠 남아서 지킨다 (11월 23일까지 아파트에서)', setsFlag: 'destStay', recall: '떠나지 않고 15층을 지키기로 했다.', recallW: 7,
  enabledIf: { flags: ['neighborBond'] }, disabledText: '🔒 이웃과 가까워졌다면 남을 수 있었다',
  resultText: '가방을 내려놓았다. 여기가 우리 집이다. 지킬 사람들이 있다.',
});

// ⑤ 를 지나 갈림길: 세 목적지 (잠긴 길도 🔒 힌트로)
const DEST_SCENE = {
  day: 5, lateDay: 7, time: '오후 3시', image: 'escape', place: 'street', mood: 'unease',
  text: ['큰길 사거리. 표지판 세 개가 서로 다른 쪽을 가리킨다.', '어디로 갈까?'],
  choices: [
    {
      text: '🚁 체육관 헬기 (11월 23일 구조)', setsFlag: 'destGym', recall: '체육관 헬기를 기다리기로 했다.', recallW: 7,
      resultText: '마지막 재난문자의 체육관 쪽으로 걸음을 옮겼다.',
    },
    {
      text: '⛴️ 한강 구조선, 부산행 (11월 18일 정오 출항)', setsFlag: 'destRiver', recall: '부산행 구조선을 타러 한강으로 향했다.', recallW: 7,
      enabledIf: { flags: ['knowsBoat'] }, disabledText: '🔒 라디오나 무전으로 소식을 들었다면…',
      resultText: '부산. 엄마가 있는 곳이다. 강 쪽으로 방향을 틀었다.',
    },
    {
      text: '🛂 군 검문소 (11월 11일쯤 도착)', setsFlag: 'destCheckpoint', recall: '군 검문소로 가기로 했다.', recallW: 7,
      enabledIf: { flags: ['knowsCheckpoint'] }, disabledText: '🔒 그날 정문에서 군인과 마주쳤다면…',
      resultText: '정문의 군인들이 지키던 남쪽 고가 너머의 검문소. 사흘이면 닿는다.',
    },
  ],
};

/* ---------- 🛂 군 검문소: 위험한 이틀 → 검문 → 격리 캠프 ---------- */
const CP_ROAD = {
  day: 6, lateDay: 8, time: '오후 4시', image: 'checkpoint', place: 'checkpoint', mood: 'chase',
  text: [
    '검문소로 가는 고가도로. 버려진 군용 트럭 사이로 좀비들이 서성인다.',
    '찢어진 군복, 한쪽으로 꺾인 목. 하얗게 탁한 눈들이 바람 소리에도 고개를 돌린다.',
    { when: { flags: ['withKongi'] }, text: '콩이가 낮게 끙끙거린다. 이 길은 콩이도 위험하다.' },
  ],
  choices: [
    {
      text: '트럭 사이로 숨어서 지나간다',
      minigame: {
        type: 'stealth', stat: 'calm', image: 'checkpoint', zombies: [[30, 46], [55, 44], [76, 47]], fallback: { stat: '침착', min: 50 },
        success: { resultText: '좀비들이 등을 돌릴 때마다 한 대씩 트럭을 건넜다. 고가도로 끝에 철조망과 서치라이트가 보였다.' },
        fail: { plus: { health: -20 }, resultText: '돌아본 좀비와 눈이 마주쳤다. 트럭 아래로 굴러 빠져나왔지만 팔꿈치가 다 까졌다.' },
      },
      // 1402호 아주머니가 같이 가면 미리 길을 알려줘 트럭 하나는 건너뛸 수 있음
      variants: [{
        when: { flags: ['ajummaWith'] },
        minigame: {
          type: 'stealth', stat: 'calm', image: 'checkpoint', zombies: [[35, 46], [68, 47]], fallback: { stat: '침착', min: 50 },
          success: { resultText: '아주머니가 미리 트럭이 서 있던 자리를 일러 줬다. 좀비들이 등을 돌릴 때마다 건넜다. 고가도로 끝에 철조망과 서치라이트가 보였다.' },
          fail: { plus: { health: -20 }, resultText: '돌아본 좀비와 눈이 마주쳤다. 트럭 아래로 굴러 빠져나왔지만 팔꿈치가 다 까졌다.' },
        },
      }],
    },
    {
      text: '고가도로 아래 하천길로 돌아간다', effects: { health: -8, mind: -5 },
      resultText: '물이 무릎까지 차는 하천길을 반나절 걸었다. 발이 퉁퉁 불었지만 좀비는 만나지 않았다.',
    },
  ],
};

// 국도 휴게소: 1402호 아주머니 (검문소 길)
const CP_REST = {
  day: 7, lateDay: 9, time: '오전 9시', image: 'store', imageFocus: '50% 45%', place: 'checkpoint', mood: 'unease',
  text: [
    '셔터가 내려간 휴게소 앞 벤치에 1402호 아주머니가 혼자 앉아 있다.',
    '남편의 사진을 품에 안고 있다.',
    { when: { flags: ['reporter'] }, text: '아주머니가 먼저 나를 알아봤다. 아무 말도 하지 않았다.' },
  ],
  choices: [
    {
      text: '같이 간다', effects: { supply: -5, coop: 5 }, setsFlag: 'ajummaWith', hint: '아주머니와 함께 걷는다 · 먹을 것을 조금 나눈다',
      resultText: '아주머니는 내 뒤를 반 걸음 떨어져 걸었다.',
    },
    {
      text: '혼자 보낸다',
      resultText: '아주머니는 고개를 끄덕이고 반대 방향으로 걸어갔다.',
    },
  ],
};

// 이별 장면 (검문 직전, 동물 동료가 있을 때만): js/routes.js renderPetFarewell 에서 소비
const PET_FAREWELL = {
  day: 8, lateDay: 10, time: '오전 9시 30분', image: 'checkpoint', place: 'checkpoint', mood: 'unease',
  text: ['방호복을 입은 사람이 말한다.', '"동물은 안 됩니다."'],
};

const CHECKPOINT = {
  day: 9, lateDay: 11, time: '오전 10시', image: 'checkpoint', place: 'checkpoint', mood: 'unease',
  text: ['철조망 앞에 방호복을 입은 군인들이 줄을 세운다.', '"한 사람씩! 팔 걷으세요. 동물은 들어갈 수 없습니다!"'],
  pass: '하얀 텐트 안은 따뜻했다. 군인이 체온계를 이마에 댔다.',
  petsWho: { cat: '고양이', kongi: '콩이' },
  petBye: '{who}{을} 철조망 밖에 두고 들어가야 한다. 마지막으로 머리를 쓰다듬었다.',
};

/* ---------- ⛴️ 한강 구조선: 강변 도로 → 선착장 앞 좀비 무리 → 승선 (11월 18일 정오) ---------- */

// 다리 위의 버스
const RIVER_BUS = {
  day: 9, time: '오전 11시', image: 'bus', place: 'river', mood: 'chase',
  text: [
    '다리 한가운데 멈춘 시내버스. 안에서 사람들이 창문을 두드리고, 바깥에서는 좀비들이 버스를 둘러싸고 있다.',
    '문은 바깥에서 막대로 걸려 있다.',
  ],
  choices: [
    {
      text: '문을 열어 준다', setsFlag: 'busFreed',
      minigame: {
        type: 'run', stat: 'stamina', goalLabel: '🚪 막대 뽑기', intro: '좀비들이 몰려온다! 좌우 버튼을 번갈아 눌러 막대를 뽑아라', fallback: { stat: '체력', min: 50 },
        success: { plus: { mind: 10 }, resultText: '막대를 뽑아내자 사람들이 쏟아져 나왔다. 한 남자가 "선착장에서 보자"고 했다.' },
        fail: { plus: { health: -15 }, resultText: '막대가 꼼짝하지 않았다. 좀비들이 다가오자 손을 놓고 물러섰다.' },
      },
    },
    {
      text: '지나친다', setsFlag: 'busLeft',
      resultText: '버스를 등지고 걸었다. 창문 두드리는 소리가 다리 끝까지 따라왔다.',
    },
  ],
};

// 엄마의 음성 메시지
const RIVER_MOM_VOICE = {
  day: 12, time: '밤 11시 40분', image: 'chat', photoDim: true, place: 'river', mood: 'lonely',
  text: [
    '꺼져 가던 휴대폰이 진동했다. "음성 메시지 1건."',
    { when: { items: ['powerbank'] }, text: '"얘야, 엄마 부산 대피소야. 전화가 안 돼서… 밥 꼭 챙겨 먹고. 주말에 온다며. 엄마 기다릴게."' },
    { when: { not: { items: ['powerbank'] } }, text: '"얘야, 엄마 부산 대피소야. 밥 꼭 챙겨 먹고… 주말에…" 화면이 꺼졌다.' },
    { when: { flags: ['repliedMom'] }, text: '주말에 간다고 했던 그 메시지를, 엄마는 읽었을까.' },
    { when: { not: { flags: ['repliedMom'] } }, text: '답장을 하지 않은 그날 밤이 떠올랐다.' },
  ],
  choices: [
    { text: '휴대폰을 다시 가방에 넣는다', effects: { mind: 15 }, setsFlag: 'heardMomVoice', resultText: '화면을 끄고 가방 깊숙이 넣었다.' },
  ],
};

const RIVER_ROAD = {
  day: 13, time: '오후 2시', image: 'escape', place: 'river', mood: 'unease',
  text: ['강변 도로에 올라서자 멀리 한강이 보였다. 선착장까지 하루 거리.', '출항까지 이틀. 둑 아래로 가면 안전하지만 하루가 더 걸린다.'],
  choices: [
    {
      text: '강변 지름길로 간다', recall: '출항 시간에 맞추려고 강변 지름길로 갔다.',
      roll: null,
      check: { stat: '운', min: 50, success: { resultText: '버려진 차들 사이로 강바람이 불었다. 해가 지기 전에 선착장 불빛이 보였다.' }, fail: { effects: { health: -15 }, resultText: '차 사이에서 좀비 손에 가방끈이 붙잡혔다. 끊어 내고 달렸다. 어깨가 화끈거렸다.' } },
    },
    {
      text: '둑길로 돌아간다', setsFlag: 'riverSlow', effects: { mind: 5 }, recall: '하루 더 걸리는 둑길로 돌아갔다.',
      resultText: '갈대 사이 둑길은 조용했다. 대신 하루가 더 걸린다.',
    },
  ],
};
const RIVER_PIER = {
  day: 14, time: '오전 11시', image: 'pier', place: 'river', mood: 'chase',
  text: [
    '선착장 앞 광장. 매표소와 계단 사이로 좀비 무리가 맴돈다.',
    '구명조끼를 입은 좀비, 찢어진 출근복의 좀비. 발 끄는 소리가 부두 끝까지 깔렸다.',
    { when: { flags: ['withKongi'] }, text: '콩이가 털을 세우고 낮게 으르렁거린다.' },
  ],
  choices: [
    {
      text: '🚦 무리가 돌아볼 때마다 멈추며 지나간다',
      minigame: {
        type: 'stealth', stat: 'calm', image: 'pier', zombies: [[28, 52], [50, 50], [72, 53]], fallback: { stat: '침착', min: 50 },
        success: { resultText: '좀비들이 등을 돌린 사이 매표소 뒤로 붙었다. 부두 끝에 회색 배가 보였다.' },
        fail: { plus: { health: -20 }, setsFlag: 'riverSlow2', resultText: '들켰다. 계단 아래 창고로 숨어들어 밤이 될 때까지 나오지 못했다.' },
      },
      // 버스에서 나온 사람들이 반대편에서 좀비를 끌어감
      variants: [{
        when: { flags: ['busFreed'] },
        minigame: {
          type: 'stealth', stat: 'calm', image: 'pier', zombies: [[30, 52], [66, 53]], fallback: { stat: '침착', min: 50 },
          success: { resultText: '버스에서 나온 사람들이 반대편에서 소리를 질러 좀비들을 끌어갔다. 그 틈에 매표소 뒤로 붙었다.' },
          fail: { plus: { health: -20 }, setsFlag: 'riverSlow2', resultText: '들켰다. 계단 아래 창고로 숨어들어 밤이 될 때까지 나오지 못했다.' },
        },
      }],
    },
    {
      text: '🏃 부두까지 단숨에 달린다',
      minigame: {
        type: 'run', stat: 'stamina', goalLabel: '⛴️ 부두까지', intro: '좌우 버튼을 번갈아 눌러 부두까지 달려라!', fallback: { stat: '체력', min: 50 },
        success: { resultText: '좀비들 사이를 가르고 부두 끝 철문에 몸을 부딪쳤다. 안에서 누군가 문을 열어 줬다.' },
        fail: { plus: { health: -20 }, setsFlag: 'riverSlow2', resultText: '계단에서 넘어졌다. 기어서 컨테이너 틈에 숨었다. 그 밤이 지나도록 움직이지 못했다.' },
      },
    },
  ],
};
const RIVER_BOARD = {
  day: 15, time: '낮 12시', image: 'pier',
  board: '부두 끝 회색 배에 올랐다. 뱃고동이 길게 울렸다. 부산까지는 하루가 걸린다고 했다.',
  missed: '부두에 닿았을 때, 배는 이미 강 한가운데로 멀어지고 있었다. 갑판의 사람들이 작아졌다.',
  missedNext: '닷새 뒤, 체육관 옥상에 마지막 헬기가 온다. 아직 끝이 아니다.',
};
const LAST_RUN = {
  day: 20, time: '오전 11시 57분', image: 'gym', place: 'gym', mood: 'chase', moodFx: { intensity: 'max' },
  text: '배를 놓치고 닷새를 걸었다. 체육관 문이 닫히고 있다! 등 뒤로 좀비들이 발을 끄는 소리가 바짝 따라붙는다.',
  success: '문이 닫히기 직전, 굴러 들어갔다. 옥상에서 헬기 소리가 내려왔다.',
};

/* ---------- 🏠 남아서 지킨다: 요새화 → 밤 습격 3번 → 마을 ---------- */

// 1401호의 부탁
const REST_1401 = {
  day: 8, time: '오후 3시', image: 'corridor', place: 'home', mood: 'unease',
  text: [
    '1401호 아저씨가 문을 두드린다.',
    '"집사람 혈압약이 지하 주차장 차 안에 있어요. 혼자서는 무서워서…"',
  ],
  choices: [
    {
      text: '같이 간다',
      minigame: {
        type: 'hold', stat: 'calm', intro: '숨을 죽여라! 꾹 누르고 버텨라', fallback: { stat: '침착', min: 50 },
        success: { plus: { coop: 10 }, setsFlag: 'helped1401', resultText: '숨을 죽이고 기다렸다가 차 안에서 약통을 찾았다. 아저씨가 몇 번이나 고개를 숙였다.' },
        fail: { plus: { health: -10 }, setsFlag: 'helped1401', resultText: '내려가는 길에 넘어져 무릎이 까졌다. 그래도 약은 찾았다.' },
      },
    },
    {
      text: '대신 다녀온다',
      minigame: {
        type: 'run', stat: 'stamina', goalLabel: '🚪 다시 15층까지', intro: '좌우 버튼을 번갈아 눌러 달려라!', fallback: { stat: '체력', min: 50 },
        success: { plus: { mind: 5 }, setsFlag: 'helped1401', resultText: '지하 주차장까지 뛰어 내려가 약통을 찾아 왔다. 아저씨가 약통을 꼭 쥐었다.' },
        fail: { plus: { health: -15 }, setsFlag: 'helped1401', resultText: '좀비 하나와 마주쳐 숨이 끊어질 듯 뛰어 돌아왔다. 늦었지만 약은 찾았다.' },
      },
    },
    {
      text: '거절한다', setsFlag: 'refused1401',
      resultText: '아저씨는 한참 문 앞에 서 있다가 돌아갔다.',
    },
  ],
};

const FORT_SCENE = {
  time: '오후 2시', image: 'robbed', place: 'home', mood: 'warm',
  text: [
    '떠나지 않기로 했다. 그렇다면 15층을 성으로 만들어야 한다.',
    { when: { flags: ['withHarin'] }, text: '하린이가 테이프를 들고 따라다닌다. "저도 할래요."' },
    { when: { flags: ['helpedKid'], not: { flags: ['harinParty'] } }, text: '1301호 아주머니가 계단 쪽에서 손을 흔든다. "우리도 같이 막아요."' },
    { when: { not: { flags: ['helpedKid'] } }, text: '1401호 아저씨가 공구 상자를 들고 올라왔다. "혼자는 못 막아요. 같이 합시다."' },
    // 하린이를 데리고 있으면 1301호 가족은 그날 아침 체육관으로 떠났음
    { when: { flags: ['harinParty'] }, text: '1401호 아저씨가 공구 상자를 들고 올라왔다. "혼자는 못 막아요. 같이 합시다."' },
  ],
  choices: [
    {
      text: '🧰 공구함으로 현관과 방화문을 보강한다', requires: { items: ['toolbox'] }, setsFlag: 'fortified', effects: { mind: 8 },
      resultText: '경첩마다 나사를 박고, 방화문에 쇠파이프를 걸었다. 문이 한결 묵직해졌다.',
    },
    {
      text: '이웃들과 14층 계단을 막는다', setsFlag: 'stairBlock', effects: { coop: 10, health: -5 },
      resultText: '1401호 아저씨와 이웃들이 소파와 냉장고를 끌어 계단을 막았다. 다들 땀에 젖어 웃었다.',
    },
    {
      text: '베란다 칸막이로 옆집과 통로를 낸다', requires: { flags: ['verandaChecked'] }, setsFlag: 'verandaPath', effects: { judgment: 5 },
      resultText: '칸막이를 걷어차 옆집과 이었다. 현관이 뚫려도 빠져나갈 길이 생겼다.',
    },
  ],
};
// 밤 습격 3번 (미니게임 · 막을 때마다 동료 · 이웃 반응). 실패하면 이웃 한 사람을 잃음 (예고 줄이 먼저)
const RAIDS = [
  {
    day: 9, time: '새벽 3시', image: 'handle', place: 'home', mood: 'dread', moodFx: { pulse: 'strong' },
    text: [
      '새벽, 계단 쪽에서 바리케이드가 밀리는 소리.', '좀비들이 방화문에 몸을 부딪친다. 이번에 뚫리면 누군가 다친다.',
      { when: { flags: ['stairBlock'] }, text: '막아 둔 14층 계단에서 무리가 한참 막혔다.' },
    ],
    game: { type: 'mash', stat: 'stamina', intro: '문을 밀어라! 빠르게 연타', fallback: { stat: '체력', min: 55 } },
    success: '문이 다시 닫혔다. 1401호 아저씨가 손바닥을 마주쳤다.',
  },
  {
    day: 14, time: '밤 11시', image: 'corridor', place: 'home', mood: 'dread', moodFx: { pulse: 'strong' },
    text: [
      '복도 불이 깜빡인다. 막아 둔 계단 틈으로 회색 손들이 비집고 들어온다.',
      '계단을 올라오는 무리 맨 앞에, 잠옷 차림의 1402호 아저씨가 있었다.',
      '숨을 죽이고 지나가길 기다려야 한다. 들키면 누군가 다친다.',
      { when: { flags: ['helped1401'], not: { flags: ['lost1401'] } }, text: '1401호 아저씨가 끝까지 옆을 지켰다.' },
      { when: { flags: ['refused1401'] }, text: '1401호 문이 열려 있었다. 아저씨네는 밤사이 떠났다.' },
    ],
    game: { type: 'hold', stat: 'calm', intro: '숨을 죽여라! 꾹 누르고 버텨라', fallback: { stat: '침착', min: 50 } },
    success: '발소리가 아래층으로 멀어졌다. 옆집 아주머니가 떨리는 손으로 물을 건넸다.',
  },
  {
    day: 19, time: '새벽 4시', image: 'zombie', place: 'home', mood: 'chase', moodFx: { intensity: 'max' },
    text: ['마지막 밤. 아래층 바리케이드가 무너졌다. 좀비들이 15층 복도까지 올라왔다.', '현관을 다시 막아야 한다. 늦으면 누군가 돌아오지 못한다.'],
    game: null, // 바리케이드 끌어 막기 (DOOR_SCENE 의 바리케이드 미니게임을 씀, js/routes.js)
    success: '마지막 가구까지 밀어 넣었다. 문 너머가 조용해지자 다들 그 자리에 주저앉았다.',
  },
];
const RAID_LINES = {
  saved1401: '틈이 뚫렸다. 1401호 아저씨와 둘이 어깨로 문을 밀어 다시 닫았다. 어깨가 빠질 듯 아팠지만, 아무도 잃지 않았다.',
  harin: ['👧 하린이가 이불을 뒤집어쓴 채 내 손을 꽉 잡고 있었다.', '👧 하린이가 숨소리도 내지 않고 내 등 뒤에 붙어 있었다.', '👧 하린이가 "이제 끝났어요?" 하고 작게 물었다. 끝났다고 말해 줬다.'],
  cat: ['🐱 고양이가 먼저 현관 쪽을 보며 털을 세웠다.', '🐱 고양이가 계단 쪽을 노려보다 내 무릎으로 올라왔다.', '🐱 고양이가 문틈에 코를 대고 오래 냄새를 맡았다.'],
  fortified: ['🧰 보강해 둔 문이 버텼다.', '🧰 쇠파이프를 건 방화문은 꿈쩍도 하지 않았다.', '🧰 나사를 박아 둔 경첩이 마지막까지 버텼다.'],
  loss: [
    '1401호 아저씨가 무너진 틈을 몸으로 막았다. 아침이 되어도 아저씨는 돌아오지 않았다.',
    '계단을 지키던 14층 아저씨가 끌려 나갔다. 아무도 그 이름을 입에 올리지 못했다.',
    '마지막 가구를 밀던 옆집 아주머니의 손이 문틈에서 사라졌다. 문은 닫혔다.',
  ],
};
const STAY_END = {
  day: 20, time: '낮 12시', image: 'robbed', place: 'home', mood: 'warm',
  text: '11월 23일 정오, 멀리서 헬기 소리가 지나갔다. 우리는 창문에 커다랗게 "15층 생존자 있음"이라고 써 붙였다.',
};

// 🏠 남은 날 탐색 일정 (집 · 동네 장소) / ⛴️ 강으로 가는 길 탐색 일정
const STAY_SCHEDULE = [
  { kind: 'card', deck: 'home', day: 8, days: 3 },
  { kind: 'raid', i: 0 },
  { kind: 'card', deck: 'stay', day: 11, days: 3 },
  { kind: 'card', deck: 'stay', day: 13, days: 2 },
  { kind: 'raid', i: 1 },
  { kind: 'card', deck: 'stay', day: 18, days: 5 },
  { kind: 'raid', i: 2 },
];
const RIVER_SCHEDULE = [
  { kind: 'card', deck: 'road', day: 9 },
  { kind: 'card', deck: 'road', day: 11, days: 2 },
];

// 떠날 결심 · 갈림길 화면 위쪽: 목적지 네 곳 (열림 / 🔒 힌트)
const DEST_LIST = [
  { emoji: '🚁', name: '체육관 헬기', when: null, hint: '' },
  { emoji: '⛴️', name: '한강 구조선 (부산행)', when: { flags: ['knowsBoat'] }, hint: '🔒 라디오나 무전으로 소식을 들었다면…' },
  { emoji: '🛂', name: '군 검문소', when: { flags: ['knowsCheckpoint'] }, hint: '🔒 그날 정문에서 군인과 마주쳤다면…' },
  { emoji: '🏠', name: '남아서 지킨다', when: { flags: ['neighborBond'] }, hint: '🔒 이웃과 가까워졌다면 남을 수 있었다' },
];
DECISION.destInfo = true;
DEST_SCENE.destInfo = true;

// 목적지를 정한 뒤의 "먼 목소리": 배 소식 없이 (이미 갈 길이 정해짐 · 18일이 지났을 수도)
(() => {
  const c = CARDS.find((x) => x.id === 'radioVoice').choices.find((x) => x.text === '답신을 보낸다');
  c.variants = [{ when: { flags: ['destGym'] }, setsFlag: null, result: '엄마 목소리일 리 없다. 그래도 한참을 귀에 대고 있었다. 송신 버튼을 누르고 "여기 사람 있다"고 세 번 말했다. 대답은 없었다. 그래도 어딘가에 마이크를 잡은 사람이 있다.' }];
  // 집 밤 사건 중 정전 · 배달 이야기는 🏠 남아서 지킨다(정전 뒤 2주)에는 맞지 않음
  ['delivery', 'lastNews'].forEach((id) => {
    const card = CARDS.find((x) => x.id === id);
    card.when = mergeCardWhen(card.when, { not: { flags: ['destStay'] } });
  });
  function mergeCardWhen(a, b) {
    if (!a) return b;
    const out = { ...a, not: { ...(a.not || {}) } };
    Object.entries(b.not).forEach(([k, v]) => { out.not[k] = [...[].concat(out.not[k] || []), ...v]; });
    return out;
  }
})();

// 밤 사건 (data/explore.js 의 NIGHT_EVENTS 에서 고름)
CARDS.push(
  {
    id: 'catKnows', deck: 'night', when: { items: ['cat'] },
    text: ['한밤중, 고양이가 털을 세우고 문을 노려봤다.', '꼬리가 두 배로 부풀어 있다.'],
    choices: [
      { text: '고양이를 믿고 문을 열지 않는다', effects: { mind: 5 }, recall: '고양이가 먼저 알았다. 그날 밤 문을 열지 않았다.', result: '문을 열지 않았다. 다음 날 아침, 문 앞에 끈적한 발자국이 있었다.' },
      { text: '문틈으로 내다본다', effects: { mind: -8 }, result: '문틈 너머 복도에 회색 얼굴이 서 있었다. 숨을 참고 문을 닫았다. 고양이가 옳았다.' },
    ],
  },
  {
    id: 'wallRadio', deck: 'night', when: { not: { flags: ['knowsBoat'] } },
    text: ['새벽, 벽 너머 1401호에서 라디오 소리가 새어 나온다.', '잡음 사이로 끊기는 목소리.'],
    choices: [
      { text: '벽에 귀를 댄다', setsFlag: 'knowsBoat', recall: '벽 너머 라디오에서 한강 배 소식을 들었다.', result: '"…한강 선착장… 18일 정오… 부산…" 손바닥에 날짜를 적었다. 벽 너머의 라디오가 꺼졌다.' },
      { text: '이불을 뒤집어쓴다', effects: { mind: -3 }, result: '목소리가 잦아들 때까지 이불 속에서 숨을 죽였다. 무슨 말이었는지는 끝내 모른다.' },
    ],
  },
);
NIGHT_EVENTS.home.push('catKnows', 'wallRadio');
NIGHT_EVENTS.road.push('catKnows');
NIGHT_EVENTS.shelter.push('catKnows');

// 🛂 검문 전날 밤: 대기 줄의 기침 (사진 checkpoint 어둡게)
const CP_QUEUE = {
  day: 8, lateDay: 10, time: '밤 10시', image: 'checkpoint', place: 'checkpoint', mood: 'dread', photoDim: true,
  text: ['검문을 기다리는 줄에서 밤을 샌다.', '줄 앞의 남자가 소매로 입을 막고 기침을 삼킨다. 눈이 마주치자 고개를 젓는다.'],
  choices: [
    { text: '알린다', effects: { mind: -10 }, setsFlag: 'cpReported', recall: '대기 줄에서 기침하는 남자를 알렸다.', resultText: '방호복들이 남자를 데려갔다. 줄이 조용해졌다. 아무도 나를 보지 않았다.' },
    { text: '모른 척한다', effects: { mind: -5 }, setsFlag: 'cpIgnored', recall: '기침 소리를 모른 척했다.', resultText: '밤새 기침 소리를 세었다. 열네 번이었다.' },
    {
      text: '💊 물과 약을 건넨다', requires: { items: ['firstAid'] }, removeItem: 'firstAid', effects: { mind: 10 }, setsFlag: 'cpHelped',
      recall: '줄 앞의 남자에게 물과 약을 건넸다.', resultText: '남자는 고맙다는 말 대신 자기 자리를 내게 양보했다.',
    },
  ],
};
// 검문 장면 안: 0일차 정문에서 군인에게 사정했으면 그 군인
CHECKPOINT.soldier = '검문 막사에 그날 정문의 군인이 있었다. "아, 그때 그…" 검사가 빨리 끝났다.';
CHECKPOINT.front = '어젯밤 그 남자가 내준 자리 덕분에 줄 맨 앞에 섰다.';
CHECKPOINT.lucky = '군인이 팔의 상처를 한참 보더니, 소독약을 바르고 줄을 넘겼다.';
// 결말 일지에 대기 줄의 밤을 한 줄
const CP_QUEUE_LINES = {
  cpReported: '그날 밤 줄에서 사라진 남자의 얼굴을 아직 기억한다.',
  cpIgnored: '열네 번의 기침 소리가 가끔 꿈에 나온다.',
  cpHelped: '줄 맨 앞의 자리를 내준 남자는 다른 텐트로 갔다. 이름은 끝내 묻지 못했다.',
};
