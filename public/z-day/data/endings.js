// Z-DAY · 피날레(체육관 문 · 옥상 · ⑨ 헬기) · 엔딩 20개 · 에필로그 · 운명을 바꾼 순간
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
  // 피하며 달리기 (js/minigames.js run): 초당 거리 speed · 제한 시간 = seconds × dodgeTime · 장애물이 다가오는 시간 dodgeWindow(ms)
  //  능력치 50 기준. 능력치 1 차이마다 속도 speedStat · 다가오는 시간 windowStat · 간격 gapStat 만큼만 (차이 폭을 작게)
  speed: 16.5, speedStat: 0.001, dodgeTime: 1.18, dodgeWindow: 700, windowStat: 0.008,
  gapBase: 900, gapRand: 700, gapStat: 0.003, firstGap: 700, cueShow: 1.1, // cueShow: 다가오는 동안 이 비율까지 화살표를 보여 줌 (1 이상이면 장애물이 사라질 때까지, 화면 표시만)
  slowMs: 1500, slowMul: 0.5, // 틀리거나 늦으면 이만큼 느려짐
  perfectSlack: 0.16, minSlack: 0.06, // 모두 피했을 때 도착 시간에 더하는 여유 비율 (짐이 무거우면 × 짐 배수, 최소 minSlack)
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
    '조종사가 외친다. "두 자리 남았습니다! 10초 안에 정하세요!"',
    '다리를 다친 민재가 당신을 본다.',
    { when: { flags: ['withHarin'] }, text: '하린이가 내 손을 꼭 잡고 헬기를 올려다본다.' },
  ],
  variants: [{
    when: { flags: ['leftFriend'] },
    text: [
      '체육관 옥상, 헬기가 내려앉았다. 프로펠러 바람에 눈을 뜰 수 없다.',
      '조종사가 외친다. "두 자리 남았습니다! 10초 안에 정하세요!"',
      { when: { not: { flags: ['joinedGroup', 'withHarin'] } }, text: '당신 주변엔 아무도 없다. 옆에서 낯선 아이가 울고 있다.' },
      { when: { flags: ['withHarin'], not: { flags: ['joinedGroup'] } }, text: '민재는 없다. 하린이가 내 손을 꼭 잡고 헬기를 올려다본다.' },
      { when: { flags: ['joinedGroup'] }, text: '민재는 없다. 강 사장 무리는 아래층 계단을 지키고 있다. 옆에서 낯선 아이가 울고 있다.' },
    ],
  }, {
    // ⑧ 에서 민재를 두고 혼자 달렸으면: 민재가 어떻게 왔는지
    when: { flags: ['ranAlone'] },
    text: [
      '체육관 옥상, 헬기가 내려앉았다. 프로펠러 바람에 눈을 뜰 수 없다.',
      '조종사가 외친다. "두 자리 남았습니다! 10초 안에 정하세요!"',
      { when: { flags: ['joinedGroup'] }, text: '다리를 다친 민재가 당신을 본다. 강 사장 무리가 업어서 들여왔다고 했다. 민재는 그 얘기를 하지 않았다.' },
      { when: { not: { flags: ['joinedGroup'] } }, text: '다리를 다친 민재가 당신을 본다. 무릎과 손바닥이 다 까져 있다. 혼자 기어서 문을 넘었다고 했다.' },
    ],
  }],
  timeLimit: { seconds: 10, effects: {}, resultText: '망설이는 사이, 헬기는 떠났다.', ending: 'timeout' },
  // 주인공 + 동료가 3 이하면 다 같이, 넘으면 누구를 남길지 (SEAT_PICK). 자리를 양보하면 진엔딩 · 옥상의 밤
  choices: [
    { text: '모두 함께 탄다', ending: 'all', requires: { not: { flags: ['partyBig'] } } },
    { text: '한 명을 남기고 탄다', ending: 'leave', setsFlag: 'leaveOne', requires: { flags: ['partyBig'] } },
    {
      text: '내 자리를 양보하고 남는다', ending: 'yield',
      variants: [
        { when: { flags: ['withMinjae'] }, text: '민재에게 자리를 양보하고 남는다' },
        { when: { flags: ['withHarin'] }, text: '하린이에게 자리를 양보하고 남는다' },
        { when: { flags: ['leftFriend'] }, text: '울고 있는 아이에게 자리를 양보한다' },
      ],
    },
  ],
};

