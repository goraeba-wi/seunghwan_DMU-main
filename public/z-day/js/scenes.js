// Z-DAY · 장면 화면: 시작 · 질문 · 패닉 · 선택 · 문 열기 · 긴급속보 · 짐 싸기
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 시작 화면 ---------- */

function renderStart() {
  hideHud();
  setMood(null);
  setScenePhoto(null);
  document.body.classList.remove('in-game');
  $skipPrologue.hidden = true;
  const friendCard = friend ? friendCardHtml(friend) : '';
  const save = loadSave();
  const dex = loadDex();

  const day5 = !save && canStartDay5();
  const mainButtons = save ? `
      ${continueButtonHtml(save.day != null ? { ...save.state, day: save.day } : save.state)}
      <button type="button" class="start-new" id="newBtn">${TEXT.newButton}</button>
      <div class="confirm-new" id="confirmNew" hidden>
        <p>${TEXT.newConfirm}</p>
        <button type="button" class="btn btn-ghost" id="confirmYes">${TEXT.newConfirmYes}</button>
        <button type="button" class="start-new" id="confirmNo">취소</button>
      </div>`
    : `<button class="btn btn-pulse brush-btn" id="startBtn"><span class="brush-label">${friend ? TEXT.startButtonFriend : TEXT.startButton}</span></button>
      ${day5 ? '<button type="button" class="start-new" id="day5Btn">지난 판의 5일차부터</button>' : ''}`;

  show(`
    ${friendCard}
    <span class="alert-pill">${ico('warn')} ${TEXT.startAlert}</span>
    <div class="start-zombie" aria-hidden="true">🧟</div>
    <h1 class="glitch" data-text="${TEXT.startTitle}">${TEXT.startTitle}</h1>
    <p class="start-sub">${TEXT.startSub}</p>
    <p class="start-big">${TEXT.startBig}</p>
    <div class="actions">
      ${mainButtons}
      <p class="start-meta">${TEXT.startMeta}</p>
      <div class="start-dex">
        <button type="button" class="start-dex-btn" id="dexBtn">${TEXT.dexButton} ${foundCount(dex)}/${ENDING_ORDER.length}</button>
        <button type="button" class="start-dex-btn" id="achBtn">${TEXT.achButton} ${achCount()}/${ACHIEVEMENTS.length}</button>
        <button type="button" class="start-dex-btn" id="howBtn">게임 방법</button>
        ${dex.best ? `<span>최고 ${dex.best}일 생존</span>` : ''}
      </div>
      <p class="disclaimer">${TEXT.disclaimer}</p>
      <div class="start-lang"></div>
    </div>
  `, 'start');
  mountLangPicker(document.querySelector('#app .start-lang'));

  // 새 게임: 저장 삭제 → 🎧 이어폰 화면 (탭하면 콜드 오픈 → 계단)
  const startNew = () => {
    clearSave();
    renderEarphone();
  };
  if (save) {
    document.getElementById('continueBtn').addEventListener('click', () => {
      Sound.unlock();
      if (!resumeGame()) renderStart();
    });
    document.getElementById('newBtn').addEventListener('click', () => {
      document.getElementById('confirmNew').hidden = false;
      document.getElementById('newBtn').hidden = true;
      document.getElementById('confirmYes').focus({ preventScroll: true });
    });
    document.getElementById('confirmNo').addEventListener('click', () => {
      document.getElementById('confirmNew').hidden = true;
      document.getElementById('newBtn').hidden = false;
    });
    document.getElementById('confirmYes').addEventListener('click', startNew);
  } else {
    document.getElementById('startBtn').addEventListener('click', () => {
      if (!hasSeenEnding()) { startNew(); return; }
      // 엔딩을 본 적 있음: 그 자리에서 [짐 싸기부터] / [처음부터] (js/quickstart.js)
      const b = document.getElementById('startBtn');
      const d5 = document.getElementById('day5Btn');
      if (d5) d5.hidden = true;
      b.insertAdjacentHTML('afterend', introForkHtml());
      b.remove();
      bindIntroFork(() => { clearSave(); renderEarphone(true); });
    });
    if (day5) {
      document.getElementById('day5Btn').addEventListener('click', () => {
        Sound.unlock();
        Depth.unlock();
        if (!startFromDay5()) renderStart();
      });
    }
  }
  document.getElementById('achBtn').addEventListener('click', openAchPanel);
  document.getElementById('howBtn').addEventListener('click', openHowto);
  document.getElementById('dexBtn').addEventListener('click', () => {
    const d = loadDex();
    document.getElementById('dexCap').textContent = `${foundCount(d)}/${ENDING_ORDER.length}${d.best ? ` · 최고 ${d.best}일 생존` : ''}`;
    document.getElementById('dexGrid').innerHTML = dexGridHtml(d, null);
    openSheet(document.getElementById('dexPanel'));
  });
  warmFirstScenes(400);
}

