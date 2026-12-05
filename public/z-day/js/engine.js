// Z-DAY · 게임 엔진: 상태 · 난수 · 단계 진행 · 조건 · 공통 화면 · 장면 사진 · 생존 일지
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* =====================================================================
 *  로직 영역
 * ===================================================================== */

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';
const FIRST_SITUATION_NO = 2; // STEP3_SITUATIONS[0] 이 상황 ②
const PROLOGUE_ORDER = [2, 0, 1, 'mom', 3]; // 프롤로그를 보여 주는 순서 (STEP1_QUESTIONS 번호): 계단 → 회의실 · 골목 → 엄마 → 가방
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $app = document.getElementById('app');
const $hud = document.getElementById('hud');
const $hudDay = document.getElementById('hudDay');
const $hudRescue = document.getElementById('hudRescue');
const $hudBars = document.getElementById('hudBars');
const $panic = document.getElementById('panic');
const $toast = document.getElementById('toast');
const $memory = document.getElementById('memory');
const $wrap = document.querySelector('.wrap');
const $hudJournal = document.getElementById('hudJournal');
const $hudDot = document.getElementById('hudDot');
const $journal = document.getElementById('journal');
const $jrStage = document.getElementById('jrStage');
const $jrBook = document.getElementById('jrBook');
const $jrPages = document.getElementById('jrPages');
const $jrStamp = document.getElementById('jrStamp');
const $jrCount = document.getElementById('jrCount');
const $jrPrev = document.getElementById('jrPrev');
const $jrNext = document.getElementById('jrNext');
const $jrSr = document.getElementById('jrSr');
const $jrNotice = document.getElementById('jrNotice');

let state = null;
let friend = null; // 공유 링크로 들어온 친구 결과 (맨 아래에서 읽음: 필요한 상수가 모두 정해진 뒤)

/* ---------- 유틸 ---------- */

