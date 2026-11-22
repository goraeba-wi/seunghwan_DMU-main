// Z-DAY · 피날레(체육관 문 · 옥상 · ⑨ 헬기) · 엔딩 15개 · 에필로그 · 운명을 바꾼 순간
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 피날레 (11월 23일, D+20) ---------- */

const RESCUE_DAY = 20; // 구조 헬기가 오는 날 (11월 23일)

// 닫히는 체육관 문 (⑧ 생존 직후. ⑧ 에서 하린이 지하 통로를 골랐으면 건너뜀)
const GYM_DOOR = {
  time: '오전 11시 57분', image: 'gym', place: 'gym', mood: 'chase', moodFx: { intensity: 'max' },
  text: '체육관 문이 닫히고 있다! 안에서 누군가 외친다. "빨리!" 등 뒤로 좀비들이 발을 끄는 소리가 바짝 따라붙는다.',
  radioText: '조명탄을 본 구조대원들이 문 앞으로 뛰쳐나와 엄호했다.',
  success: '문이 닫히기 직전, 굴러 들어갔다.',
  fail: { effects: { health: -20 }, addStatus: 'scratched', text: '닫히는 문틈으로 몸을 비틀어 넣었다. 팔이 화끈거렸다.' },
  check: { stat: 'stamina', target: 50 }, // ⚙️ 시간 제한 끄기면 미니게임 대신 이 판정
  noon: { text: '정오까지 3분. 수첩의 글씨가 떠올랐다.', goalScale: 0.7, target: 40 }, // 빈 텐트 수첩을 읽었으면 (noonClue)
};

// 달리기 미니게임 설정 (미니게임 엔진의 run 타입: js/minigames.js)
//  한 번에 가는 거리 = baseStep + 숨겨진 체력 × perStat (❤️ 건강이 lowHealthAt 이하면 × lowHealthMul)
const RUN_GAME = {
  seconds: 6, goal: 100, baseStep: 2.2, perStat: 0.022,
  lowHealthAt: 30, lowHealthMul: 0.8,
  batBoost: 15,  // 🏏 밀쳐내기 1회: 이만큼 앞으로
  introMs: 1000, // 시작 전 안내
  verdictMs: 900,
};

// 옥상으로 (연결 장면, 선택지 없음)
const ROOF = {
  time: '낮 12시 5분', image: 'gym', place: 'gym', mood: 'warm',
  text: '옥상 문을 열자 바람이 쏟아졌다. 하늘에서 헬기 소리가 내려온다.',
};

