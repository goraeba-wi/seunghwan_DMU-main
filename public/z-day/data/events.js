// Z-DAY · 사인 · ④ 문 열기 도박 · 랜덤 이벤트 · 생존 유형 · 뱃지
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// resultText 가 있는 선택지는 문구를 읽을 만큼 보여 준 뒤 넘어감 (화면을 탭하면 바로)
//  보여 주는 시간 = BASE + 글자 수 × CHAR (최소 RESULT_TEXT_MS · 최대 RESULT_TEXT_MAX_MS)
const RESULT_TEXT_MS = 1500;
const RESULT_TEXT_BASE_MS = 1000;
const RESULT_TEXT_CHAR_MS = 45;
const RESULT_TEXT_MAX_MS = 5500;
// 사망했을 때 마지막 문구를 보여 주는 시간
const DEATH_TEXT_MS = 2600;

// 사인 (death.cause 에 쓰는 ID)
const DEATH_CAUSES = {
  neighbor: {
    name: '이웃사랑',
    finalText: '아주머니가 문을 열어 준 순간, 그 뒤에 아저씨가 서 있었다.',
    hint: '몸이 조금만 더 튼튼했다면…',
  },
  curiosity: {
    name: '호기심',
    finalText: '문을 닫으려 했지만, 힘이 모자랐다.',
    hint: '어떤 문은 열지 않는 게 낫다. 아니면, 열 만큼 강하거나.',
  },
  darkness: {
    name: '어둠',
    finalText: '어둠 속에서 무언가 발목을 붙잡았다. 끝까지, 아무것도 보이지 않았다.',
    hint: '무언가 빛을 낼 만한 게 있었다면…',
  },
  chase: {
    name: '추격',
    finalText: '버려진 차들 사이로 달렸다. 뒤따르는 발소리가 점점 가까워졌다.',
    hint: '밝은 길이 꼭 안전한 길은 아니다.',
  },
  starvation: {
    name: '굶주림',
    finalText: '일어나려 했지만, 더는 힘이 남아 있지 않았다.',
    hint: '15초 동안 챙긴 것들이 생각난다.',
  },
  exhaustion: {
    name: '탈진',
    finalText: '벽에 기대 잠깐 눈을 감았다. 다시 뜨지 못했다.',
    hint: '건강이 바닥나기 전에 쉬어야 했다.',
  },
  loyalty: {
    name: '과한 의리',
    finalText: '민재는 무사히 체육관에 들어갔다. 나는 돌아오지 못했다.',
    hint: '영웅이 되기엔 다리가 너무 무거웠다.',
  },
  unfit: {
    name: '운동 부족',
    finalText: '체육관 문까지 50m. 다리가 더는 움직이지 않았다.',
    hint: '그날 밤 15층 계단이 생각난다.',
  },
};

// 도박 선택지 (상황 ④ "문을 열어본다")
//  결과(outcomes)는 선택지처럼 effects addItem addStatus death 를 가질 수 있음
const GAMBLE = {
  waitText: '문고리를 천천히 돌립니다…',
  waitMs: 1500,
  odds: { jackpot: 30, zombie: 50, nothing: 20 },
  // 조건이 맞을 때마다 대박 확률을 add 만큼 올리고, 그만큼 zombie 에서 뺌
  jackpotBonus: [
    { when: { atLeast: { luck: 60 } }, add: 10 },
    { when: { items: ['cat'] }, add: 10 },
  ],
  outcomes: {
    jackpot: {
      icon: '📦', tone: 'good',
      text: '아무도 없다. 문 앞에 관리실 마크가 찍힌 보급 상자가 놓여 있다.',
      effects: { prep: 20, luck: 10 },
      addItem: 'firstAid',
      badge: 'door',
    },
    zombie: {
      icon: '✋', tone: 'bad',
      text: '1402호 아저씨였다. 아니, 아저씨였던 무언가였다. 문틈에 낀 손가락을 문짝으로 밀어내고서야 잠금장치가 걸렸다.',
      effects: { judgment: -15, stamina: -10, health: -15, mind: -10 },
      addStatus: 'scratched',
      death: { cause: 'curiosity', when: { below: { stamina: 40 } } },
    },
    nothing: {
      icon: '🌬️', tone: 'none',
      text: '복도는 비어 있다. 끝에 있는 비상구 문만 삐걱거린다.',
      effects: { calm: -5 },
    },
  },
};