// 다음에 볼 사진(콜드 오픈 · 첫 장면 계단)은 화면을 다 그린 뒤에 미리 불러옴
function warmFirstScenes(ms) {
  const warm = () => setTimeout(() => { loadImage(COLD_OPEN.image); loadImage(STEP1_QUESTIONS[PROLOGUE_ORDER[0]].image); }, ms);
  if (document.readyState === 'complete') warm();
  else window.addEventListener('load', warm, { once: true });
}

// 새 판 시작: 오디오 · 기울기 권한을 이 탭에서 켜고 → 콜드 오픈 → 첫 장면(계단)
function startNewGame() {
  Sound.unlock(); // 모바일 자동재생 제한: 누르는 순간 오디오 시작
  Depth.unlock(); // 아이폰 기울기 권한 (거절하면 숨 쉬듯 저절로 흔들림)
  clearSave();
  state = newState();
  gaEvent('game_start', { mode: 'new', start_day: state.day });
  runColdOpen(() => renderStep());
}

/* ---------- 🎧 이어폰 화면 ----------
 *  메인의 [생존 시작](/z-day?start=1) · 타이틀의 [생존 시작] 다음. 검은 화면, 아무 곳이나 탭 → 콜드 오픈
 *  저장된 판이 있으면 탭 대신 [이어하기] / [새로 시작]
 */
// noFork: [처음부터] 를 고르고 온 경우 (갈래를 다시 묻지 않음)
function renderEarphone(noFork = false) {
  state = null;
  hideHud();
  setMood(null);
  setScenePhoto(null);
  document.body.classList.add('in-game'); // 하단 사이트 메뉴 숨김
  $skipPrologue.hidden = true;
  const save = loadSave();
  show(`
    <div class="ear">
      <p class="ear-big"><span aria-hidden="true">🎧</span> 이어폰을 권장합니다</p>
      ${save ? `
        <div class="actions ear-actions">
          ${continueButtonHtml(save.day != null ? { ...save.state, day: save.day } : save.state)}
          <button type="button" class="start-new" id="newBtn">${TEXT.newButton}</button>
          <div class="confirm-new" id="confirmNew" hidden>
            <p>${TEXT.newConfirm}</p>
            <button type="button" class="btn btn-ghost" id="confirmYes">${TEXT.newConfirmYes}</button>
            <button type="button" class="start-new" id="confirmNo">취소</button>
          </div>
        </div>`
    : !noFork && hasSeenEnding() ? introForkHtml() // 메인의 [생존 시작] 으로 바로 온 경우에도 갈래
    : `<button type="button" class="ear-tap" id="earTap"><span>화면을 탭하면 시작합니다</span></button>`}
    </div>
  `, 'ear-screen');
  if (save) {
    document.getElementById('continueBtn').addEventListener('click', () => {
      Sound.unlock();
      Depth.unlock();
      if (!resumeGame()) renderStart();
    });
    document.getElementById('newBtn').addEventListener('click', () => {
      document.getElementById('confirmNew').hidden = false;
      document.getElementById('newBtn').hidden = true;
      document.getElementById('confirmYes').focus({ preventScroll: true });
    });
    document.getElementById('confirmNo').addEventListener('click', () => {
      document.getElementById('confirmNew').hidden = true;
      document.getElementById('newBtn').hidden = false;
    });
    document.getElementById('confirmYes').addEventListener('click', startNewGame, { once: true });
  } else {
    if (!document.getElementById('earTap')) { bindIntroFork(startNewGame); warmFirstScenes(0); return; }
    const tap = document.getElementById('earTap');
    tap.focus({ preventScroll: true });
    tap.addEventListener('click', startNewGame, { once: true });
  }
  warmFirstScenes(0);
}

// [이어하기 · 🚁 D-15 · 11월 8일 · ❤️🥫🧠 작은 막대]
function continueButtonHtml(s) {
  const where = s.day < 0 ? `프롤로그 · ${dateLabel(-1)}` : `${dateLabel(s.day)} · D+${s.day}`;
  const h = s.bars.health;
  const hearts = [...Array(5)].map((_, i) => heartIco(i < Math.floor(h / 20) ? 'full' : i === Math.floor(h / 20) && h % 20 >= 10 ? 'half' : 'empty')).join('');
  const bars = `<span class="cb">${hearts}</span><span class="cb">${ico('bowl')}${bowlCount(Math.round((s.bars.supply / MEAL) * 2) / 2)}</span><span class="cb">${faceIco(s.bars.mind)}</span>`;
  return `<button class="btn btn-pulse brush-btn continue-btn" id="continueBtn" aria-label="${TEXT.continueButton}: ${where}">
        <b class="brush-label">${TEXT.continueButton}</b>
        <span class="cont-meta">${where}</span>
        ${s.day >= 0 ? `<span class="cont-bars">${bars}</span>` : ''}
      </button>`;
}

