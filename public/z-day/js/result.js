// Z-DAY · 결과 화면 · 막대 그래프 · 공유 · 친구 결과
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 결과 화면 ---------- */

function renderResult() {
  hideHud();
  setMood(null);
  setScenePhoto(null);
  document.body.classList.remove('epilogue-on');
  if (state.unpacked) state.history[state.day] = snapshotBars(); // 마지막 날 값
  const r = computeResult();
  const id = state.endingId || endingId();
  const e = ENDINGS[id];
  const res = ENDING_RESULTS[e.result];
  const days = r.duration.count;
  const rec = commitEnding() || {};
  const dex = loadDex();
  const isNew = !!rec.isNew;
  checkEndAchievements(id, dex);
  const moments = pickMoments(id);
  r.endingId = id;
  r.title = survivorTitle(id);
  r.moment = moments.length ? momentPlain(moments.find((m) => m.score === Math.max(...moments.map((x) => x.score))).text) : '';
  r.found = foundCount(dex);

  const statRows = STATS.map((s, i) => {
    const v = r.stats[s.key];
    const lv = v < 35 ? 'lv-low' : v < 65 ? 'lv-mid' : 'lv-high';
    return `
      <div class="stat">
        <span class="stat-name">${s.emoji} ${s.label}</span>
        <span class="stat-bar"><i class="${lv}" data-w="${v}" style="transition-delay:${0.3 + i * 0.1}s"></i></span>
        <span class="stat-val">${v}</span>
      </div>`;
  }).join('');

  const deathHtml = e.result === 'dead' ? `
    <p class="res-death">${dateLabel(state.day)} 사망 · 사인: ${esc(e.name)}</p>
    ${e.hint ? `<p class="res-hint">${esc(e.hint)}</p>` : ''}` : '';


  const dexHtml = dexGridHtml(dex, id);

  show(`
    <div class="res-head res-${e.result}">
      <p class="res-badge">${stripEmoji(resultBadge(id))}</p>
      <div class="res-emoji" aria-hidden="true">${e.emoji}</div>
      <h1 class="res-name">${esc(e.name)}</h1>
      <p class="res-stars" aria-label="희귀도 ${e.stars}">${starText(e.stars)}</p>
      ${isNew ? '<p class="res-new">새로운 엔딩 발견</p>' : ''}
    </div>
    ${days === 0 && e.result === 'dead' ? '<p class="days">첫날을 넘기지 못했다</p>' : '<p class="days"><b id="countDays">0</b>일 생존</p>'}
    ${deathHtml}
    ${newAchHtml()}

    ${recallHtml()}

    <div class="survivor-title">
      <p class="st-label">생존자 칭호</p>
      <p class="st-name">${esc(r.title)}</p>
    </div>

    ${relationHtml(dex)}

    <button class="btn btn-ghost" id="journalBtn">${ico('journal')}생존 일지 다시 보기</button>

    <div class="card">
      <p class="card-title dex-head">엔딩 도감 ${r.found}/${ENDING_ORDER.length} <small>최고 기록 ${dex.best}일</small></p>
      <div class="dex-grid">${dexHtml}</div>
    </div>

    <details class="res-more" id="resMore">
      <summary>기록 자세히 보기</summary>
      ${barChartHtml(r.history)}
      <div class="card">
        <p class="card-title">능력치 <small>생존 점수 ${r.score}점</small></p>
        ${statRows}
      </div>
    </details>

    <div class="actions">
      <button class="btn btn-retry btn-pulse" id="retryBtn">${TEXT.retryButton}</button>
      <button class="btn btn-ghost" id="cardBtn">${TEXT.cardButton}</button>
      <button class="btn btn-ghost" id="shareBtn">${TEXT.shareButton}</button>
    </div>
  `, 'result');

  if (document.getElementById('countDays')) countUp(document.getElementById('countDays'), days, 1400);
  // 능력치 막대는 [기록 자세히 보기] 를 열 때 차오름
  document.getElementById('resMore').addEventListener('toggle', (ev) => {
    if (!ev.target.open) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $app.querySelectorAll('.stat-bar i').forEach((bar) => {
        bar.style.width = `${bar.dataset.w}%`;
      });
    }));
  });
  setupRecall();
  setupBarChart(r.history);
  document.getElementById('journalBtn').addEventListener('click', () => openJournal(false));
  document.getElementById('shareBtn').addEventListener('click', () => {
    gaEvent('share_click', { type: 'text' });
    shareResult(r);
  });
  const cardBtn = document.getElementById('cardBtn');
  cardBtn.addEventListener('click', () => {
    gaEvent('share_click', { type: 'image' });
    saveResultCard(r, cardBtn);
  });
  document.getElementById('retryBtn').addEventListener('click', () => {
    friend = null;
    state = null;
    renderStart();
  });
}