/* ---------- 엔딩 20개 ----------
 *  result: rescued(구조 성공) · survived(생존) · dead(사망)   stars: 희귀도 ⭐1~5   dest: 목적지 갈래
 *  🚁 체육관 4 · ⛴️ 한강 4 · 🛂 검문소 3 (검역은 어느 목적지든 마지막 관문) · 🏠 지킨다 3 · 💀 사망 6
 */
const ENDING_RESULTS = {
  rescued:  { label: '구조 성공', badge: '🚁 구조 성공' },
  survived: { label: '생존',     badge: '🕯️ 생존' },
  dead:     { label: '사망',     badge: '💀 사망' },
};

const ENDINGS = {
  allAboard:     { name: '다 같이',          emoji: '🚁', result: 'rescued', stars: 3, dest: 'gym',
    text: '좁은 헬기 안, 모두의 어깨가 맞닿아 있었다.' },
  seatLeft:      { name: '남겨진 자리',      emoji: '💺', result: 'rescued', stars: 2, dest: 'gym',
    text: '창밖에서 손을 흔드는 얼굴이 점점 작아졌다.' },
  nextHeli:      { name: '다음 헬기',        emoji: '🌅', result: 'survived', stars: 5, dest: 'gym',
    text: '다음 날 아침, 헬기 세 대가 왔다. 맨 앞 헬기에서 내린 간호사가 하린이의 이름을 불렀다.' },
  roofNight:     { name: '옥상의 밤',        emoji: '🌃', result: 'survived', stars: 2, dest: 'gym',
    text: '헬기 소리가 멀어졌다. 그래도 살아 있었다.' },
  kimchi:        { name: '김치통',           emoji: '🥬', result: 'rescued', stars: 4, dest: 'river',
    text: '부두에 엄마가 서 있었다. 김치통을 들고.' },
  lateReply:     { name: '늦은 답장',        emoji: '✉️', result: 'rescued', stars: 3, dest: 'river',
    text: '엄마는 대피소 명단에 있었다. 답장 못 한 그날 밤 얘기부터 했다.' },
  kongiSea:      { name: '콩이의 바다',      emoji: '🐕', result: 'rescued', stars: 4, dest: 'river',
    text: '갑판에서 콩이가 처음으로 바다를 보고 짖었다.' },
  boatGone:      { name: '떠나는 배',        emoji: '⛴️', result: 'rescued', stars: 3, dest: 'river',
    text: '배가 강 한가운데로 멀어졌다. 닷새 뒤, 체육관 옥상에서 마지막 헬기에 올랐다.' },
  camp:          { name: '격리 캠프',        emoji: '⛺', result: 'rescued', stars: 2, dest: 'checkpoint',
    text: '하얀 텐트 안은 안전했다. 같이 온 사람들은 다른 줄에 섰다.' },
  petLeft:       { name: '두고 온 것',       emoji: '🐾', result: 'rescued', stars: 3, dest: 'checkpoint',
    text: '철조망 너머에서 작은 울음소리가 오래 들렸다.' },
  quarantine:    { name: '검역',             emoji: '🧟', result: 'dead', stars: 4, dest: 'checkpoint',
    text: '검역관이 내 팔을 보고 멈췄다. {when}의 그 상처였다.',
    hint: '상처는 작을 때 치료해야 한다.' },
  ourTown:       { name: '우리 동네',        emoji: '🏘️', result: 'survived', stars: 3, dest: 'stay',
    text: '6개월 뒤, 아파트는 작은 마을이 되었다. 나는 이장이 되었다.' },
  lastBarricade: { name: '마지막 바리케이드', emoji: '🚪', result: 'survived', stars: 3, dest: 'stay',
    text: '문을 지켰다. 대신 한 사람이 돌아오지 못했다.' },
  alone15:       { name: '혼자 남은 15층',   emoji: '🏢', result: 'survived', stars: 4, dest: 'stay',
    text: '구조대가 문을 두드린 건 41일째였다.' },
};
// 사망 엔딩 6개: 기존 사인 (과한 의리 · 운동 부족은 추격으로 묶음, 문장은 그 사인의 것을 씀)
const DEATH_ENDING_EMOJI = { neighbor: '🚪', curiosity: '✋', darkness: '🌑', chase: '🏃', starvation: '🍽️', exhaustion: '🛌' };
const DEATH_ALIAS = { loyalty: 'chase', unfit: 'chase' };
Object.keys(DEATH_ENDING_EMOJI).forEach((id) => {
  const c = DEATH_CAUSES[id];
  ENDINGS[id] = { name: c.name, emoji: DEATH_ENDING_EMOJI[id], result: 'dead', stars: 1, text: c.finalText, hint: c.hint };
});
// 엔딩 도감: 목적지별 3칸씩 12칸 (진엔딩 '다음 헬기'는 체육관 칸) + 사망 기록 6칸은 따로
//  엔딩이 정해지는 조건은 그대로이고, 도감에서만 비슷한 결말을 한 칸으로 묶음 (ENDING_VARIANT: 그 칸의 다른 모습)
const DEX_GROUPS = [
  { key: 'gym', label: '🚁 체육관', ids: ['allAboard', 'seatLeft', 'nextHeli'] },
  { key: 'river', label: '⛴️ 한강', ids: ['kimchi', 'lateReply', 'boatGone'] },
  { key: 'checkpoint', label: '🛂 검문소', ids: ['camp', 'petLeft', 'quarantine'] },
  { key: 'stay', label: '🏠 남아서 지킨다', ids: ['ourTown', 'lastBarricade', 'alone15'] },
];
const ENDING_VARIANT = { roofNight: 'seatLeft', kongiSea: 'lateReply' }; // 옥상의 밤 → 남겨진 자리 칸 · 콩이의 바다 → 늦은 답장 칸
const ENDING_ORDER = DEX_GROUPS.flatMap((g) => g.ids); // 도감에서 세는 12칸
const DEATH_ORDER = ['neighbor', 'curiosity', 'darkness', 'chase', 'starvation', 'exhaustion']; // 사망 기록
function endingSlot(id) {
  return ENDING_VARIANT[id] || id;
}
// 이 칸(또는 그 칸의 다른 모습)을 본 적 있는지
function slotFound(dex, slot) {
  return !!dex.found[slot] || Object.keys(ENDING_VARIANT).some((v) => ENDING_VARIANT[v] === slot && dex.found[v]);
}
// 아직 못 본 엔딩: "??? · 하린이와 관련된 결말" 처럼 인물 · 장소만 살짝 (도감 · 결과 화면 실마리)
const ENDING_TEASE = {
  nextHeli: '하린이와 관련된 결말', kimchi: '엄마와 관련된 결말', kongiSea: '콩이와 관련된 결말', alone15: '15층에서',
  quarantine: '마지막 관문에서', allAboard: '헬기 안에서', lateReply: '한강에서', boatGone: '선착장에서',
  petLeft: '반려동물과 관련된 결말', ourTown: '아파트에 남아서', lastBarricade: '이웃과 관련된 결말', camp: '검문소에서',
  seatLeft: '헬기의 마지막 자리', roofNight: '체육관 옥상에서', neighbor: '이웃집 문 앞에서', curiosity: '열면 안 되는 문',
  darkness: '어둠 속에서', chase: '쫓기다가', starvation: '빈 찬장 앞에서', exhaustion: '쉬지 못한 끝에',
};
function endingTease(id) {
  return `??? · ${ENDING_TEASE[id] || '아직 모르는 결말'}`;
}

