// Z-DAY · 아이템 · 상태 · 플래그
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 아이템 (짐 싸기 / addItem / removeItem / 조건의 items 에 쓰는 ID)
//  size: 가방에서 차지하는 칸 수   hint: 가방 패널에 흐리게 보이는 힌트
//  stack: 같은 아이템을 여러 개 가질 수 있음
const ITEMS = {
  ramen:       { emoji: '🍜', name: '라면 박스',   size: 2, desc: '유통기한은 넉넉하다',          hint: '배고픈 건 나만이 아닐지도.' },
  water:       { emoji: '💧', name: '생수',       size: 1, desc: '2리터짜리 묶음',              hint: '물이 끊기는 날이 올 것이다.' },
  flashlight:  { emoji: '🔦', name: '손전등',     size: 1, desc: '건전지 새 거',               hint: '어두운 곳을 지나야 할 때.' },
  radio:       { emoji: '📻', name: '라디오',     size: 1, desc: '할머니가 주신 옛날 라디오',     hint: '누군가에게 닿을 수 있다면.' },
  toolbox:     { emoji: '🧰', name: '공구함',     size: 2, desc: '무겁다. 아주 무겁다',          hint: '무언가를 막아야 할 때.' },
  firstAid:    { emoji: '💊', name: '구급상자',   size: 1, desc: '회사에서 받은 기념품',         hint: '상처는 작을 때 치료해야 한다.' },
  powerbank:   { emoji: '🔋', name: '보조배터리', size: 1, desc: '20000mAh',                  hint: '꺼지면 안 되는 순간이 있다.' },
  bat:         { emoji: '🏏', name: '야구 배트',  size: 1, desc: '사회인 야구 한 번 나가고 방치', hint: '도망칠 수 없을 때.' },
  cat:         { emoji: '🐱', name: '반려묘',     size: 1, desc: '가방에 들어가는 걸 싫어한다',   hint: '고양이는 먼저 안다.' },
  gameConsole: { emoji: '🎮', name: '게임기',     size: 1, desc: '이걸 왜 챙기지?',             hint: '이걸 대체 어디에 쓰지?' },
  can:         { emoji: '🥫', name: '통조림',     size: 1, desc: '라벨이 반쯤 떨어져 있다',      hint: '오늘 하루는 버틸 수 있다.', stack: true },
};
const BAG_SLOTS = 5; // 가방 칸 수 (짐 싸기와 같음)

// 상태 (addStatus / removeStatus / 조건의 status 에 쓰는 ID)
//  curedBy: 이 상태가 생길 때 해당 아이템이 있으면 자동으로 쓰고 상태는 붙지 않음
//  (예전 '부상'은 ❤️ -10, '굶주림'은 🥫 막대 규칙으로 대체. STATUS_TO_BAR 참고)
const STATUSES = {
  scratched: { emoji: '🩸', name: '긁힌 상처', curedBy: 'firstAid', cureText: '구급상자로 상처를 소독했다' },
  wounded: { emoji: '🤕', name: '중상' }, // 위험한 실패의 첫 대가. 쉬면 낫고, 다친 채 또 실패하면 사망 (WOUND)
};

// 플래그 (setsFlag / 조건의 flags 에 쓰는 ID). 화면에는 보이지 않으며, 이 이름만 사용합니다.
const FLAGS = {
  helpedKid:   '아이의 은인',
  reporter:    '격리 투표',
  ignoredKid:  '아이 외면',
  joinedGroup: '무리 합류',
  leftFriend:  '동료 이탈',
  radioCall:   '라디오 구조 요청',
  barricade:   '현관 바리케이드',
  lateStart:   '이틀 더 버팀',
  harinTunnel: '하린이의 지하 통로 (체육관 문 장면 건너뜀)',
};