// ⑨ 헬기 (시간 제한 10초). ending: 고른 선택이 어느 엔딩으로 가는지 (endingFor 참고)
const HELI = {
  day: RESCUE_DAY, time: '낮 12시 10분', image: 'heli', place: 'roof', mood: 'warm',
  text: [
    '체육관 옥상, 헬기가 내려앉았다. 프로펠러 바람에 눈을 뜰 수 없다.',
    '조종사가 외친다. "한 명만 더 탈 수 있습니다! 10초 안에 정하세요!"',
    '다리를 다친 민재가 당신을 본다.',
    { when: { flags: ['withHarin'] }, text: '하린이가 내 손을 꼭 잡고 헬기를 올려다본다.' },
  ],
  variants: [{
    when: { flags: ['leftFriend'] },
    text: [
      '체육관 옥상, 헬기가 내려앉았다. 프로펠러 바람에 눈을 뜰 수 없다.',
      '조종사가 외친다. "한 명만 더 탈 수 있습니다! 10초 안에 정하세요!"',
      { when: { not: { flags: ['joinedGroup', 'withHarin'] } }, text: '당신 주변엔 아무도 없다. 옆에서 낯선 아이가 울고 있다.' },
      { when: { flags: ['withHarin'], not: { flags: ['joinedGroup'] } }, text: '민재는 없다. 하린이가 내 손을 꼭 잡고 헬기를 올려다본다.' },
      { when: { flags: ['joinedGroup'] }, text: '민재는 없다. 강 사장 무리는 아래층 계단을 지키고 있다. 옆에서 낯선 아이가 울고 있다.' },
    ],
  }, {
    // ⑧ 에서 민재를 두고 혼자 달렸으면: 민재가 어떻게 왔는지
    when: { flags: ['ranAlone'] },
    text: [
      '체육관 옥상, 헬기가 내려앉았다. 프로펠러 바람에 눈을 뜰 수 없다.',
      '조종사가 외친다. "한 명만 더 탈 수 있습니다! 10초 안에 정하세요!"',
      { when: { flags: ['joinedGroup'] }, text: '다리를 다친 민재가 당신을 본다. 강 사장 무리가 업어서 들여왔다고 했다. 민재는 그 얘기를 하지 않았다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '다리를 다친 민재가 당신을 본다. 무릎과 손바닥이 다 까져 있다. 혼자 기어서 문을 넘었다고 했다.' },
    ],
  }],
  timeLimit: { seconds: 10, effects: {}, resultText: '망설이는 사이, 헬기는 떠났다.', ending: 'timeout' },
  choices: [
    { text: '내가 탄다', ending: 'board' },
    {
      text: '민재에게 자리를 양보한다', ending: 'yield',
      variants: [{ when: { flags: ['leftFriend', 'withHarin'] }, text: '하린이에게 자리를 양보한다' }, { when: { flags: ['leftFriend'] }, text: '울고 있는 아이에게 자리를 양보한다' }],
    },
    { text: '강 사장과 남아 체육관을 지킨다', ending: 'stay', requires: { flags: ['joinedGroup'], atLeast: { coop: 60 } } },
  ],
};

/* ---------- 엔딩 15개 ----------
 *  result: rescued(구조 성공) · survived(생존) · dead(사망)   stars: 희귀도 ⭐1~5
 *  사망 엔딩 8개는 사인(DEATH_CAUSES)과 같은 id · 이름 · 마지막 문구 · 힌트
 */
const ENDING_RESULTS = {
  rescued:  { label: '구조 성공', badge: '🚁 구조 성공' },
  survived: { label: '생존',     badge: '🕯️ 생존' },
  dead:     { label: '사망',     badge: '💀 사망' },
};

const ENDINGS = {
  nextHeli:   { name: '다음 헬기',        emoji: '🌅', result: 'survived', stars: 5,
    text: '다음 날 아침, 헬기 세 대가 왔다. 맨 앞 헬기에서 내린 간호사가 하린이의 이름을 불렀다.' },
  catAndMe:   { name: '고양이와 나',      emoji: '🐱', result: 'rescued', stars: 4,
    text: '헬기가 떠오르자 가방 속에서 작게 야옹, 소리가 났다. 처음부터 끝까지, 혼자가 아니었다.' },
  republic:   { name: '체육관 공화국',    emoji: '🏰', result: 'survived', stars: 3,
    text: '6개월 뒤, 체육관은 작은 마을이 되었다. 나는 이장이 되었다.' },
  lone:       { name: '혼자 남은 생존자', emoji: '🐺', result: 'rescued', stars: 3,
    text: '살았다. 축하해 줄 사람은 없었다.' },
  leftFirst:  { name: '먼저 떠난 사람',   emoji: '🚁', result: 'rescued', stars: 2,
    text: '창밖으로 민재가 손을 흔들었다. 웃고 있었는지는 모르겠다.' },
  leftBehind: { name: '남겨진 사람들',    emoji: '🕯️', result: 'survived', stars: 2,
    text: '헬기 소리가 멀어졌다. 체육관의 밤은 길었다. 그래도, 살아 있었다.' },
  quarantine: { name: '검역',             emoji: '🧟', result: 'dead', stars: 4,
    text: '헬기 앞 검역관이 내 팔을 보고 멈췄다. {when}의 그 상처였다.',
    hint: '상처는 작을 때 치료해야 한다.' },
};
// 사망 엔딩 8개: 기존 사인을 그대로 엔딩으로
const DEATH_ENDING_EMOJI = {
  neighbor: '🚪', curiosity: '✋', darkness: '🌑', chase: '🏃', starvation: '🍽️', exhaustion: '🛌', loyalty: '🎗️', unfit: '🫁',
};
Object.entries(DEATH_CAUSES).forEach(([id, c]) => {
  ENDINGS[id] = { name: c.name, emoji: DEATH_ENDING_EMOJI[id] || '💀', result: 'dead', stars: 1, text: c.finalText, hint: c.hint };
});
// 도감 순서 (희귀도 높은 순 → 사망)
const ENDING_ORDER = ['nextHeli', 'catAndMe', 'quarantine', 'republic', 'lone', 'leftFirst', 'leftBehind',
  'neighbor', 'curiosity', 'darkness', 'chase', 'starvation', 'exhaustion', 'loyalty', 'unfit'];

// 검역 엔딩 문구의 {when}: 상처가 생긴 때
const SCRATCH_WHEN = { door: '11월 6일 새벽', gym: '체육관 문 앞' };

// 일지 마지막 장 · 도장
const FINAL_JOURNAL = {
  survivedLine: '살아남았다.',
  quarantineLine: '펜을 내려놓는다.',
  stamps: { rescued: '구조 성공', survived: '생존', dead: '사망' },
};

// "그 후…" (rescued · survived 만. 맞는 것만 이 순서로 최대 4줄)
const EPILOGUE_MAX = 4;
function epilogueLines() {
  const id = state.endingId;
  const has = (f) => state.flags.includes(f);
  const out = relationEpilogueLines(); // 관계 줄이 먼저 (4줄 안에서 우선)
  // 민재 (가족사진을 들었고 민재가 헬기를 탔으면 딸 이야기가 먼저)
  if (has('heardPhoto') && !has('leftFriend') && ['yield', 'stay'].includes(state.heliChoice)) out.push('민재는 대전에서 딸을 다시 만났다. 사진 속 빠진 앞니 자리에 새 이가 나 있었다고 했다.');
  if (has('leftFriend')) out.push('먼저 간다던 민재의 이름은, 다른 대피소 명단에 있었다.');
  else if (['yield', 'stay'].includes(state.heliChoice)) out.push('민재는 그날의 헬기를 평생 잊지 못했다. 자리를 양보한 사람의 얼굴도.');
  else if (state.heliChoice === 'board') out.push('민재의 소식은 그 뒤로 들리지 않았다.');
  if (id === 'republic') out.push('체육관 공화국의 장부는 내가 맡았다. 회사에서 하던 일 그대로였다.');
  // 하린
  if (has('withHarin') && id !== 'nextHeli') out.push('하린이는 다음 헬기에서 엄마를 만났다. 간호사 가운을 입은 채 달려왔다고 했다.');
  else if (has('helpedKid') && id !== 'nextHeli') out.push('하린이는 1301호 가족과 함께 다음 헬기를 기다렸다.');
  else if (has('ignoredKid')) out.push('그 문 너머의 아이가 어떻게 되었는지, 끝내 알지 못했다.');
  // 강 사장
  if (has('joinedGroup')) out.push('강 사장은 체육관에 매점을 열었다. 외상은 안 된다고 했다.');
  // 1402호
  if (has('reporter')) out.push('1402호 아주머니는 끝까지 나를 용서하지 않았다.');
  // 고양이
  if (state.items.includes('cat') && ENDINGS[id].result === 'rescued') out.push('고양이는 헬기 안에서 내내 잤다.');
  else if (state.lostItems.includes('cat')) out.push('골목으로 사라진 고양이를 가끔 꿈에서 본다.');
  return out.slice(0, EPILOGUE_MAX);
}

// 운명을 바꾼 순간: 이 플래그를 만든 선택을 기록
const MOMENT_FLAGS = ['helpedKid', 'ignoredKid', 'reporter', 'joinedGroup', 'leftFriend', 'radioCall', 'barricade', 'lateStart', 'harinTunnel'];
// 엔딩마다 특히 중요한 순간 (점수를 더 줌)
const ENDING_KEYS = {
  nextHeli: ['helpedKid', 'joinedGroup'], republic: ['joinedGroup'], lone: ['leftFriend'],
  catAndMe: ['cat'], quarantine: ['scratch'], leftFirst: ['radioCall'], leftBehind: ['helpedKid'],
};

const DEX_KEY = 'zday-endings'; // 엔딩 도감 · 최고 기록 (localStorage)

/* ---------- ⑨ 헬기 작별 장면 (고른 직후 · 시간 초과면 없음) ----------
 *  pick(state) 로 어느 장면인지 고름. lines 는 조건 줄 가능 (when). 한 줄씩 천천히 나타나고 마지막에 버튼 하나
 */
const FAREWELLS = {
  yieldMinjae: {
    lines: [
      '"같이 가자." 민재가 손을 잡아끈다. 당신은 고개를 젓고, 민재를 헬기 쪽으로 민다.',
      { when: { flags: ['gaveMeds'] }, text: '"그때 그 약… 이 빚은 갚을 수가 없겠다."' },
      '"…꼭 다음 헬기 타. 약속해."',
    ],
    button: '손을 놓는다',
    // 민재의 신뢰에 따라 (farewellOf): high 는 lines 뒤에 한 줄, low 는 lines 를 바꿈
    high: { add: '민재가 헬기 문틈으로 주먹을 내밀었다. 당신도 주먹을 맞댔다.' },
    low: { lines: ['민재는 잠시 당신을 보다가, 아무 말 없이 헬기에 올랐다. 고맙다는 말은 끝내 듣지 못했다.'], button: '손을 놓는다' },
    photo: '민재가 지갑 속 사진을 꺼내 한 번 보고, 다시 넣었다.', // 하루 카드 "가족사진" 을 들었으면 (heardPhoto)
    photoLast: '"대전부터 갈게. 딸한테 꼭 네 얘기 할게."', // heardPhoto 면 맨 마지막 줄
  },
  yieldHarin: {
    lines: ['하린이가 헬기 창문에 작은 손바닥을 댄다.', '"꼭 다음 헬기 타요. 약속이에요."'],
    button: '손을 흔든다',
  },
  yieldChild: {
    lines: ['아이가 헬기 창문에 작은 손바닥을 댄다. 이름도 모르는 아이였다.'],
    button: '손을 흔든다',
  },
  boardCat: {
    lines: ['가방 속에서 고양이가 몸을 웅크린다. 창밖으로 남겨진 사람들이 점점 작아진다.'],
    button: '고양이를 안는다',
    // 민재가 있을 때 (leftFriend 아님) 신뢰에 따라 맨 앞에 한 줄
    high: { before: '민재가 가방 속 고양이를 보고 웃었다. "걔 잘 챙겨."' },
    low: { before: '민재는 가방을 한 번 보고, 아무 말도 하지 않았다.' },
  },
  boardMinjae: {
    lines: [
      '민재가 목발을 짚은 채 손을 흔든다. "가. 뒤돌아보지 말고."',
      { when: { flags: ['sosMinjae'] }, text: '"발표 날 노트북, 이걸로 퉁 치자."' },
      '헬기 문이 닫히기 직전, 민재가 웃었다.',
    ],
    button: '창밖을 본다',
    high: { add: '민재가 목발을 들어 크게 흔들었다. 끝까지 웃고 있었다.' },
    low: { lines: ['민재는 고개를 돌렸다. 헬기가 떠오르는 동안 한 번도 이쪽을 보지 않았다.'], button: '창밖을 본다' },
  },
  boardAlone: {
    lines: ['창밖으로 체육관 옥상이 작아진다. 손을 흔들어 줄 사람은 없었다.'],
    button: '눈을 감는다',
  },
  stay: {
    lines: [
      { when: { not: { flags: ['leftFriend'] } }, text: '민재를 헬기에 태워 보내자, 강 사장이 어깨를 툭 친다. "잘했어. 여기도 누군가는 지켜야지."' },
      { when: { flags: ['leftFriend'] }, text: '헬기가 떠오르자, 강 사장이 어깨를 툭 친다. "잘했어. 여기도 누군가는 지켜야지."' },
    ],
    button: '헬기를 올려다본다',
  },
};
function farewellKey() {
  const c = state.heliChoice;
  const alone = state.flags.includes('leftFriend');
  if (c === 'yield') return alone ? (state.flags.includes('withHarin') ? 'yieldHarin' : 'yieldChild') : 'yieldMinjae';
  if (c === 'stay') return 'stay';
  if (c === 'board') {
    if (state.items.includes('cat')) return 'boardCat';
    return alone ? 'boardAlone' : 'boardMinjae';
  }
  return null; // 시간 초과 · 사망
}

// 작별 장면의 줄 · 버튼 (민재의 신뢰: 4 이상 high · 1 이하 low · 그 사이는 그대로)
function farewellOf(key) {
  const f = FAREWELLS[key];
  const tier = trustTier();
  const v = state.flags.includes('leftFriend') ? null : tier === 'high' ? f.high : tier === 'low' ? f.low : null;
  const lines = [...((v && v.lines) || f.lines)];
  if (v && v.before) lines.unshift(v.before);
  if (f.photo && state.flags.includes('heardPhoto')) lines.push(f.photo);
  if (v && v.add) lines.push(v.add);
  if (f.photoLast && state.flags.includes('heardPhoto')) lines.push(f.photoLast);
  return { lines, button: (v && v.button) || f.button };
}

/* ---------- 숨겨진 관계 점수 ----------
 *  minjae: 민재의 신뢰 (0~5, 시작 1). 몰래 거리를 두면(leftFriend) 0
 *  harin:  하린이와의 유대 (0~3, 시작 0)
 *  선택지 · 하루 카드 · 미니게임 결과의 rel: { minjae: +1 } 로 바뀜 (addRel). 이야기만 바꾸고 엔딩 조건 · 밸런스에는 쓰지 않음
 */
const REL = {
  minjae: { start: 1, max: 5, label: '민재' },
  harin:  { start: 0, max: 3, label: '하린이' },
};

function trustTier() {
  const t = relOf('minjae');
  return t >= 4 ? 'high' : t <= 1 ? 'low' : 'mid';
}

// 일지 마지막 장의 관계 줄 (생존 계열 엔딩, 마지막 문구 앞)
function relationJournalLines() {
  const out = [];
  const alone = state.flags.includes('leftFriend');
  const t = relOf('minjae');
  if (!alone && t >= 4) out.push('20일 동안 내 옆에는 민재가 있었다. 혼자였다면 버티지 못했을 것이다.');
  else if (!alone && t <= 1) out.push('민재와 나 사이에는 끝내 무언가가 남았다.');
  const h = relOf('harin');
  if (h >= 2) out.push('하린이가 그려 준 그림을 아직 가방에 넣고 다닌다.');
  else if (h === 0 && state.flags.includes('ignoredKid')) out.push('가끔 그 문 두드리는 소리가 꿈에 나온다.');
  return out;
}

// "그 후…" 의 관계 줄 (기존 줄보다 앞에)
function relationEpilogueLines() {
  const out = [];
  if (relOf('harin') >= REL.harin.max) out.push('몇 해 뒤, 서툰 글씨의 편지가 왔다. \'그때 라면 끓여 준 사람에게. 엄마를 다시 만났어요.\'');
  const minjaeLived = ['yield', 'stay'].includes(state.heliChoice); // 민재가 헬기에 탄 결말
  if (relOf('minjae') >= REL.minjae.max && minjaeLived) out.push('민재는 매년 11월 23일이면 전화를 건다. 별말 없이, 그냥 안부만.');
  return out;
}

// 결과 화면 "🔒 다른 선택을 했다면…": 이번 판과 다르게 골랐으면 열렸을 엔딩 중 도감에 없는 것 하나 (위에서부터)
const ROADS_NOT_TAKEN = [
  { when: () => state.flags.includes('ignoredKid'), endings: ['nextHeli'], text: '🔒 그날 하린이의 문을 열었다면…' },
  { when: () => !state.flags.includes('joinedGroup'), endings: ['republic', 'nextHeli'], text: '🔒 편의점의 낯선 사람들을 믿었다면…' },
  { when: () => state.flags.includes('leftFriend'), endings: ['leftFirst'], text: '🔒 그날 밤 민재의 기침을 모른 척하지 않았다면…' },
  { when: () => !state.items.includes('cat'), endings: ['catAndMe'], text: '🔒 15초 동안 소파 위의 고양이를 봤다면…' },
];
function roadNotTaken(dex) {
  const r = ROADS_NOT_TAKEN.find((x) => x.when() && x.endings.some((id) => !dex.found[id]));
  return r ? r.text : null;
}

/* ---------- 부산의 엄마 (P4 답장 repliedMom) ----------
 *  구조 · 생존: 일지 마지막 장, 도장 전에 (관계 줄 뒤, 마지막 문구 앞)
 *  사망(검역 포함): 일지가 끊긴 뒤 검은 화면에 한 줄씩 (renderEpilogue)
 */
const MOM_ENDING = {
  rescued: [
    '헬기 안에서 처음으로 신호가 잡혔다. 떨리는 손으로 전화를 걸었다. \'…여보세요?\'',
    { when: { flags: ['repliedMom'] }, text: '\'엄마, 주말에 간다고 했잖아. 좀 늦었어.\'' },
    { when: { not: { flags: ['repliedMom'] } }, text: '그날 밤, 답장을 했어야 했다.' },
  ],
  survived: ['구조대 무전기를 빌려 부산 대피소에 짧은 메시지를 남겼다. \'살아 있어. 조금만 기다려.\''],
  nextHeli: ['다음 날, 나도 헬기에 올랐다. 부산까지는 세 시간이 걸린다고 했다.'],
  dead: [
    '이 일지는 11월 30일, 구조대에게 발견되었다.',
    { when: () => relOf('harin') >= 2, text: '일지를 주운 건 하린이였다. 하린이는 마지막 장까지 다 읽었다.' },
    '한 달 뒤, 일지는 부산의 한 주소로 전해졌다.',
    { when: { flags: ['repliedMom'] }, text: '마지막 장 사이에 \'주말에 갈게\'라는 메시지를 캡처한 사진이 끼워져 있었다.' },
  ],
};
function momLines(endingId) {
  const res = ENDINGS[endingId].result;
  const list = endingId === 'nextHeli' ? MOM_ENDING.nextHeli : MOM_ENDING[res];
  return list.filter((l) => typeof l === 'string' || (typeof l.when === 'function' ? l.when() : meets(l.when)))
    .map((l) => (typeof l === 'string' ? l : l.text));
}

/* ---------- 생존자 칭호 (결과 화면 · 공유 · 결과 이미지 카드) ----------
 *  이번 판 선택으로 정해지는 이름 하나. 위에서부터 먼저 맞는 것
 */
const SURVIVOR_TITLES = [
  { when: (id) => id === 'catAndMe', title: '끝까지 고양이를 놓지 않은 사람' },
  { when: (id) => id === 'nextHeli', title: '모두의 내일을 지킨 사람' },
  { when: () => state.heliChoice === 'yield' && !state.flags.includes('leftFriend') && relOf('minjae') >= 4, title: '끝까지 손을 놓지 않은 사람' },
  { when: () => relOf('harin') >= REL.harin.max, title: '라면을 나눈 사람' },
  { when: (id) => id === 'lone', title: '혼자를 택한 사람' },
  { when: (id) => id === 'republic', title: '체육관에 남아 마을을 세운 사람' },
  { when: (id, dead) => !dead && state.flags.includes('consoleJoin'), title: '게임기로 살아남은 사람' },
  { when: () => state.flags.includes('openedDelivery'), title: '치킨을 기다린 사람' },
  { when: (id, dead) => !dead && state.flags.includes('lateStart'), title: '물 없이 이틀을 버틴 사람' },
  { when: () => state.flags.includes('openedStore'), title: '자물쇠를 연 사람' },
  { when: () => state.flags.includes('kongi'), title: '콩이와 함께 걸은 사람' },
  { when: (id) => id === 'quarantine', title: '마지막 문 앞에서 멈춘 사람' },
  { when: (id, dead) => dead && relOf('harin') >= 2, title: '기록을 남긴 사람' },
  { when: (id, dead) => dead, title: () => `${dateLabel(state.day)}까지 버틴 사람` },
  { when: () => state.flags.includes('repliedMom'), title: '약속을 지키러 가는 사람' },
  { when: () => true, title: '20일을 버틴 사람' },
];
function survivorTitle(id) {
  const dead = ENDINGS[id].result === 'dead';
  const t = SURVIVOR_TITLES.find((x) => x.when(id, dead)).title;
  return typeof t === 'function' ? t() : t;
}