// 예전 도감 기록 → 새 엔딩
const OLD_ENDINGS = { catAndMe: 'allAboard', lone: 'allAboard', leftFirst: 'seatLeft', leftBehind: 'roofNight', republic: 'ourTown', loyalty: 'chase', unfit: 'chase' };

// 검역 엔딩 문구의 {when}: 상처가 생긴 때
const SCRATCH_WHEN = { door: '11월 6일 새벽', gym: '체육관 문 앞' };

// 일지 마지막 장 · 도장
const FINAL_JOURNAL = {
  survivedLine: '살아남았다.',
  quarantineLine: '펜을 내려놓는다.',
  stamps: { rescued: '구조 성공', survived: '생존', dead: '사망' },
};

// "그 후…" (rescued · survived 만. 관계 줄 → 동료별 한 줄 → 이웃 · 최대 5줄)
const EPILOGUE_MAX = 5;
function epilogueLines() {
  const id = state.endingId;
  const has = (f) => state.flags.includes(f);
  // 주요 인물 네 명: 민재 · 하린이 (동료 줄 + 관계 줄) → 엄마 → 박 씨 아저씨
  const people = [...companionEpilogue(id), ...relationEpilogueLines()];
  const main = [...people.slice(0, 3), momEpilogue(id), parkEpilogue()].filter(Boolean);
  // 조연은 한 줄까지
  const side = [];
  if (has('ignoredKid') && !has('helpedKid')) side.push('그 문 너머의 아이가 어떻게 되었는지, 끝내 알지 못했다.');
  else if (has('joinedGroup') && ENDINGS[id].dest === 'gym') side.push('강 사장은 체육관에 매점을 열었다. 외상은 안 된다고 했다.');
  else if (has('reporter')) side.push('1402호 아주머니는 끝까지 나를 용서하지 않았다.');
  // 상황 꾸러미의 에필로그 한 줄 (data/situations.js)
  const sit = typeof SIT_EPILOGUE === 'undefined' ? [] : SIT_EPILOGUE.filter((x) => has(x.flag) && (!x.when || x.when())).map((x) => x.text);
  return [...main, ...side.slice(0, 1), ...sit.slice(0, 1)].slice(0, EPILOGUE_MAX);
}

