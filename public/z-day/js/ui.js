// Z-DAY · 설정 · 가방 · 아이템 연출 · 무드 · 시간 제한 선택지
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 설정 (localStorage) ---------- */

const SETTINGS_KEY = 'zday-settings';
const $hudSettings = document.getElementById('hudSettings');
const $settingsPanel = document.getElementById('settingsPanel');
const $setCalm = document.getElementById('setCalm');
const $setNoTimer = document.getElementById('setNoTimer');
const $setNoDepth = document.getElementById('setNoDepth');

// 저장된 값이 없으면: 움직임 줄이기 설정이면 흔들림·깜빡임 끔
const settings = loadSettings();

function loadSettings() {
  const s = { calmFx: REDUCED_MOTION, noDepth: REDUCED_MOTION, noTimer: false, sound: true, volume: 0.4 };
  try {
    const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || 'null');
    if (saved && typeof saved.calmFx === 'boolean') s.calmFx = saved.calmFx;
    s.noDepth = s.calmFx; // 입체 효과: 흔들림 끄기면 기본 꺼짐
    if (saved && typeof saved.noDepth === 'boolean') s.noDepth = saved.noDepth;
    if (saved && typeof saved.noTimer === 'boolean') s.noTimer = saved.noTimer;
    if (saved && typeof saved.sound === 'boolean') s.sound = saved.sound;
    if (saved && typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) s.volume = saved.volume;
  } catch (e) { /* 저장소를 못 써도 기본값으로 진행 */ }
  return s;
}

function saveSettings() {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) { /* 저장 실패는 무시 */ }
}

function applySettings() {
  document.body.classList.toggle('calm-fx', settings.calmFx);
  $setCalm.checked = settings.calmFx;
  $setNoTimer.checked = settings.noTimer;
  $setNoDepth.checked = settings.noDepth;
  if (settings.noTimer) stopChoiceTimer();
  // 소리: HUD 🔊/🔇 · 볼륨 슬라이더
  $setVolume.value = String(Math.round(settings.volume * 100));
  $setVolumeVal.textContent = `${Math.round(settings.volume * 100)}%`;
  $hudSound.innerHTML = `<span class="hud-ico">${ico(settings.sound ? 'sound' : 'soundOff')}</span>`;
  $hudSound.setAttribute('aria-label', settings.sound ? '소리 끄기' : '소리 켜기');
  $hudSound.setAttribute('aria-pressed', String(!settings.sound));
  if (typeof Sound !== 'undefined') Sound.applyVolume();
}

document.getElementById('setMgHelp').addEventListener('click', () => openMgHelp());
document.getElementById('setHow').addEventListener('click', () => openHowto());
// 게임 방법 카드 3장 (타이틀 · ⚙️)
function openHowto() {
  openSheet(document.getElementById('howPanel'));
}

const $hudSound = document.getElementById('hudSound');
const $setVolume = document.getElementById('setVolume');
const $setVolumeVal = document.getElementById('setVolumeVal');
$hudSound.addEventListener('click', () => {
  settings.sound = !settings.sound;
  if (settings.sound) Sound.unlock();
  saveSettings();
  applySettings();
});
$setVolume.addEventListener('input', () => {
  settings.volume = Number($setVolume.value) / 100;
  if (settings.volume > 0 && !settings.sound) settings.sound = true;
  saveSettings();
  applySettings();
});

$setCalm.addEventListener('change', () => {
  settings.calmFx = $setCalm.checked;
  if (settings.calmFx) settings.noDepth = true; // 흔들림을 끄면 입체 효과도 꺼짐 (다시 켤 수 있음)
  saveSettings();
  applySettings();
  if (typeof Depth !== 'undefined') Depth.refresh();
});
$setNoDepth.addEventListener('change', () => {
  settings.noDepth = $setNoDepth.checked;
  saveSettings();
  applySettings();
  Depth.refresh();
});
$setNoTimer.addEventListener('change', () => {
  settings.noTimer = $setNoTimer.checked;
  saveSettings();
  applySettings();
});

// 버튼 탭: 짧은 클릭 소리
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) Sound.sfx('click'); }, true);

/* ---------- 하단 시트 (가방 패널 · 설정) ---------- */

let openSheetEl = null;
let sheetReturnFocus = null;
let sheetCloseHook = null; // 시트가 (어떤 이유로든) 닫힐 때 한 번 호출

