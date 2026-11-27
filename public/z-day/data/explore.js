// Z-DAY · 동료 파티 · 하루 탐색 장소 · 밤 사건
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 동료 ----------
 *  상태: with(함께) · away(오늘만 안 보임) · gone(떠남) · dead(죽음) · null(아직 못 만남)
 *  민재: ⑥ 에서 합류 (몰래 거리를 두면 떠남) · 하린이: ③ 뒤 [같이 데리고 있는다] (⑤ 에서 보내면 떠남)
 *  고양이: 짐 싸기에서 챙기면 · 콩이: 길 시기 밤 사건 "목줄을 단 개" 에서 데려가면
 *  죽음: 예고 문장을 먼저 보여 준 뒤, 큰 실패(⑧ 시간 초과 · ☠☠☠ 장소 미니게임 실패)에서만. 하린이는 죽지 않음
 */
const PARTY = {
  minjae: { emoji: '🧑‍💼', name: '민재', perk: '판단 판정 +10% · 가방 +1칸', cost: '하루 식량 -1 · 기침' },
  harin:  { emoji: '👧', name: '하린이', perk: '좁은 틈으로 들어가 작은 것을 찾아온다 · 하루 🧠 감소 -2', cost: '하루 식량 -1 · ☠☠☠ 장소엔 못 데려감' },
  cat:    { emoji: '🐱', name: '고양이', perk: '하루 한 번 기습을 먼저 알아챔 (피해 절반)', cost: '가끔 하루씩 사라졌다 돌아옴' },
  kongi:  { emoji: '🐕', name: '콩이', perk: '탐색에서 얻는 식량 +30%', cost: '하루 식량 -1 · 가끔 짖어서 숨죽이기가 어려워짐' },
};
const PARTY_ORDER = ['minjae', 'harin', 'cat', 'kongi'];
const PARTY_STATUS = { with: '함께', away: '오늘은 안 보임', gone: '떠남', dead: '잃음' };
const PARTY_COST = { minjae: 1, harin: 1, kongi: 1 }; // 하루 식량 추가 감소
const PARTY_COST_CAP = 2; // 동료가 여럿이어도 하루 추가 식량 비용은 이 값을 넘지 않음 (무리 합류 시 0)
const PARTY_FX = {
  harinMind: 2,       // 하린이가 있으면 하루 🧠 감소가 이만큼 줄어듦
  catAway: 0.1,       // 고양이가 하루 사라질 확률
  kongiFood: 1.3,     // 탐색 식량 보상 배수
  kongiBark: 0.3,     // 숨죽이기 미니게임에서 콩이가 끙끙거릴 확률 (1.2배 길게)
  minjaeJudge: 0.1,   // 판단 판정 성공 확률 +
  deathChance: 0.5,   // ☠☠☠ 장소 미니게임 실패 때 함께 간 동물 동료를 잃을 확률
};
const PARTY_LINES = {
  catWarn: '🐱 고양이가 먼저 털을 곤두세웠다. 덕분에 한발 먼저 피했다.',
  catAway: '🐱 고양이가 오늘은 보이지 않는다.',
  catBack: '🐱 사라졌던 고양이가 어느새 가방 옆에 웅크리고 있었다.',
  harinStays: '👧 하린이는 두고 가기로 했다. "금방 올게. 문 잠그고 있어."',
  harinWaiting: '👧 돌아와 보니 하린이가 문 앞에 쪼그려 앉아 기다리고 있었다. 나를 보자마자 달려와 허리를 끌어안았다.',
  danger: '☠☠☠ 함께 온 {who}{가} 위험하다. 여기서 실패하면 잃을 수도 있다.',
  kongiDead: '콩이가 좀비들 앞으로 뛰어들어 짖었다. 그 틈에 빠져나왔다. 콩이는 돌아오지 않았다.',
  catDead: '가방에서 튀어 나간 고양이가 좀비들 쪽으로 사라졌다. 이름을 불러도 대답이 없었다.',
  kongiBark: '🐕 콩이가 낮게 끙끙거린다! 꾹 누르고 버텨라',
};

/* ---------- 하린이: ③ 뒤 · ⑤ 앞 ---------- */
const HARIN_STAY = {
  day: 2, time: '오후 5시', image: 'door', imageFocus: '50% 45%', place: 'home', mood: 'warm',
  text: [
    '해가 질 무렵, 하린이가 현관 앞에서 머뭇거린다.',
    '"1301호 아줌마가 같이 있재요… 근데 여기 있으면 안 돼요?"',
  ],
  choices: [
    {
      text: '같이 데리고 있는다', setsFlag: ['harinParty', 'neighborBond'], recall: '하린이를 우리 집에 데리고 있기로 했다.', recallW: 6,
      resultText: '하린이가 고개를 크게 끄덕였다. 그날 밤, 하린이는 내 침대에서 금방 잠들었다.',
    },
    {
      text: '1301호에 맡긴다',
      resultText: '1301호 아주머니가 하린이의 손을 잡았다. "자주 들여다볼게요." 하린이는 몇 번이나 돌아봤다.',
    },
  ],
};
const HARIN_GO = {
  day: 5, time: '아침', image: 'door', imageFocus: '50% 45%', place: 'home', mood: 'unease',
  text: [
    '1301호 가족이 오늘 체육관 대피소로 떠난다고 했다. 하린이도 데려가 주겠다고 한다.',
    '하린이가 내 소매를 잡고 나를 올려다본다.',
  ],
  choices: [
    {
      text: '1301호 가족과 체육관으로 보낸다', setsFlag: 'harinSent', recall: '하린이를 1301호 가족과 함께 체육관으로 보냈다.', recallW: 6,
      resultText: '"체육관에서 기다릴게요." 하린이가 1301호 아주머니의 손을 잡고 계단참에서 몇 번이나 돌아봤다.',
    },
    {
      text: '내 곁에 둔다', recall: '하린이를 보내지 않고 곁에 두기로 했다.', recallW: 6,
      resultText: '"꼭 붙어 있어." 하린이가 내 소매를 두 손으로 꽉 쥐었다.',
    },
  ],
};

