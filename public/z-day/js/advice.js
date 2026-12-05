// Z-DAY · 선택의 근거: 지금 필요한 것(HUD 한 줄 · ⭐) · 선택지 한 줄 설명 · 동료의 한마디 · 쓸모 있는 물건 표시
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  숫자는 보여 주지 않음. 동료의 한마디는 연출용 난수(Math.random)라 게임 결과에는 영향이 없음
'use strict';

/* ---------- 지금 필요한 것 ---------- */

// 오늘 하루 🥫 감소량 (passDay 와 같은 계산)
function dailyFoodLoss() {
  const group = state.flags.includes('joinedGroup');
  const long = state.flags.includes('destGym') || state.flags.includes('destStay');
  const base = group ? SURVIVAL.dailySupplyGroup : long ? SURVIVAL.dailySupplyLong : SURVIVAL.dailySupply;
  const party = group ? 0 : Math.min(PARTY_COST_CAP, Object.entries(PARTY_COST).reduce((s, [id, v]) => s + (partyWith(id) ? v : 0), 0));
  return base + party;
}

function foodDays() {
  return daysLeft(); // 🍚 끼니 ÷ 오늘 먹을 입 (js/days.js)
}

// { food, heal, mind } 지금 급한 것 · warn: ⚠️ 한 줄 (가장 급한 것 하나)
function needState() {
  const n = { food: false, heal: false, mind: false, warn: '' };
  if (!state || !state.unpacked) return n;
  n.food = foodDays() <= 1;
  n.heal = state.status.includes('scratched') || state.status.includes('wounded') || state.bars.health <= 35;
  n.mind = state.bars.mind <= 30;
  if (state.status.includes('wounded')) n.warn = '🤕 중상 · 쉬어야 한다';
  else if (state.status.includes('scratched')) n.warn = '⚠️ 상처 치료 필요';
  else if (state.bars.health <= 25) n.warn = '⚠️ 건강 위험';
  else if (state.bars.mind <= 25) n.warn = '⚠️ 정신력 위험';
  else if (partyWith('minjae') && state.day >= 9 && state.day <= 12 && !state.flags.includes('gaveMeds')) n.warn = '⚠️ 민재가 기침한다';
  return n;
}

// 🎯 목적지와 남은 날
function goalText() {
  const f = state.flags;
  const left = (d) => Math.max(0, d - Math.max(0, state.day));
  const days = (d, label) => (left(d) ? `${label}까지 ${left(d)}일` : `오늘 ${label}`);
  if (f.includes('destRiver') && !f.includes('boatMissed')) return `🎯 ⛴️ ${days(RIVER_BOARD.day, '배 출항')}`;
  if (f.includes('destCheckpoint')) return `🎯 🛂 ${days(f.includes('lateStart') ? CHECKPOINT.lateDay : CHECKPOINT.day, '검문소')}`;
  if (f.includes('destStay')) return `🎯 🏠 ${days(RESCUE_DAY, '구조')}`;
  if (f.includes('destGym') || f.includes('boatMissed')) return `🎯 🚁 ${days(RESCUE_DAY, '헬기')}`;
  const n = left(RESCUE_DAY);
  return n ? `🚁 구조까지 ${n}일` : '🚁 오늘 구조';
}

const $hudNeed = document.getElementById('hudNeed');
function renderNeed() {
  if (!$hudNeed) return;
  if (!state || !state.countdownOn) { $hudNeed.hidden = true; return; }
  showOnce('need', '🎯 화면 위 한 줄이 지금 가장 급한 것을 알려 준다. ⭐ 표시가 붙은 선택지가 그걸 채워 준다.');
  const parts = [stripEmoji(goalText())];
  if (state.unpacked) {
    const d = foodDays();

  }
  const w = needState().warn;
  if (w) parts.push(`<span class="need-warn">${ico('warn')}${stripEmoji(w)}</span>`);
  $hudNeed.innerHTML = parts.join('<i aria-hidden="true">·</i>');
  $hudNeed.hidden = false;
}