// 엄마의 소식 (한강 결말은 엄마 이야기 자체라 "살아 있어" 문자만)
function momEpilogue(id) {
  const dest = ENDINGS[id].dest;
  if (state.flags.includes('sentAlive')) return '엄마는 그 문자를 받았다. "살아 있어" 네 글자를 액정이 깨질 때까지 들여다봤다고 했다.';
  if (dest === 'river') return '';
  if (state.flags.includes('repliedMom')) return '부산의 엄마와는 한 달 뒤에 통화가 됐다. "주말에 온다며." 엄마의 첫마디였다.';
  return '부산의 엄마와는 한 달 뒤에 통화가 됐다. 엄마는 한참 아무 말도 하지 못했다.';
}

// 1401호 박 씨 아저씨 (퇴직한 경비원 · 말수 적고 손재주 좋음)
function parkEpilogue() {
  const f = state.flags;
  if (f.includes('lost1401')) return '박 씨 아저씨의 공구 상자는 지금 내 책상 밑에 있다. 열어 볼 때마다 나사가 하나씩 모자란다.';
  if (f.includes('destStay') && f.includes('helped1401')) return '박 씨 아저씨는 아파트 경비실로 돌아갔다. 고장 난 것은 여전히 말없이 고쳐 준다.';
  if (f.includes('refused1401')) return '박 씨 아저씨네는 다른 동네로 옮겼다고 들었다. 인사는 하지 못했다.';
  return '박 씨 아저씨는 무전으로 아파트에 남은 사람들을 끝까지 불러 모았다고 했다.';
}

