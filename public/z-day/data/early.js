// Z-DAY · 앞부분 이벤트: P1 USB 꽂기 · 정문 봉쇄 · 15층 계단 · 옥상 보급 상자
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  미니게임 정의: { type, stat, intro, fallback, ...타입별 옵션 } (js/minigames.js 의 runMinigame 참고)
//  선택지 판정: check { stat: '체력', min: 60, success: { effects, addItem, setsFlag, resultText }, fail: {...} }
'use strict';

// P1: 본문 뒤, 선택지 전에 ⏱️ USB 꽂기 (튜토리얼: 실패해도 변화 없음)
STEP1_QUESTIONS[0].minigame = {
  type: 'timing', stat: 'calm',
  intro: 'USB를 꽂아라! 초록색일 때 탭',
  fallback: { stat: '침착', min: 45 },
  success: { effects: { calm: 5 } },
};

// 정문 봉쇄 (짐 싸기 다음). [확성기] 로 시작하는 줄은 노란 경고 상자
const GATE = {
  day: 0, time: '오전 7시 10분', image: 'gate', imageFocus: '50% 45%', place: 'gate', mood: 'unease',
  text: [
    '1층 로비를 뛰쳐나가 정문에 닿았을 때, 버스는 이미 큰길 끝으로 멀어지고 있었다.',
    '정문엔 차단기 대신 철조망이 쳐져 있다. 군인들이 총을 고쳐 잡는다.',
    '[확성기] 이 단지는 감염 의심 구역으로 봉쇄되었습니다. 주민 여러분은 즉시 귀가하십시오.',
    '뒤에서 누군가 소리친다. "1402호 때문이잖아!"',
  ],
  choices: [
    {
      text: '"버스 한 대만 더 보내주세요!" 군인에게 사정한다',
      check: {
        stat: '협동', min: 55,
        success: {
          effects: { coop: 5 }, addItem: 'can',
          resultText: '젊은 병사가 주위를 살피더니, 철조망 너머로 통조림 하나를 밀어줬다. \'꼭 버티세요.\'',
        },
        fail: {
          effects: { mind: -8, calm: -10 },
          resultText: '\'물러나십시오!\' 총구가 이쪽을 향했다. 다리가 떨려 뒷걸음질 쳤다.',
        },
      },
    },
    {
      text: '철조망 틈을 노린다',
      check: {
        stat: '체력', min: 60,
        success: {
          effects: { judgment: 10, mind: -5 }, setsFlag: 'sawOutside',
          resultText: '틈을 비집고 나가 큰길을 내다봤다. 버스가 떠난 길 위로 무언가 비틀거리며 몰려오고 있었다. 스스로 돌아왔다.',
        },
        fail: {
          effects: { health: -10 },
          resultText: '철조망에 옷이 걸려 넘어졌다. 군인에게 팔을 붙들려 끌려왔다.',
        },
      },
    },
    {
      text: '주민들과 함께 항의한다', effects: { coop: 10, mind: 5 }, setsFlag: 'protested',
      resultText: '스무 명 넘게 모였지만 돌아온 건 확성기 소리뿐이었다. 1401호 아저씨가 주민 단톡방에 초대해 줬다.',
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
  heavyPenalty: 0.2, // 2칸 아이템 하나당 한 번에 가는 거리 20% 감소
  game: {
    type: 'run', stat: 'stamina',
    intro: '좌우 버튼을 번갈아 눌러 계단을 올라라!',
  },
  fallbackMin: 50, // ⚙️ 시간 제한 끄기: 숨겨진 체력 - (2칸 아이템 수 × 10) 이 이 값 이상이면 성공
  fallbackPerHeavy: 10,
  success: '한 번도 쉬지 않고 15층까지 올랐다.',
  fail: { effects: { health: -5 }, text: '11층에서 주저앉았다. 결국 {item}{을} 계단에 두고 왔다.', textEmpty: '11층에서 주저앉았다. 한참을 쉬고서야 다시 일어났다.' },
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
  // 후보: 가지고 있지 않은 도구 + 음식 (음식은 바로 🥫 보급)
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
