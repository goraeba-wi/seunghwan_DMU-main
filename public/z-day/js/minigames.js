// Z-DAY · 미니게임 (달리기 · 판정). 새 미니게임은 여기에
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
'use strict';

/* ---------- 달리기 미니게임 (재사용) ----------
 *  host: 미니게임을 넣을 요소. opts: { seconds, goal, step(한 번에 가는 거리), bat(밀쳐내기 1회), goalLabel, intro }
 *  좌우 버튼을 번갈아 눌러야 앞으로 감 (같은 쪽 연속은 무효). ←/→ 또는 A/D 키도 됨. 결과: Promise<boolean>
 */
function runRunGame(host, opts) {
  return new Promise((resolve) => {
    const total = (opts.seconds || RUN_GAME.seconds) * 1000;
    const goal = opts.goal || RUN_GAME.goal;
    let left = total;
    let dist = 0;
    let last = null;
    let started = false;
    let over = false;
    let timer = null;
    host.innerHTML = `
      <div class="run-game" data-left="${total}">
        <p class="run-intro">${esc(opts.intro || '좌우 버튼을 번갈아 눌러 달려라!')}</p>
        <div class="run-track">
          <span class="run-label">${esc(opts.goalLabel || '목표까지')}</span>
          <div class="run-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        </div>
        <p class="run-time">${(total / 1000).toFixed(1)}초</p>
        <div class="run-pads">
          <button type="button" class="run-pad" data-side="L" disabled>◀ 왼발</button>
          <button type="button" class="run-pad" data-side="R" disabled>오른발 ▶</button>
        </div>
        ${opts.bat ? '<button type="button" class="run-bat" disabled>🏏 배트로 밀쳐내기 (1회)</button>' : ''}
      </div>`;
    const game = host.querySelector('.run-game');
    const bar = game.querySelector('.run-bar');
    const time = game.querySelector('.run-time');
    const pads = [...game.querySelectorAll('.run-pad')];
    const bat = game.querySelector('.run-bat');
    const draw = () => {
      const pct = Math.min(100, (dist / goal) * 100);
      bar.firstElementChild.style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(pct)));
      time.textContent = `${Math.max(0, left / 1000).toFixed(1)}초`;
      time.classList.toggle('low', left <= 2000);
      game.dataset.left = String(left);
    };
    const finish = (ok) => {
      if (over) return;
      over = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      pads.forEach((p) => { p.disabled = true; });
      if (bat) bat.disabled = true;
      if (!ok && navigator.vibrate) { try { navigator.vibrate(200); } catch (e) { /* 진동 없음 */ } }
      game.insertAdjacentHTML('beforeend', `<p class="run-verdict ${ok ? 'ok' : 'fail'}" role="status">${ok ? '성공!' : '실패'}</p>`);
      setTimeout(() => resolve(ok), REDUCED_MOTION ? 300 : RUN_GAME.verdictMs);
    };
    const step = (side) => {
      if (!started || over) return;
      const pad = pads.find((p) => p.dataset.side === side);
      pad.classList.remove('hit', 'miss');
      void pad.offsetWidth;
      if (side === last) { // 같은 쪽 연속은 무효
        pad.classList.add('miss');
        return;
      }
      last = side;
      pad.classList.add('hit');
      dist += opts.step;
      draw();
      if (dist >= goal) finish(true);
    };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); step('L'); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); step('R'); }
    };
    pads.forEach((p) => {
      p.addEventListener('pointerdown', (e) => { e.preventDefault(); step(p.dataset.side); });
      // 키보드(Enter · Space) · 보조기기로 누른 경우 (마우스 클릭은 pointerdown 에서 이미 처리)
      p.addEventListener('click', (e) => { if (e.detail === 0) step(p.dataset.side); });
    });
    if (bat) {
      bat.addEventListener('click', () => {
        if (!started || over || bat.disabled) return;
        bat.disabled = true;
        dist += RUN_GAME.batBoost;
        draw();
        if (dist >= goal) finish(true);
      });
    }
    document.addEventListener('keydown', onKey);
    draw();
    // 1초 안내 → 시작
    setTimeout(() => {
      if (over) return;
      started = true;
      pads.forEach((p) => { p.disabled = false; });
      if (bat) bat.disabled = false;
      pads[0].focus({ preventScroll: true });
      revealButton(game.querySelector('.run-pads'));
      timer = setInterval(() => {
        if (timerPaused()) return;
        left -= TIMER_TICK_MS;
        draw();
        if (left <= 0) finish(false);
      }, TIMER_TICK_MS);
    }, REDUCED_MOTION ? 300 : RUN_GAME.introMs);
  });
}

// 능력치 판정 (기존 판정 연출: 아이콘이 흔들리다 성공 / 실패)
function rollStat(host, check) {
  const stat = STATS.find((s) => s.key === check.stat);
  const ok = rand() < rollChance(check);
  host.innerHTML = `
    <div class="gamble waiting">
      <div class="gamble-icon">${stat.emoji}</div>
      <p class="gamble-wait">${stat.label} 판정...</p>
    </div>`;
  return new Promise((resolve) => setTimeout(() => resolve(ok), REDUCED_MOTION ? 300 : ROLL.waitMs));
}
