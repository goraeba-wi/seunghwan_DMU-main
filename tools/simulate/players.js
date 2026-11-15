// Z-DAY 시뮬레이터 · 미니게임을 하는 가상의 사람
//
// 사람처럼 반응이 늦고 실수도 한다. 타입마다 실력 값(SKILL)을 두고, node tools/simulate/simulate.js --calibrate 로
// 평균 능력치(50)에서의 성공률이 목표(TARGET)에 가까운지 확인한다. 능력치가 높으면 조금 더 잘함 (±10%p 안팎).
//
// 게임 시간 100ms(미니게임의 data-left 가 바뀔 때)마다 한 번씩 판단한다. code(자물쇠)는 시간 제한이 없어서 매번.

// 목표 성공률 (평균 능력치 기준)
const TARGET = {
  timing: 70, mash: 70, swipe: 70, run: 65, balance: 65, trace: 65,
  hold: 60, stealth: 60, light: 60, dial: 65, drag: 65, whack: 65, memory: 70, code: 55,
};

// 타입별 실력 값 (--calibrate 로 맞춤)
const SKILL = {
  timing: { tapIn: 0.25, tapOut: 0.04 },  // 초록 구간에서 탭할 확률 · 성급하게 탭할 확률 (100ms 마다)
  mash: { rate: 5.9, spread: 0.25 },        // 초당 연타 (판마다 ± spread)
  swipe: { rate: 2.75, spread: 0.3 },       // 초당 스와이프
  run: { rate: 6.0, spread: 0.25, slip: 0.06 }, // 초당 걸음 · 같은 발을 두 번 누르는 실수
  balance: { react: 0.82, thr: 0.15 },      // 기울어짐을 알아채고 고칠 확률 · 알아채는 기울기
  trace: { rate: 10.8, spread: 0.25 },        // 초당 따라 그리는 마디 (마디 = 2칸)
  hold: { slip: 0.011 },                   // 100ms 마다 손이 미끄러질 확률
  stealth: { react: 0.04, rush: 0.35 },      // 움찔하면 손을 뗄 확률 · 돌아선 뒤 다시 누를 확률
  light: { notice: 0.013 },                  // 100ms 마다 비상구를 알아챌 확률 (손전등이면 2배)
  dial: { move: 0.43, slip: 0.2 },         // 목표 쪽으로 돌릴 확률 · 손이 미끄러질 확률
  drag: { perItem: 2.2, spread: 0.4, drop: 0.12 }, // 한 개 옮기는 데 걸리는 초 · 엉뚱한 데 놓을 확률
  whack: { react: 0.26, delay: 3 },          // 그림자를 보고 탭할 확률 (반응 시간 delay × 100ms 뒤부터)
  memory: { miss: 0.085 },                  // 화살표 하나를 틀릴 확률
  code: { smart: 0.66 },                    // 앞선 결과를 제대로 따져서 고를 확률
};

// 능력치(0~100) → 실력 배수 (50 이 1, 0 이면 0.88, 100 이면 1.12)
//  게임 쪽이 이미 능력치로 쉬워지는 타입(초록 구간 · 탭당 게이지 · 걸음 · 흔들림 · 머무는 시간 · 화살표 개수)은 배수 없이 1
const STAT_IN_GAME = ['timing', 'mash', 'run', 'balance', 'dial', 'whack', 'memory'];
const skillMul = (stat, type) => (STAT_IN_GAME.includes(type) ? 1 : 1 + ((stat - 50) / 50) * 0.12);