// 이 선택(또는 결과)이 무엇을 채워 주는지
function choiceFills(c) {
  const outs = [c, c.roll && c.roll.success, c.check && c.check.success, c.minigame && c.minigame.success].filter(Boolean);
  const eff = (k) => outs.some((o) => ((o.effects || {})[k] || 0) > 0 || ((o.plus || {})[k] || 0) > 0);
  const item = (id) => outs.some((o) => toList(o.addItem).includes(id) || toList(o.addItemPick).includes(id));
  return { food: eff('supply') || item('can'), heal: eff('health') || item('firstAid'), mind: eff('mind') };
}
function needMatches(fills) {
  const n = needState();
  return (n.food && fills.food) || (n.heal && fills.heal) || (n.mind && fills.mind);
}
const NEED_TAG = '<span class="need-tag">지금 필요한 것</span>';
// 한 화면에 ⭐ 는 가장 맞는 하나에만: setNeedBest(선택지 목록) 뒤 choiceMetaHtml 이 그 하나에만 붙임
let needBest = null;
function needScore(fills) {
  const n = needState();
  return (n.food && fills.food ? 2 : 0) + (n.heal && fills.heal ? 1.5 : 0) + (n.mind && fills.mind ? 1 : 0);
}
function setNeedBest(list) {
  let best = null;
  let top = 0;
  list.forEach((c) => { const s = needScore(choiceFills(c)); if (s > top) { top = s; best = c; } });
  needBest = best;
}

/* ---------- 선택지 한 줄 설명 (숫자 없이, 무엇을 걸고 무엇을 얻는지) ---------- */

const STAT_WORD = {
  luck: '운이 좋으면', stamina: '몸이 버텨 준다면', calm: '침착하게 버틴다면', judgment: '잘 판단한다면',
  coop: '사람들이 믿어 준다면', prep: '준비가 돼 있다면',
};
const MG_WORD = {
  run: '다리가 버텨야 한다', stealth: '멈출 때를 알아야 한다', hold: '숨을 참고 버텨야 한다', mash: '힘껏 버텨야 한다',
  timing: '손이 정확해야 한다', balance: '중심을 잡아야 한다', light: '어둠 속에서 길을 찾아야 한다', memory: '길을 기억해야 한다',
  drag: '손이 빨라야 한다', code: '단서를 떠올려야 한다', whack: '눈이 빨라야 한다', dial: '귀가 밝아야 한다',
};
const TRAIT = { prep: '준비성', judgment: '판단력', calm: '침착함', coop: '협동심', stamina: '체력', luck: '운' };

function gainWords(o) {
  if (!o) return [];
  const e = { ...(o.effects || {}) };
  Object.entries(o.plus || {}).forEach(([k, v]) => { e[k] = (e[k] || 0) + v; });
  const w = [];
  if (e.supply > 0 || toList(o.addItem).includes('can')) w.push('먹을 것');
  if (e.health > 0) w.push('몸 회복');
  if (e.mind > 0) w.push('마음의 여유');
  toList(o.addItem).filter((id) => id !== 'can' && ITEMS[id]).forEach((id) => w.push(ITEMS[id].name));
  if (o.addItemPick) w.push('쓸 만한 물건');
  Object.entries(o.rel || {}).filter(([, v]) => v > 0).forEach(([k]) => w.push(`${REL[k].label}의 마음`));
  return w;
}
// 잃는 것: 짧은 서술 ("다친다", "식량이 준다" …)
function lossWords(o) {
  if (!o) return [];
  const e = { ...(o.effects || {}) };
  Object.entries(o.plus || {}).forEach(([k, v]) => { e[k] = (e[k] || 0) + v; });
  const w = [];
  if (e.health < 0) w.push('다친다');
  if (e.supply < 0) w.push('식량이 준다');
  if (e.mind < 0) w.push('마음이 무거워진다');
  if (o.removeItem) toList(o.removeItem).forEach((id) => ITEMS[id] && w.push(`${ITEMS[id].name}${objParticle(ITEMS[id].name)} 쓴다`));
  Object.entries(o.rel || {}).filter(([, v]) => v < 0).forEach(([k]) => w.push(`${REL[k].label}${objSubject(REL[k].label)} 멀어진다`));
  return w;
}
// 숫자 느낌 대신 이야기 느낌으로 ("침착함이 자란다" → "당황하지 않는 사람이 된다")
function traitWords(o) {
  const e = (o && o.effects) || {};
  const up = Object.keys(TRAIT).filter((k) => (e[k] || 0) > 0).map((k) => TRAIT[k]);
  const down = Object.keys(TRAIT).filter((k) => (e[k] || 0) < 0).map((k) => TRAIT[k]);
  const last = (arr) => arr[arr.length - 1];
  return [
    up.length ? `${up.join('·')}${objSubject(last(up))} 조금씩 몸에 밴다` : '',
    down.length ? `${down.join('·')}${objSubject(last(down))} 자꾸 흔들린다` : '',
  ].filter(Boolean).join(', ');
}

