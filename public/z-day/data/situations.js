// Z-DAY · 상황 꾸러미 18개 (doc/zday-situations.md)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* 하루에 하나, 그 시기의 꾸러미에서 조건이 맞는 상황 하나가 "낮 할 일" 자리에 나옴 (js/days.js pickSituation)
 *  한 판에 같은 상황은 한 번만 · 할 일 있는 날이 이어지면 하루는 쉼 · 오늘 먹을 것도 모자란 날은 나오지 않음 (탐색 · 먹을 것 찾기를 남김)
 *  카드 형식은 CARDS 와 같음 (js/survival.js renderCard · onCardChoose). 덧붙인 것:
 *    period: 'home'(D+1~5) · 'road'(길 위) · 'shelter'(체육관 무리 · 남아서 지킨다)   maxDay: 이 날까지만
 *    선택지 A 안전 · B 위험(roll 판정) · C 특별(enabledIf: 안 열리면 잠긴 선택지로 조건 표시)
 *    결과(outcome)에 setsFlag · rel · danger(실패하면 중상, 이미 중상이면 사망) · raid(그날 밤 습격형 밤 사건) · carRide
 *    pick(): 누른 순간 결과를 정함 (동료 · 물건 · 숨은 사실에 따라)
 *  숫자: 밥그릇 1개 = MEAL(6) · 하트 1개 = 건강 -12 (문서의 ❤️ -1 은 기존 밸런스에 맞춰 -12 로)
 */
const HEART = 12;
const SIT_ROLL = (stat, target, success, fail) => ({ stat, target, success, fail });
// 함께 있는 사람 동료 관계 +1 (민재 · 하린이)
const sitPartyRel = () => ({ minjae: partyWith('minjae') ? 1 : 0, harin: partyWith('harin') ? 1 : 0 });
const ANY_PARTY = { any: [{ flags: ['withMinjae'] }, { flags: ['withHarin'] }, { flags: ['withKongi'] }, { flags: ['withCat'] }] };