// 게임 판정용 난수: 시드 고정 (주소에 ?seed=123 을 붙이면 같은 판을 다시 볼 수 있음)
// 화면 효과(입자 · 파편)는 Math.random 그대로
let rngState = 1;
function seedRng(seed) {
  rngState = (seed >>> 0) || 1;
}
function rand() { // mulberry32
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function newSeed() {
  const fromUrl = /^\d{1,10}$/.test(new URLSearchParams(location.search).get('seed') || '')
    ? Number(new URLSearchParams(location.search).get('seed')) : null;
  return fromUrl != null ? fromUrl : Math.floor(Math.random() * 4294967296);
}

function randInt(min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

function clamp(v) {
  return Math.max(STAT_RULES.min, Math.min(STAT_RULES.max, v));
}

function pickWeighted(weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = rand() * total;
  for (const [key, w] of entries) {
    if ((r -= w) < 0) return key;
  }
  return entries[entries.length - 1][0];
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

// 문자열 하나 또는 배열을 배열로
function toList(v) {
  return v == null ? [] : [].concat(v);
}

// 표에 없는 ID(오타 등)도 화면이 깨지지 않게 ❔ 로 표시
function info(table, id) {
  return table[id] || { emoji: '❔', name: id };
}

/* ---------- 상태 ---------- */

function newState() {
  const seed = newSeed();
  seedRng(seed);
  const stats = {};
  STATS.forEach((s) => { stats[s.key] = STAT_RULES.start; });
  stats.luck = randInt(STAT_RULES.luckStart[0], STAT_RULES.luckStart[1]);
  const bars = {};
  BARS.forEach((b) => { bars[b.key] = b.start; });
  return {
    seed,
    stats,
    bars,         // ❤️ 건강 · 🥫 식량 · 🧠 정신력
    unpacked: false,      // 부엌에 짐을 풀었는지 (이후 음식은 바로 🥫)
    history: {},          // 날짜 → { health, supply, mind } (결과 화면 그래프)
    pendingLog: [],       // 다음 일지에 붙을 카드 결과 줄
    usedCards: [],        // 이미 나온 카드 id
    panicPending: false,  // 🧠 0 → 다음 선택에서 패닉
    panicking: false,
    panics: 0,
    supplyHitZero: false,
    steps: buildSteps(),
    index: 0,
    answered: 0,
    usedEvents: [],       // 이미 나온 랜덤 이벤트 (저장되도록 배열)
    lockCode: makeLockCode(), // 창고 비번: 서로 다른 숫자 3개 (시드)
    mgDone: {},           // 장면 키 → 본문 뒤 미니게임을 끝냈는지 (P1 USB)
    supplyItem: '',       // 옥상 보급 상자에서 챙긴 것 (일지)
    firstAidPending: false, // 긁힌 상처 + 💊 → 다음 단계 전에 응급처치
    ach: newAchProgress(), // 도전 과제 진행 상태 (js/achievements.js)
    lastPhoto: '',        // 마지막으로 본 장면 사진 (결과 이미지 배경)
    prologuePicks: [],    // 프롤로그에서 고른 선택지 [{ key, i }]
    badges: [],
    locked: false,
    items: [],   // 가진 아이템 ID
    flags: [],   // 선택 기록 ID
    status: [],  // 현재 상태 ID (부상, 굶주림 등)
    day: 0,      // 현재 날짜 (상황 화면에 들어갈 때 갱신, -1 은 Z-DAY 전날)
    time: '',    // 현재 시간대 ('밤', '새벽 2시 13분' 등)
    situation: null, // 지금 보고 있는 상황 (사망 확률 배수 계산용)
    died: false,
    deathCause: null,
    place: null,          // 지금 있는 장소 (장면 데이터의 place)
    discarded: [],        // 가방이 차서 버린 기록 [{ dropped: [id], took: id, day, time, text }]
    declined: [],         // 가방이 차서 포기한 아이템 [{ id, day, time }]
    journal: [],          // 보여준 일지 기록 [{ date, weather, dday, lines, pen, image }]
    journalUnread: false, // HUD 📓 빨간 점
    packing: false,       // 짐 싸기 타이머 중 (📓 비활성화)
    countdownOn: false,   // 긴급속보 이후 HUD 🚁 구조까지 D-n
    rescueArrive: false,  // 이번 화면에서 "🚁 구조까지 D-20" 등장 연출
    ending: null,         // ⑨ 에서 정해진 엔딩 id (사망이면 deathCause)
    endingId: null,
    heliChoice: null,     // board | yield | stay | timeout
    scratchFrom: null,    // 긁힌 상처가 생긴 때: door(④) | gym(체육관 문)
    lostItems: [],        // 잃어버린 아이템 (⑤ 고양이 등)
    moments: [],          // 운명을 바꾼 순간 후보 [{ day, seq, text, tags }]
    rel: relStart(),      // 숨겨진 관계 점수 { minjae: 민재의 신뢰, harin: 하린이와의 유대 } (결과 화면에서만 보임)
    dexResult: null,
  };
}

function buildSteps() {
  const steps = [];
  let num = 0;
  let branch = null; // 지금 넣는 단계의 갈래 조건 (목적지 · when 에 합침)
  // 장면 키(key)가 JOURNALS 의 before 와 같으면 그 앞에 일지를 넣음 (일지도 같은 갈래 조건)
  const add = (step) => {
    if (branch) step.when = mergeWhen(step.when, branch);
    JOURNALS.forEach((j, i) => {
      if (step.key && j.before === step.key) steps.push({ kind: 'journal', no: i + 1, data: j, when: step.when });
    });
    steps.push(step);
  };
  // 프롤로그: 계단(P3) → 일지 → 낮의 기억(P1 · P2) → 엄마의 문자 → P4 (키는 STEP1_QUESTIONS 의 번호 그대로)
  PROLOGUE_ORDER.forEach((i) => {
    if (i === 'mom') add({ kind: 'question', key: 'mom', stage: 1, data: MOM_SCENE });
    else add({ kind: 'question', key: `P${i + 1}`, stage: 1, tag: `P${i + 1}`, num: ++num, data: STEP1_QUESTIONS[i] });
  });
  // 이 장면 뒤에 들어갈 하루 탐색 · 강행군
  const cardStep = (c) => (c.kind === 'march'
    ? { kind: 'march', day: c.day, when: c.when, stage: 3 }
    : { kind: 'card', deck: c.deck, day: c.day, days: c.days || 1, when: c.when, stage: 3 });
  const addCards = (key) => CARD_SCHEDULE.filter((c) => c.after === key).forEach((c) => add(cardStep(c)));
  add({ kind: 'news', key: 'news' });
  add({ kind: 'packing', key: 'packing', stage: 3, tag: `상황 ${CIRCLED[0]}`, num: ++num });
  add({ kind: 'question', key: 'gate', stage: 3, data: GATE });
  add({ kind: 'stairs', key: 'stairs', stage: 3 });
  add({ kind: 'question', key: 'robbed', stage: 3, data: ROBBED_SCENE }); // 집이 털려 있다
  add({ kind: 'unpack', key: 'unpack', stage: 3 });
  STEP3_SITUATIONS.forEach((q, i) => {
    const no = FIRST_SITUATION_NO + i;
    if (no === 2) {
      add({ kind: 'supply', key: 'supply', stage: 3 }); // 옥상 보급 상자 (일지 7 과 ② 사이)
      add({ kind: 'radio', key: 'radio', stage: 3, when: { items: ['radio'] } }); // 📻 라디오 주파수
    }
    if (no === 5) { // 떠날 결심 (일지 10 과 ⑤ 사이)
      add({ kind: 'question', key: 'harinGo', stage: 3, when: { flags: ['harinParty'] }, data: HARIN_GO }); // 하린이를 보낼까 데려갈까
      add({ kind: 'question', key: 'decision', stage: 3, data: DECISION });
      addCards('decision');
      // 🏠 남아서 지킨다: 요새화 → 탐색 · 밤 습격 3번 → 구조
      branch = { flags: ['destStay'] };
      add({ kind: 'question', key: 'fort', stage: 3, data: FORT_SCENE });
      add({ kind: 'question', key: 'rest1401', stage: 3, data: REST_1401 }); // 1401호의 부탁
      STAY_SCHEDULE.forEach((c) => {
        if (c.kind === 'raid' && c.i === 2) add({ kind: 'question', key: 'crisisStay', stage: 3, data: CRISIS.stay }); // 구조 전날 밤의 위기 (마지막 습격 직전)
        add(c.kind === 'raid' ? { kind: 'raid', i: c.i, key: `raid${c.i + 1}`, stage: 3 } : cardStep(c));
      });
      add({ kind: 'stayEnd', key: 'stayEnd', stage: 3 });
      branch = { not: { flags: ['destStay'] } };
    }
    if (no === 6) branch = { flags: ['destGym'] }; // ⑥ 부터는 🚁 체육관 갈래
    if (no === 7) add({ kind: 'watch', key: 'watch', stage: 3 }); // 야간 경계 (일지 12 와 ⑦ 사이)
    if (no === 8) add({ kind: 'question', key: 'crisisGym', stage: 3, data: CRISIS.gym }); // 헬기 전날 밤의 위기
    add({ kind: 'question', key: `s${no}`, stage: 3, tag: `상황 ${CIRCLED[no - 1]}`, num: ++num, data: q });
    if (no === 5) {
      ROUTE_SCENES.forEach((r) => add({ kind: 'question', key: r.key, stage: 3, when: { flags: [r.flag] }, data: r })); // 경로별 장면
      add({ kind: 'question', key: 'dest', stage: 3, data: DEST_SCENE }); // 갈림길: 🚁 · ⛴️ · 🛂
      // 🛂 군 검문소: 위험한 이틀 → 검문
      branch = { flags: ['destCheckpoint'] };
      add({ kind: 'question', key: 'cpRoad', stage: 3, data: CP_ROAD });
      add({ kind: 'question', key: 'cpRest', stage: 3, data: CP_REST }); // 국도 휴게소: 1402호 아주머니
      add({ kind: 'petFarewell', key: 'petFarewell', stage: 3 }); // 이별 장면: 동물 동료가 있을 때만
      add({ kind: 'question', key: 'crisisCp', stage: 3, data: CRISIS.checkpoint }); // 도착 전날의 위기: 깨어나는 피난 행렬
      add({ kind: 'question', key: 'cpQueue', stage: 3, data: CP_QUEUE }); // 검문 전날 밤: 대기 줄의 기침
      add({ kind: 'checkpoint', key: 'checkpoint', stage: 3 });
      // 🚁 · ⛴️ : 길 시기 탐색
      branch = { not: { flags: ['destStay', 'destCheckpoint'] } };
      addCards('s5');
      // ⛴️ 한강: 탐색 → 강변 도로 → 선착장 → 승선 (늦으면 체육관 마지막 달리기)
      branch = { flags: ['destRiver'] };
      add({ kind: 'question', key: 'riverBus', stage: 3, data: RIVER_BUS }); // 다리 위의 버스
      RIVER_SCHEDULE.forEach((c) => add(cardStep(c)));
      add({ kind: 'question', key: 'riverMomVoice', stage: 3, data: RIVER_MOM_VOICE }); // 엄마의 음성 메시지
      add({ kind: 'question', key: 'riverRoad', stage: 3, data: RIVER_ROAD });
      add({ kind: 'question', key: 'crisisRiver', stage: 3, data: CRISIS.river }); // 도착 전날의 위기
      add({ kind: 'question', key: 'riverPier', stage: 3, data: RIVER_PIER });
      add({ kind: 'riverBoard', key: 'riverBoard', stage: 3 });
      add({ kind: 'lastRun', key: 'lastRun', stage: 3, when: { flags: ['boatMissed'] } });
      return;
    }
    if (no === 3) add({ kind: 'question', key: 'harinStay', stage: 3, when: { flags: ['helpedKid'] }, data: HARIN_STAY }); // 하린이를 데리고 있을까
    if (no === 6) add({ kind: 'storeroom', key: 'storeroom', stage: 3, when: { flags: ['joinedGroup'] } }); // 편의점 창고
    if (EVENTS.afterSituations.includes(no)) add({ kind: 'event' });
    addCards(`s${no}`);
  });
  add({ kind: 'gymdoor', key: 'gymdoor', when: { not: { flags: ['harinTunnel', 'sewer'] } } });
  add({ kind: 'roof', key: 'roof' });
  add({ kind: 'question', key: 'heli', stage: 3, tag: `상황 ${CIRCLED[8]}`, data: HELI });
  add({ kind: 'question', key: 'seatPick', stage: 3, when: { flags: ['leaveOne'] }, data: SEAT_PICK }); // 누구를 남길까
  add({ kind: 'farewell', key: 'farewell' }); // 헬기 작별 (고른 직후, 시간 초과면 건너뜀)
  branch = null;
  add({ kind: 'ending', key: 'ending' });
  add({ kind: 'epilogue', key: 'epilogue' });
  add({ kind: 'result' });
  return steps;
}

// 두 조건(when)을 모두 만족해야 하도록 합침 (flags · items · status · not)
function mergeWhen(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  OWNED_KEYS.forEach((k) => { if (b[k]) out[k] = [...toList(a[k]), ...toList(b[k])]; });
  if (b.not) {
    out.not = { ...(a.not || {}) };
    OWNED_KEYS.forEach((k) => { if (b.not[k]) out.not[k] = [...toList((a.not || {})[k]), ...toList(b.not[k])]; });
  }
  return out;
}

// 조건(when)이 안 맞아 건너뛰는 단계인지 (lateStart 분기)
function stepSkipped(step) {
  return !!step.when && !meets(step.when);
}

// 이 단계의 날짜 (일지는 dday 'D+5' 에서 읽음). 날짜가 없으면 null
function stepDay(step) {
  if (step.kind === 'journal') {
    const m = /^D([+-]\d+)$/.exec(step.data.dday || '');
    return m ? Number(m[1]) : null;
  }
  if (step.kind === 'question') {
    const d = step.data;
    if (d.lateDay != null && state.flags.includes('lateStart')) return d.lateDay;
    return d.day != null ? d.day : null;
  }
  if (step.kind === 'card' || step.kind === 'march') return step.day;
  if (step.kind === 'gymdoor' || step.kind === 'roof' || step.kind === 'farewell' || step.kind === 'lastRun' || step.kind === 'stayEnd') return RESCUE_DAY;
  if (step.kind === 'raid') return RAIDS[step.i].day;
  if (step.kind === 'checkpoint') return state.flags.includes('lateStart') ? CHECKPOINT.lateDay : CHECKPOINT.day;
  if (step.kind === 'petFarewell') return state.flags.includes('lateStart') ? PET_FAREWELL.lateDay : PET_FAREWELL.day;
  if (step.kind === 'riverBoard') return RIVER_BOARD.day;
  if (step.kind === 'news') return NEWS.day;
  if (step.kind === 'packing' || step.kind === 'unpack') return PACKING.day;
  if (step.kind === 'stairs') return STAIRS.day;
  if (step.kind === 'supply') return SUPPLY_BOX.day;
  if (step.kind === 'radio') return RADIO.day;
  if (step.kind === 'storeroom') return STOREROOM.day;
  if (step.kind === 'watch') return NIGHT_WATCH.day;
  return null;
}

// 카드 덱 → 화면 정보 (거처는 무리 합류 여부로 갈림)
function deckInfo(deck) {
  if (deck === 'shelter') return CARD_DECKS[state.flags.includes('joinedGroup') ? 'group' : 'solo'];
  return CARD_DECKS[deck] || CARD_DECKS.home;
}

// 이 단계에서 보여줄 장면 이미지 키
function stepImage(step) {
  if (step.kind === 'question') return step.data.image || null;
  if (step.kind === 'news') return NEWS.image || null;
  if (step.kind === 'packing') return PACKING.image || null;
  if (step.kind === 'unpack') return UNPACK.image;
  if (step.kind === 'card' || step.kind === 'march') return deckInfo(step.deck || MARCH.deck).image;
  if (step.kind === 'gymdoor') return GYM_DOOR.image;
  if (step.kind === 'roof') return ROOF.image;
  if (step.kind === 'stairs') return STAIRS.image;
  if (step.kind === 'supply') return SUPPLY_BOX.image;
  if (step.kind === 'radio') return RADIO.image;
  if (step.kind === 'storeroom') return STOREROOM.image;
  if (step.kind === 'watch') return NIGHT_WATCH.image;
  return null;
}

// from 이후 처음 나오는 장면 이미지 키 (일지 사진용)
function upcomingImage(from) {
  for (let i = from; i < state.steps.length; i += 1) {
    const step = state.steps[i];
    if (stepSkipped(step)) continue;
    const img = stepImage(step);
    if (img) return img;
    if (['question', 'card', 'march', 'unpack', 'stairs', 'supply', 'radio', 'storeroom', 'watch', 'result'].includes(step.kind)) return null;
  }
  return null;
}

// 효과를 하나씩 적용하면서 매번 0~100으로 제한 (health / supply / mind 는 막대)
function applyEffects(effects, opts) {
  if (!effects) return;
  Object.entries(effects).forEach(([key, delta]) => {
    if (BAR_KEYS.includes(key)) changeBar(key, delta, opts);
    else state.stats[key] = clamp(state.stats[key] + delta);
  });
}

// 능력치 또는 막대 값 (조건 검사용)
function val(key) {
  return BAR_KEYS.includes(key) ? state.bars[key] : state.stats[key];
}

/* ---------- 조건 · 소지품 · 기억 ---------- */

const OWNED_KEYS = ['items', 'flags', 'status'];

// requires / variants 의 when 조건 검사
function meets(cond) {
  if (!cond) return true;
  if (cond.minDay != null && state.day < cond.minDay) return false;
  if (cond.any && !cond.any.some((c) => meets(c))) return false; // 여럿 중 하나만 맞아도 (상황 꾸러미)
  if (Object.entries(cond.below || {}).some(([k, v]) => val(k) >= v)) return false;
  if (Object.entries(cond.atLeast || {}).some(([k, v]) => val(k) < v)) return false;
  const not = cond.not || {};
  return OWNED_KEYS.every((k) =>
    toList(cond[k]).every((id) => state[k].includes(id)) &&
    !toList(not[k]).some((id) => state[k].includes(id)));
}

// 조건이 맞는 첫 번째 variant 의 속성으로 덮어씀
function resolve(obj) {
  const variant = (obj.variants || []).find((v) => meets(v.when));
  return variant ? { ...obj, ...variant } : obj;
}

function addTo(list, ids) {
  toList(ids).forEach((id) => {
    if (!list.includes(id)) list.push(id);
  });
}

function removeFrom(list, ids) {
  toList(ids).forEach((id) => {
    const i = list.indexOf(id);
    if (i !== -1) list.splice(i, 1);
  });
}

// 상태를 얻을 때, 치료 아이템(curedBy)이 있으면 그걸 쓰고 상태는 붙지 않음
function addStatus(ids) {
  toList(ids).forEach((id) => {
    if (STATUS_TO_BAR[id]) {
      applyEffects(STATUS_TO_BAR[id]);
      return;
    }
    const st = STATUSES[id];
    // 긁힌 상처 + 💊: 자동으로 쓰지 않고 다음 단계 전에 🩹 응급처치 미니게임 (js/home.js)
    if (id === 'scratched' && state.items.includes('firstAid') && !state.status.includes(id)) {
      state.scratchFrom = state.day >= RESCUE_DAY ? 'gym' : 'door';
      addTo(state.status, id);
      state.firstAidPending = true;
      return;
    }
    if (st && st.curedBy && state.items.includes(st.curedBy)) {
      useItem(st.curedBy, null);
      if (st.cureText) showMemory(st.cureText);
      addMoment(`${info(ITEMS, st.curedBy).emoji} ${st.cureText}`, { item: true });
      return;
    }
    if (id === 'scratched' && !state.status.includes(id)) {
      state.scratchFrom = state.day >= RESCUE_DAY ? 'gym' : 'door';
      addMoment(state.scratchFrom === 'gym' ? '🩸 닫히는 체육관 문틈에 팔을 긁혔다' : `🩸 ${dateLabel(state.day)} 새벽 · 팔에 긁힌 상처가 남았다`, { scratch: true });
    }
    addTo(state.status, id);
  });
}

// 선택지 결과 적용 (잃기 → 얻기 순서). target: 사용한 아이템이 날아갈 곳
function applyChoice(choice, target) {
  applyEffects(choice.effects);
  toList(choice.removeItem).forEach((id) => useItem(id, target));
  gainItems(choice.addItem);
  removeFrom(state.status, choice.removeStatus);
  addStatus(choice.addStatus);
  addTo(state.flags, choice.setsFlag);
  addRel(choice.rel);
}

/* ---------- 숨겨진 관계 점수 (REL: data/endings.js) ---------- */
function relStart() {
  return Object.fromEntries(Object.entries(REL).map(([k, r]) => [k, r.start]));
}

// rel: { minjae: +1, harin: +2 } → 0 ~ max 사이로
function addRel(rel) {
  if (!rel || !state) return;
  if (!state.rel) state.rel = relStart(); // 예전 저장
  Object.entries(rel).forEach(([k, d]) => {
    if (!REL[k]) return;
    state.rel[k] = Math.max(0, Math.min(REL[k].max, (state.rel[k] == null ? REL[k].start : state.rel[k]) + d));
  });
}

// 지금 관계 점수. 민재를 몰래 떠나보냈으면(leftFriend) 신뢰는 0
function relOf(k) {
  if (k === 'minjae' && state.flags.includes('leftFriend')) return 0;
  const v = state.rel && state.rel[k];
  return v == null ? REL[k].start : v;
}

// 사망 판정: 지금 상태로 조건을 검사하고 확률을 굴림 (상황의 deathChance 배수 적용)
// 판정에서 살아남으면 공포로 🧠 -10
const DEATH_SURVIVED = { mind: -10 };
function rollDeath(death) {
  if (!death || !meets(death.when)) return false;
  let chance = death.chance == null ? 1 : death.chance;
  toList(state.situation && state.situation.deathChance).forEach((m) => {
    if (meets(m.when)) chance *= m.times;
  });
  if (rand() < chance) {
    // 갑자기 죽지 않게: 첫 번째는 중상, 이미 중상이면 사망 (WOUND)
    if (isWounded()) return true;
    woundPlayer();
    return false;
  }
  if (death.survivePenalty !== false) applyEffects(DEATH_SURVIVED);
  return false;
}

function isWounded() {
  return !!state && state.status.includes('wounded');
}
// 중상: ❤️ 크게 감소 + 상태 (쉬거나 WOUND.days 가 지나면 나음)
function woundPlayer() {
  if (!state.status.includes('wounded')) state.status.push('wounded');
  state.woundDay = state.day;
  changeBar('health', WOUND.extra);
  if (typeof toast === 'function') toast(WOUND.text);
  addMemory('크게 다쳤다. 그래도 일어났다.', 6);
}
// 탐색 · 밤 습격 · 위기 장면의 실패: 중상이면 사망(true), 아니면 중상(false). d = { cause, text }
function dangerFail(d) {
  if (isWounded()) {
    state.deathText = d.text || null;
    die(d.cause);
    return true;
  }
  woundPlayer();
  return false;
}

function die(cause) {
  state.died = true;
  state.deathCause = cause;
  setTimeout(() => { if (state && state.died) commitEnding(); }, 0); // 사망: 그 자리에서 기록 (창을 닫아도 도감 · 업적이 남음)
  gaEvent('death', { cause, day: state.day });
}

// "며칠이 흘렀다" 요약에 붙는 식량·건강 변화 한 줄 (0 이면 빈 문자열)
function barDeltaText(delta) {
  if (!delta) return '';
  const parts = [];
  if (delta.supply) { const m = Math.round((delta.supply / MEAL) * 2) / 2; if (m) parts.push(`밥그릇 ${m > 0 ? '+' : '-'}${bowlCount(Math.abs(m))}`); }
  if (delta.health) parts.push(`❤️${delta.health > 0 ? '+' : ''}${delta.health}`);
  return parts.join(' ');
}

// 2026년 11월 3일이 D+0
function fullDate(day) {
  const d = new Date(2026, 10, 3 + day);
  return `2026년 11월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
}

// 본문 줄 배열 → 보여줄 줄. 조건 줄은 조건이 맞을 때만 넣고, 그때 effects 적용
function storyLines(lines) {
  return toList(lines)
    .filter((l) => typeof l === 'string' || meets(l.when))
    .map((l) => {
      if (typeof l === 'string') return l;
      applyEffects(l.effects);
      return l.text;
    });
}

function storyText(lines) {
  return storyLines(lines).join('\n');
}

/* ---------- 결과 계산 ---------- */

function calcScore(stats) {
  const raw = STATS.reduce((sum, s) => sum + stats[s.key] * SCORE_WEIGHTS[s.key], 0);
  return Math.round(raw + 1e-9); // 부동소수점 오차 보정
}

// 동점이면 STATS 순서(판단력 > 체력 > ...)가 우선
function topStat(stats) {
  return STATS.reduce((best, s) => (stats[s.key] > stats[best] ? s.key : best), STATS[0].key);
}

function lowStat(stats) {
  return STATS.reduce((worst, s) => (stats[s.key] < stats[worst] ? s.key : worst), STATS[0].key);
}

// 실제 생존 일수: 사망하면 사망한 날까지, 끝까지 가면 마지막 날(20일)
const LAST_DAY = Math.max(...STEP3_SITUATIONS.map((s) => s.day));

function survivedDuration(died, day) {
  const days = died ? Math.max(0, day) : (state && state.endDay) || LAST_DAY; // 검문소 · 배는 일찍 끝남
  return { code: died ? `d${days}` : String(days), count: days, unit: '일', died };
}

// 공유 링크의 days 값 (예전 링크의 21~150일 · rescue 도 그대로 읽음)
function parseDuration(code) {
  if (!code) return null;
  const fixed = DURATION_BANDS.find((b) => b.fixed && b.fixed.code === code);
  if (fixed) return { ...fixed.fixed };

  const death = /^d(\d{1,3})$/.exec(code);
  if (death) {
    const day = Number(death[1]);
    return day <= LAST_DAY ? survivedDuration(true, day) : null;
  }

  if (!/^\d{1,3}$/.test(code)) return null;
  const days = Number(code);
  if (days === LAST_DAY) return survivedDuration(false, days);
  const minDays = Math.min(...DURATION_BANDS.filter((b) => b.days).map((b) => b.days[0]));
  const maxDays = Math.max(...DURATION_BANDS.filter((b) => b.days).map((b) => b.days[1]));
  if (days < minDays || days > maxDays) return null;
  return { code, count: days, unit: '일' };
}

function durationLabel(d) {
  if (d.died) return d.count ? `${d.count}일 생존 💀` : '첫날을 넘기지 못했다 💀';
  return d.count != null ? (d.unit === '일' ? `${d.count}일 생존` : `${d.count}${d.unit} 생존`) : d.label;
}

function calcType(score, stats) {
  if (score < TYPE_RULES.panicBelow) return 'panic';
  if (score >= TYPE_RULES.legendFrom) return 'legend';
  return TYPE_RULES.byTopStat[topStat(stats)];
}

function computeResult() {
  const stats = { ...state.stats };
  const score = calcScore(stats);
  return {
    stats,
    score,
    duration: survivedDuration(state.died, state.day),
    history: state.history,
    deathCause: state.deathCause,
    typeKey: calcType(score, stats),
    top: topStat(stats),
    low: lowStat(stats),
    badges: state.badges.slice(),
    items: state.items.slice(),
  };
}

/* ---------- 공통 렌더 ---------- */

function show(html, extraClass = '') {
  // 미리 그려 둔 시작 화면(index.html)을 바꿀 때는 나타나는 연출을 다시 하지 않음 (깜빡임 방지)
  const pre = !!$app.querySelector('.screen.pre');
  { const coach = document.getElementById('mgCoach'); if (coach) coach.remove(); } // 미니게임 첫 안내는 화면이 바뀌면 지움
  if (typeof $moreChoices !== 'undefined') $moreChoices.classList.remove('on');
  $app.innerHTML = `<section class="screen ${extraClass}${pre ? ' no-anim' : ''}">${html}</section>`;
  if (typeof state !== 'undefined' && state) {
    state.screens = (state.screens || 0) + 1;
    // 건너뛴 날 · 자동 아침 한 줄: 새 화면 맨 위 (js/days.js)
    const note = typeof topNoteHtml === 'function' && !state.died ? topNoteHtml() : '';
    if (note) { const host = $app.querySelector('.panel') || $app.querySelector('.screen'); host.insertAdjacentHTML('afterbegin', `<div class="top-notes">${note}</div>`); }
  }
  document.body.classList.toggle('in-scene', /(^|\s)scene(\s|$)/.test(extraClass));
  window.scrollTo(0, 0);
  const focusTarget = $app.querySelector('h1, h2, .event-text, .alert-msg');
  if (focusTarget) {
    focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({ preventScroll: true });
  }
}

// 장면 화면: 위쪽은 사진이 보이는 빈 공간, 본문과 선택지는 아래쪽 반투명 패널
// opts: { photo: 사진 키, cap: 세로 화면에서 사진 최대 높이(화면 비율), staged: 세로 화면 2단계(본문 → 선택지) }
function showScene(html, extraClass = '', opts = {}) {
  const staged = !!opts.staged && isPortrait();
  show(`<div class="scene-space" aria-hidden="true"></div><div class="panel${staged ? ' staged reading' : ''}"><div class="panel-inner">${html}</div></div>`,
    `scene ${extraClass}`.trim());
  curScene.key = opts.photo || null;
  curScene.cap = opts.cap || PHOTO_CAP;
  curScene.min = opts.min || PHOTO_MIN; // 선택지가 많은 장면은 사진을 더 줄일 수 있음
  fitPortrait();
  checkMoreChoicesSoon();
}

/* ---------- 선택지가 화면 아래로 넘치면: 카드를 줄여 보고, 그래도 넘치면 "선택지가 더 있어요 ▼" ---------- */
const $moreChoices = document.createElement('div');
$moreChoices.className = 'more-choices';
$moreChoices.setAttribute('aria-hidden', 'true');
$moreChoices.textContent = '선택지가 더 있어요 ▼';
document.body.appendChild($moreChoices);
let moreTimer = null;
function checkMoreChoicesSoon(ms = 450) {
  clearTimeout(moreTimer);
  moreTimer = setTimeout(checkMoreChoices, ms); // 선택지가 나타나는 애니메이션 뒤
}
function checkMoreChoices() {
  const box = document.getElementById('choices');
  const btns = box ? [...box.querySelectorAll('.choice:not(.dim)')] : [];
  const last = btns[btns.length - 1];
  if (!last || box.querySelector('.choice.picked')) { $moreChoices.classList.remove('on'); return; }
  const bag = document.getElementById('bag');
  const bagH = bag && !bag.hidden ? bag.getBoundingClientRect().height : 0;
  const limit = window.innerHeight - bagH;
  const over = () => last.getBoundingClientRect().bottom > limit + 2;
  if (over() && !box.classList.contains('tight') && box.getBoundingClientRect().top < limit) {
    box.classList.add('tight'); // 먼저 카드 높이를 줄여 한 화면에
    fitPortrait();
  }
  $moreChoices.style.bottom = `${Math.round(bagH)}px`;
  $moreChoices.classList.toggle('on', over());
}
document.addEventListener('scroll', () => checkMoreChoicesSoon(80), true);
window.addEventListener('resize', () => checkMoreChoicesSoon(200));

// stage: 1 프롤로그 · 2 긴급속보 · 3 생존 상황 (HUD 에는 표시하지 않고 가방 표시 여부에만 씀)
function setHud(stage) {
  $hud.hidden = false;
  $hudBars.hidden = stage < 2; // 프롤로그에서는 막대 숨김, 긴급속보부터 표시
  renderHudInv();
  setBagVisible(stage >= 2); // 프롤로그에서는 가방 숨김
  updateJournalBtn();
}

// HUD 막대 3개 (숫자는 숨김). flash: { key: 'up' | 'down' } → 0.4초 깜빡임
const barFlashTimers = {};
function renderBars(flash = {}) {
  if (!state) return;
  BARS.forEach((b) => {
    const el = $hudBars.querySelector(`[data-bar="${b.key}"]`);
    if (!el) return;
    const v = state.bars[b.key];
    let html = '';
    let low = false;
    let label = '';
    if (b.key === 'health') { // 하트 5개 (20 = 한 개, 10 = 반 개)
      const full = Math.floor(v / 20);
      const half = v % 20 >= 10 ? 1 : 0;
      html = [...Array(5)].map((_, i) => heartIco(i < full ? 'full' : i === full && half ? 'half' : 'empty')).join('');
      low = v <= SURVIVAL.lowAt;
      label = `건강 ${Math.round(v)}`;
    } else if (b.key === 'supply') { // 밥그릇 = 지금 인원으로 버틸 날 (5개가 넘으면 ×N)
      el.hidden = !state.unpacked;
      const d = state.unpacked ? daysLeft() : 0;
      { const m = state.unpacked ? Math.round(meals() * 2) / 2 : 0; const whole = Math.floor(m); const half = m - whole >= 0.5; // 밥그릇 = 남은 끼니 (반 그릇까지, 5개 넘으면 ×N)
        html = m > 5 ? `${ico('bowl', { cls: 'bowl' })}<b class="hud-x">×${whole}</b>${half ? ico('bowl', { cls: 'bowl halfbowl' }) : ''}` : m > 0 ? [...Array(whole)].map(() => ico('bowl', { cls: 'bowl' })).join('') + (half ? ico('bowl', { cls: 'bowl halfbowl' }) : '') : ico('bowl', { cls: 'bowl empty' }); }
      low = state.unpacked && meals() < eaters() * 2;
      label = tr(`식량 ${bowlText(meals())}`) + tr(meals() > 0 && d === 0 ? ' · 오늘 다 같이 먹기엔 모자람' : d > 0 ? ` · 약 ${d}일` : ''); // 조각마다 번역 (js/i18n.js)
    } else { // 정신력 표정 4단계
      html = faceIco(v);
      low = v <= SURVIVAL.lowAt;
      label = `정신력 ${Math.round(v)} (${MOOD_NAMES[moodLevel(v)]})`;
    }
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    if (low && !el.classList.contains('low') && flash[b.key] === 'down') Sound.sfx('warn');
    el.classList.toggle('low', low);
    el.setAttribute('aria-label', label);
    el.dataset.tip = label;
    if (!flash[b.key]) return;
    el.classList.remove('flash-up', 'flash-down');
    void el.offsetWidth;
    el.classList.add(`flash-${flash[b.key]}`);
    clearTimeout(barFlashTimers[b.key]);
    barFlashTimers[b.key] = setTimeout(() => el.classList.remove('flash-up', 'flash-down'), SURVIVAL.flashMs);
  });
}
// HUD 를 누르면 정확한 숫자
$hudBars.addEventListener('click', (e) => {
  if (e.target.closest('#hudParty')) return;
  const tips = [...$hudBars.querySelectorAll('.hud-bar')].filter((e) => !e.hidden).map((e) => e.dataset.tip).filter(Boolean);
  if (tips.length) toast(tips.join('\n'));
});
// HUD 2줄: 위 줄 왼쪽에 날짜 + 남은 날 · 경고 (한 칸에 두 줄), 아래 줄에 상태 아이콘 + 동료
{ const need = document.getElementById('hudNeed'); const day = document.querySelector('.hud-day'); if (need && day) day.appendChild(need); }
// 동료 얼굴은 상태 아이콘 줄 오른쪽에 (HUD 를 얇게)
{ const hp = document.getElementById('hudParty'); if (hp) $hudBars.appendChild(hp); }
// HUD 아이콘 (선 아이콘)
document.querySelectorAll('.hud-ico[data-ico]').forEach((e) => { e.innerHTML = ico(e.dataset.ico); });

function barEl(key) {
  return $hudBars.querySelector(`[data-bar="${key}"]`);
}

// 날짜 표시: "11월 8일 · D+5" (프롤로그 "11월 2일 · D-1", 사태 당일 11월 3일 = D+0). 일지 도장도 D+n
function dayLabel(day) {
  return `${dateLabel(day)} · ${day < 0 ? `D${day}` : `D+${day}`}`;
}

// HUD 한 줄: "11월 8일 · D+5 · 오전 9시" (소지품·상태는 하단 가방 바)
function renderHudInv() {
  $hudDay.textContent = `${dayLabel(state.day)}${state.time ? ` · ${state.time}` : ''}`;
  // 🚁 구조까지 남은 날 (긴급속보가 끝난 뒤부터)
  $hudRescue.hidden = true; // 🎯 남은 날은 막대 아래 '지금 필요한 것' 한 줄로 (js/advice.js)
  if (state.countdownOn) {
    const left = Math.max(0, RESCUE_DAY - Math.max(0, state.day));
    $hudRescue.textContent = left ? `구조까지 ${left}일` : '오늘 구조';
  }
  renderBag();
  renderBars();
  renderParty();
  renderNeed();
}

function hideHud() {
  $hud.hidden = true;
  setBagVisible(false);
}

function next() {
  state.index += 1;
  renderStep();
}

// 사망하면 남은 상황을 건너뛰고 엔딩 연출로
function endGame() {
  state.index = state.steps.findIndex((s) => s.kind === 'ending');
  renderStep();
}

function renderStep() {
  state.locked = false;
  state.panicking = false;
  if (jv.open) closeJournal(true); // HUD 로 열어 둔 일지는 닫고 진행
  closeSheet();
  stopChoiceTimer();
  // 조건이 안 맞는 단계(lateStart 분기)는 건너뜀
  while (state.steps[state.index].kind !== 'result' && stepSkipped(state.steps[state.index])) state.index += 1;
  const step = state.steps[state.index];
  // 자동 저장: 이 단계가 시작되기 직전 상태 (새로고침 → 이어하기로 같은 장면을 같은 난수로 다시 시작)
  autoSave(step);
  if (step.key === 'decision') saveDay5Snapshot();
  gaEvent('scene_reach', { scene_id: step.key || step.kind, day: state.day });
  // 🩹 긁힌 상처 + 💊 → 이 단계로 넘어가기 전에 응급처치 (끝나면 renderStep 을 다시 부름)
  if (state.firstAidPending && !state.died) {
    if (state.items.includes('firstAid') && state.status.includes('scratched')) {
      renderFirstAid();
      return;
    }
    state.firstAidPending = false;
  }
  // 하루가 끝나고 다음 날로 넘어가는 자리: 쉬어 가는 카드 (js/days.js). [다음 날로] 를 누르면 renderStep 을 다시 부름
  if (restCardDue(step)) {
    renderRestCard(step);
    return;
  }
  if (step.kind === 'news') saveProloguePicks();
  updateSkipPrologue();
  if (step.kind !== 'card' && step.kind !== 'journal') state.exStreak = 0; // 탐색 연속 카운트 (긴장의 리듬)
  if (dayFlow(step)) return; // 🌅 아침 → ☀️ 낮 → 🌙 밤 (js/days.js): 빈 날은 하루씩, 탐색 단계는 하루로
  // 쉬느라 이미 지나간 탐색 날은 건너뜀 (쉬기 N일 = 정확히 N일)
  if (step.kind === 'card' && state.restUntil != null && step.day < state.day) { next(); return; }
  // 날짜가 지나면 하루마다 🥫 · ❤️ 변화. ❤️ 0 이면 사망
  if (!state.died && step.kind !== 'result') {
    const beforeBars = snapshotBars();
    advanceTo(stepDay(step));
    // 여러 날이 한 번에 묶인 "며칠이 흘렀다" 요약에 붙일 식량·건강 변화
    state.dayDelta = { supply: state.bars.supply - beforeBars.supply, health: state.bars.health - beforeBars.health };
  }
  if (step.key === 'dest') showOnce('dest', '🧭 이 선택이 남은 경로를 정한다. 신중하게 골라야 한다.');
  state.rescueArrive = false;
  if (!state.died && state.bars.health <= 0) {
    die(healthDeathCause());
    addMoment(state.deathCause === 'starvation' ? '💀 먹을 것이 바닥난 채 버텼다' : '💀 쉬지 못하고 버텼다', { death: true });
    addMemory(state.deathCause === 'starvation' ? '먹을 것 없이 하루를 더 버텼다.' : '쉬지 못하고 하루를 더 걸었다.', 9);
    renderDeath();
    return;
  }
  // ⑨ 검역: 긁힌 상처가 남아 있으면 헬기 없이 검역 엔딩
  if (step.key === 'heli' && !state.died && state.status.includes('scratched')) {
    die('quarantine');
    endGame();
    return;
  }
  syncParty(); // 동료 상태 → withMinjae 등 플래그 (장면 조건에 씀)
  document.body.classList.toggle('in-game', step.kind !== 'result');
  document.body.classList.toggle('photo-red', step.kind === 'stairs'); // 15층 계단: 어둡고 붉은 사진
  const dimImg = step.data && step.data.photoDim && SCENE_IMAGES[step.data.image];
  document.body.classList.toggle('photo-dim', !!(dimImg && (dimImg.usingFallback || !dimImg.fallback))); // 털린 집 · 경로별 장면: 대신 쓰는 사진이면 어둡게
  moveTo(upcomingPlace(state.index)); // 장소가 바뀌면 걷는 연출 (일지 알림이 뜨는 동안)
  preloadAhead();
  if (step.kind === 'journal') renderJournal(step);
  else if (step.kind === 'question') renderQuestion(step);
  else if (step.kind === 'news') renderNews();
  else if (step.kind === 'packing') renderPacking(step);
  else if (step.kind === 'unpack') renderUnpack();
  else if (step.kind === 'card') renderExplore(step); // 하루 탐색 (js/explore.js)
  else if (step.kind === 'march') renderMarch(step);
  else if (step.kind === 'gymdoor') renderGymDoor();
  else if (step.kind === 'roof') renderRoof();
  else if (step.kind === 'stairs') renderStairs();
  else if (step.kind === 'supply') renderSupply();
  else if (step.kind === 'radio') renderRadio();
  else if (step.kind === 'storeroom') renderStoreroom();
  else if (step.kind === 'farewell') renderFarewell();
  else if (step.kind === 'raid') renderRaid(step); // 목적지 갈래 (js/routes.js)
  else if (step.kind === 'stayEnd') renderStayEnd();
  else if (step.kind === 'checkpoint') renderCheckpoint();
  else if (step.kind === 'petFarewell') renderPetFarewell();
  else if (step.kind === 'riverBoard') renderRiverBoard();
  else if (step.kind === 'lastRun') renderLastRun();
  else if (step.kind === 'watch') renderWatch();
  else if (step.kind === 'ending') renderEnding();
  else if (step.kind === 'epilogue') renderEpilogue();
  else if (step.kind === 'event') renderEvent();
  else renderResult();
}

/* ---------- 장면 이미지 ---------- */

const imgLoads = {}; // 키 → Promise<boolean>
const imgOk = {};    // 키 → true / false (불러오기가 끝난 것만)
const imgRatio = {}; // 키 → 가로/세로 비율

function loadImage(key) {
  const im = SCENE_IMAGES[key];
  if (!im) return Promise.resolve(false);
  if (!imgLoads[key]) {
    imgLoads[key] = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        imgOk[key] = img.naturalWidth > 0;
        if (imgOk[key]) imgRatio[key] = img.naturalWidth / img.naturalHeight;
        resolve(imgOk[key]);
      };
      img.onerror = () => { imgOk[key] = false; resolve(false); };
      img.src = SCENE_IMG_BASE + im.file;
    });
  }
  return imgLoads[key];
}

// 다음 장면 이미지 미리 불러오기
function preloadAhead(count = 2) {
  let found = 0;
  for (let i = state.index; i < state.steps.length && found < count; i += 1) {
    const step = state.steps[i];
    const key = stepImage(step);
    if (key) { loadImage(key); found += 1; }
  }
}

/* ---------- 장면 사진 (화면 전체 배경) ---------- */

const $stage = document.getElementById('stage');
const stageLayers = [...$stage.querySelectorAll('.stage-layer')];
const bgPhoto = { key: null, active: 0, token: 0, focus: { x: 0.5, y: 0.5 }, space: 0 };
const PORTRAIT_RATIO = 0.8; // 폭이 높이의 이 배수 이하이면 세로 화면 레이아웃
const PHOTO_CAP = 0.5;      // 세로 화면에서 사진 최대 높이 (화면 높이 비율)
const PHOTO_MIN = 0.2;      // 글이 길면 사진을 이만큼까지 줄여서 스크롤 없이 보이게 (그래도 넘치면 화면 전체가 스크롤)
const curScene = { key: null, cap: PHOTO_CAP };

function isPortrait() {
  return window.innerWidth <= window.innerHeight * PORTRAIT_RATIO;
}

function applyOrientation() {
  document.body.classList.toggle('portrait', isPortrait());
}

// '50% 40%' → { x: 0.5, y: 0.4 }. 없거나 형식이 틀리면 50% 50%
function parseFocus(f) {
  const m = /^\s*(-?[\d.]+)%\s+(-?[\d.]+)%\s*$/.exec(f || '');
  return m ? { x: Number(m[1]) / 100, y: Number(m[2]) / 100 } : { x: 0.5, y: 0.5 };
}

// 장면 사진을 배경으로 (0.8초 크로스페이드). 사진이 없거나 못 불러오면 무드 그라데이션만 보임
function setScenePhoto(key, focus) {
  const token = ++bgPhoto.token;
  if (key && state && SCENE_IMAGES[key]) state.lastPhoto = key;
  const im = key && SCENE_IMAGES[key];
  if (!im) {
    clearScenePhoto();
    return;
  }
  const f = parseFocus(focus);
  if (key === bgPhoto.key) { // 같은 사진이면 위치만 다시 맞춤
    bgPhoto.focus = f;
    layoutPhoto(stageLayers[bgPhoto.active]);
    return;
  }
  loadImage(key).then((ok) => {
    if (token !== bgPhoto.token) return;
    if (!ok) {
      if (im.fallback && SCENE_IMAGES[im.fallback]) { // 새 사진이 아직 없으면 지금 쓰는 사진으로
        SCENE_IMAGES[key] = { ...SCENE_IMAGES[im.fallback], usingFallback: true };
        delete imgLoads[key];
        delete imgOk[key];
        const step = state && state.steps && state.steps[state.index];
        if (step && step.data && step.data.photoDim) document.body.classList.add('photo-dim');
        setScenePhoto(key, focus);
        return;
      }
      clearScenePhoto();
      fitPortrait();
      return;
    }
    const next = 1 - bgPhoto.active;
    const layer = stageLayers[next];
    const url = `url("${SCENE_IMG_BASE + im.file}")`;
    layer.querySelector('.stage-fill').style.backgroundImage = url;
    layer.querySelector('.stage-pic').style.backgroundImage = url;
    layer.style.setProperty('--ar', String(imgRatio[key] || 0.75));
    bgPhoto.focus = f;
    layoutPhoto(layer);
    stageLayers[bgPhoto.active].classList.remove('on');
    layer.classList.add('on');
    bgPhoto.active = next;
    bgPhoto.key = key;
    document.body.classList.add('has-photo');
    if (typeof Depth !== 'undefined') { Depth.show(next, key); Depth.loop(); } // 입체 사진 · 손전등 (js/depth.js)
    fitPortrait();
  });
}

function clearScenePhoto() {
  bgPhoto.token += 1; // 불러오는 중인 사진이 나중에 다시 켜지지 않게
  bgPhoto.key = null;
  stageLayers.forEach((l) => l.classList.remove('on'));
  document.body.classList.remove('has-photo');
  if (typeof Depth !== 'undefined') Depth.loop();
}

// 가로 화면: 화면 높이에 맞춰 가운데. 세로 화면: HUD 바로 아래, 폭에 맞추되 높이는 bgPhoto.space 이하
// (어느 쪽이든 사진은 잘리지 않음. 초점 값은 남겨 두지만 영향 없음)
function layoutPhoto(layer) {
  const { x, y } = bgPhoto.focus;
  layer.style.setProperty('--fx', String(x));
  layer.style.setProperty('--fy', String(y));
  const ar = Number(layer.style.getPropertyValue('--ar')) || 0.75;
  const W = window.innerWidth;
  const H = window.innerHeight;
  if (isPortrait()) {
    const h = bgPhoto.space || Math.min(W / ar, H * PHOTO_CAP);
    const w = Math.min(W, h * ar);
    layer.style.setProperty('--pt', `${hudHeight()}px`);
    layer.style.setProperty('--ph', `${Math.round(h)}px`);
    layer.style.setProperty('--pw', `${Math.round(w)}px`);
    layer.style.setProperty('--pl', `${Math.round((W - w) / 2)}px`);
    layer.dataset.fit = w < W - 1 ? 'contain' : 'cover';
  } else {
    layer.dataset.fit = H > 0 && W < H * ar ? 'cover' : 'contain';
  }
}

function hudHeight() {
  return $hud.hidden ? 0 : Math.round($hud.getBoundingClientRect().height);
}

// 세로 화면: 사진 높이(= 글 영역 위 빈 공간)를 정함. 기본은 화면의 50%(폭에 맞춘 높이가 더 작으면 그만큼),
// 글이 다 들어가지 않으면 30% 까지 줄여서 스크롤 없이 보이게
function fitPortrait() {
  const panel = $app.querySelector('.panel');
  if (!isPortrait() || !panel) {
    bgPhoto.space = 0;
    document.body.style.removeProperty('--photo-space');
    return;
  }
  const W = window.innerWidth;
  const H = window.innerHeight;
  const key = curScene.key;
  const hasPhoto = !!(key && SCENE_IMAGES[key]) && imgOk[key] !== false;
  const ar = imgRatio[key] || 0.75;
  const maxSpace = hasPhoto ? Math.min(W / ar, H * curScene.cap) : 8;
  const minSpace = Math.min(maxSpace, H * (curScene.min || PHOTO_MIN));
  const cs = getComputedStyle(panel);
  const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  const inner = panel.querySelector('.panel-inner');
  const need = inner ? inner.offsetHeight : 0;
  const availAtMax = H - hudHeight() - maxSpace - pad;
  const space = Math.max(minSpace, Math.min(maxSpace, maxSpace - Math.max(0, need - availAtMax)));
  // HUD 가 두 줄 이상으로 길어지면(경고 줄 등) 글이 HUD 밑에 깔리지 않게 그만큼 내림
  const appTop = $app.getBoundingClientRect().top + ($app.closest('.wrap') ? $app.closest('.wrap').scrollTop : 0);
  const under = Math.max(0, hudHeight() - appTop);
  bgPhoto.space = Math.round(Math.max(space, hasPhoto ? 0 : under + 8));
  document.body.style.setProperty('--photo-space', `${bgPhoto.space}px`);
  if (bgPhoto.key) layoutPhoto(stageLayers[bgPhoto.active]);
}

let photoResizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(photoResizeTimer);
  photoResizeTimer = setTimeout(() => {
    applyOrientation();
    fitPortrait();
    if (bgPhoto.key) layoutPhoto(stageLayers[bgPhoto.active]);
  }, 150);
});
applyOrientation();

/* ---------- 1인칭: 장소 이동 ---------- */

const WALK_MS = 800;
let walkTimer = null;

function stepPlace(step) {
  if (step.kind === 'question') return step.data.place || null;
  if (step.kind === 'news') return NEWS.place || null;
  if (step.kind === 'packing') return PACKING.place || null;
  if (step.kind === 'unpack') return UNPACK.place;
  if (step.kind === 'card' || step.kind === 'march') return deckInfo(step.deck || MARCH.deck).place;
  if (step.kind === 'gymdoor' || step.kind === 'roof') return 'gym';
  if (step.kind === 'stairs') return STAIRS.place;
  if (step.kind === 'supply') return SUPPLY_BOX.place;
  if (step.kind === 'radio') return RADIO.place;
  if (step.kind === 'storeroom') return STOREROOM.place;
  if (step.kind === 'watch') return NIGHT_WATCH.place;
  return null;
}

// from 부터 처음 나오는 장면의 장소 (일지 · 이벤트 · 건너뛰는 단계는 넘어감)
function upcomingPlace(from) {
  for (let i = from; i < state.steps.length; i += 1) {
    const step = state.steps[i];
    if (stepSkipped(step)) continue;
    const place = stepPlace(step);
    if (place) return place;
    if (['question', 'news', 'packing', 'unpack', 'stairs', 'supply', 'radio', 'storeroom', 'watch', 'card', 'march', 'result'].includes(step.kind)) return null;
  }
  return null;
}

// 장소가 바뀌면 걷듯이 출렁이며 넘어감. 같은 장소거나 일지만 닫힐 때는 하지 않음
function moveTo(place) {
  if (!place) return;
  if (state.place && place !== state.place) walkTransition();
  state.place = place;
}

function walkTransition() {
  if (settings.calmFx) return;
  const b = document.body;
  b.classList.remove('walking');
  void b.offsetWidth; // 애니메이션 다시 시작
  b.classList.add('walking');
  clearTimeout(walkTimer);
  walkTimer = setTimeout(() => b.classList.remove('walking'), WALK_MS + 50);
}

/* ---------- 생존 일지 ---------- */

// 일지 보기 상태 (auto: 장면 앞에서 자동으로 열림 → 닫으면 다음 장면으로)
// 짐 싸기 중 가방 바의 아이템을 누르면 빼는 함수 (짐 싸기 때만)
let packBagRemove = null;

const jv = { open: false, auto: false, page: 0, hudWasHidden: true, returnFocus: null };
let jrNoticeTimer = null;

function updateJournalBtn() {
  if (!state) return;
  $hudJournal.disabled = state.packing || state.locked || state.journal.length === 0;
  $hudDot.hidden = !state.journalUnread;
  // 선택 직후 넘어가는 중이거나 짐 싸기 타이머 중에는 설정·가방 패널을 열 수 없음
  $hudSettings.disabled = state.packing || state.locked;
  $bagBtn.disabled = (state.packing && !packBagRemove) || state.locked;
}

// ~~글자~~ → 손으로 그은 취소선
function jrFormat(text) {
  return esc(text).replace(/~~(.+?)~~/g, '<s class="jr-strike">$1</s>');
}

function jrPlain(text) {
  return text.replace(/~~(.+?)~~/g, '$1');
}

// 조건이 맞는 줄만 골라 기록하고, 알림 뒤 일지를 엶
function renderJournal(step) {
  const j = step.data;
  const shown = j.lines.filter((l) => typeof l === 'string' || meets(l.when));
  // 지난 카드 결과(연필) → 원래 일지 → 막대 경고(붉은 펜)
  state.pendingLog.splice(0); // 지난 날의 기록은 이미 화면에서 본 것이라 일지에는 다시 쓰지 않음 (장면·결과·일지 세 번 반복 금지)
  const logs = [];
  const warns = BARS
    .filter((b) => state.bars[b.key] <= (b.key === 'supply' ? Math.min(SURVIVAL.lowAt, SURVIVAL.warnSupplyAt) : SURVIVAL.lowAt) && (b.key !== 'supply' || state.unpacked))
    .map((b) => SURVIVAL.warnings[b.key]);
  state.journal.push({
    date: j.date,
    weather: j.weather,
    dday: j.dday,
    lines: [...logs, ...shown.map((l) => fillText(typeof l === 'string' ? l : l.text)), ...warns],
    // 줄 종류: '' 기본 · pen 조건 줄(파란 펜) · log 카드 기록 · warn 막대 경고
    kinds: [...logs.map(() => 'log'), ...shown.map((l) => (typeof l === 'string' ? '' : 'pen')), ...warns.map(() => 'warn')],
    image: upcomingImage(state.index + 1),
  });
  state.journalUnread = true;
  updateJournalBtn();

  // 알림이 떠 있는 동안 뒤 화면은 조작할 수 없게
  $wrap.setAttribute('inert', '');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (REDUCED_MOTION) {
    openJournal(true);
    return;
  }
  $jrNotice.textContent = JOURNAL_NOTICE;
  $jrNotice.classList.add('show');
  clearTimeout(jrNoticeTimer);
  jrNoticeTimer = setTimeout(() => {
    $jrNotice.classList.remove('show');
    openJournal(true);
  }, JOURNAL_NOTICE_MS);
}

function openJournal(auto) {
  if (!state || !state.journal.length) return;
  jv.open = true;
  jv.auto = auto;
  jv.page = state.journal.length - 1;
  jv.hudWasHidden = $hud.hidden;
  jv.returnFocus = auto ? null : document.activeElement;
  if (!auto) state.journalUnread = false;
  updateJournalBtn();

  $hud.hidden = true;
  $wrap.setAttribute('inert', '');
  document.body.classList.add('jr-lock');
  $journal.hidden = false;
  renderJournalPage(null);
  $jrBook.classList.remove('opening');
  void $jrBook.offsetWidth; // 애니메이션 다시 시작
  $jrBook.classList.add('opening');
  $jrNext.focus({ preventScroll: true });
}

// silent: 다음 장면으로 넘어가지 않고 닫기만
function closeJournal(silent) {
  if (!jv.open) return;
  jv.open = false;
  $journal.hidden = true;
  $wrap.removeAttribute('inert');
  document.body.classList.remove('jr-lock');
  $hud.hidden = jv.hudWasHidden;
  if (silent) return;
  if (jv.auto) next();
  else if (jv.returnFocus && jv.returnFocus.focus) jv.returnFocus.focus({ preventScroll: true });
}

function renderJournalPage(dir) {
  const e = state.journal[jv.page];
  Sound.sfx('page');
  const im = e.image && SCENE_IMAGES[e.image];
  const photo = im && imgOk[e.image] !== false
    ? `<figure class="jr-photo" data-photo="${e.image}"${imgOk[e.image] ? '' : ' hidden'}>` +
      `<img src="${SCENE_IMG_BASE + im.file}" alt="${esc(im.alt)}"></figure>`
    : '';

  $jrPages.innerHTML = `
    <div class="jr-page jr-left">
      <h2 class="jr-date" id="jrTitle">${esc(e.date)}${e.weather ? `<span class="jr-weather">날씨: ${esc(e.weather)}</span>` : ''}</h2>
      ${photo}
    </div>
    <div class="jr-page jr-right">
      <div class="jr-text" aria-hidden="true">${e.lines.map((l, i) =>
        `<p class="jr-line${e.kinds[i] ? ` jr-${e.kinds[i]}` : ''}" style="animation-delay:${i * JOURNAL_LINE_MS}ms">${jrFormat(l)}${e.kinds[i] === 'cut' ? '<span class="ink"></span>' : ''}</p>`).join('')}</div>
      ${e.stamp ? `<div class="jr-final-stamp tone-${e.stamp.tone}" aria-hidden="true">${esc(e.stamp.text)}</div>` : ''}
    </div>`;
  // 마지막 장: 문장이 다 나온 뒤 도장이 쾅 (화면 살짝 흔들림)
  $jrBook.classList.remove('final-shake');
  if (e.stamp) {
    $jrBook.style.setProperty('--stamp-delay', `${e.lines.length * JOURNAL_LINE_MS + 700}ms`);
    const page = jv.page;
    setTimeout(() => { if (jv.open && jv.page === page) Sound.sfx('stamp'); }, e.lines.length * JOURNAL_LINE_MS + 700);
    void $jrBook.offsetWidth;
    if (!settings.calmFx) $jrBook.classList.add('final-shake');
  }
  $jrPages.scrollTop = 0;
  $jrStamp.textContent = e.dday;
  $jrCount.textContent = `일지 ${jv.page + 1} / ${Math.max(JOURNALS.length, state.journal.length)}`;
  $jrPrev.disabled = jv.page === 0;
  // 스크린리더는 본문 전체를 한 번에 읽음
  $jrSr.textContent = `${tr(e.date)}, ${tr(e.weather)}, ${e.dday}. ${e.lines.map((l) => l.split('~~').map((x) => tr(x.trim())).filter(Boolean).join(' ')).join(' ')}${e.stamp ? ` ${tr('도장:')} ${tr(e.stamp.text)}` : ''}`; // 조각마다 번역 (js/i18n.js)

  const fig = $jrPages.querySelector('[data-photo]');
  if (fig && fig.hidden) {
    loadImage(fig.dataset.photo).then((ok) => {
      if (ok) fig.hidden = false;
      else fig.remove();
    });
  }

  $jrPages.classList.remove('turn-next', 'turn-prev');
  if (dir) {
    void $jrPages.offsetWidth;
    $jrPages.classList.add(`turn-${dir}`);
  }
}

function journalPrev() {
  if (!jv.open || jv.page <= 0) return;
  jv.page -= 1;
  renderJournalPage('prev');
}

// 다음 장이 있으면 넘기기만 (스와이프, → 키)
function journalNextPage() {
  if (!jv.open || jv.page >= state.journal.length - 1) return false;
  jv.page += 1;
  renderJournalPage('next');
  return true;
}

// [계속]: 다음 장, 가장 최신 장이면 닫기
function journalForward() {
  if (!jv.open) return;
  if (!journalNextPage()) closeJournal(false);
}

$hudJournal.addEventListener('click', () => {
  if (!$hudJournal.disabled) openJournal(false);
});
$jrPrev.addEventListener('click', journalPrev);
$jrNext.addEventListener('click', journalForward);

// 탭하면 문장을 즉시 전부 표시
$jrPages.addEventListener('click', () => {
  const t = $jrPages.querySelector('.jr-text');
  if (t) t.classList.add('all');
});

document.addEventListener('keydown', (e) => {
  if (!jv.open) return;
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    journalPrev();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    journalNextPage();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) journalForward();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeJournal(false);
  }
});

// 모바일 좌우 스와이프
let jrTouch = null;
$jrStage.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  jrTouch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
}, { passive: true });
$jrStage.addEventListener('touchend', (e) => {
  if (!jrTouch) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - jrTouch.x;
  const dy = t.clientY - jrTouch.y;
  jrTouch = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  if (dx < 0) journalNextPage();
  else journalPrev();
});
