// Z-DAY · 생존 일지 (짧고 선명하게: 장면과 겹치는 장은 뺌)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 생존 일지 (각 장면 바로 앞에 열림)
//  before: 이 장면 앞에 들어감 → P1(계단 P3 다음, prologue: 프롤로그 건너뛰기에 씀), packing(짐 싸기),
//          s2~s8(상황 ②~⑧), decision(떠날 결심)
//  카드 결과와 막대 경고(25 이하)는 다음 일지에 자동으로 한 줄씩 붙음
//  lines:  문자열 또는 { when: 조건, text }  (조건 줄은 조건이 맞을 때만, 파란 펜으로 표시)
//  ~~글자~~ 는 손으로 그은 취소선
const JOURNALS = [
  {
    before: 'P1', prologue: true, date: '2026년 11월 2일 월요일', weather: '맑음', dday: 'D-1',
    // 계단(P3) 다음, 낮의 기억(P1 · P2) 앞
    lines: [
      '15층. 현관문을 잠그고 나서야 숨이 쉬어졌다.',
      '오늘 하루를 돌아보면…',
      '분기 보고 발표가 있는 날이었다. 사무실엔 기침하는 사람이 많았다.',
    ],
  },
  {
    before: 'packing', date: '2026년 11월 3일 화요일', weather: '흐림, 연기', dday: 'D+0',
    lines: [
      '재난문자를 몇 번이고 다시 읽었다.',
      '엄마에게 전화를 걸었다. 신호가 가지 않았다. 다섯 번, 열 번.',
      { when: { flags: ['repliedMom'] }, text: '주말에 간다고 했는데.' },
      '~~재택이라니~~ 출근 안 해도 된다는 게 이렇게 무서울 줄은 몰랐다.',
      '아침 7시, 관리실 스피커가 켜졌다.',
    ],
  },
  {
    before: 'decision', date: '2026년 11월 8일 일요일', weather: '흐림', dday: 'D+5',
    lines: [
      '전기가 끊겼고, 오늘 아침엔 물도 끊겼다.',
      { when: { status: ['scratched'] }, text: '팔의 긁힌 자국이 욱신거린다. 별일 아닐 거라고 생각하기로 했다.' },
      { when: { flags: ['barricade'] }, text: '현관을 막아 둔 신발장 덕분에 이틀은 푹 잤다.' },
      { when: { flags: ['chased'], not: { flags: ['doorBroken'] } }, text: '이제 현관문을 잠가도 잠이 오지 않는다.' },
      { when: { flags: ['doorBroken'] }, text: '신발장으로 막아 둔 현관 앞에서는 잠이 오지 않는다.' },
      '정문의 군인들도 사라졌다. 더는 여기 있을 수 없다.',
    ],
  },
  {
    before: 'watch', date: '2026년 11월 15일 일요일', weather: '첫눈', dday: 'D+12',
    lines: [
      { when: { flags: ['openedStore'] }, text: '창고에서 나온 통조림으로 사흘을 버텼다.' },
      { when: { flags: ['joinedGroup'] }, text: '편의점 무리와 지낸 지 나흘. 강 사장은 무뚝뚝해도 밥은 챙겨 준다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '민재와 둘이 빈 사무실 건물에 숨어든 지 나흘째다.' },
      '창밖으로 첫눈이 내렸다. 이런 때에도 눈은 예쁘다.',
      { when: { flags: ['wentAlone'] }, text: '혼자 가겠다고 한 건 나였다. 민재는 한 번도 그 얘기를 꺼내지 않았다.' },
      { when: { flags: ['shakyJoin'] }, text: '강 사장은 아직 나를 반쯤만 믿는다. 배급 때마다 내 몫을 한 번 더 센다.' },
      '요즘 민재가 자꾸 등을 돌리고 잔다.',
      { when: { flags: ['destGym'] }, text: '밤새 켜 둔 무전기에서 낯익은 목소리가 났다. "…15층 박입니다. 아파트엔 아직 몇 명 남아 있어요." 박 씨 아저씨였다.' },
      { when: { flags: ['destGym'] }, text: '하루 늦게 문자가 들어왔다. 엄마였다. "부산 대피소야. 밥은 먹니?"' },
    ],
  },
  {
    before: 's8', date: '2026년 11월 23일 월요일', weather: '맑음', dday: 'D+20',
    lines: [
      { when: { flags: ['leftFriend'] }, text: '민재가 떠난 뒤로 혼잣말이 늘었다.' },
      { when: { not: { flags: ['leftFriend'] } }, text: '민재의 기침은 멎었다. 아마도.' },
      { when: { items: ['radio'] }, text: '라디오에서 오늘 체육관 옥상으로 헬기가 온다고 했다.' },
      { when: { not: { items: ['radio'] } }, text: '마지막 재난문자에 적힌 날이 바로 오늘이다. 체육관 옥상으로 헬기가 온다.' },
      '~~무섭다.~~ 마지막 200m.',
    ],
  },
  // ---------- 경로 전용 일지 (목적지가 정해진 뒤) ----------
  {
    before: 'riverBus', date: '2026년 11월 12일 목요일', weather: '바람, 흐림', dday: 'D+9',
    lines: [
      '엄마가 있는 곳으로 간다. 그것만 생각하면 다리가 움직였다.',
      '한강까지는 아직 멀다. 선착장에 닿는 것 말고는 아무것도 생각하지 않기로 했다.',
    ],
  },
  {
    before: 'riverMomVoice', date: '2026년 11월 15일 일요일', weather: '맑음', dday: 'D+12',
    lines: [
      { when: { flags: ['busFreed'] }, text: '다리 위 버스에서 나온 사람들 중 누군가도 부산으로 가고 있을 것이다.' },
      { when: { flags: ['busLeft'] }, text: '그 버스가 자꾸 꿈에 나온다.' },
      '선착장까지 사흘. 엄마는 거기서 기다리고 있을까.',
    ],
  },
  {
    before: 'cpRest', date: '2026년 11월 10일 화요일', weather: '흐림', dday: 'D+7',
    lines: [
      '검문소까지 가면 끝이라고 생각했다. 그런데 자꾸 뒤를 돌아보게 된다.',
      { when: { flags: ['reporter'] }, text: '1402호 아주머니 얼굴이 자꾸 떠오른다.' },
      { when: { not: { flags: ['reporter'] } }, text: '여기까지 혼자 온 사람이 또 있을까.' },
    ],
  },
  {
    before: 'checkpoint', date: '2026년 11월 11일 수요일', weather: '흐림, 바람', dday: 'D+8',
    lines: [
      { when: { flags: ['ajummaWith'] }, text: '아주머니 덕분에 길을 하나 덜 돌았다.' },
      '검문소 철조망이 보인다. 이제 한 사람씩 들어간다고 했다.',
      { when: { flags: ['withCat'] }, text: '가방 속 고양이가 조용하다. 그게 더 불안하다.' },
      { when: { flags: ['withKongi'] }, text: '콩이가 자꾸 내 발치를 맴돈다.' },
    ],
  },
  {
    before: 'rest1401', date: '2026년 11월 11일 수요일', weather: '흐림', dday: 'D+8',
    lines: [
      '떠나지 않기로 한 뒤로, 이웃들 얼굴을 더 자주 본다.',
      '박 씨 아저씨는 요즘 아주머니 혈압약 걱정뿐이다. 그 걱정이 아저씨를 버티게 하는 것 같다.',
    ],
  },
  {
    before: 'raid2', date: '2026년 11월 17일 화요일', weather: '흐림, 밤', dday: 'D+14',
    lines: [
      { when: { flags: ['helped1401'], not: { flags: ['lost1401'] } }, text: '박 씨 아저씨가 아직 옆에 있다는 게 다행이다.' },
      { when: { flags: ['lost1401', 'helped1401'] }, text: '1401호 문 앞에 아주머니의 혈압약 통이 그대로 놓여 있다.' },
      { when: { flags: ['refused1401'] }, text: '그날 문을 열어 줬어야 했나, 자꾸 생각한다.' },
      '복도 불빛이 깜빡일 때마다, 그 안에 누가 있을지 더는 궁금하지 않다.',
      '라디오에서 부산 대피소 생존자 명단이 흘러나왔다. 엄마 이름이 있었다. 한참 라디오를 끄지 못했다.',
    ],
  },
];

const JOURNAL_LINE_MS = 120;     // 일지 문장이 한 줄씩 나타나는 간격
const JOURNAL_NOTICE_MS = 800;   // "새 일지가 추가되었습니다" 알림 시간
const JOURNAL_NOTICE = '📓 새 일지가 추가되었습니다';