function openSheet(el) {
  if (openSheetEl) closeSheet();
  openSheetEl = el;
  sheetReturnFocus = document.activeElement;
  el.hidden = false;
  $wrap.setAttribute('inert', '');
  const first = el.querySelector('input, button');
  if (first) first.focus({ preventScroll: true });
}

function closeSheet() {
  if (!openSheetEl) return;
  openSheetEl.hidden = true;
  openSheetEl = null;
  if (!jv.open) $wrap.removeAttribute('inert');
  if (sheetReturnFocus && sheetReturnFocus.focus) sheetReturnFocus.focus({ preventScroll: true });
  const hook = sheetCloseHook;
  sheetCloseHook = null;
  if (hook) hook();
}

document.querySelectorAll('.sheet').forEach((sheet) => {
  sheet.addEventListener('click', (e) => {
    // 버릴 아이템 고르기는 바깥을 눌러도 닫히지 않음 (버튼으로만)
    if (e.target === sheet && sheet.id === 'discardPanel') return;
    if (e.target === sheet || e.target.closest('[data-close]')) closeSheet();
  });
});
document.addEventListener('keydown', (e) => {
  if (openSheetEl && e.key === 'Escape') {
    e.preventDefault();
    closeSheet();
  }
});
$hudSettings.addEventListener('click', () => {
  if (!$hudSettings.disabled) openSheet($settingsPanel);
});

/* ---------- 가방 ---------- */

const $bag = document.getElementById('bag');
const $bagBtn = document.getElementById('bagBtn');
const $bagSlots = document.getElementById('bagSlots');
const $bagStatus = document.getElementById('bagStatus');
const $bagPanel = document.getElementById('bagPanel');
const $bagCards = document.getElementById('bagCards');
const $bagCap = document.getElementById('bagCap');
const bagIncoming = {}; // 획득 연출 중이라 아직 슬롯에 안 보이는 아이템 수

function itemSize(id) {
  return ITEMS[id] ? ITEMS[id].size : 1;
}

function bagUsed(list = state.items) {
  return list.reduce((sum, id) => sum + itemSize(id), 0);
}

function setBagVisible(v) {
  const packing = !!(state && state.packing);
  $bag.hidden = !(v && packing); // 짐 싸기 중에만 아래 가방 바 (넣은 물건을 빼는 곳)
  document.body.classList.toggle('has-bag', v && packing);
  const hb = document.getElementById('hudBag');
  if (hb) hb.hidden = !v || packing;
}
document.getElementById('hudBag').addEventListener('click', () => { if (state && !state.locked) openBag(); });

// list 를 주면 그 목록으로 미리보기 (짐 싸기 중)
function renderBag(list) {
  if (!state) return;
  const items = list || state.items;
  const pending = list ? {} : { ...bagIncoming };
  const incoming = items.map(() => false);
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (pending[items[i]] > 0) {
      incoming[i] = true;
      pending[items[i]] -= 1;
    }
  }
  const cells = items.map((id, i) => {
    const it = info(ITEMS, id);
    return `<span class="slot filled${incoming[i] ? ' incoming' : ''}" data-id="${esc(id)}" style="grid-column: span ${itemSize(id)}"><span>${itemIco(id)}</span></span>`;
  });
  for (let used = bagUsed(items); used < bagCap(); used += 1) cells.push('<span class="slot"></span>');
  $bagSlots.innerHTML = cells.join('');
  const names = items.map((id) => info(ITEMS, id).name).join(', ') || '비어 있음';
  $bagBtn.setAttribute('aria-label', `가방 열기: ${names} (${bagUsed(items)}/${bagCap()}칸)`);

  $bagStatus.innerHTML = state.status.map((id) => {
    const st = info(STATUSES, id);
    return `<button type="button" class="inv-icon" data-name="${esc(st.name)}" aria-label="${esc(st.name)}">${ico('warn')}</button>`;
  }).join('');
}

// 상태 아이콘을 누르면 이름을 잠깐 보여줌
let statusNameTimer = null;
$bagStatus.addEventListener('click', (e) => {
  const btn = e.target.closest('.inv-icon');
  if (!btn) return;
  $bagStatus.querySelectorAll('.show-name').forEach((b) => {
    if (b !== btn) b.classList.remove('show-name');
  });
  btn.classList.toggle('show-name');
  clearTimeout(statusNameTimer);
  statusNameTimer = setTimeout(() => btn.classList.remove('show-name'), 1500);
});

