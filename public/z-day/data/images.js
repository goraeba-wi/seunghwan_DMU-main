// Z-DAY · 장면 사진 목록
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 장면 이미지 (public/z-day/scenes/ 에 파일을 넣으면 자동으로 보임. 없거나 못 불러오면 영역을 숨김)
//  장면 데이터의 image(키) 로 연결. 일지에는 바로 다음 장면의 이미지가 폴라로이드로 붙음
const SCENE_IMG_BASE = '/z-day/scenes/';
const SCENE_IMAGES = {
  p1:      { file: 'p1-office.webp',    alt: '발표 직전의 회의실' },
  p2:      { file: 'p2-alley.webp',     alt: '사이렌이 울리는 밤 골목' },
  p3:      { file: 'p3-stairs.webp',    alt: '점검 중인 엘리베이터와 깜빡이는 계단' },
  p4:      { file: 'p4-bedroom.webp',   alt: '자정의 침실과 TV 뉴스' },
  alert:   { file: 'alert.webp',        alt: '재난문자가 뜬 휴대폰과 창밖의 연기' },
  packing: { file: 'day0-packing.webp', alt: '어질러진 거실과 열린 가방' },
  gate:    { file: 'day0-gate.webp',    alt: '군인들이 막은 아파트 정문' },
  robbed:  { file: 'day0-robbed.webp',  alt: '누군가 뒤지고 간 거실', fallback: 'packing' },
  station: { file: 'day5-station.webp', alt: '불 꺼진 지하철 대합실', fallback: 'escape' },
  tent:    { file: 'day5-tent.webp',    alt: '건너편 옥상의 빈 텐트', fallback: 'supply' },
  plank:   { file: 'day5-plank.webp',   alt: '건물 사이에 걸친 판자', fallback: 'escape' },
  bus:     { file: 'day12-bus.webp',    alt: '다리 위에 멈춘 버스', fallback: 'escape' },
  supply:  { file: 'day1-supply.webp',  alt: '옥상 난간에 걸린 낙하산 보급 상자' },
  chat:    { file: 'day1-chat.webp',    alt: '어둠 속 휴대폰 불빛' },
  door:    { file: 'day2-door.webp',    alt: '현관문 아래 작은 그림자' },
  handle:  { file: 'day3-handle.webp',  alt: '새벽의 현관 손잡이' },
  zombie:  { file: 'day3-zombie.webp',  alt: '문틈으로 들어온 손' },
  corridor: { file: 'day3-corridor.webp', alt: '불이 깜빡이는 아파트 복도' },
  hide:    { file: 'day3-hide.webp',    alt: '상자 뒤에 숨어 복도를 지켜본다' },
  escape:  { file: 'day5-escape.webp',  alt: '멈춘 차들이 늘어선 큰길과 지하철 입구' },
  store:   { file: 'day8-store.webp',   alt: '셔터가 반쯤 내려간 편의점' },
  cough:   { file: 'day12-cough.webp',  alt: '촛불 하나 켜진 빈 사무실' },
  gym:     { file: 'day20-gym.webp',    alt: '멀리 보이는 체육관과 골목의 그림자들' },
  checkpoint: { file: 'day10-checkpoint.webp', alt: '길을 막아선 군 검문소' }, // 아직 쓰는 장면 없음
  pier:    { file: 'day15-pier.webp',    alt: '한강 선착장' },          // 아직 쓰는 장면 없음
  heli:    { file: 'day20-heli.webp',   alt: '체육관 옥상에 내려앉는 헬기' },
  // 큰길 탐색 장소 (data/explore.js 의 LOCATIONS image)
  'place-gas':      { file: 'place-gas.webp',      alt: '불 꺼진 주유소의 주유기' },
  'place-laundry':  { file: 'place-laundry.webp',  alt: '세탁기가 늘어선 빈 세탁소' },
  'place-clinic':   { file: 'place-clinic.webp',   alt: '서랍이 열린 동네 의원 접수대' },
  'place-school':   { file: 'place-school.webp',   alt: '불 꺼진 초등학교 복도' },
  'place-terminal': { file: 'place-terminal.webp', alt: '의자가 뒤엉킨 고속버스 터미널 대합실' },
  // 상황 꾸러미용 (장면 데이터에서 image: '파일 이름' 그대로 쓰면 됨)
  'day2-elevator':    { file: 'day2-elevator.webp',    alt: '멈춘 엘리베이터 문틈으로 나온 손' , fallback: 'corridor' },
  'day2-rooftop-art': { file: 'day2-rooftop-art.webp', alt: '건너편 옥상 바닥에 그려진 흰 그림' , fallback: 'supply' },
  'day3-ambulance':   { file: 'day3-ambulance.webp',   alt: '창밖 주차장에 멈춘 구급차' , fallback: 'gate' },
  'day6-family':      { file: 'day6-family.webp',      alt: '유모차를 밀며 큰길을 걷는 가족' , fallback: 'escape' },
  'day7-convoy':      { file: 'day7-convoy.webp',      alt: '비 내리는 큰길을 지나가는 군 트럭' , fallback: 'checkpoint' },
  'day8-icecream':    { file: 'day8-icecream.webp',    alt: '편의점의 빈 아이스크림 냉동고' , fallback: 'store' },
  'day14-gym-night':  { file: 'day14-gym-night.webp',  alt: '밤의 체육관에서 공을 던지는 아이들' , fallback: 'gym' },
  'day15-stranger':   { file: 'day15-stranger.webp',   alt: '유리문 너머에 손을 댄 낯선 사람' , fallback: 'corridor' },
};
