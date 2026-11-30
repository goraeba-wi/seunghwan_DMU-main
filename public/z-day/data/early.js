// Z-DAY · 앞부분 이벤트: P1 USB 꽂기 · 정문 봉쇄 · 15층 계단 · 옥상 보급 상자
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  미니게임 정의: { type, stat, intro, fallback, ...타입별 옵션 } (js/minigames.js 의 runMinigame 참고)
//  선택지 판정: check { stat: '체력', min: 60, success: { effects, addItem, setsFlag, resultText }, fail: {...} }
'use strict';

// P3 계단 (게임의 첫 장면): 본문 뒤, 선택지 전에 🤫 숨죽이기. 9층에서 1402호 아저씨가 지나감 (성공 · 실패 모두 met1402, 죽지 않음)
STEP1_QUESTIONS[2].minigame = {
  type: 'hold', stat: 'calm', seconds: 4, idleMs: 6000, // 첫 미니게임: 누르기 시작할 때까지 조금 더 기다려 줌
  intro: '발소리가 가까워진다. 꾹 누르고 버텨라',
  fallback: { stat: '침착', min: 40 },
  success: { setsFlag: 'met1402', text: '9층. 1402호 아저씨가 인사도 없이 바로 옆을 지나갔다.' },
  fail: { effects: { mind: -5 }, setsFlag: 'met1402', text: '숨소리가 새어 나왔다. 아저씨가 고개를 돌려 한참 이쪽을 봤다. 그리고 그냥 지나갔다.' },
};

// P1: 본문 뒤, 선택지 전에 ⏱️ USB 꽂기 (튜토리얼: 실패해도 변화 없음)
STEP1_QUESTIONS[0].minigame = {
  type: 'timing', stat: 'calm',
  intro: '다시 꽂아라! 초록색일 때 탭',
  fallback: { stat: '침착', min: 45 },
  success: { effects: { calm: 5 } },
};

// 정문 봉쇄 (짐 싸기 다음). [확성기] 로 시작하는 줄은 노란 경고 상자
const GATE = {
  day: 0, time: '오전 7시 10분', image: 'gate', imageFocus: '50% 45%', place: 'gate', mood: 'unease',
  text: [
    '정문에 닿았을 때, 버스는 이미 큰길 끝으로 멀어지고 있었다.',
    '정문엔 철조망이 쳐져 있고, 군인들이 총을 고쳐 잡는다. "감염 의심 구역입니다. 즉시 귀가하십시오."',
    '뒤에서 누군가 소리친다. "누가 물렸대!"',
  ],
  choices: [
    {
      text: '"버스 한 대만 더 보내주세요!" 군인에게 사정한다', setsFlag: ['knowsCheckpoint', 'pleaded'],
      check: {
        stat: '협동', min: 55,
        success: {
          effects: { coop: 5 }, addItem: 'can',
          resultText: '젊은 병사가 철조망 너머로 통조림 하나를 밀어 줬다. "남쪽 고가 너머에 검문소가 있어요."',
        },
        fail: {
          effects: { mind: -8, calm: -10 },
          resultText: '"물러나십시오!" 총구가 이쪽을 향했다. 다리가 떨려 뒷걸음질 쳤다.',
        },
      },
    },
    {
      text: '철조망 틈을 노린다',
      check: {
        stat: '체력', min: 60,
        success: {
          effects: { judgment: 10, mind: -5 }, setsFlag: ['sawOutside', 'knowsCheckpoint'],
          addItemPick: ['flashlight', 'bat', 'firstAid'], // 가지고 있지 않은 것 하나 (시드)
          resultText: '틈을 빠져나가 큰길에 섰다. 길 끝에서 무리가 몰려와 다시 뛰어 들어왔다. 오는 길에 버려진 경찰차 트렁크에서 무언가를 집어 들었다.',
        },
        fail: {
          effects: { health: -20 },
          resultText: '철조망에 옷이 걸려 넘어졌다. 군인에게 팔을 붙들려 끌려왔다.',
        },
      },
    },
    {
      text: '주민들과 함께 항의한다', effects: { coop: 10, mind: 5 }, setsFlag: ['protested', 'neighborBond'],
      resultText: '스무 명 넘게 모였지만 돌아온 건 확성기 소리뿐이었다. 1401호 박 씨 아저씨가 말없이 주민 단톡방에 초대해 줬다. 퇴직한 경비원이라고 했다.',
    },
    {
      text: '말없이 돌아선다', effects: { calm: 10, prep: 5 },
      resultText: '싸워봐야 소용없다. 지금 필요한 건 버틸 준비다.',
    },
  ],
};