/* ---------- 질문 화면 ---------- */

// 선택지가 바꾸는 막대 (결과가 갈리는 판정 · 도박 · 음식 획득 포함). 변화량의 크기만 → { key: 최대 |Δ| }
function choiceBars(c) {
  const out = {};
  const add = (effects) => Object.entries(effects || {}).forEach(([k, d]) => {
    if (BAR_KEYS.includes(k) && d) out[k] = Math.max(out[k] || 0, Math.abs(d));
  });
  const addFood = (ids) => toList(ids).forEach((id) => {
    if (state.unpacked && FOOD_SUPPLY[id]) out.supply = Math.max(out.supply || 0, FOOD_SUPPLY[id]);
  });
  add(c.effects);
  addFood(c.addItem);
  toList(c.extras).forEach((x) => addFood(x.addItem));
  if (c.roll) ['success', 'fail'].forEach((k) => {
    add(c.roll[k].effects);
    addFood(c.roll[k].addItem);
    const g = c.roll[k].game; // 하루 카드: 판정 실패 → 미니게임 결과
    if (g) ['success', 'fail'].forEach((j) => add(g[j].effects));
  });
  if (c.gamble) Object.values(GAMBLE.outcomes).forEach((o) => add(o.effects));
  return out;
}

// 선택지 오른쪽 막대 아이콘 (늘어나는지 줄어드는지 · 얼마인지는 숨김. 15 이상이면 크게)
function choiceBarsHtml(c) {
  const bars = choiceBars(c);
  const keys = BARS.filter((b) => bars[b.key]);
  if (!keys.length) return '';
  return `<span class="choice-bars"><span class="sr-only">영향: ${keys.map((b) => b.label).join(', ')}</span>${keys.map((b) =>
    `<i aria-hidden="true"${bars[b.key] >= SURVIVAL.bigIcon ? ' class="big"' : ''}>${b.emoji}</i>`).join('')}</span>`;
}