// 동료마다 한 줄 (목적지 · 헬기에 남겼는지 · 떠났는지 · 잃었는지)
function companionEpilogue(id) {
  const out = [];
  const dest = ENDINGS[id].dest;
  const left = state.seatLeft;
  const st = (k) => partyStatus(k);
  const m = st('minjae');
  if (m === 'gone') out.push('먼저 간다던 민재의 이름은, 다른 대피소 명단에 있었다.');
  else if (m) {
    if (left === 'minjae') out.push('민재는 이틀 뒤 다음 헬기로 왔다. 첫마디는 "자리 맡아 놨어?"였다.');
    else if (state.flags.includes('heardPhoto')) out.push('민재는 대전에서 딸을 다시 만났다. 사진 속 빠진 앞니 자리에 새 이가 나 있었다고 했다.');
    else if (state.heliChoice === 'yield') out.push('민재는 그날의 헬기를 평생 잊지 못했다. 자리를 양보한 사람의 얼굴도.');
    else out.push('민재는 구호소에서 다시 장부를 맡았다. 회사에서 하던 일 그대로였다.');
  }
  const h = st('harin');
  if (h === 'gone') out.push('하린이는 1301호 가족과 체육관에서 엄마를 기다렸다.');
  else if (h) {
    if (left === 'harin') out.push('하린이는 다음 헬기를 탔다. 크레파스로 내 이름을 적은 종이를 들고 있었다.');
    else out.push({
      river: '하린이는 부산 대피소 명단에서 엄마의 이름을 찾았다.',
      stay: '하린이는 우리 집 현관문에 크레파스로 "우리 집"이라고 써 붙였다.',
      checkpoint: '하린이는 아이들 텐트에서 지냈다. 매일 아침 철조망 너머로 손을 흔들었다.',
    }[dest] || '하린이는 다음 헬기에서 엄마를 만났다. 간호사 가운을 입은 채 달려왔다고 했다.');
  } else if (state.flags.includes('helpedKid') && id !== 'nextHeli') out.push(dest === 'stay' ? '하린이는 1301호 가족과 함께 지냈다. 가끔 15층 쪽을 올려다봤다.' : '하린이는 1301호 가족과 체육관에서 엄마를 기다렸다.');
  const c = st('cat');
  if (c === 'dead') out.push('골목으로 사라진 고양이를 가끔 꿈에서 본다.');
  else if (c === 'gone' && id !== 'petLeft') out.push('골목으로 사라진 고양이를 가끔 꿈에서 본다.');
  else if (c && c !== 'gone') {
    if (left === 'cat') out.push('남겨 두고 온 고양이는 체육관 사람들이 돌봐 줬다고 했다.');
    else out.push({ river: '고양이는 배 멀미를 했다. 그래도 내 무릎을 떠나지 않았다.', stay: '고양이는 15층 창가를 제 자리로 정했다.' }[dest] || '고양이는 헬기 안에서 내내 잤다.');
  }
  const k = st('kongi');
  if (k === 'dead') out.push('콩이 목줄을 아직 가방에 넣고 다닌다.');
  else if (k === 'with' && id !== 'kongiSea') {
    if (left === 'kongi') out.push('남겨 두고 온 콩이는 체육관 아이들의 대장이 되었다고 했다.');
    else out.push({ river: '콩이는 갑판 위를 신나게 뛰어다녔다.', stay: '콩이는 매일 밤 1층 계단을 순찰했다.' }[dest] || '콩이는 구호소 아이들의 인기 대장이 되었다.');
  }
  return out;
}

// 운명을 바꾼 순간: 이 플래그를 만든 선택을 기록
const MOMENT_FLAGS = ['helpedKid', 'ignoredKid', 'reporter', 'joinedGroup', 'leftFriend', 'radioCall', 'barricade', 'lateStart', 'harinTunnel', 'destGym', 'destRiver', 'destCheckpoint', 'destStay', 'harinParty'];
// 엔딩마다 특히 중요한 순간 (점수를 더 줌)
const ENDING_KEYS = {
  nextHeli: ['helpedKid'], kimchi: ['destRiver'], lateReply: ['destRiver'], kongiSea: ['destRiver'], boatGone: ['destRiver'],
  camp: ['destCheckpoint'], petLeft: ['destCheckpoint'], quarantine: ['scratch'], ourTown: ['destStay'], lastBarricade: ['destStay'],
  alone15: ['destStay'], allAboard: ['destGym'], seatLeft: ['destGym'], roofNight: ['destGym'],
};