// 랜덤 이벤트 (상황 ② 뒤 = 집, 상황 ⑥ 뒤 = 거처. 길 문장도 둠)
//  text: { home, road, shelter } 장소에 맞는 문장 (서술체 과거형) · id: 한 판에 한 번만 나오게 기록하는 이름
//  addItem         → 아이템 획득 (가방이 가득 차면 못 받음)
//  negatedBy       → 이 아이템이 있으면 효과 없음, text 를 대신 보여줌
const EVENTS = {
  afterSituations: [6], // 이 번호의 상황 뒤에 이벤트 삽입 (짧고 선명하게: 하나만)
  goodChance: 0.6,
  good: {
    title: '🍀 행운의 이벤트!',
    items: [
      {
        id: 'foodGift', icon: '🥫', effects: { prep: 10 }, addItem: 'can',
        text: {
          home: '베란다 밖으로 줄에 매단 봉지가 내려왔다. 위층 이웃이 보낸 통조림이었다.',
          road: '버려진 편의점 계산대 밑에서 통조림 하나를 찾았다.',
          shelter: '창고 선반 뒤에서 아무도 몰랐던 통조림 상자를 찾았다.',
        },
      },
      {
        id: 'ration', icon: '📦', effects: { luck: 10 }, addItem: 'can',
        text: {
          home: '옆집 칸막이 너머로 생수병 하나가 굴러왔다. 벽 너머에서 작게 "드세요" 소리가 났다.',
          road: '길가에 떨어진 비상식량 상자를 주웠다.',
          shelter: '누군가 문 앞에 비상식량 상자를 두고 갔다.',
        },
      },
      {
        id: 'legs', icon: '🦵', effects: { stamina: 5, luck: 5 },
        text: {
          home: '계단을 오르내리며 몸을 풀었다. 15층을 세 번 오르고 나니 숨이 덜 찼다.',
          road: '멀쩡한 자전거를 발견했다. 한동안 발이 편했다.',
          shelter: '창고 구석의 자전거를 고쳐 두었다. 바퀴가 돌아가는 소리에 다들 웃었다.',
        },
      },
      {
        id: 'kindness', icon: '🙋', effects: { coop: 10 },
        text: {
          home: '복도 건너편 집에서 문틈으로 손전등 신호를 보냈다. 서로 살아 있다는 걸 확인했다.',
          road: '지나가던 생존자가 안전한 골목을 알려 주었다.',
          shelter: '무리의 누군가가 내 몫까지 물을 떠다 주었다.',
        },
      },
    ],
  },
  bad: {
    title: '⚠️ 예상치 못한 상황',
    items: [
      {
        id: 'battery', icon: '🔋', effects: { judgment: -5 },
        text: { home: '휴대폰 배터리가 5%밖에 남지 않았다.', road: '휴대폰 배터리가 5%밖에 남지 않았다.', shelter: '휴대폰 배터리가 5%밖에 남지 않았다.' },
        negatedBy: { item: 'powerbank', text: '보조배터리로 충전했다' },
      },
      {
        id: 'ankle', icon: '🦶', effects: { stamina: -10, health: -15 },
        text: { home: '불 꺼진 계단에서 발목을 삐끗했다.', road: '깨진 보도블록에 발목을 삐끗했다.', shelter: '창고 계단을 내려가다 발목을 삐끗했다.' },
      },
      {
        id: 'glass', icon: '💥', effects: { calm: -5, mind: -5 },
        text: { home: '한밤중에 아래층에서 유리 깨지는 소리가 났다. 다시 잠들지 못했다.', road: '근처에서 유리 깨지는 소리가 났다. 담벼락에 붙어 숨을 죽였다.', shelter: '바깥에서 유리 깨지는 소리가 나자 다들 숨을 죽였다.' },
      },
      {
        id: 'strap', icon: '🎒', effects: { prep: -10 },
        text: { home: '가방 끈이 끊어졌다. 테이프로 감았지만 언제 또 끊어질지 모른다.', road: '걷다가 가방 끈이 끊어졌다. 한쪽 어깨로만 메고 걸었다.', shelter: '가방 끈이 끊어졌다. 테이프로 감았지만 언제 또 끊어질지 모른다.' },
      },
    ],
  },
};

// 예전 버전의 생존 기간 구간 (지금은 실제 생존 일수를 씀. 예전 공유 링크를 읽을 때만 사용)
const DURATION_BANDS = [
  { min: 0,  max: 49,  days: [21, 40] },
  { min: 50, max: 79,  days: [41, 100] },
  { min: 80, max: 89,  days: [101, 150] },
  { min: 90, max: 100, fixed: { code: 'rescue', label: '구조 엔딩 🚁' } },
];

// 캐릭터 유형
const TYPES = {
  panic:      { emoji: '😱', name: '첫날 탈락자',   desc: '좀비보다 먼저 패닉에 빠질 가능성이 높습니다.' },
  legend:     { emoji: '👑', name: '최후의 생존자', desc: '좀비 영화 주인공은 바로 당신입니다.' },
  strategist: { emoji: '🧠', name: '전략가',        desc: '싸우기보다 분석하고 안전한 길을 찾는 타입입니다.' },
  survivor:   { emoji: '💪', name: '생존 전문가',   desc: '생각보다 몸이 먼저 움직이는 타입입니다.' },
  steel:      { emoji: '🧊', name: '강철 멘탈',     desc: '좀비가 코앞이어도 심박수가 안 오르는 타입입니다.' },
  prepper:    { emoji: '🎒', name: '프레퍼',        desc: '가방에 뭐가 이렇게 많이 들었냐는 소리를 듣는 타입입니다.' },
  leader:     { emoji: '🤝', name: '리더',          desc: '혼자보다 사람들과 함께할 때 강한 타입입니다.' },
  lucky:      { emoji: '🍀', name: '운빨 생존자',   desc: '왜 살아남았는지 본인도 모르는 타입입니다.' },
};

// 유형 결정 규칙
const TYPE_RULES = {
  panicBelow: 20,  // 생존 점수 이 값 미만 → panic
  legendFrom: 90,  // 생존 점수 이 값 이상 → legend
  byTopStat: {     // 그 외 → 가장 높은 스탯
    judgment: 'strategist', stamina: 'survivor', calm: 'steel',
    prep: 'prepper', coop: 'leader', luck: 'lucky',
  },
};

// 가장 낮은 스탯에 따른 약점 문구
const WEAKNESSES = {
  judgment: "좀비 영화에서 '거기 가면 안 되는데' 소리를 듣는 역할입니다.",
  stamina:  '계단 3층에서 이미 따라잡혔습니다.',
  calm:     '좀비보다 당신 비명 소리가 더 무섭습니다.',
  prep:     '탈출할 때 챙긴 게 충전기뿐입니다. 폰은 두고 왔습니다.',
  coop:     '대피소에 가도 구석에 혼자 있을 타입입니다.',
  luck:     '편의점에 가면 항상 방금 털린 직후입니다.',
};

// 뱃지
const BADGES = {
  door: '🚪 문 열어본 용자',
};