// 받침에 맞는 조사: 목록 + 을/를, 이름 + 은/는
function objList(arr) {
  const t = arr.join(' · ');
  return t + objParticle(arr[arr.length - 1]);
}
function topicParticle(word) {
  const ch = word.charCodeAt(word.length - 1);
  return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 !== 0 ? '은' : '는';
}

function choiceHint(c) {
  if (c.hint) return c.hint;
  if (CHOICE_HINTS[c.text]) return CHOICE_HINTS[c.text];
  if (c.gamble) return '무언가 얻을 수도 있지만, 문 밖에 뭐가 있는지 모른다';
  const judge = c.roll || c.check;
  const mg = c.minigame;
  const join = (arr) => arr.join(' · ');
  const obj = objList;
  let s = '';
  if (judge) {
    const g = gainWords(judge.success).concat(gainWords(c));
    const l = lossWords(judge.fail);
    s = `${STAT_WORD[statKey(judge.stat)] || '잘 풀리면'} ${g.length ? join(g) : '일이 잘 풀린다'}${l.length ? ` · 아니면 ${l.join(', ')}` : ''}`;
  } else if (mg) {
    const l = lossWords(mg.fail);
    s = `${MG_WORD[mg.type] || '해내야 한다'}${l.length ? ` · 실패하면 ${l.join(', ')}` : ''}`;
  } else {
    const g = gainWords(c);
    const l = lossWords(c);
    if (g.length && l.length) s = `${obj(g)} 얻지만, ${l.join(', ')}`;
    else if (g.length) s = `${obj(g)} 얻는다`;
    else if (l.length) s = `얻는 것 없이 ${l.join(', ')}`;
    else s = traitWords(c);
  }
  if (c.death && meets(c.death.when)) s = `${isWounded() ? '💀 다친 몸으로는 목숨이 걸린다' : '실패하면 크게 다친다'} · ${s}`;
  return s.trim();
}

/* ---------- 가진 물건이 쓸모 있을 때 ---------- */

function choiceUses(c) {
  const ids = [...toList(c.uses)];
  if (c.minigame && c.minigame.lightItem) ids.push(c.minigame.lightItem);
  if (c.minigame && c.minigame.bat) ids.push('bat');
  if (c.gamble) ids.push('cat');
  // 선택지 글이나 태그에 이미 그 물건이 나와 있으면 (예: 🔦 손전등 덕분에) 다시 쓰지 않음
  return [...new Set(ids)].filter((id) => ITEMS[id] && !`${c.text} ${c.tag || ''}`.includes(ITEMS[id].emoji));
}
function usesHtml(c) {
  return choiceUses(c).map((id) => {
    const it = ITEMS[id];
    if (!it) return '';
    const has = state.items.includes(id);
    return `<span class="choice-item ${has ? 'has' : 'miss'}">${it.name}${has ? `${objSubject(it.name)} 있다` : `${topicParticle(it.name)} 없다`}</span>`;
  }).join('');
}

// 선택지 몸통 아래에 붙는 것: ⭐ · 물건 · 한 줄 설명
// 가진 식량보다 많이 내주는 선택 (잠금 + 이유)
function foodShort(c) {
  const need = -(((c && c.effects) || {}).supply || 0);
  return !!state && state.unpacked && need > 0 && state.bars.supply < need;
}
const FOOD_SHORT_NOTE = '내줄 식량이 없다';

// 사망 · 중상이 걸린 선택 (붉은 테두리)
function riskyChoice(c, loc) {
  if (!c) return false;
  if (c.death && meets(c.death.when)) return true;
  if (c.game || c.gamble || (c.minigame && c.death)) return true;
  if (c.minigame && c.minigame.fail && (c.minigame.fail.death || c.minigame.fail.danger)) return true;
  const f = c.roll && c.roll.fail;
  if (f && (f.game || f.death || f.danger)) return true;
  return !!(loc && loc.risk >= 2 && c.roll && LOCATION_DANGER[loc.id]);
}
function riskyMark(c, loc) {
  return riskyChoice(c, loc) ? `<span class="choice-risk" title="크게 다칠 수 있다">${ico('warn')}<span class="sr-only">위험한 선택</span></span>` : '';
}
// 가진 아이템이 쓸모 있는 선택: 오른쪽에 그 아이템 아이콘
function choiceItemIcons(c) {
  return choiceUses(c).filter((id) => state.items.includes(id)).map((id) => `<span class="choice-itemico" title="${ITEMS[id].name}">${itemIco(id)}<span class="sr-only">${ITEMS[id].name} 있음</span></span>`).join('');
}