const DEX_KEY = 'zday-endings'; // 엔딩 도감 · 최고 기록 (localStorage)

/* ---------- ⑨ 헬기 작별 장면 (고른 직후 · 시간 초과면 없음) ----------
 *  pick(state) 로 어느 장면인지 고름. lines 는 조건 줄 가능 (when). 한 줄씩 천천히 나타나고 마지막에 버튼 하나
 */
const FAREWELLS = {
  missed: {
    lines: [
      '프로펠러 바람이 멎었다. 헬기는 점이 되어 멀어졌다.',
      '옥상 바닥에 주저앉았다. 손이 아직 떨리고 있었다.',
      { when: { flags: ['withMinjae'] }, text: '민재가 옆에 와 앉았다. "…다음 거 오겠지." 둘 다 그 말을 믿고 싶었다.' },
      '해가 질 때까지, 아무도 먼저 내려가자는 말을 하지 않았다.',
    ],
    button: '하늘을 본다',
  },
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
  boardAll: {
    lines: [
      '좁은 헬기 안, 모두가 한데 엉켜 앉았다.',
      { when: { flags: ['withMinjae'] }, text: '민재가 목발을 무릎에 올리고 웃었다. "이번엔 같이 가네."' },
      { when: { flags: ['withHarin'] }, text: '하린이가 창문에 이마를 붙이고 아래를 내려다봤다.' },
      { when: { flags: ['withCat'] }, text: '가방 속에서 고양이가 작게 야옹, 울었다.' },
      { when: { flags: ['withKongi'] }, text: '콩이가 프로펠러 소리에 귀를 납작하게 눕혔다.' },
    ],
    button: '창밖을 본다',
  },
  leaveHarin: {
    lines: ['하린이가 헬기 문 앞에서 한 발 물러섰다. "저 다음 거 탈게요. 진짜예요."', '옥상 문 앞에서 구조대원이 하린이의 어깨를 감쌌다.'],
    button: '손을 흔든다',
  },
  leaveCat: {
    lines: ['고양이를 체육관 사람에게 건넸다. 고양이는 마지막까지 나를 보지 않았다.'],
    button: '눈을 감는다',
  },
  leaveKongi: {
    lines: ['콩이를 체육관 아이들에게 맡겼다. 헬기가 뜨는 동안 콩이가 옥상 끝까지 따라 뛰었다.'],
    button: '창밖을 본다',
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
  const f = state.flags;
  if (c === 'yield') return f.includes('withMinjae') ? 'yieldMinjae' : f.includes('withHarin') ? 'yieldHarin' : 'yieldChild';
  if (c === 'leave') return { minjae: 'boardMinjae', harin: 'leaveHarin', cat: 'leaveCat', kongi: 'leaveKongi' }[state.seatLeft] || null;
  if (c === 'all') return PARTY_ORDER.some(partyWith) ? (f.includes('withCat') && !PARTY_ORDER.some((id) => id !== 'cat' && partyWith(id)) ? 'boardCat' : 'boardAll') : 'boardAlone';
  if (c === 'timeout') return 'missed'; // 망설이다 헬기를 놓침: 옥상의 마무리 장면
  return null; // 사망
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
  Object.entries(typeof CP_QUEUE_LINES !== 'undefined' ? CP_QUEUE_LINES : {}).forEach(([fl, line]) => { if (state.flags.includes(fl)) out.push(line); }); // 🛂 대기 줄의 밤
  if (typeof ECHO_LINES !== 'undefined') Object.entries(ECHO_LINES).filter(([fl]) => state.flags.includes(fl)).slice(-2).forEach(([, line]) => out.push(line)); // 작은 선택이 돌아옴 (data/hints.js)
  if (partyStatus('minjae')) out.push(state.flags.includes('leftFriend') ? '민재의 기침은 그냥 감기였다고, 나중에 들었다.' : '민재의 기침은 그냥 감기였다. 그 감기 하나 때문에 우리는 서로를 의심했다.');
  const alone = state.flags.includes('leftFriend') || !partyStatus('minjae'); // 민재를 못 만난 갈래(🏠 · ⛴️ · 🛂)도
  const t = relOf('minjae');
  if (!alone && t >= 4) out.push('그 길 내내 내 옆에는 민재가 있었다. 혼자였다면 버티지 못했을 것이다.');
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
  const minjaeLived = partyWith('minjae') && state.seatLeft !== 'minjae'; // 민재가 끝까지 함께한 결말
  if (relOf('minjae') >= REL.minjae.max && minjaeLived) out.push('민재는 매년 11월 23일이면 전화를 건다. 별말 없이, 그냥 안부만.');
  return out;
}

// 결과 화면 "🔒 다른 선택을 했다면…": 이번 판과 다르게 골랐으면 열렸을 엔딩 중 도감에 없는 것 하나 (위에서부터)
const ROADS_NOT_TAKEN = [
  { when: () => !state.flags.includes('knowsBoat'), endings: ['kimchi', 'lateReply', 'kongiSea', 'boatGone'], text: '🔒 라디오 너머에서 배 소식을 들었다면…' },
  { when: () => !state.flags.includes('knowsCheckpoint'), endings: ['camp', 'petLeft'], text: '🔒 정문의 군인에게 한마디라도 건넸다면…' },
  { when: () => !state.flags.includes('neighborBond'), endings: ['ourTown', 'lastBarricade', 'alone15'], text: '🔒 이웃과 손을 잡았다면…' },
  { when: () => state.flags.includes('ignoredKid'), endings: ['nextHeli'], text: '🔒 그날 하린이의 문을 열었다면…' },
  // 진엔딩(다음 헬기)의 관계 조건: 민재의 마음 하트 4칸 · 마지막 날 정신력
  { when: () => !state.flags.includes('ignoredKid') && relOf('minjae') < 4, endings: ['nextHeli'], text: '🔒 민재의 마음이 하트 네 칸까지 쌓였다면… (이야기하고, 곁을 지키면 쌓인다)' },
  { when: () => relOf('minjae') >= 4 && state.flags.includes('helpedKid') && state.bars.mind < 50, endings: ['nextHeli'], text: '🔒 마지막 날까지 마음이 무너지지 않았다면…' },
];
// 결과 화면 "다른 결말의 실마리": 이번 판과 가장 가까운 못 본 엔딩 하나 → { tease: '??? · 한강에서', text: 갈림길 한 줄 }
//  ① 이번 판에서 다르게 골랐으면 열렸을 엔딩 (ROADS_NOT_TAKEN 위에서부터) ② 이번 판과 같은 목적지 ③ 아무 못 본 엔딩 (도감 순서)
function roadNotTaken(dex) {
  const unseen = (id) => !slotFound(dex, endingSlot(id)) && endingSlot(id) !== endingSlot(state.endingId || '');
  const road = ROADS_NOT_TAKEN.find((x) => x.when() && x.endings.some(unseen));
  if (road) return { tease: endingTease(endingSlot(road.endings.find(unseen))), text: road.text };
  const mine = ENDINGS[state.endingId] || {};
  const id = ENDING_ORDER.find((e) => unseen(e) && mine.dest && ENDINGS[e].dest === mine.dest) || ENDING_ORDER.find(unseen);
  return id ? { tease: endingTease(id), text: '' } : null;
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
  camp: ['캠프 게시판에 부산 대피소 명단이 붙어 있었다. 엄마 이름을 손가락으로 몇 번이나 짚었다.'],
  dead: [
    { when: { flags: ['sentAlive'] }, text: '배터리가 꺼지기 직전 보낸 "살아 있어"는 엄마에게 닿았다.' },
    '이 일지는 11월 30일, 구조대에게 발견되었다.',
    { when: () => relOf('harin') >= 2, text: '일지를 주운 건 하린이였다. 하린이는 마지막 장까지 다 읽었다.' },
    { when: { not: { flags: ['letterMom'] } }, text: '한 달 뒤, 일지는 부산의 한 주소로 전해졌다.' },
    { when: { flags: ['letterMom'] }, text: '주머니 속 편지는 한 달 뒤 부산의 한 주소로 전해졌다.' },
    { when: { flags: ['repliedMom'] }, text: '마지막 장 사이에 \'주말에 갈게\'라는 메시지를 캡처한 사진이 끼워져 있었다.' },
  ],
};
function momLines(endingId) {
  const res = ENDINGS[endingId].result;
  const dest = ENDINGS[endingId].dest;
  if (dest === 'river' && res !== 'dead') return []; // 한강 엔딩은 엄마 이야기 자체
  const list = endingId === 'nextHeli' ? MOM_ENDING.nextHeli : dest === 'checkpoint' && res !== 'dead' ? MOM_ENDING.camp : MOM_ENDING[res];
  return list.filter((l) => typeof l === 'string' || (typeof l.when === 'function' ? l.when() : meets(l.when)))
    .map((l) => (typeof l === 'string' ? l : l.text));
}

/* ---------- 생존자 칭호 (결과 화면 · 공유 · 결과 이미지 카드) ----------
 *  이번 판 선택으로 정해지는 이름 하나. 위에서부터 먼저 맞는 것
 */
const SURVIVOR_TITLES = [
  { when: (id) => id === 'nextHeli', title: '모두의 내일을 지킨 사람' },
  { when: (id) => id === 'kimchi', title: '김치통을 받으러 간 사람' },
  { when: (id) => id === 'kongiSea', title: '콩이에게 바다를 보여 준 사람' },
  { when: (id) => id === 'alone15', title: '41일을 버틴 사람' },
  { when: (id) => id === 'allAboard' && partyWith('cat') && PARTY_ORDER.filter(partyWith).length === 1, title: '끝까지 고양이를 놓지 않은 사람' },
  { when: (id) => id === 'allAboard' && PARTY_ORDER.filter(partyWith).length >= 2, title: '아무도 두고 오지 않은 사람' },
  { when: (id) => id === 'ourTown', title: '15층을 지킨 사람' },
  { when: (id) => id === 'lastBarricade', title: '문을 지킨 사람' },
  { when: (id) => id === 'petLeft', title: '작은 울음을 두고 온 사람' },
  { when: (id) => id === 'boatGone', title: '배를 놓치고도 살아남은 사람' },
  { when: (id) => id === 'lateReply', title: '늦게라도 답장한 사람' },
  { when: (id) => id === 'seatLeft', title: '한 자리를 고른 사람' },
  { when: () => relOf('harin') >= REL.harin.max, title: '라면을 나눈 사람' },
  { when: (id) => id === 'camp', title: '줄을 선 사람' },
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

// ⑨ 한 명을 남기고 탈 때: 누구를 남길까
const SEAT_PICK = {
  day: RESCUE_DAY, time: '낮 12시 10분', image: 'heli', place: 'roof', mood: 'warm',
  text: ['두 자리. 한 사람이 모자라다. 고양이는 가방에, 콩이는 무릎에 앉히면 된다.', '누구를 남길까?'],
  noPartySay: true, // 누구를 남길지 고르는 화면에서는 동료가 한가한 말을 하지 않음
  choices: [
    { text: '민재를 남긴다', requires: { flags: ['withMinjae'] }, seatLeft: 'minjae', recall: '헬기에 민재를 남기고 탔다.', recallW: 10 },
    { text: '하린이를 남긴다', requires: { flags: ['withHarin'] }, seatLeft: 'harin', recall: '헬기에 하린이를 남기고 탔다.', recallW: 10 },
  ],
};

// 결과 배지: 목적지에 맞는 그림 (배 ⛴️ · 검문소 🛂 · 그 밖은 결과별 기본)
function resultBadge(id) {
  const e = ENDINGS[id];
  const base = ENDING_RESULTS[e.result];
  if (e.result === 'rescued' && e.dest === 'river' && id !== 'boatGone') return '⛴️ 구조 성공';
  if (e.result === 'rescued' && e.dest === 'checkpoint') return '🛂 구조 성공';
  return base.badge;
}