function renderQuestion(step) {
  if (step.data.day != null) {
    state.day = stepDay(step);
    state.time = step.data.time || '';
  }
  setHud(step.stage);

  // 상황 variant 적용 후, 조건이 맞는 선택지만 보여줌 (A, B, C... 는 보이는 것끼리 매김)
  let q = resolve(step.data);
  // 본문 뒤 미니게임이 끝났으면 이어지는 본문 (P1 USB)
  if (q.textAfterGame && state.mgDone && state.mgDone[step.key]) q = { ...q, text: [...toList(q.text), ...q.textAfterGame] };
  state.situation = q;
  const fx = q.moodFx || {};
  setMood(q.mood, fx);
  // 본문 뒤 미니게임 (P1 USB): 끝나면 같은 장면을 선택지와 함께 다시 그림
  if (q.minigame && !(state.mgDone || (state.mgDone = {}))[step.key]) {
    renderQuestionGame(step, q);
    return;
  }
  let choices = q.choices.filter((c) => meets(c.requires)).map(resolve);
  if (q.secretMax) { // 숨겨진 선택지가 많으면 우선순위가 높은 것만
    const keep = choices.filter((c) => c.secretRank).sort((a, b) => a.secretRank - b.secretRank).slice(0, q.secretMax);
    choices = choices.filter((c) => !c.secretRank || keep.includes(c));
  }
  const compact = choices.length >= 6;
  setNeedBest(choices); // 선택지가 많으면 설명 줄 · 동료 말풍선 없이 간결하게 (한 화면)
  // 선택지 앞 작은 선택 (P4 엄마 문자): 고르면 본래 선택지가 나타남
  const preKey = `${step.key}:pre`;
  const pre = q.preChoice && !(state.mgDone || (state.mgDone = {}))[preKey] ? q.preChoice : null;
  // 세로 화면: 본문이 한 줄씩 나타난 뒤 "탭하여 선택 ▼" (2단계). 가로 화면은 shakeOn 장면만 한 줄씩
  // shakeOn 문장이 나올 때 화면을 흔듦
  const lines = storyLines(q.text);
  const LINE_S = 0.45;
  const staged = false; // 본문은 항상 전부 보임 (예전 세로 2단계 · ↑ 다시 보기 없앰)
  const reveal = isPortrait() || !!fx.shakeOn;
  const lineStart = staged && q.chat ? q.chat.length * 0.35 + 0.15 : 0; // 말풍선이 먼저 나옴
  const textHtml = lines.map((l, i) => {
    const delay = `animation-delay:${(lineStart + i * LINE_S).toFixed(2)}s`;
    const mega = /^\[확성기\]\s*/.exec(l);
    return mega
      ? `<span class="q-line megaphone" style="${delay}"><i aria-hidden="true">📢</i><span><span class="sr-only">확성기: </span>${l.slice(mega[0].length)}</span></span>`
      : `<span class="q-line" style="${delay}">${fillText(l)}</span>`;
  }).join('');
  const stagedHtml = false ? `
    <button type="button" class="tap-hint">탭하여 선택 ▼</button>
    <div class="story-mini">
      <span class="story-mini-text">${lines[lines.length - 1] || ''}</span>
      <button type="button" class="reread" aria-label="본문 다시 보기">↑</button>
    </div>` : '';
  const chatHtml = q.chat ? `
    <div class="chat">
      ${q.chat.map((m) => `<div class="bubble"><span class="bubble-who">${m.who}</span><p>${m.text}</p></div>`).join('')}
    </div>` : '';

  showScene(`
    ${chatHtml}
    <h2 class="q-text${reveal ? ' reveal' : ''}">${textHtml}</h2>
    ${stagedHtml}
    ${compact || q.noPartySay ? '' : partySayHtml(sceneContext(q, choices))}
    ${q.destInfo ? `<ul class="dest-list" aria-label="갈 수 있는 곳">${DEST_LIST.map((d) => {
      const open = meets(d.when);
      return `<li class="${open ? 'open' : 'locked'}"><b>${d.emoji} ${d.name}</b>${open ? '' : `<span>${d.hint}</span>`}</li>`;
    }).join('')}</ul>` : ''}
    <div class="choices${fx.chatChoices ? ' choices-chat' : ''}${pre ? ' pre-on' : ''}${compact ? ' choices-compact' : ''}" id="choices">
      ${pre ? pre.choices.map((c, i) => `
        <button class="choice pre-choice" data-p="${i}">
          <span class="choice-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
          <span class="choice-body"><span>${esc(c.text)}</span></span>
        </button>`).join('') : ''}
      ${choices.map((c, i) => {
        const short = foodShort(c);
        const locked = !meets(c.enabledIf) || short;
        // 아이템 덕분에 열린 숨겨진 선택지: 금색 테두리 + 아이템 아이콘
        const secretId = !locked && c.requires ? toList(c.requires.items)[0] : null;
        const secret = secretId ? info(ITEMS, secretId).emoji : '';
        const label = secret && c.text.startsWith(secret) ? c.text.slice(secret.length).trim() : c.text;
        const key = locked ? ico('lock') : secret ? ico(ITEM_ICON[secretId] || 'item') : String.fromCharCode(65 + i);
        return `
        <button class="choice${locked ? ' locked' : ''}${secret ? ' secret' : ''}${riskyChoice(c) ? ' risky' : ''}" data-i="${i}"${locked ? ' disabled' : ''}>
          <span class="choice-key" aria-hidden="${locked || secret ? 'true' : 'false'}">${key}</span>
          <span class="choice-body">
            ${secret ? '<span class="choice-secret">🔓 숨겨진 선택지</span>' : ''}
            <span>${label}</span>
            ${c.tag ? `<span class="choice-tag">${c.tag}</span>` : ''}
            ${locked && (c.disabledText || short) ? `<span class="choice-note">${short ? FOOD_SHORT_NOTE : c.disabledText.replace(/^🔒\s*/, '')}</span>` : ''}
            ${c.warn && meets(c.warn.when) ? `<span class="choice-warn">${c.warn.text}</span>` : ''}
            ${locked || compact ? '' : choiceMetaHtml(c)}
            ${!locked && c.check ? oddsHtml(c.check) : ''}
          </span>
          ${riskyMark(c)}${choiceItemIcons(c)}
        </button>`;
      }).join('')}
    </div>
  `, '', { photo: q.image, staged, min: compact ? 0.16 : undefined });

  $app.querySelectorAll('.choice:not(.locked):not(.pre-choice)').forEach((btn) => {
    btn.addEventListener('click', () => onChoose(choices[Number(btn.dataset.i)], btn));
  });
  if (pre) {
    $app.querySelectorAll('.pre-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const c = pre.choices[Number(btn.dataset.p)];
        addTo(state.flags, c.setsFlag);
        if (c.recall) addMemory(c.recall, 5);
        state.mgDone[preKey] = true;
        const box = document.getElementById('choices');
        box.querySelectorAll('.pre-choice').forEach((b) => b.remove());
        box.classList.remove('pre-on');
        const mini = $app.querySelector('.story-mini-text');
        if (mini && pre.after) mini.textContent = pre.after;
        const first = box.querySelector('.choice:not(:disabled)');
        if (first) first.focus({ preventScroll: true });
        autoSave(step);
      });
    });
  }
  setScenePhoto(q.image, q.imageFocus);
  if (staged) setupStaged(lineStart + lines.length * LINE_S + 0.3);
  else if (reveal) revealOnTap(lineStart + lines.length * LINE_S); // 선택지는 처음부터 (살짝 흐리게), 화면을 탭하면 글자 전부

  // 흔들림은 장면이 바뀌는 순간 한 번만 (본문을 읽는 동안에는 효과 없음)
  if (fx.shakeOn && lines.some((l) => l.includes(fx.shakeOn))) shakeScreen(150);
  if (state.panicPending) {
    runPanic(choices, (c, btn) => onChoose(c, btn, true));
    return;
  }
  if (q.timeLimit) startChoiceTimer(q.timeLimit.seconds * 1000, () => onChoiceTimeout(q.timeLimit, choices));
  if (choices.some((c) => c.check)) showOnce('judge', '성격, 몸 상태, 가진 물건에 따라 성공 가능성이 달라진다.');
}