/* ---------- 판정 가능성: 높음 65%+ · 보통 40~64% · 낮음 40% 미만 + 실제로 영향을 준 이유 한 줄 ----------
 *  roll: { stat, min | target }. opts.retry: 민재가 탐색 실패를 한 번 더 굴려 줌 · opts.late: 날이 갈수록 어려워진 탐색
 */
function oddsInfo(roll, opts = {}) {
  const stat = statKey(roll.stat);
  const target = roll.min != null ? roll.min : roll.target;
  let p = rollChance({ stat, target });
  if (opts.retry) p = 1 - (1 - p) * (1 - p);
  const tier = p >= 0.65 ? 'hi' : p >= 0.4 ? 'mid' : 'lo';
  const st = statInfo(stat);
  const subj = `${st.label}${hasBatchim(st.label) ? '이' : '가'}`;
  const diff = val(stat) - target;
  // 몸 상태 · 물건 · 동료 보정 (크기 순) → 능력 → 민재 재도전 → 날짜
  const reasons = chanceMods({ stat, target, dark: roll.dark }).filter((m) => m.text)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d) || (a.aid ? -1 : 1)).map((m) => m.text);
  if (opts.retry) reasons.push('민재가 한 번 더 살펴 높아짐');
  if (diff >= 8) reasons.push(`${subj} 받쳐 줘 높아짐`);
  else if (diff <= -8) reasons.push(`${subj} 모자라 낮아짐`);
  if (opts.late && tier !== 'hi') reasons.push('날이 갈수록 위험해져 낮아짐');
  return { p, tier, reason: reasons.slice(0, 2).join(' · ') };
}
function oddsHtml(roll, opts) {
  const o = oddsInfo(roll, opts);
  return `<span class="choice-odds ${o.tier}"><b>가능성 ${{ hi: '높음', mid: '보통', lo: '낮음' }[o.tier]}</b>${o.reason ? `<span>${esc(o.reason)}</span>` : ''}</span>`;
}

function choiceMetaHtml(c, hintOverride) {
  const hint = hintOverride || choiceHint(c);
  const star = c === needBest ? NEED_TAG : '';
  const uses = usesHtml(c);
  return star || uses || hint ? `<span class="choice-why">${star}${uses}${esc(hint)}</span>` : '';
}

/* ---------- 동료의 한마디 ---------- */

const PARTY_SAY = {
  minjae: {
    danger: ['거기 너무 조용해. 느낌이 안 좋아.', '서두르지 말자. 한 번 더 보고 가.', '저 정도면 우리 둘로는 무리야.', '…나 다리 아직 괜찮아. 신경 쓰지 마.'],
    help: ['도와주는 건 좋은데, 우리 먹을 것도 생각해.', '할 수 있으면 하자. 대신 오래는 안 돼.'],
    hungry: ['식량 계산해 봤는데, 이대로면 며칠 못 가.', '오늘은 먹을 거부터 구하자.'],
    calm: ['여긴 괜찮을 거야. 아마도.', '이럴 때 회사 엑셀이 그립네.', '잠깐 앉았다 가자.'],
  },
  harin: {
    danger: ['무서워요… 다른 데로 가면 안 돼요?', '저기 뭐가 움직였어요.', '저 손 꼭 잡고 있을게요.', '발소리 들려요. 쉿…', '저 뒤에 있을게요. 진짜 조용히 할게요.', '눈 감고 있으면 금방 끝나요?', '거기 들어가면 안 될 것 같아요.'],
    help: ['그 사람 도와주면 안 돼요?', '혼자 있으면 무서울 거예요.', '엄마도 누가 도와줬으면 좋겠어요.', '저도 도울 수 있어요. 작으니까 틈으로 들어갈 수 있어요.', '엄마가 그랬어요. 아픈 사람은 그냥 지나치면 안 된대요.', '우리 라면 반 줄까요?'],
    hungry: ['배고파요…', '라면 냄새 나는 것 같아요.', '저 조금만 먹어도 돼요.', '배에서 자꾸 소리 나요. 미안해요.', '저 아까 사탕 하나 숨겨 놨어요. 같이 먹어요.', '물만 마셔도 괜찮아요. 진짜로요.'],
    calm: ['저 오늘은 안 울었어요.', '엄마도 지금 밥 먹고 있을까요?', '저 이제 안 무서워요. 조금.', '구름이 꼭 토끼 같아요.', '엄마는 간호사라서 아픈 사람 다 고쳐요.', '나중에 우리 집 놀러 와요. 엄마가 떡볶이 해 줄 거예요.', '저 이름 쓸 줄 알아요. 하. 린.', '오늘은 별이 보여요.'],
  },
  kongi: {
    danger: ['콩이가 낮게 으르렁거린다.', '콩이가 귀를 납작하게 눕히고 뒷걸음질 친다.', '콩이가 앞발로 땅을 긁으며 한쪽만 노려본다.'],
    help: ['콩이가 꼬리를 흔들며 그쪽으로 코를 내민다.'],
    hungry: ['콩이가 빈 그릇을 코로 민다.', '콩이가 가방 냄새를 킁킁 맡는다.'],
    calm: ['콩이가 꼬리를 천천히 흔든다.', '콩이가 내 발치에 엎드린다.'],
  },
  cat: {
    danger: ['고양이가 털을 곤두세우고 가방 속으로 숨는다.', '고양이가 한쪽을 노려보며 꼬리를 부풀린다.'],
    help: ['고양이가 그쪽을 한 번 보고 하품을 한다.'],
    hungry: ['고양이가 작게 울며 발목에 머리를 비빈다.'],
    calm: ['고양이가 가방 위에서 눈을 가늘게 뜬다.', '고양이가 가방 속에서 고개만 내밀고 주위를 살핀다.'],
  },
};
const ANIMAL = { kongi: true, cat: true };
const saidLines = new Set();
const lastSaid = {}; // 동료마다 바로 전에 한 말 (같은 말을 연달아 하지 않게)