/* ---------- 하루 탐색 장소 (한 게임에 한 번씩) ----------
 *  period: home(아파트) · road(길) · shelter(거처) · risk: ☠ 1~3 · loot: 보이는 얻을 것 아이콘 (양은 숨김)
 *  choices 는 하루 카드와 같은 모양 (effects · addItem · roll { stat, target, success, fail { game } })
 *  harinGap: 하린이가 있을 때 숨겨진 선택지 (작은 보상 확정, ☠☠☠ 에는 못 데려감)
 *  판정 목표는 날이 갈수록 올라감 (EXPLORE.perDay), 미니게임은 EXPLORE.hardFrom 일부터 한 단계 어렵게
 */
const EXPLORE = {
  perDay: 0.8, startDay: 5, hardFrom: 13,
  foodScale: 2.40, // 탐색에서 얻는 식량 배수 (밸런스)
  rest: { health: 10, mind: 8, text: '하루를 꼬박 쉬었다. 숨죽인 채 눈을 붙이자 몸이 조금 풀렸다.' },
  nightChance: 0.45,
  dogChance: 0.75, // 길 시기에 아직 개를 못 만났으면
  raidChance: 0.35, // 밤 습격형 사건 (raid) 이 남아 있으면 먼저 뽑을 확률
  empty: '갈 만한 곳은 다 가 봤다.',
};
const ZOMBIE_RUN = (goal, intro, ok, bad, dmg = -12) => ({
  type: 'run', stat: 'stamina', goalLabel: goal, intro, fallback: { stat: '체력', min: 50 },
  success: { result: ok }, fail: { effects: { health: dmg }, result: bad },
});
const LOCATIONS = [
  // ---------- 아파트 시기 ----------
  {
    id: 'apt1301', period: 'home', name: '1201호 빈집', emoji: '🚪', risk: 1, loot: ['🥫', '💊'], image: 'robbed', imageFocus: '50% 55%', // 문 사진은 우리 집(1502호)이라 급히 떠난 집 사진으로
    text: ['12층 1201호 문이 반쯤 열려 있다. 급히 떠난 흔적.', '식탁 위에 먹다 만 밥공기가 그대로 있다.'],
    choices: [
      { text: '찬장을 뒤진다', effects: { supply: 7 }, result: '찬장 맨 위 칸에서 통조림 몇 개를 찾았다. 냉장고에 붙은 가족사진 속 아이는 하린이 또래였다.' },
      {
        text: '안방 서랍을 연다',
        roll: {
          stat: 'luck', target: 50,
          success: { addItem: 'firstAid', result: '서랍 깊숙이 구급상자가 있었다. 약 봉투마다 손글씨로 이름이 적혀 있었다.' },
          fail: { effects: { mind: -5 }, result: '서랍은 비어 있었다. 침대 밑에서 아이 운동화 한 짝이 굴러 나왔다. 오래 보지 않았다.' },
        },
      },
    ],
    harinGap: { effects: { supply: 6 }, result: '하린이가 신발장 틈으로 손을 넣더니 과자 봉지를 꺼냈다. "여기 언니가 숨겨 둔 거예요."' },
  },
  {
    id: 'parking', period: 'home', name: '지하 주차장', emoji: '🅿️', risk: 2, loot: ['🥫', '🔦'], image: 'corridor',
    text: ['지하 주차장은 비상등만 깜빡인다.', '안쪽, 문이 열린 SUV 옆에서 경비복을 입은 좀비 하나가 발을 끌며 돌아선다. 목이 한쪽으로 꺾여 있다.'],
    choices: [
      {
        text: '차 트렁크들을 뒤진다',
        roll: {
          stat: 'calm', target: 50,
          success: { effects: { supply: 20 }, result: '트렁크 세 개째에서 생수 묶음을 찾았다. 비상등이 꺼질 때마다 숨을 멈췄다.' },
          fail: {
            effects: { health: -12, mind: -5 }, result: '트렁크 문이 쾅 닫혔다. 경비복 좀비가 고개를 꺾으며 다가왔다. 생수병을 던지고 계단으로 뛰었다.',
            game: ZOMBIE_RUN('🏃 계단까지', '좀비가 다가온다! 좌우 버튼을 번갈아 눌러 달려라',
              '방화문을 등으로 밀어 닫았다. 문 너머에서 손톱 긁는 소리가 오래 이어졌다.', '계단 모서리에 정강이를 찧었다. 방화문을 겨우 닫고 주저앉았다.'),
          },
        },
      },
      {
        text: '경비실 서랍만 보고 나온다',
        roll: {
          stat: 'luck', target: 45,
          success: { addItem: 'flashlight', result: '경비실 서랍에 손전등이 있었다. 건전지도 새 거였다.' },
          fail: { effects: { mind: -3 }, result: '서랍엔 주인 잃은 열쇠 꾸러미뿐이었다.' },
        },
      },
    ],
    harinGap: { effects: { supply: 6 }, result: '하린이가 차 밑으로 기어 들어가 굴러간 생수 두 병을 꺼내 왔다.' },
  },
  {
    id: 'office', period: 'home', name: '관리실', emoji: '📢', risk: 1, loot: ['🔋', '🧠'], image: 'gate', imageFocus: '50% 45%',
    text: ['1층 관리실 유리창이 깨져 있다.', '방송 마이크 옆에 "주민 여러분, 정문 앞에서…" 원고가 그대로 놓여 있다.'],
    choices: [
      {
        text: '사물함을 뒤진다',
        roll: {
          stat: 'judgment', target: 50,
          success: { addItem: 'powerbank', result: '맨 끝 사물함에 보조배터리가 충전기에 꽂힌 채 있었다.' },
          fail: { effects: { mind: -5 }, result: '사물함마다 비어 있었다. 누군가 먼저 다녀갔다.' },
        },
      },
      { text: '방송 마이크를 켜 본다', effects: { mind: 5 }, result: '마이크에 대고 "15층, 살아 있습니다"라고 말했다. 몇 분 뒤 위층 어딘가에서 창문을 두드리는 소리가 났다.' },
    ],
    harinGap: { effects: { mind: 5 }, result: '하린이가 책상 밑에서 관리실 아저씨의 사탕 통을 찾았다. 둘이 하나씩 나눠 먹었다.' },
  },
  {
    id: 'tank', period: 'home', name: '옥상 물탱크', emoji: '💧', risk: 2, loot: ['🥫'], image: 'supply', imageFocus: '50% 45%',
    text: ['옥상 물탱크 뚜껑이 조금 열려 있다.', '난간 너머, 아래층 베란다에 걸린 좀비 하나가 하얗게 탁한 눈으로 이쪽을 올려다본다.'],
    choices: [
      { text: '물을 길어 끓인다', effects: { supply: 6, mind: -3 }, result: '양동이로 물을 길어 끓였다. 쇠 맛이 났다. 그래도 한 컵을 비우자 목이 덜 탔다.' },
      {
        text: '탱크 안 사다리로 내려가 본다',
        roll: {
          stat: 'stamina', target: 55,
          success: { effects: { supply: 24 }, result: '탱크 바닥 선반에 누군가 숨겨 둔 생수 상자가 있었다. 사다리를 다시 오르는 동안 팔이 후들거렸다.' },
          fail: { effects: { health: -15 }, result: '젖은 사다리에서 미끄러졌다. 무릎을 부여잡은 채 겨우 기어 올라왔다.' },
        },
      },
    ],
    harinGap: { effects: { supply: 6 }, result: '하린이가 배관 틈에 낀 페트병을 꺼냈다. 뚜껑이 그대로 봉해져 있었다.' },
  },
  // ---------- 길 시기 ----------
  {
    id: 'store', period: 'road', name: '털린 편의점', emoji: '🏪', risk: 2, loot: ['🥫'], image: 'store',
    text: [
      '셔터가 반쯤 열린 편의점.',
      '어둠 속 계산대 뒤에서 발 끄는 소리. 찢어진 조끼 차림의 점원 좀비가 진열대에 몸을 부딪친다.',
      { when: { flags: ['withKongi'] }, text: '콩이가 셔터를 향해 낮게 짖는다.' },
    ],
    choices: [
      {
        text: '안으로 들어간다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { supply: 20 }, result: '선반 아래에 컵라면 한 상자가 깔려 있었다. 계산대 위로 영수증이 길게 늘어져 있었다. 마지막 손님이 무엇을 샀는지는 읽지 않았다.' },
          fail: {
            effects: { health: -18 }, result: '어둠 속에서 점원 좀비가 일어섰다. 쓰러진 진열대가 정강이를 찍었다. 셔터 밑으로 기어 나온 뒤에야 다리가 욱신거렸다.',
            game: {
              type: 'hold', stat: 'calm', intro: '선반 뒤에 좀비가 있다. 숨을 죽여라! 꾹 누르고 버텨라', fallback: { stat: '침착', min: 50 },
              success: { result: '점원 좀비가 선반 끝까지 지나갈 때까지 숨을 참았다. 빈손으로 빠져나왔다.' },
              fail: { effects: { health: -12 }, result: '들켰다. 진열대를 넘어뜨리고 뒷문으로 도망쳤다.' },
            },
          },
        },
      },
      { text: '지나친다', effects: { mind: -3 }, result: '돌아보니 셔터 안이 깜깜했다. 안에 무엇이 있었는지는 모른다. 그 모른다는 것이 한동안 발목을 붙잡았다.' },
    ],
    harinGap: { effects: { supply: 8 }, result: '하린이가 셔터 밑으로 기어 들어가 컵라면 두 개를 안고 나왔다. "저 아저씨, 이쪽으로 못 와요."' },
  },
  {
    id: 'clinic', period: 'road', name: '동네 의원', emoji: '⚕️', risk: 2, loot: ['💊'], image: 'corridor',
    text: ['셔터가 내려진 동네 의원. 자물쇠는 녹슬었다.', '대기실 유리 너머, 환자복을 입은 좀비 둘이 의자 사이를 맴돈다.'],
    choices: [
      {
        text: '셔터를 비틀어 연다',
        roll: {
          stat: 'stamina', target: 55,
          success: { addItem: 'firstAid', result: '녹슨 셔터가 비명 같은 소리를 내며 들렸다. 텅 빈 처치실 구석에 구급상자 하나가 남아 있었다. 누가 일부러 두고 간 것처럼 반듯했다.' },
          fail: { effects: { health: -8 }, result: '셔터는 꿈쩍도 하지 않았다. 녹슨 날에 손바닥이 찢어졌다. 붕대 대신 양말을 감고 걸었다.' },
        },
      },
      { text: '포기한다', result: '유리문에 \'잠시 외출 중\'이라는 쪽지가 붙어 있었다. 의사는 돌아오지 않을 것이다.' },
    ],
    harinGap: { addItem: 'firstAid', result: '하린이가 환기창으로 들어가 반창고 상자와 연고를 들고 나왔다. "엄마가 이거 쓰는 거 봤어요."' },
  },
  {
    id: 'school', period: 'road', name: '초등학교 급식실', emoji: '🍱', risk: 3, loot: ['🥫', '🥫'], image: 'gym',
    text: [
      '운동장 그네가 혼자 흔들린다. 급식실 창문 너머로 대용량 냉동고가 보인다.',
      '복도에는 하얀 위생모와 앞치마 차림의 좀비들이 서로 어깨를 부딪치며 발을 끈다. 열 명은 넘는다.',
    ],
    choices: [
      {
        text: '급식실 창고까지 들어간다',
        roll: {
          stat: 'stamina', target: 58,
          success: { effects: { supply: 32 }, result: '창고 선반에 통조림과 즉석밥 상자가 그대로 있었다. 가방이 터질 때까지 채웠다.' },
          fail: {
            effects: { health: -15, mind: -5 }, result: '창고 문이 삐걱 열리자 복도의 좀비들이 일제히 고개를 돌렸다.',
            game: ZOMBIE_RUN('🏃 운동장까지', '좀비들이 쏟아진다! 좌우 버튼을 번갈아 눌러 달려라',
              '운동장 담을 넘었다. 등 뒤에서 철망이 덜컹거렸다.', '담을 넘다 떨어져 어깨를 세게 부딪쳤다.', -15),
          },
        },
      },
      {
        text: '운동장만 둘러본다',
        roll: {
          stat: 'luck', target: 50,
          success: { effects: { mind: 8 }, result: '그네 위에 고양이 한 마리가 웅크리고 있었다. 고양이는 나를 한참 보다가 하품을 했다. 학교를 나서며 며칠 만에 웃었다.' },
          fail: { effects: { mind: -10 }, result: '가까이 가자 그네가 멈췄다. 바람도 없었다. 모래 위의 작은 발자국이 그네 앞에서 끊겨 있었다.' },
        },
      },
    ],
  },
  {
    id: 'gas', period: 'road', name: '주유소', emoji: '⛽', risk: 2, loot: ['🔦', '🔋'], image: 'escape',
    text: ['주유소 매장 문이 열려 있다. 계산대 뒤 선반에 손전등과 건전지가 걸려 있다.', '세워진 차의 경보가 갑자기 울린다. 주유기 사이에서 형광 조끼를 입은 주유원 좀비들이 일제히 고개를 든다.'],
    choices: [
      {
        text: '매장으로 뛰어든다',
        roll: {
          stat: 'calm', target: 50,
          success: { addItem: 'flashlight', result: '선반의 손전등을 낚아채 뒷문으로 빠져나왔다. 경보 소리를 향해 좀비들이 모여드는 동안 골목 끝까지 갔다.' },
          fail: {
            effects: { health: -15, mind: -5 }, result: '계산대에 걸려 넘어졌다. 회색 손 하나가 발목을 더듬었다.',
            game: ZOMBIE_RUN('🏃 골목까지', '들켰다! 좌우 버튼을 번갈아 눌러 달려라',
              '경보 소리를 향해 좀비들이 모여들었다. 하나같이 고개가 꺾여 있었다. 그 틈에 골목으로 빠져나왔다.', '발이 걸려 넘어졌다. 다친 다리를 끌고 담장 밑까지 기어가 숨었다.', -15),
          },
        },
      },
      { text: '반대쪽으로 뛴다', effects: { health: -8 }, result: '경보를 등지고 숨이 넘어가도록 뛰었다. 연석에 걸려 무릎이 까졌다. 경보가 멎은 뒤에도 귀가 웅웅 울렸다.' },
    ],
    harinGap: { addItem: 'powerbank', result: '하린이가 세차장 부스 틈으로 들어가 보조배터리를 들고 나왔다. 화면에 불이 들어왔다.' },
  },
  {
    id: 'laundry', period: 'road', name: '세탁소', emoji: '👔', risk: 1, loot: ['❤️', '🧠'], image: 'store', // 셔터 내린 가게 (문 사진은 우리 집 현관)
    text: ['셔터를 내린 세탁소. 옷걸이마다 비닐 커버를 씌운 옷들이 흔들린다.', '주인을 기다리는 옷들 사이는 이상할 만큼 조용하다.'],
    choices: [
      {
        text: '하룻밤 묵는다', effects: { health: 10 },
        roll: {
          stat: 'luck', target: 45,
          success: { result: '두꺼운 겨울옷을 깔고 아침까지 잤다. 눈을 뜨니 비닐 커버들이 흔들림 없이 가만히 매달려 있었다.' },
          fail: { effects: { mind: -10 }, result: '밤새 셔터를 긁는 소리가 났다. 옷더미 사이에 웅크려 귀를 막았다. 아침에 보니 셔터에 하얀 줄이 수십 개 나 있었다.' },
        },
      },
      { text: '두꺼운 옷만 챙긴다', effects: { health: 3, mind: 2 }, result: '패딩 하나를 골라 입었다. 주머니에서 세탁 영수증이 나왔다. 찾으러 올 사람은 없을 것이다.' },
    ],
    harinGap: { effects: { mind: 6 }, result: '하린이가 카운터 밑에서 주인이 키우던 금붕어 어항을 찾아냈다. 물을 갈아 주고 한참 들여다봤다.' },
  },
  // ---------- 거처 시기 ----------
  {
    id: 'mart', period: 'shelter', name: '대형마트', emoji: '🛒', risk: 3, loot: ['🥫', '🥫', '💊'], image: 'store',
    text: [
      { when: { flags: ['joinedGroup'] }, text: '강 사장 말로는 두 블록 건너 대형마트가 아직 안 털렸다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '두 블록 건너 대형마트가 아직 안 털렸다는 소문이 돌았다.' }, '주차장에는 마트 유니폼과 출근복 차림의 좀비들이 카트 사이를 맴돈다. 스무 명은 넘어 보인다.'],
    choices: [
      {
        text: '안까지 들어간다',
        roll: {
          stat: 'stamina', target: 55,
          success: { effects: { supply: 28 }, result: '카트 두 대를 가득 채워 돌아왔다. 바퀴 소리가 거리에 너무 크게 울려 내내 뒤를 돌아봤다. 문이 닫히고 나서야 웃었다.' },
          fail: {
            effects: { health: -23 }, result: '마트 주차장에서 좀비들이 쏟아져 나왔다. 카트를 버리고 거처까지 뛰다가 넘어져 정강이가 아스팔트에 쓸렸다.',
            game: ZOMBIE_RUN('🚪 거처 문까지', '마트 주차장에서 좀비들이 쏟아진다! 좌우 버튼을 번갈아 눌러 달려라',
              '찢어진 출근복 차림의 좀비들이 발을 끌며 따라왔다. 카트를 버리고 거처까지 뛰었다. 숨이 끊어질 것 같을 때 문이 열렸다.',
              '카트를 버리고 거처까지 뛰다가 넘어져 손바닥이 다 까졌다. 누군가 팔을 붙잡아 끌지 않았다면 일어나지 못했을 것이다.', -23),
          },
        },
      },
      { text: '입구 매대만 털고 나온다', effects: { supply: 4, mind: -3 }, result: '입구 매대의 과자 몇 봉지만 쓸어 담았다. 안쪽 깊숙한 곳의 어둠은 끝내 들어가지 못했다.' },
    ],
  },
  {
    id: 'pharmacy', period: 'shelter', name: '약국 창고', emoji: '💊', risk: 2, loot: ['💊', '🧠'], image: 'corridor',
    text: ['약국 뒤편 창고 문에 쇠사슬이 감겨 있다.', '안에서 무언가 선반에 부딪히는 소리. 유리 너머로 흰 가운 차림의 좀비가 비틀거린다.'],
    choices: [
      {
        text: '쇠사슬을 끊고 들어간다',
        roll: {
          stat: 'judgment', target: 55,
          success: { addItem: 'firstAid', effects: { mind: 5 }, result: '가운 좀비가 진열대 반대쪽으로 간 틈에 들어갔다. 해열제와 붕대를 가방에 쓸어 담았다.' },
          fail: { effects: { health: -12 }, result: '쇠사슬이 끊어지는 소리에 가운 좀비가 돌아섰다. 문을 닫다 손가락이 끼었다.' },
        },
      },
      { text: '창문 너머로 보고 돌아선다', effects: { mind: -3 }, result: '선반 가득한 약 상자를 한참 바라보다 돌아섰다.' },
    ],
    harinGap: { addItem: 'firstAid', result: '하린이가 배송구 틈으로 들어가 구급 가방을 밀어 냈다. 숨이 찬 얼굴로 웃었다.' },
  },
  {
    id: 'church', period: 'shelter', name: '교회 지하', emoji: '⛪', risk: 1, loot: ['🧠', '🥫'], image: 'cough',
    text: ['교회 지하 예배실에 촛불 몇 개가 타다 남아 있다.', '맨 뒷줄에 정장 차림의 좀비 하나가 고개를 숙인 채 앉아 있다. 기도하는 것처럼. 구석에 녹슨 발전기가 있다.'],
    choices: [
      {
        text: '발전기를 고쳐 본다',
        roll: {
          stat: 'judgment', target: 55,
          success: { effects: { mind: 12, supply: 8 }, result: '시동 줄을 몇 번 당기자 발전기가 기침하듯 돌기 시작했다. 형광등 아래 찬장에서 통조림 몇 개가 보였다.' },
          fail: { effects: { health: -8 }, result: '전선을 잇는 순간 불꽃이 튀었다. 손등에 동전만 한 화상이 남았다.' },
        },
      },
      { text: '예배실에 앉아 쉬어 간다', effects: { mind: 6 }, result: '나무 의자에 앉아 눈을 감았다. 아무것도 빌지 않았다. 그래도 일어설 때는 조금 가벼웠다.' },
    ],
    harinGap: { effects: { supply: 6 }, result: '하린이가 강대상 밑 틈에서 성탄절 선물 상자를 꺼냈다. 안에 초코파이가 들어 있었다.' },
  },
  {
    id: 'cityhall', period: 'shelter', name: '동사무소', emoji: '🏛️', risk: 2, loot: ['📻', '🧠'], image: 'gate', imageFocus: '50% 45%',
    text: ['동사무소 민원실 벽에 대피소 목록이 붙어 있다.', '창구 뒤에서 명찰을 단 직원 좀비 하나가 서류 더미를 밟으며 맴돈다.'],
    choices: [
      {
        text: '숙직실까지 들어간다',
        roll: {
          stat: 'calm', target: 55,
          success: { addItem: 'radio', result: '숙직실 사물함에 휴대용 라디오가 있었다. 주파수 메모가 테이프로 붙어 있었다.' },
          fail: { effects: { health: -12, mind: -5 }, result: '서류 더미가 무너지는 소리에 직원 좀비가 돌아섰다. 의자를 던지고 뛰쳐나왔다.' },
        },
      },
      { text: '벽의 대피소 목록을 읽는다', effects: { mind: 4, judgment: 5 }, result: '목록 맨 아래에 ○○고등학교 체육관이 적혀 있었다. 누군가 볼펜으로 \'헬기 옴\'이라고 덧써 놓았다.' },
    ],
    harinGap: { effects: { mind: 5 }, result: '하린이가 창구 밑 틈으로 들어가 사탕 바구니를 꺼냈다. 민원실 직원 책상마다 하나씩 있던 거였다.' },
  },
];

LOCATIONS.push({
  id: 'boiler', period: 'shelter', name: '건물 지하 보일러실', emoji: '🔥', risk: 2, loot: ['🔧', '💊'], image: 'hide',
  text: ['건물 지하 보일러실. 배관 사이로 김이 새어 나온다.', '보일러 뒤편에서 작업복 차림의 좀비 하나가 철제 사다리를 긁고 있다. 목이 한쪽으로 꺾여 있다.'],
  choices: [
    {
      text: '공구 선반까지 들어간다',
      roll: {
        stat: 'calm', target: 55,
        success: { addItem: 'toolbox', result: '배관 소리에 발소리를 숨기며 공구 선반에 닿았다. 공구함과 절연 테이프를 챙겨 나왔다.' },
        fail: { effects: { health: -12 }, result: '공구 상자를 떨어뜨렸다. 작업복 좀비가 돌아섰다. 뜨거운 배관에 팔이 데었다.' },
      },
    },
    { text: '입구의 구급함만 떼어 온다', addItem: 'firstAid', effects: { mind: -3 }, result: '벽에 걸린 구급함을 통째로 뜯어 왔다. 안쪽 어둠은 끝내 들여다보지 않았다.' },
  ],
  harinGap: { effects: { mind: 5 }, result: '하린이가 배관 사이로 들어가 경비 아저씨의 손전등과 사탕 통을 꺼내 왔다.' },
});
LOCATIONS.push(
  // ---------- 위험한 생존자 (강 사장 무리와 다른 사람들) ----------
  {
    id: 'terminal', period: 'road', name: '고속버스 터미널', emoji: '🚌', risk: 2, loot: ['🥫', '🔧'], image: 'bus',
    text: ['멈춘 고속버스 사이, 대합실에 불이 켜져 있다.', '쇠파이프를 든 남자 셋이 남의 짐을 뒤지다 고개를 든다. "가방 내려놓고 가."'],
    choices: [
      { text: '🥫 식량을 나눠 준다', effects: { supply: -8, mind: -5 }, result: '통조림을 바닥에 내려놓았다. 남자들은 웃지도 않고 길을 비켜 줬다. 걷는 내내 등이 따가웠다.' },
      {
        text: '버스 밑으로 숨는다',
        roll: {
          stat: 'calm', target: 55,
          success: { effects: { supply: 12 }, result: '버스 밑에서 그들이 떠나기를 기다렸다. 그들이 흘리고 간 배낭에 통조림이 남아 있었다.' },
          fail: {
            effects: { health: -8 }, result: '운동화 끝이 보였다. 누군가 버스 밑을 들여다봤다.',
            game: { type: 'run', stat: 'stamina', goalLabel: '🏃 터미널 밖까지', intro: '들켰다! 좌우 버튼을 번갈아 눌러 달려라', fallback: { stat: '체력', min: 50 }, success: { result: '쇠파이프가 버스 옆구리를 때렸다. 뒤도 안 보고 뛰었다.' }, fail: { effects: { health: -8 }, result: '옷깃을 붙잡혔다. 가방을 던져 주고서야 빠져나왔다.' } },
          },
        },
      },
      {
        text: '협상한다',
        roll: {
          stat: 'coop', target: 55,
          success: { addItem: 'toolbox', result: '"공구함이랑 통조림 둘. 그거면 됐어." 남자는 정말로 거래를 지켰다. 이상하게 그게 더 무서웠다.' },
          fail: { effects: { health: -10, supply: -6 }, result: '"좋아, 거래하자." 가방을 여는 순간 뒤에서 누군가 밀쳤다. 통조림이 바닥에 굴렀다.' },
        },
      },
    ],
  },
  {
    id: 'rooftop', period: 'shelter', name: '건너편 옥상 텐트', emoji: '⛺', risk: 2, loot: ['🥫', '💊'], image: 'tent',
    text: ['건너편 옥상 텐트에서 라디오 소리가 난다.', '텐트 앞에 앉은 남자가 무릎 위의 무언가를 쓰다듬으며 웃는다. "손님이네. 뭐 가져왔어?"'],
    choices: [
      { text: '🥫 식량을 나눠 준다', effects: { supply: -8, health: 5 }, result: '통조림 두 개를 건넸다. 남자는 진통제 두 알을 던져 주고 다시 라디오를 켰다.' },
      {
        text: '물탱크 뒤에 숨어 텐트를 살핀다',
        roll: {
          stat: 'calm', target: 55,
          success: { effects: { supply: 14 }, result: '남자가 라디오를 들고 계단으로 내려간 사이, 텐트 뒤 상자에서 통조림을 챙겨 나왔다.' },
          fail: {
            effects: { health: -8 }, result: '라디오가 꺼졌다. "거기 누구야."',
            game: { type: 'hold', stat: 'calm', intro: '숨을 죽여라! 꾹 누르고 버텨라', fallback: { stat: '침착', min: 50 }, success: { result: '남자는 한참 두리번거리다 텐트로 돌아갔다. 빈손으로 내려왔다.' }, fail: { effects: { health: -8 }, result: '남자가 다가왔다. 난간을 넘어 옆 건물로 뛰었다.' } },
          },
        },
      },
      {
        text: '협상한다',
        roll: {
          stat: 'judgment', target: 55,
          success: { addItem: 'firstAid', result: '"배 시간 알아?" 남자에게 18일 배 이야기를 해 줬다. 남자는 구급상자를 내밀었다.' },
          fail: { effects: { health: -10, mind: -5 }, result: '남자는 끝까지 웃으며 듣다가, 갑자기 일어섰다. 계단까지 뒷걸음질 쳐서 겨우 내려왔다.' },
        },
      },
    ],
  },
);

/* ---------- 밤 사건 (탐색 뒤 가끔) · 이야기성이 강한 하루 카드 ---------- */
const NIGHT_EVENTS = {
  home: ['delivery', 'knock', 'barter', 'catCry', 'lastNews', 'radioVoice'],
  road: ['dog', 'shower'],
  shelter: ['photo', 'radioVoice', 'mimic', 'birthday', 'ration', 'vending'],
};

// ⑥ 에서 민재가 합류 · ⑦ 에서 몰래 거리를 두면 떠남
STORE_SCENE.choices.forEach((c) => { c.joins = 'minjae'; });
COUGH_SCENE.choices.filter((c) => [].concat(c.setsFlag || []).includes('leftFriend')).forEach((c) => { c.leaves = 'minjae'; });
// ⑧ 시간 초과: 콩이가 함께면 잃음 (본문에 예고 줄)
STEP3_SITUATIONS.find((q) => q.image === 'gym').timeLimit.partyLoss = 'kongi';

/* ---------- 탐색 사진 카드 (js/explore.js renderExplore) ---------- */
// 장소마다 카드에 쓰는 분위기 한 줄 · 같은 사진이 연달아 나오면 대신 쓸 사진(alt)
const LOCATION_CARD = {
  apt1301:  { mood: '급히 떠난 집. 찬장과 서랍은 아직 그대로일지도 모른다.', alt: 'packing' },
  parking:  { mood: '비상등만 깜빡이는 지하. 열린 차 트렁크마다 누군가의 피난 짐이 있다.', alt: 'hide' },
  office:   { mood: '깨진 유리창 너머 방송 장비와 비상 배터리가 남아 있다.', alt: 'chat' },
  tank:     { mood: '물탱크 아래 선반에 누군가 비상식량을 숨겨 뒀다는 소문.', alt: 'plank' },
  store:    { mood: '이미 털린 가게. 하지만 안쪽 창고까지 들어간 사람은 없어 보인다.', alt: 'escape' },
  clinic:   { mood: '녹슨 자물쇠 너머 약장. 대기실에서 무언가 맴돈다.', alt: 'hide' },
  school:   { mood: '급식실 창고에는 수백 명분의 식량. 그만큼 많은 것들이 남아 있다.', alt: 'escape' },
  gas:      { mood: '계산대 뒤에 손전등과 건전지. 탁 트여서 숨을 곳이 없다.', alt: 'bus' },
  laundry:  { mood: '셔터 내린 세탁소. 따뜻한 옷과 잠깐의 고요.', alt: 'robbed' },
  mart:     { mood: '카트를 가득 채울 수 있는 곳. 그래서 무리가 몰려 있다.', alt: 'escape' },
  pharmacy: { mood: '쇠사슬 감긴 약국 창고. 진통제와 소독약이 남아 있을지도.', alt: 'cough' },
  church:   { mood: '촛불이 타다 남은 지하 예배실. 잠시 숨을 돌릴 수 있다.', alt: 'hide' },
  cityhall: { mood: '벽의 대피소 목록과 창구 뒤 무전기. 바깥 소식이 있을지도.', alt: 'checkpoint' },
  boiler:   { mood: '김이 새는 보일러실. 공구와 구급함이 굴러다닐지도 모른다.', alt: 'corridor' },
  terminal: { mood: '멈춘 버스 사이, 대합실에 누군가 불을 켜 두었다. 사람이 있다.', alt: 'escape' },
  rooftop:  { mood: '건너편 옥상 텐트에서 라디오 소리. 거기 사는 사람이 있다.', alt: 'plank' },
};
const EX_RISK = { 1: { cls: 'low', text: '🟢 위험 낮음' }, 2: { cls: 'mid', text: '🟡 위험 보통' }, 3: { cls: 'high', text: '🔴 위험 높음' } };
const EX_LOOT = {
  '💊': '💊 약이 있을지도', '🔧': '🔧 도구', '🔦': '🔦 손전등', '🔋': '🔋 배터리',
  '🧠': '🧠 마음이 쉴 곳', '❤️': '❤️ 몸을 녹일 곳', '📻': '📻 바깥 소식',
};
const EX_STAT = {
  stamina: '💪 체력이 중요', luck: '🍀 운이 따라야', calm: '😐 침착해야', judgment: '🧠 판단이 중요',
  prep: '🎒 준비가 중요', coop: '🤝 손발이 맞아야',
};
// 탐색에서 돌아왔을 때 동료의 반응 (good: 얻은 것 · bad: 다침 · empty: 빈손)
const PARTY_REACT = {
  minjae: {
    good: ['이 정도면 며칠은 버티겠다.', '잘했어. 오늘은 좀 편히 자자.'],
    bad: ['괜찮아? 팔 좀 보여 줘.', '다음엔 내가 먼저 들어갈게.'],
    empty: ['오늘은 운이 없었네. 내일 다시 가 보자.', '다친 데 없으면 됐어.'],
  },
  harin: {
    good: ['우와, 오늘은 배부르게 먹어요?', '제가 반 들어 줄게요!'],
    bad: ['피 나요… 제가 호 해 줄게요.', '다음엔 같이 가면 안 돼요?'],
    empty: ['괜찮아요. 저 배 별로 안 고파요.', '내일은 찾을 거예요. 진짜로요.'],
  },
  cat: { good: ['고양이가 가방 냄새를 한참 맡았다.'], bad: ['고양이가 다친 팔을 조용히 핥았다.'], empty: ['고양이가 빈 가방 안에 들어가 웅크렸다.'] },
  kongi: { good: ['콩이가 꼬리를 세차게 흔들었다.'], bad: ['콩이가 낑낑거리며 곁을 떠나지 않았다.'], empty: ['콩이가 빈손을 핥고 고개를 갸웃했다.'] },
};

// 위험한 장소(☠☠ 이상): 실패했을 때의 사인 · 마지막 문장 · 들어가기 전 경고
const LOCATION_DANGER = {
  parking:  { cause: 'darkness',  warn: '비상등이 언제 꺼질지 모른다.', text: '비상등이 꺼졌다. 마지막으로 본 것은 경비복 소매였다.' },
  tank:     { cause: 'curiosity', warn: '사다리 아래는 보이지 않는다.', text: '탱크 안 사다리에서 손이 미끄러졌다. 아래층 베란다의 그것이 끝까지 올려다보고 있었다.' },
  store:    { cause: 'curiosity', warn: '계산대 뒤에서 발 끄는 소리가 난다.', text: '창고 문을 연 순간 점원 조끼가 문을 막아섰다. 다친 다리로는 물러설 수 없었다.' },
  clinic:   { cause: 'curiosity', warn: '대기실의 환자복들이 문 쪽으로 고개를 돌린다.', text: '진료실 문을 열었다. 환자복 둘이 동시에 돌아섰다.' },
  school:   { cause: 'chase',     warn: '위생모를 쓴 무리가 열 명은 넘는다. 들키면 담장까지 뛰어야 한다.', text: '위생모를 쓴 무리가 운동장을 메웠다. 담장은 너무 멀었다.' },
  gas:      { cause: 'chase',     warn: '탁 트인 곳이다. 들키면 숨을 데가 없다.', text: '형광 조끼들이 경보 소리보다 빨랐다.' },
  mart:     { cause: 'chase',     warn: '주차장에만 스무 명이 넘는다. 출구는 하나다.', text: '카트 사이로 달렸지만, 마트 유니폼들이 출구를 먼저 막았다.' },
  pharmacy: { cause: 'curiosity', warn: '쇠사슬 안쪽에서 무언가 선반을 두드린다.', text: '쇠사슬을 푼 순간 흰 가운이 문을 밀고 나왔다.' },
  cityhall: { cause: 'curiosity', warn: '창구 뒤의 직원 좀비가 서류를 밟으며 이쪽으로 온다.', text: '창구 안쪽 서랍을 뒤지다 명찰 단 손에 손목을 붙잡혔다.' },
  boiler:   { cause: 'darkness',  warn: '김 때문에 한 걸음 앞도 보이지 않는다.', text: '보일러 김 속에서, 작업복이 먼저 나를 찾았다.' },
  terminal: { cause: 'neighbor',  warn: '쇠파이프를 든 남자 셋. 좀비보다 사람이 더 무섭다.', text: '"거래하자"던 남자의 웃음소리가 마지막으로 들렸다.' },
  rooftop:  { cause: 'neighbor',  warn: '남자는 웃고 있지만, 무릎 위의 것에서 손을 떼지 않는다.', text: '"손님"이라던 남자는 끝까지 웃고 있었다.' },
};
// 위험한 장소 · 밤 습격 앞의 동료 경고
const PARTY_WARN = {
  minjae: ['…여기, 잘못되면 크게 다쳐. 알지?', '안쪽에서 소리 났어. 들어갈 거면 각오해.', '나 먼저 볼게. 신호하면 뛰어.'],
  harin: ['저기 뭔가 있어요… 진짜로요.', '가지 마요. 무서운 소리 나요.', '저 여기서 기다릴게요. 꼭 돌아와요.'],
  kongi: ['🐕 콩이가 귀를 납작 붙이고 낮게 으르렁거린다.'],
  cat: ['🐱 고양이가 가방 속으로 파고들어 꼼짝도 하지 않는다.'],
};