/* ---------- 패닉 (🧠 0) ---------- */

// 화면이 흔들리며 문구 → 선택지 하나를 무작위(시드)로 고름 → 🧠 15 로 회복
function runPanic(choices, choose) {
  state.panicPending = false;
  state.panicking = true;
  state.panics += 1;
  stopChoiceTimer();
  const btns = [...$app.querySelectorAll('.choice:not(.locked)')];
  const pick = btns[Math.floor(rand() * btns.length)];
  // 세로 2단계 화면이면 선택지를 바로 펼침
  const panel = $app.querySelector('.panel.staged');
  if (panel) {
    panel.classList.remove('reading');
    panel.classList.add('choosing', 'revealed', 'all');
    fitPortrait();
  }
  document.body.classList.add('panic');
  $panic.textContent = SURVIVAL.panicText;
  $panic.hidden = false;
  if (!settings.calmFx) {
    $app.classList.remove('shake-now');
    void $app.offsetWidth;
    $app.classList.add('shake-now', 'panic-shake');
  }
  setTimeout(() => {
    document.body.classList.remove('panic');
    $app.classList.remove('shake-now', 'panic-shake');
    $panic.hidden = true;
    state.panicking = false;
    setBar('mind', SURVIVAL.panicReset);
    if (pick && pick.isConnected) choose(choices[Number(pick.dataset.i)], pick);
  }, SURVIVAL.panicMs);
}

// 세로 화면 2단계: 본문이 다 나오면 "탭하여 선택 ▼" → 탭하면 선택지. ↑ 로 본문 다시 보기
// (본문이 나오는 중에 탭하면 바로 전부 보여줌)
function setupStaged(revealSeconds) {
  const panel = $app.querySelector('.panel.staged');
  if (!panel) return;
  let revealed = false;
  const markRevealed = () => {
    revealed = true;
    panel.classList.add('revealed');
  };
  const timer = setTimeout(markRevealed, revealSeconds * 1000);
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.reread')) {
      panel.classList.remove('choosing');
      panel.classList.add('reading', 'all');
      markRevealed();
      panel.scrollTop = 0;
      fitPortrait();
      return;
    }
    if (!panel.classList.contains('reading')) return;
    if (!revealed) {
      clearTimeout(timer);
      panel.classList.add('all');
      markRevealed();
      return;
    }
    panel.classList.remove('reading');
    panel.classList.add('choosing');
    panel.scrollTop = 0;
    fitPortrait();
    const first = panel.querySelector('.choice:not(:disabled)');
    if (first) first.focus({ preventScroll: true });
  });
}

// 선택지 아래에 결과 문구를 붙임
function showChoiceResult(text, extraClass = '') {
  const choices = document.getElementById('choices');
  choices.insertAdjacentHTML('afterend', `<p class="choice-result ${extraClass}" role="status">${text}</p>`);
  revealButton(choices.nextElementSibling);
}