function openBag() {
  $bagCap.textContent = `${bagUsed()} / ${bagCap()}칸`;
  $bagCards.innerHTML = state.items.length
    ? state.items.map((id) => {
      const it = info(ITEMS, id);
      return `
        <div class="bag-card">
          <span class="bag-card-emoji" aria-hidden="true">${itemIco(id)}</span>
          <span class="bag-card-name">${esc(it.name)}<small>${itemSize(id)}칸</small></span>
          <span class="bag-card-desc">${esc(it.desc || '')}</span>
          <span class="bag-card-hint">${esc(it.hint || '')}</span>
        </div>`;
    }).join('')
    : '<p class="bag-empty">가방이 비어 있다.</p>';
  openSheet($bagPanel);
}

$bagBtn.addEventListener('click', (e) => {
  if ($bagBtn.disabled) return;
  // 짐 싸기 중: 누른 아이템을 가방에서 뺌
  if (packBagRemove) {
    const slot = e.target.closest('.slot.filled');
    if (slot) packBagRemove(slot.dataset.id);
    return;
  }
  openBag();
});

// 획득. 가방이 가득 차면 버릴 아이템을 고르게 함. 아이템마다 받았는지(true/false) 배열로 돌려줌
async function gainItems(ids) {
  const got = [];
  for (const id of toList(ids)) got.push(await gainItem(id));
  return got;
}

async function gainItem(id) {
  const it = ITEMS[id];
  // 짐을 푼 뒤 얻는 음식은 가방 대신 바로 🥫 (막대로 날아가는 연출)
  if (it && state.unpacked && FOOD_SUPPLY[id]) {
    gainSupply(it.emoji, it.name, FOOD_SUPPLY[id]);
    return true;
  }
  if (!it || (!it.stack && state.items.includes(id))) return false;
  if (bagUsed() + it.size > bagCap()) {
    const drop = await pickDiscard(id);
    if (!drop) {
      state.declined.push({ id, day: state.day, time: state.time });
      return false;
    }
    drop.forEach(loseItem); // "분실" 연출
    state.discarded.push({ dropped: drop, took: id, day: state.day, time: state.time, text: discardText(drop, id) });
    addMoment(discardText(drop, id), { discard: true });
  }
  state.items.push(id);
  bagIncoming[id] = (bagIncoming[id] || 0) + 1;
  renderBag();
  fxItem('gain', id);
  return true;
}

// 받침에 따라 을/를
function objParticle(word) {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? '을' : '를';
}

// 예: "🎮 게임기를 버리고 📻 라디오를 챙겼다"
function discardText(dropped, took) {
  const names = dropped.map((d) => `${info(ITEMS, d).emoji} ${info(ITEMS, d).name}`).join(', ');
  const last = info(ITEMS, dropped[dropped.length - 1]).name;
  const t = info(ITEMS, took);
  return `${names}${objParticle(last)} 버리고 ${t.emoji} ${t.name}${objParticle(t.name)} 챙겼다`;
}

const $discardPanel = document.getElementById('discardPanel');
const $discardNew = document.getElementById('discardNew');
const $discardTitle = document.getElementById('discardTitle');
const $discardNeed = document.getElementById('discardNeed');
const $discardCards = document.getElementById('discardCards');
const $discardUndo = document.getElementById('discardUndo');
const $discardSkip = document.getElementById('discardSkip');