// 🏃 15층 계단 (정문 다음, 짐 풀기 바로 앞). 사진에 어둡고 붉은 필터
const STAIRS = {
  day: 0, time: '오전 7시 30분', image: 'p3', imageFocus: '65% 27%', place: 'lobby', mood: 'unease',
  text: [
    '엘리베이터는 그날 밤처럼 멈춰 있었다. 15층.',
    { when: { flags: ['cupRamen'] }, text: '또 계단이다. 그날 밤엔 컵라면이나 먹으며 기다렸는데.' },
  ],
  floors: 15,
  heavyPenalty: 0.15, // 2칸 아이템 하나당 한 번에 가는 거리 15% 감소
  game: {
    type: 'run', stat: 'stamina',
    intro: '좌우 버튼을 번갈아 눌러 계단을 올라라!',
  },
  fallbackMin: 50, // ⚙️ 시간 제한 끄기: 숨겨진 체력 - (2칸 아이템 수 × 10) 이 이 값 이상이면 성공
  fallbackPerHeavy: 10,
  success: '한 번도 쉬지 않고 15층까지 올랐다.',
  fail: {
    effects: { health: -10 }, textEmpty: '11층에서 주저앉았다. 한참을 쉬고서야 다시 일어났다.',
    textHalf: '11층에서 주저앉았다. 라면 절반을 계단에 두고 왔다.', // 라면 박스: 짐 풀기 때 식량이 반만
    textHeavy: '11층에서 주저앉았다. {item}{을} 끌다시피 올라왔다. 손바닥이 다 까졌다.', // 다른 2칸 물건: 잃지 않고 ❤️ -5 더
  },
};

// 📦 옥상 보급 상자 (D+1, 일지 7 다음 · ② 앞)
const SUPPLY_BOX = {
  day: 1, time: '오후 1시', image: 'supply', imageFocus: '50% 45%', place: 'roof', mood: 'unease',
  text: [
    '창밖으로 헬기 소리가 지나갔다. 옥상 쪽에서 쿵, 무언가 떨어지는 소리.',
    '계단을 뛰어 올라가니, 낙하산에 매달린 녹색 상자가 옥상 난간에 걸려 흔들리고 있다.',
  ],
  game: {
    type: 'swipe', stat: 'stamina',
    intro: '줄을 당겨라! 아래로 스와이프',
    fallback: { stat: '체력', min: 45 },
  },
  spillText: '줄이 손에서 미끄러졌다. 상자가 기울며 안의 물건들이 쏟아졌다.',
  pickTitle: '상자 안에서 하나만 챙길 수 있다.',
  spillTitle: '쏟아진 것 중에 건진 건 하나뿐이다.',
  skip: '아무것도 가져가지 않는다',
  // 후보: 가지고 있지 않은 도구 + 음식 (음식은 바로 🥫 식량)
  tools: {
    flashlight: '어두운 길에서도 길을 잃지 않는다',
    firstAid: '상처가 덧나기 전에 치료한다',
    radio: '멀리 있는 누군가의 목소리를 들을 수 있다',
    powerbank: '꺼지면 안 되는 순간에 전원을 지킨다',
    bat: '쫓길 때 한 번, 거리를 벌릴 수 있다',
  },
  foods: {
    waterPack: { emoji: '💧', name: '생수 묶음', supply: 20 },
    canBox: { emoji: '🥫', name: '통조림 상자', supply: 15 },
  },
  tookText: '{item}{을} 챙겼다.',
  skipText: '상자를 그대로 두고 내려왔다.',
};

/* ---------- 집 안 파트 미니게임 ---------- */

// 사진 속 짐 싸기: day0-packing 사진 기준 핫스팟 [x%, y%] (반경 SPOT_R = 사진 폭의 7%)
//  🥫 통조림은 왼쪽 가장자리의 숨은 보너스 (목록 보기에는 없음)
PACKING.spots = {
  water: [15, 46], ramen: [38, 40], radio: [66, 43], toolbox: [90, 46], firstAid: [80, 55],
  powerbank: [87, 61], gameConsole: [89, 68], bat: [25, 53], flashlight: [12, 65], cat: [77, 23], can: [3, 52],
};
PACKING.photoLine = '사진 속 물건을 탭해서 챙겨라!';
PACKING.fullLine = '가방에 자리가 없다!';
PACKING.listButton = '목록으로 보기';
PACKING.hintMs = 3000; // 아직 안 챙긴 물건 하나가 살짝 반짝임