function onChoose(choice, btn, forced) {
  if (state.locked || (state.panicking && !forced)) return;
  state.locked = true;
  stopChoiceTimer();
  recordProloguePick(state.steps[state.index], choice);
  const destFlag = toList(choice.setsFlag).find((f) => f.startsWith('dest'));
  if (destFlag) gaEvent('destination_choice', { destination: destFlag });

  updateJournalBtn();
  btn.classList.add('picked');
  $app.querySelectorAll('.choice').forEach((b) => {
    b.disabled = true;
    if (b !== btn) b.classList.add('dim');
  });

  // 고르기 직전 상태로 variant 와 사망 여부를 정한 뒤 결과 적용 (스탯 변화는 화면에 보여주지 않음)
  const picked = resolve(choice);
  // 선택지 미니게임 (바리케이드 · 탈출 경로 · 편의점 합류): 결과를 선택지에 덮어쓴 뒤 평소처럼 처리 (js/escape.js)
  if (picked.minigame) {
    playChoiceMinigame(picked).then((r) => resolveChoice(r.picked, btn, r.ok));
    return;
  }
  resolveChoice(picked, btn, null);
}

// 목록 중 가지고 있지 않은 아이템 하나를 시드로 골라 얻음 (가방이 차면 버리기 흐름). 다 있으면 없음
async function gainMissing(list) {
  const missing = list.filter((id) => !state.items.includes(id));
  if (!missing.length) return;
  await gainItems(missing[Math.floor(rand() * missing.length)]);
  renderHudInv();
}

// 고른 선택지의 결과 처리 (판정 · 사망 · extras · 결과 문구). mgOk: 선택지 미니게임 결과 (없으면 null)
function resolveChoice(picked, btn, mgOk) {
  // 판정(check): 선택 효과 적용 전 능력치로 굴림 (시드)
  const check = picked.check || null;
  const checkOk = check ? rollCheck(check) : null;
  // 사망 조건이 걸린 선택: 확률이면 🍀 운 판정, 아니면 조건의 능력치 판정으로 연출
  const risky = !!picked.death && meets(picked.death.when);
  const dead = rollDeath(picked.death);
  // 살아남으면 조건·확률이 맞는 extras 적용 (고르기 직전 상태로 판단)
  const extras = dead ? [] : toList(picked.extras)
    .filter((x) => meets(x.when) && rand() < (x.chance == null ? 1 : x.chance));
  if (picked.path) state.path = picked.path; // ⑤ 경로 (길 카드)
  if (picked.joins) partyJoin(picked.joins); // ⑥ 민재 합류
  if (picked.leaves) partyBook()[picked.leaves] = 'gone';
  if (picked.seatLeft) state.seatLeft = picked.seatLeft; // 헬기에 남겨 둔 동료
  applyChoice(picked, btn);
  extras.forEach((x) => toList(x.loseItem).forEach(loseItem)); // 잃는 것 먼저 (빈 칸이 생기면 그 자리에 받음)
  renderHudInv();
  recordChoiceMoment(picked, dead);
  if (picked.ending) setEnding(picked.ending, picked.text);

  const judgeStat = check ? check.stat
    : risky ? ((picked.death.chance != null && picked.death.chance < 1) ? 'luck' : Object.keys((picked.death.when || {}).below || {})[0] || 'luck')
      : null;
  const judged = judgeStat ? judgeBelowChoices(judgeStat, check ? checkOk : !dead) : Promise.resolve();

  if (dead) {
    state.deathText = picked.deathText || null;
    die(picked.death.cause);
    judged.then(() => {
      showChoiceResult(`💀 ${deathFinalText(picked.death.cause)}`, 'death');
      setTimeout(endGame, DEATH_TEXT_MS);
    });
    return;
  }

  if (picked.memoryText) showMemory(picked.memoryText);

  if (picked.gamble) {
    setTimeout(runGamble, 350);
    return;
  }

  // 얻는 것: 가방이 차면 버릴 아이템을 고를 때까지 기다림 → resultText 를 보여주고 잠시 뒤 넘어감
  (async () => {
    await judged;
    const texts = [];
    let checkText = '';
    if (check) {
      const out = (checkOk ? check.success : check.fail) || {};
      applyEffects(out.effects);
      if (out.addItem) await gainItems(out.addItem);
      if (out.addItemPick) await gainMissing(out.addItemPick);
      addTo(state.flags, out.setsFlag);
      renderHudInv();
      checkText = `<b class="judge-tag ${checkOk ? 'ok' : 'fail'}">${checkOk ? '성공' : '실패'}</b> ${out.resultText || ''}`;
    }
    if (picked.addItemPick) await gainMissing(picked.addItemPick);
    for (const x of extras) {
      const got = x.addItem ? (await gainItems(x.addItem)).every(Boolean) : true;
      const text = got ? x.text : (x.textDeclined || x.text);
      if (text) texts.push(text);
    }
    const mgText = mgOk == null ? '' : `<b class="judge-tag ${mgOk ? 'ok' : 'fail'}">${mgOk ? '성공' : '실패'}</b>`;
    const resultText = fillText([mgText, checkText, picked.resultText, ...texts].filter(Boolean).join(' '));
    state.answered += 1;
    if (resultText) {
      showChoiceResult(resultText);
      nextAfterResult(resultText);
      return;
    }
    setTimeout(next, 420);
  })();
}