/* ---------- 당신의 20일: 폴라로이드 회상 (2.5초마다 · 탭으로 넘김 · 마지막 카드에서 멈춤) ---------- */
const RECALL_MS = 2500;
let recallTimer = null;

function recallHtml() {
  const mems = pickMemories();
  if (!mems.length) return '';
  return `
    <section class="recall" aria-label="당신의 20일">
      <p class="recall-title">당신의 20일</p>
      <div class="recall-stack" id="recallStack" role="button" tabindex="0" aria-label="다음 장면">
        ${mems.map((m, i) => {
          const im = m.photo && SCENE_IMAGES[m.photo];
          const tilt = [-2.5, 1.8, -1.2, 2.4, -1.8][i % 5];
          return `
          <figure class="polaroid${i === 0 ? ' on' : ''}" style="--tilt:${tilt}deg" aria-hidden="${i === 0 ? 'false' : 'true'}">
            <div class="pol-photo"${im ? ` style="background-image:url(${SCENE_IMG_BASE + im.file})"` : ''}></div>
            <figcaption><b class="pol-date">${dateLabel(m.day)}.</b> ${esc(m.text)}</figcaption>
          </figure>`;
        }).join('')}
      </div>
      <p class="recall-dots" aria-hidden="true">${mems.map((m, i) => `<i${i === 0 ? ' class="on"' : ''}></i>`).join('')}</p>
    </section>`;
}

function setupRecall() {
  clearTimeout(recallTimer);
  const stack = document.getElementById('recallStack');
  if (!stack) return;
  const cards = [...stack.querySelectorAll('.polaroid')];
  const dots = [...document.querySelectorAll('.recall-dots i')];
  let at = 0;
  const schedule = () => {
    clearTimeout(recallTimer);
    if (at < cards.length - 1) recallTimer = setTimeout(() => go(at + 1), RECALL_MS);
  };
  const go = (i) => {
    if (i >= cards.length || !stack.isConnected) return;
    cards[at].classList.remove('on');
    cards[at].classList.add('past');
    cards[at].setAttribute('aria-hidden', 'true');
    dots[at].classList.remove('on');
    at = i;
    cards[at].classList.add('on');
    cards[at].setAttribute('aria-hidden', 'false');
    dots[at].classList.add('on');
    if (at === cards.length - 1) stack.setAttribute('aria-label', '마지막 장면');
    schedule();
  };
  stack.addEventListener('click', () => go(at + 1));
  stack.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(at + 1); } });
  schedule();
}

// 관계 (민재 ❤️ 5칸 · 하린이 ❤️ 3칸, 민재를 떠나보냈으면 깨진 하트) + 🔒 다른 선택을 했다면… (결과 이미지 카드에는 넣지 않음)
function relationHtml(dex) {
  const hearts = (k) => {
    const max = REL[k].max;
    if (k === 'minjae' && state.flags.includes('leftFriend')) return [...Array(max)].map(() => heartIco('empty')).join('');
    const v = relOf(k);
    return [...Array(max)].map((_, i) => heartIco(i < v ? 'full' : 'empty')).join('');
  };
  const row = (k) => {
    const broken = k === 'minjae' && state.flags.includes('leftFriend');
    const label = broken ? '떠나보냄' : `${relOf(k)}/${REL[k].max}`;
    return `<p class="rel-row"><span class="rel-name">${REL[k].label}</span><span class="rel-hearts" aria-label="${tr(REL[k].label)} ${tr(label)}">${hearts(k)}</span></p>`;
  };
  const clue = roadNotTaken(dex);
  return `
    <div class="card relations">
      <p class="card-title">관계</p>
      ${row('minjae')}${row('harin')}
      ${clue ? `<p class="rel-clue-title">다른 결말의 실마리</p><p class="rel-clue">${ico('lock')}<span><b>${esc(clue.tease)}</b>${clue.text ? `<br><small>${esc(stripEmoji(clue.text).replace(/^🔒\s*/, ''))}</small>` : ''}</span></p>` : ''}
    </div>`;
}

// 공유 문구용: 날짜 · 이모지 머리를 뺀 순간 문장
function momentPlain(text) {
  return text.replace(/^\d+월 \d+일 · /, '');
}

/* ---------- 결과 화면: 날짜별 ❤️🥫🧠 꺾은선 ---------- */

const CHART = { w: 320, h: 150, padL: 26, padR: 10, padT: 10, padB: 22 };