// 버릴 아이템 고르기 (시간 제한 없음, 열려 있는 동안 다른 타이머도 멈춤).
// 충분한 칸이 비면 버릴 아이템 id 배열, 포기하면 null
function pickDiscard(newId) {
  return new Promise((resolve) => {
    const it = info(ITEMS, newId);
    const size = itemSize(newId);
    const picked = new Set(); // state.items 의 인덱스 (같은 아이템이 여러 개일 수 있음)
    const free = () => bagCap() - bagUsed() + [...picked].reduce((sum, i) => sum + itemSize(state.items[i]), 0);
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      sheetCloseHook = null;
      closeSheet();
      resolve(result);
    };
    const render = () => {
      const need = size - free();
      $discardNeed.textContent = picked.size
        ? `${need}칸 더 비워야 한다.`
        : `${size}칸이 필요하다. 버릴 것을 고르자.`;
      $discardUndo.hidden = picked.size === 0;
      $discardCards.innerHTML = state.items.map((id, i) => {
        const x = info(ITEMS, id);
        const on = picked.has(i);
        return `
          <button type="button" class="bag-card discard-card${on ? ' picked' : ''}" data-i="${i}" aria-pressed="${on}">
            <span class="bag-card-emoji" aria-hidden="true">${x.emoji}</span>
            <span class="bag-card-name">${esc(x.name)}<small>${itemSize(id)}칸</small></span>
            <span class="bag-card-desc">${esc(x.desc || '')}</span>
            ${on ? '<span class="discard-mark">버릴 것</span>' : ''}
          </button>`;
      }).join('');
    };
    $discardNew.innerHTML = `
      <span class="bag-card-emoji" aria-hidden="true">${it.emoji}</span>
      <span class="bag-card-name">${esc(it.name)}<small>${size}칸</small></span>
      <span class="bag-card-desc">${esc(it.desc || '')}</span>
      <span class="bag-card-hint">${esc(it.hint || '')}</span>`;
    $discardTitle.textContent = `🎒 가방이 가득 찼다. ${it.name}${objParticle(it.name)} 챙기려면 무언가를 버려야 한다.`;
    $discardCards.onclick = (e) => {
      const b = e.target.closest('.discard-card');
      if (!b) return;
      const i = Number(b.dataset.i);
      if (picked.has(i)) picked.delete(i);
      else picked.add(i);
      if (free() >= size) finish([...picked].sort((a, b2) => a - b2).map((k) => state.items[k]));
      else render();
    };
    $discardUndo.onclick = () => {
      picked.clear();
      render();
    };
    $discardSkip.onclick = () => finish(null);
    render();
    openSheet($discardPanel);
    sheetCloseHook = () => finish(null); // Esc 등으로 닫히면 포기
    $discardSkip.focus({ preventScroll: true });
  });
}

// 🥫 식량 획득: 카드가 떠올라 HUD 🥫 막대로 날아감 (값은 바로, 깜빡임은 닿을 때)
function gainSupply(emoji, name, amount) {
  Sound.sfx('gain');
  const landed = fxToBar({ emoji, name }, 'supply', null);
  changeBar('supply', amount, { delay: landed });
  return landed;
}

// 가방 속 아이템 → 🥫 막대 (짐 풀기)
function itemToSupply(id, amount = FOOD_SUPPLY[id]) {
  const it = info(ITEMS, id);
  const from = slotRect(id);
  removeFrom(state.items, id);
  const landed = fxToBar(it, 'supply', from, () => renderBag());
  changeBar('supply', amount, { delay: landed });
  return landed;
}

// 막대로 날아가는 연출. from: 시작 위치(가방 슬롯, 없으면 화면 가운데). 닿으면 resolve
function fxToBar(it, key, from, onStart) {
  $itemSr.textContent = `${it.name} → ${BARS.find((b) => b.key === key).label}`;
  fxChain = fxChain.then(() => playBarFx(it, key, from, onStart)).catch(() => {});
  return fxChain;
}