// 결과 문구를 읽을 만큼(글자 수에 비례) 보여 준 뒤 다음 장면으로. 그 전에 화면을 탭하면 바로 넘어감
function nextAfterResult(text) {
  const len = String(text || '').replace(/<[^>]*>/g, '').length;
  const ms = Math.max(RESULT_TEXT_MS, Math.min(RESULT_TEXT_MAX_MS, RESULT_TEXT_BASE_MS + len * RESULT_TEXT_CHAR_MS));
  let done = false;
  let armed = false; // 고른 직후의 탭이 바로 넘기지 않게 잠깐 기다림
  const go = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    $app.removeEventListener('click', onTap);
    next();
  };
  const onTap = () => { if (armed) go(); };
  const timer = setTimeout(go, ms);
  setTimeout(() => { armed = true; }, 400);
  $app.addEventListener('click', onTap);
}

// 운명을 바꾼 순간 후보: 엔딩에 영향을 주는 플래그 · 아이템 덕분에 열린 선택 · 죽음을 부른 선택
function recordChoiceMoment(c, dead) {
  const label = c.text.replace(/^\S+\s/, (m) => (/^[\p{Extended_Pictographic}\uFE0F]+\s$/u.test(m) ? '' : m));
  const when = dateLabel(state.day);
  if (dead) addMoment(`💀 ${when} · ${label}`, { death: true });
  else if (c.requires && toList(c.requires.items).length) {
    const it = info(ITEMS, toList(c.requires.items)[0]);
    addMoment(`${it.emoji} ${it.name} 덕분에: ${label}`, { item: true });
  }
  toList(c.setsFlag).filter((f) => MOMENT_FLAGS.includes(f)).forEach((f) => addMoment(`${when} · ${label}`, { flag: f }));
  const big = toList(c.setsFlag).some((f) => MOMENT_FLAGS.includes(f)) || !!c.rel;
  if (dead) addMemory(c.recall || `${label.replace(/[.!?…]*$/, '')}.`, 9);
  else if (c.recall) addMemory(c.recall, c.recallW || (big ? 6 : 4));
}

// 기본 확률 + 조건별 대박 보너스 (늘어난 만큼 zombie 에서 뺌)
function gambleOdds() {
  const odds = { ...GAMBLE.odds };
  GAMBLE.jackpotBonus.forEach((b) => {
    if (!meets(b.when)) return;
    odds.jackpot += b.add;
    odds.zombie -= b.add;
  });
  return odds;
}

function runGamble() {
  // 문을 연 시점의 상태로 확률과 사망 여부 결정
  const outKey = pickWeighted(gambleOdds());
  const outcome = GAMBLE.outcomes[outKey];
  // 좀비: 뿌리치기 → 달리기 → 도망칠 곳 → 숨죽이기 (js/home.js). 사망 여부는 선택 전 숨겨진 체력으로
  if (outKey === 'zombie') {
    const staminaBefore = state.stats.stamina;
    document.getElementById('choices').outerHTML = `
      <div class="gamble waiting" id="gamble">
        <div class="gamble-icon">🚪</div>
        <p class="gamble-wait">${GAMBLE.waitText}</p>
      </div>`;
    setTimeout(() => runZombieChase(staminaBefore), GAMBLE.waitMs);
    return;
  }
  const dead = rollDeath(outcome.death);

  document.getElementById('choices').outerHTML = `
    <div class="gamble waiting" id="gamble">
      <div class="gamble-icon">🚪</div>
      <p class="gamble-wait">${GAMBLE.waitText}</p>
    </div>`;

  setTimeout(() => {
    if (dead) {
      applyEffects(outcome.effects);
      die(outcome.death.cause);
    } else {
      applyChoice(outcome, () => document.getElementById('gamble'));
      if (outcome.badge) state.badges.push(outcome.badge);
      state.answered += 1;
    }
    renderHudInv();

    const box = document.getElementById('gamble');
    box.className = `gamble tone-${dead ? 'bad' : outcome.tone}`;
    box.innerHTML = `
      <div class="gamble-icon">${dead ? '💀' : outcome.icon}</div>
      <p class="gamble-result" tabindex="-1">${dead ? DEATH_CAUSES[outcome.death.cause].finalText : outcome.text}</p>
      <button class="btn" id="gambleNext">${TEXT.next}</button>`;
    box.querySelector('.gamble-result').focus({ preventScroll: true });
    document.getElementById('gambleNext').addEventListener('click', dead ? endGame : next);
    revealButton(document.getElementById('gambleNext'));
  }, GAMBLE.waitMs);
}