// 📻 라디오 주파수 (라디오가 있을 때만, 보급 상자 다음 · ② 앞)
const RADIO = {
  day: 1, time: '오후 6시', image: 'chat', place: 'home', mood: 'unease',
  text: ['전기가 끊기기 전에 라디오를 켜 봤다. 잡음뿐이다. 어딘가에 누군가 있다면…'],
  game: { type: 'dial', stat: 'judgment', intro: '다이얼을 돌려 신호를 찾아라!', fallback: { stat: '판단', min: 50 } },
  powerbankSeconds: 4,
  powerbankText: '🔋 보조배터리를 연결했다',
  success: { effects: { judgment: 5, mind: 10 }, setsFlag: ['knowsGym', 'knowsBoat'], text: '[치직] …○○고등학교 체육관… 대피소… 11월 23일… 구조 헬기… [치직] …한강 ○○ 선착장, 18일 정오, 부산행 마지막 배…' },
  fail: { effects: { mind: -3 }, text: '잡음 속에서 \'체육관\'이라는 단어만 겨우 들렸다.' },
};

// ④ 새벽 현관
const DOOR_SCENE = STEP3_SITUATIONS.find((q) => q.image === 'handle');
// 모두에게: 본문 뒤, 선택지 전에 🤫 숨죽이기
DOOR_SCENE.minigame = {
  type: 'hold', stat: 'calm',
  intro: '손잡이가 다시 돈다. 숨을 죽여라.',
  fallback: { stat: '침착', min: 50 },
  success: { text: '숨을 참았다. 손잡이가 멈췄다.' },
  fail: {
    effects: { mind: -10 }, chase: true, // 실패하면 ④ 선택지 없이 추격 (달리기부터, js/home.js)
    text: '숨이 터져 나왔다. 문 밖의 무언가가 멈칫하더니, 문에 몸을 부딪치기 시작했다.',
    breakText: '쾅! 현관문이 부서지며 열렸다.',
  },
};
// [공구함] 바리케이드 → 🪑 바리케이드 쌓기 (성공하면 선택지 원래 효과 · 결과 + success)
DOOR_SCENE.choices.find((c) => c.setsFlag === 'barricade').minigame = {
  type: 'drag', stat: 'prep', seconds: 8,
  intro: '현관문 앞으로 끌어다 놓아라!',
  items: [{ emoji: '🍽️', name: '식탁' }, { emoji: '👟', name: '신발장' }, { emoji: '🪑', name: '의자' }],
  zone: { emoji: '🚪', label: '현관문' },
  fallback: { stat: '준비', min: 50 },
  success: { plus: { mind: 10 } },
  fail: { effects: { mind: 3 }, setsFlag: null, resultText: '다 막기도 전에 소리가 멈췄다. 어설픈 바리케이드였다.' },
};