const SITUATIONS = [
  /* ---------- 아파트 시기 (D+1 ~ D+5, 모든 경로) ---------- */
  {
    id: 'home-baby', period: 'home', maxDay: 5, image: 'chat', photoDim: true, log: '옆집 아기 울음을 들었고',
    text: ['1504호에서 밤새 아기가 운다.', '복도 끝에서 무언가 끄는 발소리가 그 울음 쪽으로 다가온다.'],
    choices: [
      { text: '벽을 세 번 두드린다', hint: '조용히 해 달라는 신호. 아무것도 장담할 수 없다', effects: { mind: -3 },
        result: '울음이 잠깐 멎었다가, 더 작게 이어졌다. 발소리는 문 앞에서 한참 서성이다 멀어졌다.' },
      { text: '생수와 설탕을 들고 찾아간다', hint: '누군가를 도울 수 있지만, 복도로 나가야 한다', effects: { supply: -MEAL },
        roll: SIT_ROLL('coop', 50,
          { effects: { mind: 10 }, setsFlag: 'helpedBaby', result: '문틈으로 젊은 엄마가 생수를 받아 갔다. 다음 날 아침, 문 앞에 건전지 네 개가 놓여 있었다.',
            pick: () => (state.items.includes('flashlight') ? { effects: { mind: 10, supply: MEAL }, result: '문틈으로 젊은 엄마가 생수를 받아 갔다. 다음 날 아침, 문 앞에 통조림 하나가 놓여 있었다.' } : {}) },
          { effects: { health: -HEART }, result: '복도 불이 꺼졌다. 무언가 어깨를 스쳤다. 생수병을 놓치고 집까지 뛰었다.' }) },
      { text: '하린이가 벽에 대고 자장가를 부른다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 8 }, rel: { harin: 1 }, result: '하린이가 벽에 이마를 대고 작게 노래를 불렀다. 엄마가 불러 주던 노래라고 했다. 울음이 멎었다.' },
    ],
  },
  {
    id: 'home-ambulance', period: 'home', maxDay: 5, image: 'day3-ambulance', log: '단지에 들어온 구급차를 봤고',
    text: ['사이렌도 없이 구급차 한 대가 단지 안으로 들어와 멈췄다.', '뒷문이 열린 채, 아무도 내리지 않는다.'],
    choices: [
      { text: '창문으로 지켜본다', hint: '안전하지만 아무것도 얻지 못한다', effects: { mind: -3 },
        result: '해가 질 때까지 아무도 내리지 않았다. 밤이 되자 구급차 안에서 무언가 움직였다.' },
      { text: '내려가서 뒷문 안을 뒤진다', hint: '구급 가방이 있을지도. 실패하면 크게 다친다',
        roll: SIT_ROLL('stamina', 55,
          { addItem: 'firstAid', result: '들것 아래 수납함에 구급 가방이 그대로 있었다. 운전석은 일부러 보지 않았다.' },
          { danger: { cause: 'chase', text: '운전석의 구급대원 조끼가 몸을 일으켰다. 다친 다리로는 계단까지 갈 수 없었다.' }, result: '운전석에서 구급대원 조끼가 몸을 일으켰다. 들것을 밀어 넘기고 계단으로 뛰었다.' }) },
      { text: '박 씨 아저씨와 함께 내려간다', enabledIf: { flags: ['neighborBond'] }, disabledText: '박 씨 아저씨와 가깝다면…',
        addItem: 'firstAid', result: '아저씨가 운전석 문을 등으로 막았다. "경비 일 삼십 년에 이런 건 처음이네."' },
    ],
  },
  {
    id: 'home-elevator', period: 'home', maxDay: 5, image: 'day2-elevator', log: '멈춘 엘리베이터 앞에 섰고',
    text: ['15층 엘리베이터 문틈에서 목소리가 들린다. "거기 누구 있어요? 살려 주세요…"', '사흘째 멈춰 있던 엘리베이터다.'],
    choices: [
      { text: '못 들은 척한다', hint: '위험은 없지만, 오래 남는다', effects: { mind: -6 }, setsFlag: 'ignoredElevator',
        result: '다음 날 아침, 목소리는 들리지 않았다.' },
      { text: '손으로 문을 벌린다', hint: '누군가를 꺼낼 수 있지만, 힘이 든다',
        roll: SIT_ROLL('stamina', 50,
          { effects: { supply: MEAL * 2, mind: 10 }, setsFlag: 'savedCourier', result: '배달 기사였다. 사흘을 갇혀 있었다고 했다. 그는 배달 가방에 남은 즉석밥을 전부 내밀었다.' },
          { effects: { health: -HEART, mind: -8 }, result: '문이 한 뼘 벌어진 순간 알았다. 사흘 동안 사람은 그렇게 버틸 수 없다. 문을 놓고 물러섰다.' }) },
      { text: '지렛대로 틈만 벌려 먼저 확인한다', enabledIf: { items: ['toolbox'] }, disabledText: '공구함이 있다면…',
        effects: { supply: MEAL * 2, mind: 10 }, setsFlag: 'savedCourier', result: '지렛대로 손가락 하나만큼 틈을 냈다. 손전등 빛 속에서 사람의 눈이 깜빡였다. 배달 기사였다. 남은 즉석밥을 전부 내밀었다.' },
    ],
  },
  {
    id: 'home-rooftop', period: 'home', maxDay: 5, image: 'day2-rooftop-art', log: '건너편 옥상의 그림을 봤고',
    text: ['건너편 동 옥상에 누군가 흰 페인트로 커다랗게 그림을 그려 놓았다.', '닭다리다. 엄청 큰 닭다리.'],
    choices: [
      { text: '웃고 내려온다', hint: '잠깐이라도 웃을 수 있다', effects: { mind: 5 }, result: '며칠 만에 소리 내서 웃었다. 저 사람도 배가 고픈 거다.' },
      { text: '우리 옥상에도 답장을 그린다', hint: '페인트를 찾아야 한다',
        roll: SIT_ROLL('prep', 50,
          { effects: { mind: 12 }, setsFlag: 'rooftopFriend', result: '관리실 창고에서 페인트를 찾아 라면 한 그릇을 그렸다. 다음 날 아침, 건너편 그림 옆에 젓가락이 생겼다.' },
          { effects: { mind: 2 }, result: '페인트가 없어 매직으로 그리다 포기했다. 아무도 못 봤을 것이다.' }) },
      { text: '하린이가 분필로 그린다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 10 }, rel: { harin: 1 }, setsFlag: 'rooftopFriend', result: '하린이가 분필로 "우리도 배고파요"를 그림으로 그렸다. 울고 있는 라면이었다.' },
    ],
  },
  {
    id: 'home-water', period: 'home', maxDay: 5, image: 'corridor', photoDim: true, log: '단수 전에 물을 챙겼고',
    text: ['관리실 스피커가 마지막 배터리로 지직거린다. "…내일 오전… 단수…"', '지하 물탱크 밸브를 열면 아파트 전체에 하루 더 물이 돈다.'],
    choices: [
      { text: '욕조와 냄비에 물을 받아 둔다', hint: '우리 집 몫만 확실하게', effects: { supply: MEAL },
        result: '욕조, 냄비, 페트병까지 전부 채웠다. 수도꼭지에서 마지막 물방울이 떨어졌다.' },
      { text: '지하 물탱크 밸브를 열러 간다', hint: '모두를 도울 수 있지만, 지하는 깊다',
        roll: SIT_ROLL('judgment', 55,
          { effects: { supply: MEAL * 2 }, setsFlag: 'openedValve', result: '밸브가 끼익 돌아갔다. 위층에서 누군가 "물 나와요!" 하고 소리쳤다.' },
          { danger: { cause: 'darkness', text: '지하는 생각보다 깊었다. 다친 몸으로는 다시 올라올 수 없었다.' }, result: '지하는 생각보다 깊었다. 밸브를 찾기 전에 발소리가 먼저 찾아왔다.' }) },
      { text: '박 씨 아저씨가 밸브 위치를 안다', enabledIf: { flags: ['neighborBond'] }, disabledText: '박 씨 아저씨와 가깝다면…',
        effects: { supply: MEAL * 2 }, setsFlag: 'openedValve', result: '아저씨는 눈을 감고도 갈 수 있다고 했다. 정말 그랬다.' },
    ],
  },
  {
    id: 'home-console', period: 'home', maxDay: 5, image: 'robbed', photoDim: true, when: { items: ['gameConsole'] }, log: '게임기 배터리를 두고 고민했고',
    text: ['정전 직전. 게임기 배터리가 12% 남았다.', '한 판이면 최고 기록을 깰 수 있을 것 같다.'],
    choices: [
      { text: '끄고 아껴 둔다', hint: '나중에 쓸 일이 있을지도 모른다', effects: { mind: -2 }, result: '게임기를 가방 깊숙이 넣었다. 왠지 억울했다.' },
      { text: '마지막으로 한 판', hint: '운이 좋으면 기록을 깬다',
        roll: SIT_ROLL('luck', 50,
          { effects: { mind: 12 }, result: '최고 기록을 깼다. 아무도 없는 거실에서 혼자 주먹을 쥐었다.' },
          { effects: { mind: 5 }, result: '기록 직전에 배터리가 꺼졌다. 허탈해서 웃음이 났다.' }) },
      { text: '하린이에게 처음 게임을 가르쳐 준다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 10 }, rel: { harin: 1 }, setsFlag: 'harinGamer', result: '하린이는 세 판 만에 내 기록을 깼다. 그날 처음으로 둘이 크게 웃었다.' },
    ],
  },

  /* ---------- 길 위 (체육관 · 한강 · 검문소 경로) ---------- */
  {
    id: 'road-family', period: 'road', image: 'day6-family', log: '유모차를 민 가족을 만났고',
    text: ['유모차를 민 부부가 다가온다. 아기는 잠들어 있다.', '"혹시 같은 방향이면… 같이 가도 될까요?"'],
    choices: [
      { text: '정중하게 거절한다', hint: '우리 몫은 지키지만, 그 뒷모습을 오래 본다', effects: { mind: -5 },
        result: '부부는 고개를 숙이고 다른 골목으로 갔다. 유모차 바퀴 소리가 오래 들렸다.' },
      { text: '이틀 동안 함께 간다', hint: '아기가 깨면 위험하다', effects: { supply: -MEAL },
        roll: SIT_ROLL('calm', 50,
          { effects: { mind: 10, coop: 5, supply: MEAL * 2 }, setsFlag: 'walkedFamily', result: '이틀 뒤 갈림길에서 헤어졌다. 아이 아빠가 손으로 그린 지도와 통조림 두 개를 건넸다.' },
          { effects: { health: -HEART }, result: '아기가 깨어 울었다. 좀비들이 골목으로 몰려들었고, 우리는 흩어져 뛰었다. 다시 만나지 못했다.' }) },
      { text: '하린이가 아기를 달래며 걷는다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 10, coop: 5, supply: MEAL }, rel: { harin: 1 }, setsFlag: 'walkedFamily', result: '아기는 하린이 손가락을 쥐고 놓지 않았다. 이틀 뒤 헤어질 때 통조림 두 개를 받았다.' },
    ],
  },
  {
    id: 'road-car', period: 'road', image: 'escape', imageFocus: '70% 60%', log: '열쇠가 꽂힌 차를 봤고',
    text: ['문이 열린 경차에 열쇠가 꽂혀 있다.', '연료 바늘은 4분의 1. 시동 소리는 크다.'],
    choices: [
      { text: '그냥 걸어간다', hint: '조용히, 확실하게', result: '시동 소리가 무엇을 부를지 알기에 지나쳤다.' },
      { text: '시동을 건다', hint: '하루를 벌 수 있지만, 소리가 크다',
        roll: SIT_ROLL('luck', 50,
          { carRide: true, effects: { mind: 5 }, result: '엔진이 한 번에 걸렸다. 창문을 닫고 4km를 달렸다. 바퀴가 멈춘 곳에서 다시 걸었다.' },
          { result: '경적이 고장 나 울리기 시작했다. 사방에서 고개들이 돌아갔다.',
            game: { type: 'run', stat: 'stamina', goalLabel: '골목까지', intro: '경적 소리에 몰려든다. 달려라', fallback: { stat: '체력', min: 50 },
              danger: { cause: 'chase', text: '경적 소리가 끝나기 전에 골목이 막혔다.' },
              success: { effects: { mind: -3 }, result: '차를 버리고 골목 세 개를 지나서야 멈췄다.' },
              fail: { effects: { health: -10 }, result: '뛰다가 넘어졌다. 담을 넘어 겨우 빠져나왔다.' } } }) },
      { text: '민재가 운전대를 잡는다', enabledIf: { flags: ['withMinjae'] }, disabledText: '민재와 함께라면…',
        carRide: true, effects: { mind: 5 }, rel: { minjae: 1 }, result: '"나 운전 경력 10년이야." 민재는 시동을 걸고 라디오부터 껐다.' },
    ],
  },
  {
    id: 'road-mirror', period: 'road', image: 'store', photoDim: true, log: '편의점 거울 앞에서 얼어붙었고',
    text: ['털린 편의점 안쪽, 깨진 거울에 내 얼굴이 비친다.', '그리고 내 어깨 뒤에, 서 있는 누군가.'],
    choices: [
      { text: '돌아보지 않고 천천히 걸어 나간다', hint: '침착해야 한다. 실패하면 크게 다친다',
        roll: SIT_ROLL('calm', 55,
          { effects: { mind: -3 }, result: '문까지 열네 걸음. 한 번도 돌아보지 않았다. 등 뒤에서 아무것도 따라오지 않았다.' },
          { danger: { cause: 'curiosity', text: '열 번째 걸음에서 어깨를 붙잡혔다. 다친 몸으로는 뿌리칠 수 없었다.' }, result: '열 번째 걸음에서 어깨를 붙잡혔다. 진열대를 밀어 넘기고서야 빠져나왔다.' }) },
      { text: '돌아본다', hint: '확인하고 싶다',
        roll: SIT_ROLL('luck', 50,
          { effects: { mind: -5 }, result: '아무도 없었다. 거울에 붙은 광고 포스터의 사람 그림이었다. 웃음이 나지 않았다.' },
          { effects: { health: -HEART }, result: '있었다. 진열대를 사이에 두고 한참을 돌았다.' }) },
      { text: '고양이가 털을 세우며 뒷문 쪽으로 간다', enabledIf: { flags: ['withCat'] }, disabledText: '고양이와 함께라면…',
        effects: { mind: 3 }, result: '고양이를 따라 뒷문으로 나왔다. 고양이는 먼저 안다.' },
    ],
  },
  {
    id: 'road-letters', period: 'road', image: 'escape', imageFocus: '20% 55%', log: '담벼락의 편지를 읽었고',
    text: ['담벼락에 분필 글씨가 빼곡하다. "엄마 체육관에 있어. 지수"', '그 아래 다른 글씨. "지수야, 엄마 한강 쪽으로 간다." 날짜가 서로 엇갈려 있다.'],
    choices: [
      { text: '읽고 지나간다', hint: '남의 일이다', effects: { mind: -2 }, result: '엇갈린 두 글씨가 계속 마음에 걸렸다.' },
      { text: '날짜를 맞춰 화살표를 그려 둔다', hint: '누군가 길을 고를 수 있다',
        roll: SIT_ROLL('judgment', 50,
          { effects: { mind: 8 }, setsFlag: 'fixedLetters', result: '두 글씨 사이에 화살표와 날짜를 적었다. 누군가는 이걸 보고 길을 고를 것이다.' },
          { effects: { mind: 2 }, result: '어느 쪽이 먼저인지 끝내 알 수 없었다. 두 글씨 아래에 "둘 다 살아 있길"이라고만 적었다.' }) },
      { text: '나도 한 줄 남긴다', enabledIf: { flags: ['repliedMom'] }, disabledText: '그날 밤 엄마에게 답장했다면…',
        effects: { mind: 10 }, result: '"엄마, 주말에 간다고 했는데 좀 늦어." 분필이 부러질 때까지 꾹꾹 눌러 썼다.' },
    ],
  },
  {
    id: 'road-convoy', period: 'road', image: 'day7-convoy', log: '철수하는 트럭을 봤고',
    text: ['군 트럭 대열이 남쪽으로 지나간다. 짐칸은 방수포로 덮여 있다.', '멈출 기색은 없다.'],
    choices: [
      { text: '숨어서 지나가길 기다린다', hint: '안전하지만 아무것도 얻지 못한다', result: '마지막 트럭의 미등이 사라질 때까지 담벼락에 붙어 있었다.' },
      { text: '길가로 나가 손을 흔든다', hint: '운이 좋으면 멈춘다',
        roll: SIT_ROLL('luck', 50,
          { effects: { supply: MEAL * 2 }, setsFlag: 'knowsCheckpoint', result: '마지막 트럭이 속도를 줄였다. 병사 하나가 전투식량 두 봉지를 던졌다. "검문소는 남쪽 고가 너머!"' },
          { effects: { mind: -5 }, result: '트럭은 흙탕물만 튀기고 지나갔다.' }) },
      { text: '그날의 병사를 알아본다', enabledIf: { flags: ['pleaded'] }, disabledText: '그날 정문에서 군인에게 사정했다면…',
        effects: { supply: MEAL * 2 }, result: '짐칸에서 그 젊은 병사가 나를 알아봤다. "아직 살아 계셨네요!" 그는 식량 봉지 두 개를 내렸다.' },
    ],
  },
  {
    id: 'road-icecream', period: 'road', image: 'day8-icecream', log: '녹아 버린 가게에 들렀고',
    text: ['무인 아이스크림 가게. 정전으로 냉동고가 전부 녹았다.', '그런데 맨 아래 칸에, 아직 단단한 막대 아이스크림 하나.'],
    choices: [
      { text: '혼자 먹는다', hint: '오랜만의 단맛', effects: { mind: 8 }, result: '이가 시렸다. 눈물이 날 만큼 달았다.' },
      { text: '반으로 쪼개 나눈다', hint: '반듯하게 쪼개질까', enabledIf: ANY_PARTY, disabledText: '함께 있는 동료가 있다면…',
        roll: SIT_ROLL('luck', 50,
          { effects: { mind: 10 }, pick: () => ({ rel: sitPartyRel() }), result: '정확히 반으로 쪼개졌다. 둘이 동시에 웃었다.' },
          { effects: { mind: 6 }, pick: () => ({ rel: sitPartyRel() }), result: '한쪽이 훨씬 컸다. 큰 쪽을 내밀었다.' }) },
      { text: '계산대에 쪽지와 동전을 남긴다', effects: { mind: 6 }, setsFlag: 'paidIcecream', result: '"나중에 꼭 갚겠습니다." 쪽지 위에 주머니의 동전을 전부 올려 두었다.' },
    ],
  },

  /* ---------- 거처 시기 (체육관 무리 · 남아서 지킨다의 15층) ---------- */
  {
    id: 'shelter-fever', period: 'shelter', image: 'cough', photoDim: true, log: '열이 나는 아이 곁을 지켰고',
    text: ['무리 속 어린아이가 밤새 열이 난다.', '아이 엄마가 내 가방을 본다. 구급상자는 하나뿐이다.'],
    variants: [{ when: { flags: ['destStay'] }, text: ['15층 이웃집 아이가 밤새 열이 난다.', '아이 엄마가 내 가방을 본다. 구급상자는 하나뿐이다.'] }],
    choices: [
      { text: '아이에게 구급상자를 준다', hint: '구급상자를 잃지만, 아이를 지킨다', enabledIf: { items: ['firstAid'] }, disabledText: '구급상자가 있다면…',
        removeItem: 'firstAid', effects: { mind: 10, coop: 10 }, setsFlag: 'gaveFever', result: '새벽에 열이 내렸다. 아이 엄마는 아무 말 없이 내 손을 오래 잡았다.' },
      { text: '모른 척한다', hint: '구급상자는 지키지만, 눈길이 달라진다', effects: { mind: -8, coop: -10 },
        result: '밤새 아이의 숨소리를 들었다. 아침에 열이 내렸다는 말에 고개를 들 수 없었다.' },
      { text: '하린이가 미지근한 수건을 가져온다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 10 }, rel: { harin: 1 }, result: '"엄마가 이렇게 했어요." 하린이는 밤새 수건을 갈았다. 아이의 열이 내렸다.' },
    ],
  },
  {
    id: 'shelter-thief', period: 'shelter', image: 'store', log: '도둑 투표에 손을 들었고',
    text: ['창고 식량을 훔치던 청년이 잡혔다. 편의점 무리가 모였다.', '"내보내자"는 쪽과 "한 번만 봐주자"는 쪽. 마지막 한 표가 나다.'],
    variants: [{ when: { flags: ['destStay'] }, image: 'robbed', text: ['15층 공용 창고의 식량을 훔치던 청년이 잡혔다. 이웃들이 모였다.', '"내보내자"는 쪽과 "한 번만 봐주자"는 쪽. 마지막 한 표가 나다.'] }],
    choices: [
      { text: '내보내자', hint: '식량은 안전해진다', effects: { mind: -6 }, result: '청년은 문 밖으로 나갔다. 그날 밤 비가 왔다.' },
      { text: '한 번만 기회를 주자', hint: '사람을 보는 눈이 필요하다',
        roll: SIT_ROLL('judgment', 50,
          { effects: { mind: 8 }, setsFlag: 'sparedThief', result: '청년은 다음 날부터 가장 먼저 일어나 문을 지켰다.' },
          { effects: { supply: -MEAL }, result: '사흘 뒤, 창고에서 통조림이 또 사라졌다. 청년도 함께 사라졌다.' }) },
      { text: '"내가 데리고 있을게요"', enabledIf: { flags: ['withMinjae'] }, disabledText: '민재와 함께라면…',
        effects: { mind: 5 }, setsFlag: 'sparedThief', result: '"저 친구 내가 책임질게요." 민재가 청년 옆에 이불을 깔았다.',
        variants: [{ when: { flags: ['destStay'] }, enabledIf: { flags: ['neighborBond'] }, disabledText: '박 씨 아저씨와 가깝다면…', result: '"내가 옆에 두고 보겠소." 박 씨 아저씨는 청년에게 망치를 쥐여 줬다.' }] },
    ],
  },
  {
    id: 'shelter-song', period: 'shelter', image: 'cough', log: '라디오의 노래를 들었고',
    text: ['고장 난 줄 알았던 라디오에서 갑자기 노래가 흘러나온다.', '다들 숨을 멈추고 듣는다. 소리가 조금 크다.'],
    choices: [
      { text: '볼륨을 줄인다', hint: '안전하게, 작게', effects: { mind: 5 }, result: '귀를 라디오에 바짝 대고 들었다. 아무도 말하지 않았다.' },
      { text: '다 같이 따라 흥얼거린다', hint: '소리가 밖으로 새지 않기를. 새면 밤에 습격이 온다',
        roll: SIT_ROLL('luck', 50,
          { effects: { mind: 15 }, pick: () => ({ rel: sitPartyRel() }), result: '누군가 따라 불렀고, 곧 모두가 불렀다. 그날 밤은 아무도 울지 않았다.' },
          { effects: { mind: 8 }, raid: true, result: '노래가 끝나고 정적이 왔다. 그리고 셔터를 긁는 소리.' }) },
      { text: '하린이가 일어나 춤을 춘다', enabledIf: { flags: ['withHarin'] }, disabledText: '하린이와 함께라면…',
        effects: { mind: 15 }, rel: { harin: 1 }, result: '하린이가 이불 위에서 엉망으로 춤을 췄다. 아무도 참지 못하고 웃었다.' },
    ],
  },
  {
    id: 'shelter-letter', period: 'shelter', image: 'cough', photoDim: true, log: '공책 한 장에 편지를 썼고',
    text: ['누군가 공책을 찢어 나눠 준다. "혹시 모르니까, 한 장씩 써 둬요. 누구한테든."', '볼펜은 하나뿐이다.'],
    choices: [
      { text: '엄마에게 쓴다', effects: { mind: 10 }, setsFlag: 'letterMom', result: '"엄마, 김치 아직 안 먹었어. 가서 먹을게." 한 장을 다 채우지 못했다.' },
      { text: '민재에게 쓴다', enabledIf: { any: [{ flags: ['leftFriend'] }, { flags: ['withMinjae'] }] }, disabledText: '민재와 함께 있거나, 민재를 떠나보냈다면…',
        effects: { mind: 8 }, result: '"발표 날 노트북, 아직 못 갚았다." 그 한 줄만 썼다.',
        pick: () => (state.flags.includes('leftFriend') ? { setsFlag: 'letterMinjae' } : { rel: { minjae: 1 } }) },
      { text: '쓰지 않는다', hint: '쓰면 정말 마지막 같아서', effects: { mind: -3 }, result: '종이를 접어 주머니에 넣었다. 아직은 아니라고 생각했다.' },
    ],
  },
  {
    id: 'shelter-basketball', period: 'shelter', image: 'day14-gym-night', log: '한밤의 공 소리를 들었고',
    text: ['한밤중, 텅 빈 체육관에서 공 튀기는 소리.', '아이들이 몰래 농구를 하고 있다. 소리가 천장에 울린다.'],
    variants: [{ when: { flags: ['destStay'] }, image: 'robbed', photoDim: true, text: ['한밤중, 15층 복도에서 공 튀기는 소리.', '이웃집 아이들이 몰래 공을 튀기고 있다. 소리가 계단에 울린다.'] }],
    choices: [
      { text: '조용히 시킨다', hint: '안전하지만 아이들 얼굴이 굳는다', effects: { mind: -3 }, result: '아이들은 공을 품에 안고 이불로 돌아갔다.' },
      { text: '같이 한 판 한다', hint: '소리가 밖으로 새지 않기를. 새면 밤에 습격이 온다',
        roll: SIT_ROLL('luck', 50,
          { effects: { mind: 12, coop: 5 }, result: '세 골을 넣었다. 아이들이 환호성을 삼키느라 얼굴이 빨개졌다.' },
          { effects: { mind: 6 }, raid: true, result: '마지막 슛이 크게 울렸다. 바깥에서 무언가 대답하듯 문을 두드렸다.' }) },
      { text: '민재가 나선다', enabledIf: { flags: ['withMinjae'] }, disabledText: '민재와 함께라면…',
        effects: { mind: 12 }, rel: { minjae: 1 }, result: '"나 고등학교 때 농구부였다." 첫 슛은 림에 맞지도 않았다. 아이들이 바닥을 구르며 웃었다.' },
    ],
  },
  {
    id: 'shelter-stranger', period: 'shelter', image: 'day15-stranger', log: '문밖의 낯선 사람을 봤고',
    text: ['밤, 문 밖에서 누군가 유리문을 두드린다. 팔에 상처가 있다.', '넘어져 생긴 건지, 물린 건지 이 거리에서는 알 수 없다.'],
    choices: [
      { text: '들이지 않는다', hint: '안전하지만 그 얼굴을 오래 기억한다', effects: { mind: -8 }, setsFlag: 'strangerRefused',
        result: '그는 한참 유리문 앞에 앉아 있다가, 동이 틀 무렵 사라졌다.' },
      { text: '들인다', hint: '상처를 보는 눈이 필요하다. 틀리면 밤에 습격이 온다',
        roll: SIT_ROLL('judgment', 50,
          { effects: { mind: 8 }, setsFlag: 'strangerDoctor', result: '넘어져 생긴 상처였다. 그는 의사였다. 그날부터 상처를 봐 주었다.' },
          { raid: true, result: '자정이 지나자 그의 숨소리가 달라졌다.' }) },
      { text: '문 너머로 상처부터 확인한다', enabledIf: { items: ['firstAid'] }, disabledText: '구급상자가 있다면…',
        pick: () => (rand() < 0.5
          ? { effects: { mind: 8 }, setsFlag: 'strangerDoctor', result: '구급상자의 소독약으로 상처를 닦아 보았다. 넘어져 생긴 상처였다. 그는 의사였다. 그날부터 상처를 봐 주었다.' }
          : { effects: { mind: -10 }, result: '상처를 보고 고개를 저었다. 그는 알았다는 듯 웃고, 스스로 어둠 속으로 걸어갔다.' }) },
    ],
  },
];

// 습격형 밤 사건 (그날 밤): 시기별 습격 카드
const SIT_RAID = { home: 'raidDoor', road: 'raidWindow', shelter: 'raidShutter' };
// 상황이 나올 확률 (할 일 있는 날마다). 아파트 시기는 할 일 있는 날이 하루뿐이라 조금 높게
const SIT_CHANCE = { home: 0.8, road: 0.8, shelter: 0.8 };

// "나중에" 에필로그 (그 후…): 한 판에 한 줄까지 (js/days.js 의 epilogue 연결)
const SIT_EPILOGUE = [
  { flag: 'rooftopFriend', text: '건너편 옥상의 화가는 살아남았다. 구조된 뒤 처음 보낸 편지에 닭다리 그림이 있었다.' },
  { flag: 'walkedFamily', text: '유모차의 가족은 대전 대피소에 도착했다. 아기 이름은 "하나"였다.' },
  { flag: 'fixedLetters', text: '지수와 엄마는 다시 만났다. 담벼락의 화살표를 따라갔다고 했다.' },
  { flag: 'paidIcecream', text: '그 가게 주인은 쪽지를 아직 계산대에 붙여 두고 있다.' },
  { flag: 'strangerDoctor', text: '그 의사는 체육관에 작은 진료소를 열었다.' },
  { flag: 'letterMinjae', when: () => partyStatus('minjae') !== 'dead', text: '민재는 그 편지를 받았다. 답장은 한 줄이었다. "퉁 치자."' },
];