function createPlayer({ win, d }) {
  const click = (el) => el && el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  const key = (k) => d.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }));
  const keyUp = (k) => d.dispatchEvent(new win.KeyboardEvent('keyup', { key: k, bubbles: true }));
  const pointer = (el, type) => el && el.dispatchEvent(new win.Event(type, { bubbles: true, cancelable: true }));
  const R = Math.random;
  const memo = new WeakMap(); // 미니게임마다 이 사람의 상태

  function stat(mg) {
    const k = mg.dataset.stat;
    try { return k ? win.eval(`val('${k}')`) : 50; } catch (e) { return 50; }
  }

  // 미니게임 한 칸 진행
  function step(mg) {
    const type = mg.dataset.type;
    let m = memo.get(mg);
    if (!m) {
      const s = stat(mg);
      m = { left: null, credit: 0, t: 0, mul: skillMul(s, type), side: 'L' };
      memo.set(mg, m);
    }
    const S = SKILL[type] || {};
    const mul = m.mul;
    if (type === 'code') return playCode(mg, m, S);
    const fresh = mg.dataset.left !== m.left;
    if (!fresh) return;
    // 지난번 이후 흐른 게임 시간 (100ms 단위). 검사 사이에 여러 칸이 지나갈 수 있음
    const was = Number(m.left);
    const now = Number(mg.dataset.left);
    const ticks = m.left != null && was > now ? Math.max(1, Math.round((was - now) / 100)) : 1;
    m.left = mg.dataset.left;
    m.t += ticks;
    const perTick = (rate) => { m.credit += (rate * ticks) / 10; let n = 0; while (m.credit >= 1) { m.credit -= 1; n += 1; } return n; };
    const chance = (p) => R() < 1 - Math.pow(1 - Math.min(1, p), ticks); // 100ms 마다 p 인 일이 이번에 일어났는지
    const ratePer = (o) => { if (m.rate == null) m.rate = o.rate * mul * (1 + (R() * 2 - 1) * o.spread); return m.rate; };

    if (type === 'timing') {
      const inZone = mg.dataset.inzone === '1';
      if (inZone ? R() < S.tapIn * mul : chance(S.tapOut / mul)) click(mg.querySelector('.mg-btn'));
    } else if (type === 'mash') {
      for (let n = perTick(ratePer(S)); n > 0; n -= 1) click(mg.querySelector('.mg-btn'));
    } else if (type === 'swipe') {
      for (let n = perTick(ratePer(S)); n > 0; n -= 1) click(mg.querySelector('.mg-swipe'));
    } else if (type === 'run') {
      for (let n = perTick(ratePer(S)); n > 0; n -= 1) {
        const side = R() < S.slip / mul ? m.side : (m.side === 'L' ? 'R' : 'L'); // 가끔 같은 발
        click(mg.querySelector(`.run-pad[data-side="${side}"]`));
        m.side = side;
        const bat = mg.querySelector('.run-bat');
        if (bat && !bat.disabled && R() < 0.3) click(bat);
      }
    } else if (type === 'balance') {
      const pos = Number(mg.dataset.pos);
      if (Math.abs(pos) > S.thr / mul && chance(S.react * mul)) key(pos > 0 ? 'ArrowLeft' : 'ArrowRight');
    } else if (type === 'trace') {
      for (let n = perTick(ratePer(S)); n > 0; n -= 1) key('ArrowRight');
    } else if (type === 'hold') {
      const b = mg.querySelector('.mg-hold');
      if (!b.classList.contains('down')) { if (!m.released) pointer(b, 'pointerdown'); }
      else if (chance(S.slip / mul)) { m.released = true; pointer(b, 'pointerup'); }
    } else if (type === 'stealth') {
      const ph = mg.dataset.phase;
      const holding = mg.querySelector('.st-go').classList.contains('down');
      if (ph === 'back' && !holding && chance(S.rush)) key(' ');
      else if (ph !== 'back' && holding && chance(S.react * mul)) keyUp(' ');
    } else if (type === 'light') {
      const lighter = !!mg.querySelector('.lt-lighter');
      if (!m.seen && chance(S.notice * mul * (lighter ? 1 : 2))) m.seen = true;
      if (m.seen) {
        const dx = Number(mg.dataset.tx) - Number(mg.dataset.lx);
        const dy = Number(mg.dataset.ty) - Number(mg.dataset.ly);
        if (Math.abs(dx) > 3) key(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
        else if (Math.abs(dy) > 3) key(dy > 0 ? 'ArrowDown' : 'ArrowUp');
        else key('Enter');
      }
    } else if (type === 'dial') {
      const off = Number(mg.dataset.off);
      if (chance(S.slip / mul)) key(R() < 0.5 ? 'ArrowLeft' : 'ArrowRight');
      else if (Math.abs(off) > 2) for (let n = perTick(10 * S.move * mul); n > 0; n -= 1) key(off > 0 ? 'ArrowLeft' : 'ArrowRight');
    } else if (type === 'drag') {
      // 한 개씩: 정해진 시간이 지나면 놓음 (가끔 엉뚱한 데 놓아서 다시)
      if (m.next == null) m.next = m.t + Math.round(10 * S.perItem / mul * (1 + (R() * 2 - 1) * S.spread));
      if (m.t >= m.next) {
        if (R() >= S.drop) click(mg.querySelector('.dg-item:not(.placed)'));
        m.next = m.t + Math.round(10 * S.perItem / mul * (1 + (R() * 2 - 1) * S.spread));
      }
    } else if (type === 'whack') {
      const on = mg.dataset.on || '';
      if (on !== m.lastOn) { m.seenAt = m.t; m.lastOn = on; }
      const btn = mg.querySelector('.wh-win.on');
      if (btn && m.t - m.seenAt >= S.delay && chance(S.react * mul)) click(btn);
    } else if (type === 'memory') {
      if (mg.dataset.input) {
        const at = mg.querySelectorAll('.mg-dots i.hit').length;
        const map = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
        const want = mg.dataset.seq[at];
        if (!want) return;
        const wrong = 'UDLR'.replace(want, '');
        key(map[R() < S.miss / mul ? wrong[Math.floor(R() * 3)] : want]);
      }
    } else if (type === 'hidden') {
      const sp = mg.querySelector('.spot:not(.found)');
      if (sp && R() < 0.3) click(sp);
    }
  }

  // 자물쇠: 앞선 🟩🟨⬛ 를 제대로 따져 고르기도 하고, 감으로 고르기도 함
  function playCode(mg, m, S) {
    if (!mg.classList.contains('live')) return;
    const rows = [...mg.querySelectorAll('.cd-row[data-fb]')];
    if (m.lastRows === rows.length) return; // 이번 줄을 이미 입력함
    m.lastRows = rows.length;
    const fixed = mg.querySelector('.cd-now .fixed');
    const all = [];
    for (let n = 0; n < 1000; n += 1) { const c = String(n).padStart(3, '0'); if (new Set(c).size === 3) all.push(c); }
    const fits = (c) => rows.every((r) => [...r.dataset.guess].map((g, i) => (g === c[i] ? 'G' : c.includes(g) ? 'Y' : 'B')).join('') === r.dataset.fb);
    const pool = all.filter((c) => !fixed || c[0] === fixed.textContent);
    const ok = pool.filter(fits);
    // 감으로: 🟩 자리만 지키고 나머지는 아무렇게나
    const loose = pool.filter((c) => rows.every((r) => [...r.dataset.fb].every((f, i) => f !== 'G' || c[i] === r.dataset.guess[i])));
    const list = R() < S.smart * m.mul ? ok : loose;
    const guess = list[Math.floor(R() * list.length)] || pool[0];
    [...guess].slice(fixed ? 1 : 0).forEach((ch) => key(ch));
    key('Enter');
  }

  return { step };
}

module.exports = { createPlayer, TARGET, SKILL };