// danger: 위험한 장면인지 · help: 누군가를 돕는 선택이 있는지 · helped: 도움을 받는 동료 (그 동료는 "도와주자"고 말하지 않음)
function partySayHtml({ danger = false, help = false, helped = [] } = {}) {
  if (!state) return '';
  const ids = PARTY_ORDER.filter(partyWith);
  if (!ids.length) return '';
  let mood = needState().food ? 'hungry' : danger ? 'danger' : help ? 'help' : 'calm';
  // 동료도 가끔 틀림: 조용한 장면에서 괜히 경계함 (위험한 장면에서 "조용하네요"는 하지 않음)
  if (mood === 'calm' && Math.random() < 0.2) mood = 'danger';
  const order = mood === 'help' || mood === 'hungry' ? ['harin', 'minjae', 'kongi', 'cat'] : mood === 'danger' ? ['kongi', 'cat', 'minjae', 'harin'] : ids;
  let cands = order.filter((id) => ids.includes(id) && !(mood === 'help' && helped.includes(id)));
  if (!cands.length) { mood = 'calm'; cands = ids; }
  const who = Math.random() < 0.6 ? cands[0] : cands[Math.floor(Math.random() * cands.length)];
  const all = PARTY_SAY[who][mood] || PARTY_SAY[who].calm;
  const pool = all.filter((l) => !saidLines.has(l));
  // 다 한 말이면 그 동료의 말만 다시 쓰되, 바로 전에 한 말은 빼고
  const pick = pool.length ? pool : all.filter((l) => l !== lastSaid[who]);
  const line = (pick.length ? pick : all)[Math.floor(Math.random() * (pick.length || all.length))];
  if (!line) return '';
  if (!pool.length) all.forEach((l) => saidLines.delete(l));
  saidLines.add(line);
  lastSaid[who] = line;
  if (saidLines.size > 30) saidLines.clear();
  const p = PARTY[who];
  return ANIMAL[who]
    ? `<p class="party-say animal"><b>${p.name}</b> ${esc(stripEmoji(line))}</p>`
    : `<p class="party-say"><b>${p.name}</b> "${esc(line)}"</p>`;
}

// 장면이 위험한지 · 돕는 선택이 있는지 (질문 장면 · 카드)
function sceneContext(q, choices) {
  const danger = ['dread', 'chase'].includes(q.mood) || choices.some((c) => (c.death && meets(c.death.when)) || c.gamble || (c.roll && c.roll.fail && c.roll.fail.game));
  const help = choices.some((c) => Object.values(c.rel || {}).some((v) => v > 0) || toList(c.setsFlag).includes('helpedKid'));
  const helped = [...new Set(choices.flatMap((c) => Object.entries(c.rel || {}).filter(([, v]) => v > 0).map(([k]) => k)))];
  return { danger, help, helped };
}