function chartPoints(history) {
  return Object.keys(history).map(Number).sort((a, b) => a - b).map((day) => ({ day, ...history[day] }));
}

function barChartHtml(history) {
  const pts = chartPoints(history || {});
  if (pts.length < 2) return '';
  const { w, h, padL, padR, padT, padB } = CHART;
  const maxDay = Math.max(LAST_DAY, pts[pts.length - 1].day);
  const x = (day) => padL + (day / maxDay) * (w - padL - padR);
  const y = (v) => padT + (1 - v / 100) * (h - padT - padB);
  const grid = [0, 50, 100].map((v) =>
    `<line x1="${padL}" x2="${w - padR}" y1="${y(v)}" y2="${y(v)}" class="ch-grid"/><text x="${padL - 6}" y="${y(v) + 3.5}" class="ch-axis" text-anchor="end">${v}</text>`).join('');
  const xTicks = [0, 5, 10, 15, 20].filter((d) => d <= maxDay).map((d) =>
    `<text x="${x(d)}" y="${h - 6}" class="ch-axis" text-anchor="middle">${d}</text>`).join('');
  const lines = BARS.map((b) => {
    const path = pts.map((p) => `${x(p.day).toFixed(1)},${y(p[b.key]).toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];
    return `<polyline points="${path}" fill="none" stroke="${b.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<circle cx="${x(last.day)}" cy="${y(last[b.key])}" r="3.5" fill="${b.color}" stroke="var(--chart-bg)" stroke-width="2"/>`;
  }).join('');
  const rows = pts.map((p) => `<tr><th scope="row">D+${p.day}</th>${BARS.map((b) => `<td>${p[b.key]}</td>`).join('')}</tr>`).join('');
  return `
    <div class="card chart-card">
      <p class="card-title">날짜별 생존 막대</p>
      <div class="chart-legend">${BARS.map((b) => `<span><i style="background:${b.color}"></i>${b.emoji} ${b.label}</span>`).join('')}</div>
      <div class="chart-box" id="chartBox">
        <svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="날짜별 건강, 식량, 정신력 변화. 아래 표에 값이 있습니다.">
          ${grid}${xTicks}${lines}
          <line class="ch-cross" id="chCross" y1="${padT}" y2="${h - padB}" x1="0" x2="0" hidden/>
        </svg>
        <div class="chart-tip" id="chartTip" hidden></div>
      </div>
      <details class="chart-table">
        <summary>표로 보기</summary>
        <table><thead><tr><th scope="col">날짜</th>${BARS.map((b) => `<th scope="col">${b.emoji} ${b.label}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      </details>
    </div>`;
}

// 가로 위치에 가장 가까운 날의 값 (마우스 · 터치)
function setupBarChart(history) {
  const box = document.getElementById('chartBox');
  if (!box) return;
  const pts = chartPoints(history);
  const svg = box.querySelector('svg');
  const cross = document.getElementById('chCross');
  const tip = document.getElementById('chartTip');
  const { w, padL, padR } = CHART;
  const maxDay = Math.max(LAST_DAY, pts[pts.length - 1].day);
  const showAt = (clientX) => {
    const r = svg.getBoundingClientRect();
    const sx = ((clientX - r.left) / r.width) * w;
    const day = ((sx - padL) / (w - padL - padR)) * maxDay;
    const p = pts.reduce((best, q) => (Math.abs(q.day - day) < Math.abs(best.day - day) ? q : best), pts[0]);
    const px = padL + (p.day / maxDay) * (w - padL - padR);
    cross.setAttribute('x1', px);
    cross.setAttribute('x2', px);
    cross.removeAttribute('hidden');
    tip.innerHTML = `<b>D+${p.day} · ${dateLabel(p.day)}</b>${BARS.map((b) => `<span><i style="background:${b.color}"></i>${b.emoji} ${p[b.key]}</span>`).join('')}`;
    tip.hidden = false;
    const left = (px / w) * r.width;
    tip.style.left = `${Math.max(0, Math.min(r.width - tip.offsetWidth, left - tip.offsetWidth / 2))}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('hidden', ''); };
  box.addEventListener('pointermove', (e) => showAt(e.clientX));
  box.addEventListener('pointerdown', (e) => showAt(e.clientX));
  box.addEventListener('pointerleave', hide);
}