async function playBarFx(it, key, from, onStart) {
  if (onStart) onStart();
  const card = document.createElement('div');
  card.className = 'ifx-card ifx-gain ifx-bar';
  card.innerHTML = `<span class="ifx-label">${BARS.find((b) => b.key === key).emoji}</span>` +
    `<div class="ifx-emoji">${it.emoji}</div><div class="ifx-name">${esc(it.name)}</div>`;
  $itemFx.appendChild(card);
  try {
    if (REDUCED_MOTION || !card.animate) {
      await wait(500);
      return;
    }
    const c = centerOf(card.getBoundingClientRect());
    const f = from ? centerOf(from) : c;
    await anim(card, [
      { transform: `translate(${f.x - c.x}px, ${f.y - c.y}px) scale(0.3)`, opacity: 0 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ], { duration: 420, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' });
    await wait(220);
    const bar = barEl(key);
    const r = bar && !$hud.hidden && !$hudBars.hidden ? bar.getBoundingClientRect() : null;
    const to = r ? centerOf(r) : { x: c.x, y: 20 };
    await anim(card, [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${to.x - c.x}px, ${to.y - c.y}px) scale(0.15)`, opacity: 0.3 },
    ], { duration: 460, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' });
  } finally {
    card.remove();
  }
}

// 사용: target(요소 또는 요소를 돌려주는 함수) 쪽으로 날아가 사라짐
function useItem(id, target) {
  if (!state.items.includes(id)) return;
  fxItem('use', id, target);
  removeFrom(state.items, id);
  renderBag();
}

function loseItem(id) {
  if (!state.items.includes(id)) return;
  state.lostItems.push(id);
  fxItem('lose', id);
  removeFrom(state.items, id);
  renderBag();
}

/* ---------- 아이템 연출 ---------- */

const $itemFx = document.getElementById('itemFx');
const $itemSr = document.getElementById('itemSr');
const FX_LABELS = { gain: '획득!', use: '사용', lose: '분실', full: '가방이 가득 찼다' };
let fxChain = Promise.resolve();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function anim(el, frames, opts) {
  if (!el.animate) return Promise.resolve();
  try {
    return el.animate(frames, { fill: 'forwards', ...opts }).finished.catch(() => {});
  } catch (e) {
    return Promise.resolve();
  }
}

function centerOf(r) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// 가방 슬롯 위치 (가방이 안 보이면 null)
function slotRect(id, incomingOnly) {
  if ($bag.hidden) return null;
  const sel = `.slot[data-id="${id}"]${incomingOnly ? '.incoming' : ''}`;
  const els = $bagSlots.querySelectorAll(sel);
  const el = els[els.length - 1];
  return el ? el.getBoundingClientRect() : null;
}

function landSlot(id) {
  if (bagIncoming[id] > 0) bagIncoming[id] -= 1;
  renderBag();
  const els = $bagSlots.querySelectorAll(`.slot[data-id="${id}"]`);
  const el = els[els.length - 1];
  if (el) el.classList.add('landed');
}

// kind: gain | use | lose | full. 연출은 순서대로 하나씩
function fxItem(kind, id, target) {
  const it = info(ITEMS, id);
  if (kind === 'gain' || kind === 'lose') Sound.sfx(kind);
  const from = kind === 'use' ? slotRect(id) : null; // 사라지기 전 슬롯 위치
  $itemSr.textContent = `${tr(it.name)} ${tr(FX_LABELS[kind])}`;
  fxChain = fxChain.then(() => playFx(kind, id, it, from, target)).catch(() => {});
  return fxChain;
}

async function playFx(kind, id, it, from, target) {
  const card = document.createElement('div');
  card.className = `ifx-card ifx-${kind}`;
  card.innerHTML = `<span class="ifx-label">${FX_LABELS[kind]}</span>` +
    `<div class="ifx-emoji">${it.emoji}</div><div class="ifx-name">${esc(it.name)}</div>`;
  $itemFx.appendChild(card);
  try {
    if (REDUCED_MOTION || !card.animate) {
      await wait(kind === 'full' ? 1100 : 800);
      if (kind === 'gain') landSlot(id);
      return;
    }
    const c = centerOf(card.getBoundingClientRect());

    if (kind === 'gain') {
      await anim(card, [
        { transform: 'scale(0.3)', opacity: 0, filter: 'brightness(2)' },
        { transform: 'scale(1.15)', opacity: 1, filter: 'brightness(1.4)', offset: 0.7 },
        { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' },
      ], { duration: 500, easing: 'ease-out' });
      await wait(350);
      const r = slotRect(id, true) || slotRect(id);
      const to = r ? centerOf(r) : { x: c.x, y: window.innerHeight - 40 };
      await anim(card, [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${to.x - c.x}px, ${to.y - c.y}px) scale(0.18)`, opacity: 0.4 },
      ], { duration: 480, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' });
      landSlot(id);
    } else if (kind === 'use') {
      const f = from ? centerOf(from) : { x: c.x, y: window.innerHeight - 40 };
      const fx = f.x - c.x;
      const fy = f.y - c.y;
      const t = typeof target === 'function' ? target() : target;
      const tc = t && t.isConnected ? centerOf(t.getBoundingClientRect()) : c;
      await anim(card, [
        { transform: `translate(${fx}px, ${fy}px) scale(0.2)`, opacity: 0 },
        { transform: `translate(${fx}px, ${fy - 90}px) scale(1)`, opacity: 1 },
      ], { duration: 380, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)' });
      await wait(250);
      await anim(card, [
        { transform: `translate(${fx}px, ${fy - 90}px) scale(1)`, opacity: 1 },
        { transform: `translate(${tc.x - c.x}px, ${tc.y - c.y}px) scale(0.45)`, opacity: 0 },
      ], { duration: 480, easing: 'ease-in' });
    } else if (kind === 'lose') {
      await anim(card, [{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
      card.classList.add('red');
      await wait(250);
      card.classList.add('crack');
      await anim(card, [
        { transform: 'translateX(0)' }, { transform: 'translateX(-5px) rotate(-2deg)' },
        { transform: 'translateX(5px) rotate(2deg)' }, { transform: 'translateX(0)' },
      ], { duration: 260 });
      // 조각으로 흩어짐
      const r = card.getBoundingClientRect();
      card.style.opacity = '0';
      const shards = Array.from({ length: 9 }, (_, i) => {
        const s = document.createElement('i');
        s.className = 'ifx-shard';
        const w = r.width / 3;
        const h = r.height / 3;
        Object.assign(s.style, {
          left: `${r.left + (i % 3) * w}px`, top: `${r.top + Math.floor(i / 3) * h}px`,
          width: `${w}px`, height: `${h}px`,
          clipPath: i % 2 ? 'polygon(0 0, 100% 15%, 80% 100%, 10% 85%)' : 'polygon(15% 0, 100% 0, 90% 90%, 0 100%)',
        });
        $itemFx.appendChild(s);
        const dx = ((i % 3) - 1) * (60 + Math.random() * 60);
        const dy = (Math.floor(i / 3) - 1) * (60 + Math.random() * 60) + 40;
        return anim(s, [
          { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${(Math.random() - 0.5) * 240}deg)`, opacity: 0 },
        ], { duration: 650, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }).then(() => s.remove());
      });
      await Promise.all(shards);
    } else {
      await anim(card, [{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 250 });
      await anim(card, [
        { transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' },
        { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' },
      ], { duration: 360 });
      await wait(650);
      await anim(card, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
    }
  } finally {
    card.remove();
  }
}

/* ---------- 장면 분위기 (무드) ---------- */
//  daily(일상) unease(불안) dread(공포) chase(추격) warm(온기) lonely(고독)
//  장면 데이터의 mood / moodFx 로 지정. ⑨(다음 단계) 는 warm 으로 넣을 예정

// 무드별 canvas 입자
const MOOD_PARTICLES = { unease: ['smoke'], chase: ['shadows'], warm: ['dust'], lonely: ['snow'] };

function setMood(mood, fx = {}) {
  const b = document.body;
  b.classList.toggle('has-mood', !!mood);
  b.dataset.mood = mood || '';
  b.dataset.flicker = fx.flicker || '';
  b.dataset.pulse = fx.pulse || '';
  b.dataset.intensity = fx.intensity || '';
  b.classList.toggle('fx-ambulance', !!fx.ambulance);
  const want = (MOOD_PARTICLES[mood] || []).concat(fx.rain ? ['rain'] : []);
  moodParticles.set(want, fx.intensity === 'max' ? 1.8 : 1);
  Sound.scene(mood, ['rain', 'snow', 'heli'].filter((k) => fx[k])); // 배경음 (비 · 눈 · 헬기 겹침)
}

// 장면 본문의 특정 문장이 나올 때 화면을 0.3초 흔듦
let shakeTimer = null;
function shakeScreen(delay) {
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => {
    if (settings.calmFx) return;
    $app.classList.remove('shake-now');
    void $app.offsetWidth;
    $app.classList.add('shake-now');
    setTimeout(() => $app.classList.remove('shake-now'), 350);
  }, delay);
}

// 식량 체크 실패: 잠시 흑백
let desatTimer = null;
function desaturate() {
  document.body.classList.add('desat');
  clearTimeout(desatTimer);
  desatTimer = setTimeout(() => document.body.classList.remove('desat'), 1600);
}

// canvas 입자 (연기 · 비 · 먼지 · 눈 · 스쳐 가는 그림자). 무드가 바뀌면 0.8초 동안 교차
const moodParticles = (() => {
  const cv = document.getElementById('moodCanvas');
  let ctx = null;
  const systems = {}; // 이름 → { alpha, target, power, items }
  let raf = 0;
  let last = 0;
  let W = 0;
  let H = 0;
  const FADE_S = 0.8;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function ensureCtx() {
    if (ctx) return ctx;
    try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; }
    return ctx;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(name, initial) {
    if (name === 'smoke') return { x: rnd(0, W), y: initial ? rnd(0, H) : H + 120, r: rnd(60, 150), vx: rnd(-8, 8), vy: rnd(-16, -6), a: rnd(0.05, 0.11) };
    if (name === 'rain') return { x: rnd(-50, W + 50), y: initial ? rnd(0, H) : rnd(-60, -10), len: rnd(12, 22), vy: rnd(650, 900), vx: -120 };
    if (name === 'dust') return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.8, 2.4), vx: rnd(-6, 6), vy: rnd(-6, 3), ph: rnd(0, 6.28), a: rnd(0.25, 0.7) };
    if (name === 'snow') return { x: rnd(0, W), y: initial ? rnd(0, H) : -8, r: rnd(1, 3), vy: rnd(22, 55), ph: rnd(0, 6.28), a: rnd(0.45, 0.9) };
    // shadows: 잠시 기다렸다가 화면을 빠르게 가로지름
    const dir = Math.random() < 0.5 ? 1 : -1;
    return { dir, x: dir > 0 ? -300 : W + 300, y: rnd(H * 0.15, H * 0.9), rx: rnd(90, 200), ry: rnd(40, 90), v: rnd(900, 1500), wait: rnd(0.3, initial ? 3 : 2.5) };
  }

  function count(name, power) {
    const base = { smoke: 14, rain: 110, dust: 40, snow: 70, shadows: 2 }[name];
    return Math.round(base * (name === 'shadows' ? power : 1));
  }

  function set(names, power) {
    Object.keys(systems).forEach((n) => {
      if (!names.includes(n)) systems[n].target = 0;
    });
    if (!names.length && !Object.keys(systems).length) return;
    if (!ensureCtx()) return;
    if (!W) resize();
    names.forEach((n) => {
      const s = systems[n];
      if (s) {
        s.target = 1;
        if (s.power !== power) {
          s.power = power;
          s.items = Array.from({ length: count(n, power) }, () => make(n, true));
        }
      } else {
        systems[n] = { alpha: 0, target: 1, power, items: Array.from({ length: count(n, power) }, () => make(n, true)) };
      }
    });
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  function step(name, s, dt) {
    s.items.forEach((p, i) => {
      if (name === 'smoke') {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y < -p.r * 1.5) s.items[i] = make(name, false);
      } else if (name === 'rain') {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y > H + 30) s.items[i] = make(name, false);
      } else if (name === 'dust') {
        p.ph += dt; p.x += (p.vx + Math.sin(p.ph) * 4) * dt; p.y += p.vy * dt;
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
      } else if (name === 'snow') {
        p.ph += dt * 1.2; p.y += p.vy * dt; p.x += Math.sin(p.ph) * 20 * dt;
        if (p.y > H + 10) s.items[i] = make(name, false);
      } else if (p.wait > 0) {
        p.wait -= dt;
      } else {
        p.x += p.dir * p.v * dt;
        if ((p.dir > 0 && p.x > W + 320) || (p.dir < 0 && p.x < -320)) s.items[i] = make(name, false);
      }
    });
  }

  function draw(name, s) {
    ctx.globalAlpha = s.alpha;
    if (name === 'rain') {
      ctx.strokeStyle = 'rgba(170, 190, 225, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      s.items.forEach((p) => { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 0.02, p.y - p.len); });
      ctx.stroke();
      return;
    }
    s.items.forEach((p) => {
      if (name === 'smoke') {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(150, 138, 138, ${p.a})`);
        g.addColorStop(1, 'rgba(150, 138, 138, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else if (name === 'dust' || name === 'snow') {
        const tw = name === 'dust' ? 0.6 + Math.sin(p.ph * 2) * 0.4 : 1;
        ctx.fillStyle = name === 'dust' ? `rgba(255, 196, 130, ${p.a * tw})` : `rgba(235, 243, 255, ${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.wait <= 0) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(p.rx / p.ry, 1);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.ry);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.ry, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  function frame(t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const dpr = cv.width / (W || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.keys(systems).forEach((n) => {
      const s = systems[n];
      const d = dt / FADE_S;
      s.alpha = s.target > s.alpha ? Math.min(s.target, s.alpha + d) : Math.max(s.target, s.alpha - d);
      if (s.alpha <= 0 && s.target === 0) {
        delete systems[n];
        return;
      }
      if (!document.hidden) step(n, s, dt);
      draw(n, s);
    });
    ctx.globalAlpha = 1;
    raf = Object.keys(systems).length ? requestAnimationFrame(frame) : 0;
    if (!raf) ctx.clearRect(0, 0, W, H);
  }

  window.addEventListener('resize', () => { if (ctx) resize(); });
  return { set };
})();

/* ---------- 시간 제한 선택지 ---------- */

const $choiceTimer = document.getElementById('choiceTimer');
const $choiceTimerBar = document.getElementById('choiceTimerBar');
const $timerEdge = document.getElementById('timerEdge');
const $tunnel = document.getElementById('tunnel');
const TIMER_TICK_MS = 100;
const TIMER_LOW_MS = 3000; // 이 시간부터 타이머 바가 깜빡임
const ct = { active: false, left: 0, total: 0, id: 0, onTimeout: null };

// 일지 · 가방 패널 · 설정을 여는 동안 일시정지
function timerPaused() {
  return jv.open || !!openSheetEl || document.hidden
    || (isPortrait() && !!$app.querySelector('.panel.staged.reading'));
}

function startChoiceTimer(ms, onTimeout) {
  stopChoiceTimer();
  if (settings.noTimer) return;
  Object.assign(ct, { active: true, left: ms, total: ms, onTimeout });
  $choiceTimer.hidden = false;
  $timerEdge.hidden = false;
  $choiceTimer.setAttribute('aria-label', `제한 시간 ${Math.round(ms / 1000)}초`);
  drawTimer();
  ct.id = setInterval(() => {
    if (timerPaused()) return;
    ct.left -= TIMER_TICK_MS;
    drawTimer();
    if (ct.left <= 0) {
      const done = ct.onTimeout;
      stopChoiceTimer();
      if (done) done();
    }
  }, TIMER_TICK_MS);
}

function drawTimer() {
  const frac = Math.max(0, ct.left / ct.total);
  if (ct.active) Sound.heart('timer', 75 + (1 - frac) * 75);
  $choiceTimerBar.style.width = `${frac * 100}%`;
  $choiceTimer.classList.toggle('low', ct.left <= TIMER_LOW_MS);
  $timerEdge.style.setProperty('--sq', (1 - frac).toFixed(3));
  drawTunnel(frac);
}

// 터널: 남은 시간이 줄수록 선택지 주변만 남기고 시야가 어두워짐 (흔들림·깜빡임 끄기면 하지 않음)
function drawTunnel(frac) {
  const on = ct.active && !settings.calmFx;
  $tunnel.hidden = !on;
  if (!on) return;
  const box = (document.getElementById('choices') || $app).getBoundingClientRect();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const t = Math.pow(1 - frac, 1.15);
  const far = Math.hypot(W, H) * 1.3;
  const rxEnd = Math.max(160, (box.width / 2) * 1.3 / 0.68);
  const ryEnd = Math.max(130, (box.height / 2) * 1.35 / 0.68);
  const lerp = (a, b) => Math.round(a + (b - a) * t);
  $tunnel.style.setProperty('--rx', `${lerp(far, rxEnd)}px`);
  $tunnel.style.setProperty('--ry', `${lerp(far, ryEnd)}px`);
  $tunnel.style.setProperty('--tx', `${Math.round(box.left + box.width / 2)}px`);
  $tunnel.style.setProperty('--ty', `${Math.round(box.top + box.height / 2)}px`);
}

function stopChoiceTimer() {
  Sound.heart('timer', 0);
  clearInterval(ct.id);
  ct.active = false;
  ct.onTimeout = null;
  $choiceTimer.hidden = true;
  $timerEdge.hidden = true;
  $tunnel.hidden = true;
}

// 시간 초과: 효과 적용, fallback 선택지가 있으면 그 결과로 진행 (사망 판정 없음)
function onChoiceTimeout(tl, choices) {
  if (state.locked) return;
  state.locked = true;
  updateJournalBtn();
  $app.querySelectorAll('.choice').forEach((b) => {
    b.disabled = true;
    b.classList.add('dim');
  });
  applyEffects(tl.effects);
  if (tl.ending) setEnding(tl.ending, tl.resultText);
  const fb = tl.fallback ? choices.find((c) => c.id === tl.fallback && meets(c.enabledIf)) : null;
  if (fb) applyChoice(resolve(fb));
  let lossText = '';
  if (tl.partyLoss && partyWith(tl.partyLoss)) lossText = ' ' + partyLose(tl.partyLoss, PARTY_LINES[`${tl.partyLoss}Dead`]);
  renderHudInv();
  showChoiceResult(tl.resultText + lossText);
  state.answered += 1;
  nextAfterResult(tl.resultText + lossText);
}

applySettings();
