// Z-DAY · 도전 과제 12개 (달성 조건은 js/achievements.js)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  desc: 딴 뒤에 보이는 설명 · hint: 못 땄을 때 흐릿하게 보이는 힌트
'use strict';

const ACH_KEY = 'zday-achievements'; // { got: { id: '2026-11-15' } }

const ACHIEVEMENTS = [
  { id: 'darkPass', emoji: '🌑', name: '어둠 속의 감', desc: '손전등 없이 지하철 선로를 통과했다', hint: '불빛이 없어도 길은 있다' },
  { id: 'steadyHand', emoji: '🎯', name: '흔들림 없는 손', desc: '능력치 판정을 한 번도 실패하지 않고 구조됐다', hint: '단 한 번도 흔들리지 않고' },
  { id: 'safeCracker', emoji: '🔐', name: '금고털이', desc: '창고 자물쇠를 두 번 안에 열었다', hint: '숫자는 처음부터 곁에 있었다' },
  { id: 'withCat', emoji: '🐱', name: '끝까지 함께', desc: '고양이와 함께 구조됐다', hint: '가방 속 작은 동행' },
  { id: 'harinDebt', emoji: '🚩', name: '은혜 갚은 아이', desc: '하린이에게 두 번 이상 도움을 받았다', hint: '베푼 것은 돌아온다' },
  { id: 'wellFed', emoji: '🥫', name: '배부른 생존자', desc: '🥫 식량이 한 번도 바닥나지 않고 20일에 닿았다', hint: '찬장을 비우지 마라' },
  { id: 'afterPanic', emoji: '🧠', name: '무너진 뒤에', desc: '패닉을 겪고도 구조됐다', hint: '한 번 무너져도 끝은 아니다' },
  { id: 'porter', emoji: '🧰', name: '짐꾼', desc: '2칸 아이템 두 개를 들고 15층 계단을 쉬지 않고 올랐다', hint: '무거운 가방, 가벼운 다리' },
  { id: 'firstSupply', emoji: '🪂', name: '첫 보급', desc: '옥상 보급 상자의 줄을 끝까지 당겼다', hint: '하늘에서 내려온 것' },
  { id: 'flawless', emoji: '✋', name: '완벽한 손놀림', desc: '한 판에서 만난 미니게임을 모두 성공했다', hint: '손이 먼저 기억한다' },
  { id: 'dryDays', emoji: '💧', name: '물 없는 이틀', desc: '이틀 더 버틴 뒤에 구조됐다', hint: '조금 늦게 떠나도' },
  { id: 'allEndings', emoji: '📖', name: '모든 결말', desc: '목적지 엔딩 12개를 모두 찾았다', hint: '모든 길의 끝' },
];