function countUp(el, target, duration) {
  if (REDUCED_MOTION || target === 0) {
    el.textContent = target;
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- 공유 ---------- */

// 공유 링크는 언제나 같은 주소 (vercel.app · www 없는 주소 · /z-day/index.html 로 들어와도)
const SHARE_BASE = 'https://www.zombisurvival.com/z-day';
function baseUrl() {
  return SHARE_BASE;
}

function buildShareText(r) {
  const e = ENDINGS[r.endingId];
  const url = `${baseUrl()}?e=${r.endingId}&d=${r.duration.count}&n=${r.found}`;
  const moment = r.moment ? `운명을 바꾼 순간: ${r.moment}` : null;
  const dex = `엔딩 도감 ${r.found}/${ENDING_ORDER.length}.`;
  if (e.result === 'dead') {
    return [
      `🧟 Z-DAY 생존 미션 — 💀 ${r.duration.count ? `${r.duration.count}일 생존 후 사망` : '첫날을 넘기지 못하고 사망'}`,
      `사인: ${e.name}`,
      r.title ? `"${r.title}"` : null,
      moment,
      `${dex} 너는 며칠 버틸 수 있어?`,
      url,
    ].filter(Boolean).join('\n');
  }
  return [
    e.result === 'rescued' ? '🧟 Z-DAY 생존 미션 — 🚁 구조 성공!' : '🧟 Z-DAY 생존 미션 — 🕯️ 생존',
    `엔딩: ${e.emoji} ${e.name} ${starText(e.stars)}`,
    r.title ? `"${r.title}"` : null,
    moment,
    `${dex} 나는 살아남았다. 너는?`,
    url,
  ].filter(Boolean).join('\n');
}

async function shareResult(r) {
  const text = buildShareText(r);
  const isMobile = window.matchMedia('(pointer: coarse)').matches;

  if (isMobile && navigator.share) {
    try {
      await navigator.share({ title: 'Z-DAY', text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // 사용자가 공유창을 닫음
    }
  }
  toast((await copyText(text)) ? TEXT.copied : TEXT.copyFailed);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* 아래 방식으로 재시도 */ }

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

let toastTimer = null;
function toast(msg) {
  msg = stripEmojiAll(msg); // 안내 토스트는 글자로만
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove('show'), Math.max(2000, Math.min(4500, msg.length * 55)));
}

// 기억 알림: 다음 화면으로 넘어가도 잠시 남아 있음
let memoryTimer = null;
function showMemory(msg) {
  $memory.textContent = msg;
  $memory.classList.add('show');
  clearTimeout(memoryTimer);
  memoryTimer = setTimeout(() => $memory.classList.remove('show'), 2800);
}

/* ---------- 공유 링크로 들어온 경우 ---------- */

function readFriendResult() {
  const p = new URLSearchParams(location.search);
  // 새 형식: ?e=엔딩&d=생존일수&n=도감 수
  const eid = p.get('e');
  if (eid && hasOwn(ENDINGS, eid)) {
    const d = p.get('d');
    const n = p.get('n');
    if (!/^\d{1,2}$/.test(d || '') || Number(d) > RESCUE_DAY) return null;
    return { endingId: eid, days: Number(d), found: /^\d{1,2}$/.test(n || '') ? Math.min(Number(n), ENDING_ORDER.length) : null };
  }
  // 예전 형식: ?type=유형&days=일수&score=점수
  const typeKey = p.get('type');
  const duration = parseDuration(p.get('days'));
  const scoreStr = p.get('score');
  if (!typeKey || !hasOwn(TYPES, typeKey)) return null;
  if (!duration) return null;
  if (!/^\d{1,3}$/.test(scoreStr || '') || Number(scoreStr) > 100) return null;
  return { typeKey, duration, score: Number(scoreStr) };
}

function friendCardHtml(f) {
  if (f.endingId) {
    const e = ENDINGS[f.endingId];
    const head = e.result === 'dead' ? `💀 ${f.days ? `${f.days}일 생존 후 사망` : '첫날을 넘기지 못하고 사망'} · 사인: ${esc(e.name)}` : `${resultBadge(f.endingId)} · ${f.days}일 생존`;
    return `
    <div class="friend">
      <p class="friend-label">${TEXT.friendLabel}</p>
      <p class="friend-value">${head}</p>
      <p class="friend-score">${tr(`엔딩: ${e.emoji} ${esc(e.name)}`)} ${starText(e.stars)}${f.found != null ? tr(` · 엔딩 도감 ${f.found}/${ENDING_ORDER.length}`) : ''}</p>
    </div>`;
  }
  return `
    <div class="friend">
      <p class="friend-label">${TEXT.friendLabel}</p>
      <p class="friend-value">${TYPES[f.typeKey].emoji} ${esc(TYPES[f.typeKey].name)} / ${esc(durationLabel(f.duration))}</p>
      <p class="friend-score">생존 점수 ${f.score}점</p>
    </div>`;
}
