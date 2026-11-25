// Z-DAY · 생존 일지 13장
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

// 생존 일지 (각 장면 바로 앞에 열림)
//  before: 이 장면 앞에 들어감 → P1~P4, news(긴급속보), packing(짐 싸기),
//          s2~s8(상황 ②~⑧), decision(떠날 결심)
//  카드 결과와 막대 경고(25 이하)는 다음 일지에 자동으로 한 줄씩 붙음
//  lines:  문자열 또는 { when: 조건, text }  (조건 줄은 조건이 맞을 때만, 파란 펜으로 표시)
//  ~~글자~~ 는 손으로 그은 취소선
const JOURNALS = [
  {
    before: 'P1', date: '2026년 11월 2일 월요일', weather: '맑음', dday: 'D-1',
    lines: [
      '여느 때와 같이 7시 40분 지하철을 타고 회사로 출근했다.',
      '오늘은 분기 보고 발표가 있는 날. 셔츠 단추를 세 번이나 다시 잠갔다.',
      '점심은 거의 넘어가지 않았다.',
      '그러고 보니 오늘따라 사무실에 기침하는 사람이 많았다.',
    ],
  },
  {
    before: 'P2', date: '2026년 11월 2일 월요일', weather: '맑음', dday: 'D-1',
    lines: [
      '발표가 끝나자 팀장님이 회식을 잡았다.',
      '1차는 삼겹살, 2차는 민재가 사는 동네의 호프집. 처음 와 보는 동네였다.',
      'TV에서 "원인 불명 발열 환자"라는 말이 나왔지만, 다들 잔을 부딪치느라 아무도 보지 않았다.',
      '밤 9시, 가게 문을 나섰다.',
    ],
  },
  {
    before: 'P3', date: '2026년 11월 2일 월요일', weather: '맑음', dday: 'D-1',
    lines: [
      '막차에 겨우 올랐다. 창밖으로 구급차 불빛이 몇 번이나 스쳐 갔다.',
      '단지 앞 24시 마트에 들렀더니, 생수와 라면 코너가 텅 비어 있었다. 남은 생수 몇 병과 계란 한 판을 집어 들었다.',
      '아파트 단지에 들어서니 경비실이 비어 있었다.',
      '이 아파트에 산 지 3년, 이런 적은 처음이다.',
    ],
  },
  {
    before: 'P4', date: '2026년 11월 2일 월요일', weather: '맑음', dday: 'D-1',
    lines: [
      '현관문을 잠그고 불을 켰다.',
      '15층 창밖으로 보이는 도시는 평소처럼 반짝였다.',
      '씻고 나오니 밤 11시 50분. 내일도 출근이다. ~~지겹다.~~',
    ],
  },
  {
    before: 'news', date: '2026년 11월 3일 화요일', weather: '흐림', dday: 'D+0',
    lines: [
      '그날 밤은 이상하게 잠이 오지 않았다.',
      '새벽 내내 복도에서 무언가 질질 끄는 소리가 났다.',
      '그리고 새벽 6시 12분, 휴대폰이 귀가 찢어질 듯 울렸다.',
    ],
  },
  {
    before: 'packing', date: '2026년 11월 3일 화요일', weather: '흐림, 연기', dday: 'D+0',
    lines: [
      '재난문자를 몇 번이고 다시 읽었다.',
      '엄마에게 전화를 걸었다. 신호가 가지 않았다. 다섯 번, 열 번.',
      { when: { flags: ['repliedMom'] }, text: '주말에 간다고 했는데.' },
      '회사 단톡방엔 "오늘은 전원 재택"이라는 공지가 올라왔다.',
      '~~재택이라니~~ 출근 안 해도 된다는 게 이렇게 무서울 줄은 몰랐다.',
      '창밖의 연기는 점점 짙어졌다.',
      '아침 7시, 관리실 스피커가 켜졌다.',
    ],
  },
  {
    before: 'supply', date: '2026년 11월 4일 수요일', weather: '비', dday: 'D+1',
    lines: [
      '대피 버스를 놓친 뒤로 하루 종일 집에만 있었다.',
      { when: { not: { flags: ['verandaChecked'] } }, text: '집이 털린 걸 보고 나서야, 15초 동안 챙긴 것이 내 전부라는 걸 알았다.' },
      { when: { flags: ['verandaChecked'] }, text: '털린 집에서 제일 먼저 한 일은, 도망칠 길을 찾는 것이었다.' },
      "정문의 군인들은 '단지 봉쇄'라는 말만 반복했다.",
      { when: { flags: ['protested'] }, text: '항의했던 사람들끼리 만든 단톡방이 생겼다.' },
      { when: { flags: ['sawOutside'] }, text: '철조망 너머에서 본 것이 자꾸 떠오른다.' },
      '뉴스는 같은 화면만 반복했다. "실내에 머무르십시오."',
      { when: { atLeast: { supply: 31 } }, text: '저녁은 라면. 찬장을 열 때마다 안심이 된다.' },
      { when: { below: { supply: 31 } }, text: '저녁은 가방에서 꺼낸 것 조금. 내일이 걱정이다.' },
      '밤이 되자 아파트 단톡방 알림이 멈추지 않았다.',
    ],
  },
  {
    before: 's3', date: '2026년 11월 5일 목요일', weather: '흐림', dday: 'D+2',
    lines: [
      { when: { flags: ['tookSupply'] }, text: '옥상의 보급 상자에서 {supplyItem}{을} 챙겼다. 다음 보급은 없었다.' },
      { when: { flags: ['knowsGym'] }, text: '라디오에서 들은 주소를 손바닥에 적었다. ○○고등학교 체육관.' },
      '어젯밤 1402호 쪽에서 무언가 쿵 넘어지는 소리가 났다.',
      { when: { not: { flags: ['leftChat'] } }, text: '아무도 단톡방에 그 얘기를 하지 않았다.' },
      { when: { flags: ['leftChat'] }, text: '단톡방을 나왔으니 다들 무슨 얘기를 하는지 모른다. 그게 더 무서웠다.' },
      { when: { flags: ['reporter'] }, text: '1402호 아주머니는 그 뒤로 단톡방에 한 번도 들어오지 않았다.' },
      { when: { atLeast: { supply: 31 } }, text: '라면으로 하루를 버텼다. 찬장이 조금씩 비어 간다.' },
      { when: { below: { supply: 31 } }, text: '이제 찬장에 남은 게 거의 없다.' },
      '오후 4시, 누군가 문을 두드렸다.',
    ],
  },
  {
    before: 's4', date: '2026년 11월 6일 금요일', weather: '맑음', dday: 'D+3',
    lines: [
      { when: { flags: ['harinParty'] }, text: '하린이가 내 침대에서 잠들었다. 나는 소파에서 현관문을 지켰다.' },
      { when: { flags: ['helpedKid'], not: { flags: ['harinParty'] } }, text: '하린이는 1301호 집에서 지내기로 했다. 헤어지기 전, 하린이가 작게 손을 흔들었다.' },
      { when: { flags: ['ignoredKid'] }, text: '하린이네 쪽은 하루 종일 조용했다. 생각하지 않으려고 했다.' },
      { when: { flags: ['sharedKid'] }, text: '라면은 반씩 나눴지만, 하린이를 집에 들이지는 않았다. 저녁에 1301호 문이 열리고 닫히는 소리가 들렸다.' },
      '아파트는 점점 조용해졌다. 복도 불은 밤새 꺼졌다 켜졌다를 반복했다.',
      '부산은 괜찮을까. 뉴스에서는 서울 얘기만 한다.',
      '새벽 2시 13분. 이상한 소리에 잠에서 깼다.',
    ],
  },
  {
    before: 'decision', date: '2026년 11월 8일 일요일', weather: '흐림', dday: 'D+5',
    lines: [
      '어제 저녁, 전기가 끊겼다. 오늘 아침엔 수도꼭지에서 물이 나오지 않았다.',
      { when: { status: ['scratched'] }, text: '팔의 긁힌 자국이 욱신거린다. 별일 아닐 거라고 생각하기로 했다.' },
      { when: { flags: ['barricade'] }, text: '현관을 막아 둔 신발장 덕분에 이틀은 푹 잤다.' },
      { when: { flags: ['chased'], not: { flags: ['doorBroken'] } }, text: '이제 현관문을 잠가도 잠이 오지 않는다.' },
      { when: { flags: ['doorBroken'] }, text: '신발장으로 막아 둔 현관 앞에서는 잠이 오지 않는다.' },
      '밤사이 정문의 군인들이 사라졌다. 철조망만 남았다.',
      '더는 여기 있을 수 없다.',
    ],
  },
  {
    before: 's6', date: '2026년 11월 11일 수요일', weather: '쌀쌀함', dday: 'D+8',
    lines: [
      { when: { not: { flags: ['lateStart'] } }, text: '체육관까지 4km. 그 4km를 사흘째 가고 있다.' },
      { when: { flags: ['lateStart'] }, text: '이틀을 더 버틴 대가로, 쉬지 않고 걸어야 했다.' },
      '낮에는 숨고, 해 질 녘에만 움직였다.',
      { when: { flags: ['withKongi'] }, text: '콩이가 앞장서 걷는다. 모퉁이마다 멈춰 서서 냄새를 맡고, 괜찮으면 꼬리를 흔든다.' },
      { when: { below: { supply: 1 } }, text: '마지막으로 제대로 먹은 게 언제인지 기억나지 않는다.' },
      '가방은 점점 가벼워지고, 발은 점점 무거워졌다.',
      '오후 6시, 셔터가 반쯤 내려간 편의점 불빛이 보였다.',
    ],
  },
  {
    before: 'watch', date: '2026년 11월 15일 일요일', weather: '첫눈', dday: 'D+12',
    lines: [
      { when: { flags: ['openedStore'] }, text: '창고에서 나온 통조림으로 사흘을 버텼다.' },
      { when: { flags: ['joinedGroup'] }, text: '편의점 무리와 지낸 지 나흘. 강 사장은 무뚝뚝하지만 밥은 꼬박꼬박 챙겨 줬다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '민재와 둘이 빈 사무실 건물에 숨어든 지 나흘째다.' },
      '창밖으로 첫눈이 내렸다. 이런 때에도 눈은 예쁘다.',
      { when: { flags: ['withKongi'] }, text: '콩이는 밤마다 문 앞을 지킨다. 누구보다 먼저 귀를 세운다.' },
      { when: { flags: ['wentAlone'] }, text: '혼자 가겠다고 한 건 나였다. 민재는 한 번도 그 얘기를 꺼내지 않았다.' },
      { when: { flags: ['shakyJoin'] }, text: '강 사장은 아직 나를 반쯤만 믿는 눈치다. 배급 때마다 내 몫을 한 번 더 세어 본다.' },
      '꿈에 엄마가 김치통을 들고 서 있었다.',
      '요즘 민재가 자꾸 등을 돌리고 잔다.',
    ],
  },
  {
    before: 's8', date: '2026년 11월 23일 월요일', weather: '맑음', dday: 'D+20',
    lines: [
      { when: { flags: ['leftFriend'] }, text: '민재가 떠난 뒤로 혼잣말이 늘었다.' },
      { when: { not: { flags: ['leftFriend'] } }, text: '민재의 기침은 멎었다. 아마도.' },
      { when: { items: ['radio'] }, text: '라디오에서 오늘 체육관 옥상으로 헬기가 온다고 했다.' },
      { when: { not: { items: ['radio'] } }, text: '마지막 재난문자에 적힌 날이 바로 오늘이다. 체육관 옥상으로 헬기가 온다.' },
      '~~무섭다.~~ 마지막 200m. 신발 끈을 두 번 묶었다.',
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
      '1401호 아저씨는 요즘 아주머니 혈압약 걱정뿐이다. 그 걱정이 아저씨를 버티게 하는 것 같다.',
    ],
  },
  {
    before: 'raid2', date: '2026년 11월 17일 화요일', weather: '흐림, 밤', dday: 'D+14',
    lines: [
      { when: { flags: ['helped1401'], not: { flags: ['lost1401'] } }, text: '1401호 아저씨가 아직 옆에 있다는 게 다행이다.' },
      { when: { flags: ['lost1401', 'helped1401'] }, text: '1401호 문 앞에 아주머니의 혈압약 통이 그대로 놓여 있다.' },
      { when: { flags: ['refused1401'] }, text: '그날 문을 열어 줬어야 했나, 자꾸 생각한다.' },
      '복도 불빛이 깜빡일 때마다, 그 안에 누가 있을지 더는 궁금하지 않다.',
    ],
  },
];

const JOURNAL_LINE_MS = 120;     // 일지 문장이 한 줄씩 나타나는 간격
const JOURNAL_NOTICE_MS = 800;   // "새 일지가 추가되었습니다" 알림 시간
const JOURNAL_NOTICE = '📓 새 일지가 추가되었습니다';