// "문을 열어본다" 에서 좀비가 나왔을 때 (대박 · 아무것도 없음은 GAMBLE 그대로)
//  image: 앞에서부터 불러지는 사진을 씀
const ZOMBIE_CHASE = {
  deathBelow: 40, // 뿌리치기 실패 + 선택 전 숨겨진 체력이 이 값 미만이면 사망 (호기심)
  deathCause: 'curiosity',
  grab: {
    image: ['zombie', 'handle'], mood: 'dread', moodFx: { intensity: 'max', pulse: 'strong' },
    text: '문틈으로 손이 들어왔다. 1402호 아저씨였다. 아니, 아저씨였던 무언가였다.',
    game: { type: 'mash', stat: 'stamina', intro: '뿌리쳐라! 빠르게 연타', fallback: { stat: '체력', min: 55 } },
    success: { effects: { mind: -8 }, text: '있는 힘껏 밀쳐냈다. 그것이 비틀거리며 현관 안으로 쓰러졌다.' },
    fail: { effects: { health: -20, mind: -10 }, addStatus: 'scratched', text: '팔뚝을 긁히면서 그것을 밀쳐냈다. 찢어진 소매 아래로 손톱자국 세 줄이 붉게 부풀었다.' },
  },
  run: {
    image: ['corridor', 'door'], mood: 'chase',
    text: '그것이 집 안에서 일어선다. 남은 길은 하나, 문 밖이다.',
    game: { type: 'run', stat: 'stamina', goalLabel: '🏃 복도 끝까지', intro: '좌우 버튼을 번갈아 눌러 달려라!', fallback: { stat: '체력', min: 50 } },
    success: { text: '복도 끝까지 달렸다. 등 뒤에서 발소리가 따라온다.' },
    fail: { effects: { health: -20 }, text: '어깨를 붙잡혔다. 몸을 비틀어 뿌리쳤다. 젖은 숨소리가 바로 귀 옆에 있었다.' },
  },
  escape: {
    image: ['corridor', 'door'], mood: 'chase',
    text: '어디로 도망칠까?',
    seconds: 3, // 넘기면 첫 번째(계단 아래로)
    choices: [
      { text: '계단 아래로', check: { stat: '운', min: 45 }, success: { text: '계단을 몇 칸씩 건너뛰며 내려갔다.' }, fail: { effects: { health: -10 }, text: '계단에서 발을 헛디뎌 굴렀다.' } },
      { text: '옥상으로', check: { stat: '운', min: 50 }, success: { text: '옥상 문이 열려 있었다.' }, fail: { effects: { health: -10 }, text: '옥상 문이 잠겨 있다!' } },
      {
        text: '🚩 13층 1301호로', requires: { flags: ['helpedKid'], not: { flags: ['harinParty'] } }, safe: true, effects: { coop: 5, mind: 10 }, rel: { harin: 1 },
        success: { text: '문을 두드리기도 전에 문이 열렸다. 하린이였다. "아까부터 소리 들었어요. 빨리요!"' },
      },
      {
        text: '🚩 베란다 칸막이를 차고 옆집으로', requires: { flags: ['verandaChecked'] }, safe: true, // 판정 없이 안전 · 숨기 건너뜀
        success: { text: '칸막이를 걷어차고 옆집으로 넘어갔다. 빈집이었다. 날이 밝을 때까지 숨을 죽였다.' },
      },
    ],
  },
  hide: {
    image: ['hide'], mood: 'dread',
    text: '발소리가 계단을 내려온다. 한 칸, 또 한 칸.',
    game: { type: 'hold', stat: 'calm', intro: '숨을 죽여라! 꾹 누르고 버텨라', fallback: { stat: '침착', min: 50 } },
    success: { text: '발소리가 아래층으로 멀어졌다.' },
    fail: { effects: { health: -20, mind: -10 }, text: '들켰다! 다시 달려 다른 층 복도로 숨었다.' },
  },
  end: '해가 뜰 무렵 집으로 돌아왔다. 현관문은 활짝 열려 있었고, 집 안엔 아무도 없었다.',
  // 하린이를 데리고 있을 때 (harinParty): 혼자 도망친 것처럼 읽히지 않게
  runTextHarin: '그것이 집 안에서 일어선다. 이불 속의 하린이를 끌어안아 일으켰다. 남은 길은 하나, 문 밖이다.',
  endHarin: '해가 뜰 무렵 하린이와 함께 집으로 돌아왔다. 하린이는 그때까지 내 손을 놓지 않았다. 현관문은 활짝 열려 있었고, 그것은 사라지고 없었다.',
  footprints: '현관에서 계단 쪽으로 끈적한 발자국이 이어져 있었다.',
  doorFix: '부서진 문은 신발장을 밀어 막았다.', // 문이 부서진 경로 (doorBroken)
  flag: 'chased',
};

// 🩹 응급처치: 긁힌 상처가 생겼을 때 💊 가 있으면 (게임 전체 공통)
const FIRST_AID = {
  text: '팔에 긁힌 상처가 났다. 구급상자를 열었다.',
  tries: 2,
  retryText: '붕대가 풀렸다. 한 번 더!',
  game: {
    type: 'trace', stat: 'calm', seconds: 6,
    intro: '붕대를 감아라! 점선을 따라 그려',
    fallback: { stat: '침착', min: 45 },
    path: [[8, 31], [22, 19], [36, 43], [50, 19], [64, 43], [78, 19], [92, 31]],
    art: '<rect class="tr-arm" x="1" y="14" width="98" height="34" rx="17"/><path class="tr-wound" d="M34 33 L40 27 L46 34 L52 27 L58 33 L64 28"/>',
  },
  success: { effects: { health: 5 }, text: '상처를 소독하고 단단히 감았다.' },
  fail: { text: '손이 떨려 제대로 감지 못했다. 붕대 아래가 욱신거린다.' },
};
