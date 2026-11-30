// Z-DAY · 화면 문구
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 화면 문구
const TEXT = {
  startAlert: '⚠ EMERGENCY ALERT',
  startTitle: 'Z-DAY',
  startSub: '좀비 사태 발생. 20일 뒤, 구조 헬기가 온다.',
  startBig: '살아남아라.',
  startButton: '생존 시작',
  continueButton: '이어하기',
  newButton: '새로 시작',
  newConfirm: '저장된 게임이 지워집니다.',
  newConfirmYes: '지우고 새로 시작',
  cardButton: '📸 결과 이미지 저장',
  cardSaved: '결과 이미지를 저장했습니다.',
  cardFailed: '이미지를 만들지 못했습니다. 다시 눌러 주세요.',
  achButton: '업적',
  dexButton: '엔딩 도감',
  startButtonFriend: '나도 해보기',
  startMeta: '하루 2~3분씩 · 끝까지 약 20분 · 자동 저장',
  disclaimer: '※ 엔터테인먼트용 가상 게임입니다.',
  friendLabel: '친구의 결과',
  next: '계속',
  resultLabel: 'SURVIVAL REPORT',
  statsTitle: '생존 스탯',
  inventoryTitle: '남은 소지품',
  inventoryEmpty: '남은 소지품이 없습니다.',
  strengthTitle: '장점',
  weaknessTitle: '약점',
  shareButton: '친구에게 공유',
  retryButton: '다시 하기',
  copied: '복사됐습니다!',
  copyFailed: '복사에 실패했습니다. 직접 복사해 주세요.',
  shareTitle: '🧟 나의 좀비 생존 결과',
  shareAsk: '너는 며칠이나 버틸 수 있음?',
};