/* ---------- 긴급속보 ---------- */

// 한 글자씩 찍기. 반환된 함수를 부르면 바로 완성. 다 찍으면 onDone
function typewrite(el, text, onDone, speed = 45) {
  text = tr(text); // 한 글자씩 찍기 전에 번역 (찍는 도중의 조각은 사전에 없음)
  let i = 0;
  let timer = null;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    el.textContent = text;
    el.classList.remove('typing');
    if (onDone) onDone();
  };
  if (REDUCED_MOTION) {
    finish();
    return finish;
  }
  el.classList.add('typing');
  timer = setInterval(() => {
    i += 1;
    el.textContent = text.slice(0, i);
    if (i >= text.length) finish();
  }, speed);
  return finish;
}

function renderNews() {
  state.day = NEWS.day;
  state.time = NEWS.time;
  setHud(2);
  setMood(NEWS.mood);
  const lineDelay = 0.6;
  showScene(`
    <div class="alert-card" id="alertCard">
      <p class="alert-head">⚠ ${NEWS.alertTitle}</p>
      <p class="alert-msg"><span class="sr-only">${NEWS.message}</span><span id="alertTyped" aria-hidden="true"></span></p>
    </div>
    <div class="news-lines" id="newsLines" hidden>
      ${NEWS.lines.map((l, i) => `<p style="animation-delay:${i * lineDelay}s">${l}</p>`).join('')}
    </div>
    <div class="actions delay-in" id="newsActions" style="animation-delay:${NEWS.lines.length * lineDelay}s" hidden>
      <button class="btn" id="newsNext">${TEXT.next}</button>
    </div>
  `, '', { photo: NEWS.image, cap: 0.42 });
  setScenePhoto(NEWS.image, NEWS.imageFocus);

  // 재난문자를 다 찍은 뒤 나머지 문장과 버튼을 보여줌. 카드를 누르면 바로 완성
  const finish = typewrite(document.getElementById('alertTyped'), NEWS.message, () => {
    document.getElementById('newsLines').hidden = false;
    document.getElementById('newsActions').hidden = false;
    revealButton(document.getElementById('newsNext'));
    // "🚁 구조까지 D-20" 이 붉게 깜빡이며 등장
    if (!state.countdownOn) {
      state.countdownOn = true;
      state.rescueArrive = true;
      renderHudInv();
      $hudRescue.classList.remove('arrive');
      void $hudRescue.offsetWidth;
      $hudRescue.classList.add('arrive');
      setTimeout(() => $hudRescue.classList.remove('arrive'), 800);
    }
  });
  // 화면 아무 곳이나 탭: 타자 효과를 끝내고 나머지 문장 · 버튼까지 바로
  const tapAll = (e) => {
    if (e.target.closest('#newsNext')) return;
    finish();
    const l = document.getElementById('newsLines');
    const a = document.getElementById('newsActions');
    if (l) { l.hidden = false; l.classList.add('all'); }
    if (a) { a.hidden = false; a.classList.add('all'); }
  };
  $app.addEventListener('pointerdown', tapAll, true);
  document.getElementById('newsNext').addEventListener('click', () => { $app.removeEventListener('pointerdown', tapAll, true); next(); });
}

/* ---------- 짐 싸기 (상황 ①) ---------- */

// 짐 싸기: js/home.js 의 renderPacking (사진 속 물건 탭 · 목록 보기)


// 본문이 한 줄씩 나오는 동안: 선택지는 보이되 살짝 흐리게, 화면 아무 곳이나 탭하면 글자를 바로 전부
function revealOnTap(seconds) {
  const panel = $app.querySelector('.panel');
  if (!panel) return;
  panel.classList.add('revealing');
  const done = () => { panel.classList.remove('revealing'); panel.classList.add('all'); $app.removeEventListener('pointerdown', done, true); };
  setTimeout(() => { if (panel.isConnected) done(); }, Math.max(0, seconds * 1000));
  $app.addEventListener('pointerdown', done, true);
}
