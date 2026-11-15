/* ---------- 입체 사진 (깊이 지도 · WebGL) + ④ 새벽 현관 손전등 ----------
 *  장면 사진마다 <이름>-depth.webp (가까운 곳이 흰색). 셰이더에서 깊이값만큼 UV 를 밀어 가까운 곳은 많이, 먼 곳은 적게 움직임
 *  입력: PC 마우스 · 모바일 기울기. 아이폰은 [생존 시작] 때 권한 요청, 거절 · 센서 없음 → 8초 주기로 숨 쉬듯
 *  깊이 지도 없음 · WebGL 안 됨 · 설정에서 끔 → 천천히 확대되는 사진 (CSS .stage-pic 애니메이션)
 */
const Depth = (() => {
  const DPR_MAX = 1.5;
  const ZOOM = 1.07;      // 가장자리가 드러나지 않게 살짝 확대해서 그림
  const BREATH_S = 8;     // 저절로 흔들릴 때 한 주기 (초)
  // 무드별 세기 (UV 비율) · 덧붙는 움직임
  const MOODS = {
    daily: { s: 0.010 }, warm: { s: 0.010 },
    unease: { s: 0.020 }, lonely: { s: 0.020 },
    dread: { s: 0.020, irregular: true },
    chase: { s: 0.030, tremor: true },
  };
  const DEFAULT = { s: 0.014 };

  const VERT = `attribute vec2 p; varying vec2 v; void main() { v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  const FRAG = `precision mediump float;
    uniform sampler2D uImg; uniform sampler2D uDep;
    uniform vec2 uScale; uniform vec2 uOff;
    varying vec2 v;
    void main() {
      vec2 uv = (v - 0.5) * uScale / ${ZOOM.toFixed(2)} + 0.5;
      float d = texture2D(uDep, uv).r;
      vec2 q = uv + uOff * d;
      d = texture2D(uDep, q).r;      // 한 번 더 찾아 경계의 찢김을 줄임
      q = uv + uOff * d;
      gl_FragColor = vec4(texture2D(uImg, clamp(q, 0.0, 1.0)).rgb, 1.0);
    }`;

  let glOk = null; // WebGL 사용 가능 여부 (처음 쓸 때 확인)
  const layers = stageLayers.map((el) => ({ el, pic: el.querySelector('.stage-pic'), canvas: null, gl: null, key: null, ready: false, offAt: 0, w: 0, h: 0, ar: 1 }));

  function enabled() {
    return !settings.noDepth && glOk !== false;
  }

  /* ---------- WebGL 준비 (레이어마다 캔버스 하나) ---------- */
  function initLayer(L) {
    if (L.gl) return true;
    if (glOk === false) return false;
    const c = document.createElement('canvas');
    c.className = 'stage-gl';
    let gl = null;
    try { gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) { glOk = false; return false; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { glOk = false; return false; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    L.tex = [gl.createTexture(), gl.createTexture()];
    L.tex.forEach((t) => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    gl.uniform1i(gl.getUniformLocation(prog, 'uImg'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'uDep'), 1);
    L.uScale = gl.getUniformLocation(prog, 'uScale');
    L.uOff = gl.getUniformLocation(prog, 'uOff');
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glOk = false; refresh(); });
    L.canvas = c;
    L.gl = gl;
    L.pic.appendChild(c);
    if (window.ResizeObserver) new ResizeObserver(() => { L.w = 0; }).observe(L.pic);
    return true;
  }

  function img(src) {
    return new Promise((resolve) => {
      const i = new Image();
      i.onload = () => resolve(i.naturalWidth ? i : null);
      i.onerror = () => resolve(null);
      i.src = src;
    });
  }

  // 레이어 idx 에 사진 key 를 입체로 (못 하면 그 레이어는 CSS 확대 사진)
  function show(idx, key) {
    layers.forEach((L, i) => { if (i !== idx && L.el.classList.contains('depth') && !L.offAt) L.offAt = performance.now(); });
    const L = layers[idx];
    if (!L) return;
    L.offAt = 0;
    L.el.classList.remove('depth');
    L.ready = false;
    L.key = key;
    if (!enabled() || !initLayer(L)) return;
    const file = SCENE_IMG_BASE + SCENE_IMAGES[key].file;
    Promise.all([img(file), img(file.replace(/\.webp$/, '-depth.webp'))]).then(([a, d]) => {
      if (L.key !== key || !a || !d || !enabled()) return;
      const gl = L.gl;
      [a, d].forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, L.tex[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      });
      L.ar = a.naturalWidth / a.naturalHeight;
      L.ready = true;
      L.w = 0;
      draw(L, cur.x, cur.y);
      L.el.classList.add('depth');
      loop();
    });
  }

  function hideAll() {
    layers.forEach((L) => { L.el.classList.remove('depth'); L.ready = false; L.key = null; });
  }

  // 설정이 바뀌면 지금 사진을 다시
  function refresh() {
    document.body.classList.toggle('no-depth', !enabled());
    if (!enabled()) { hideAll(); return; }
    if (bgPhoto.key) show(bgPhoto.active, bgPhoto.key);
  }

  function draw(L, ox, oy) {
    const gl = L.gl;
    if (!L.w) {
      const dpr = Math.min(DPR_MAX, window.devicePixelRatio || 1);
      L.w = Math.max(1, Math.round(L.pic.clientWidth * dpr));
      L.h = Math.max(1, Math.round(L.pic.clientHeight * dpr));
      L.canvas.width = L.w;
      L.canvas.height = L.h;
      gl.viewport(0, 0, L.w, L.h);
    }
    // background-size: cover 와 같은 자르기
    const ca = L.w / L.h;
    if (ca > L.ar) gl.uniform2f(L.uScale, 1, L.ar / ca); else gl.uniform2f(L.uScale, ca / L.ar, 1);
    gl.uniform2f(L.uOff, ox, oy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- 입력: 마우스 · 기울기 · 숨쉬기 ---------- */
  const cur = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let lastMouse = 0;
  let lastTilt = 0;
  let base = null;
  const clamp1 = (n) => Math.max(-1, Math.min(1, n));

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    lastMouse = performance.now();
    target.x = clamp1((e.clientX / window.innerWidth) * 2 - 1);
    target.y = clamp1((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  function onTilt(e) {
    if (e.gamma == null || e.beta == null) return;
    if (!base) base = { g: e.gamma, b: e.beta };
    base.g += (e.gamma - base.g) * 0.004; // 자세를 바꾸면 천천히 그 자세가 가운데가 됨
    base.b += (e.beta - base.b) * 0.004;
    lastTilt = performance.now();
    tiltTarget.x = clamp1((e.gamma - base.g) / 18);
    tiltTarget.y = clamp1((e.beta - base.b) / 18);
  }
  const tiltTarget = { x: 0, y: 0 };
  let tiltOn = false;
  function listenTilt() {
    if (tiltOn || !window.DeviceOrientationEvent) return;
    tiltOn = true;
    window.addEventListener('deviceorientation', onTilt, { passive: true });
  }
  // 아이폰: 사용자가 누르는 순간에만 권한을 물을 수 있음 ([생존 시작])
  function unlock() {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') {
      D.requestPermission().then((r) => { if (r === 'granted') listenTilt(); }).catch(() => {});
    }
  }
  if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') listenTilt();

  /* ---------- 손전등 (④ 새벽 현관) ---------- */
  const $torch = document.getElementById('torch');
  const TORCH_HINT_KEY = 'zday-torch-hint';
  const torch = { on: false, x: 0, y: 0, tx: null, ty: null, held: false, lastMove: 0 };
  function torchHome() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    return { x: W / 2, y: isPortrait() ? hudHeight() + (bgPhoto.space || H * 0.4) * 0.38 : H * 0.28 };
  }
  function torchScene() {
    const step = state && state.steps && state.steps[state.index];
    return !!(step && step.data === DOOR_SCENE && bgPhoto.key === DOOR_SCENE.image);
  }
  function torchStart() {
    torch.on = true;
    const h = torchHome();
    torch.x = h.x; torch.y = h.y;
    torch.tx = null;
    $torch.classList.add('on');
  }
  // 🔦 가 있으면 둥근 불빛 (처음 한 번 안내)
  function torchLit(lit) {
    if ($torch.classList.contains('lit') === lit) return;
    $torch.classList.toggle('lit', lit);
    if (!lit) return;
    let seen = false;
    try { seen = !!localStorage.getItem(TORCH_HINT_KEY); localStorage.setItem(TORCH_HINT_KEY, '1'); } catch (e) { /* 못 쓰면 매번 안내 */ }
    if (!seen) toast('🔦 화면을 문질러 비춰보세요');
  }
  function torchStop() {
    torch.on = false;
    $torch.classList.remove('on');
  }
  const torchMove = (e) => {
    if (!torch.on) return;
    if (e.pointerType !== 'mouse' && !torch.held) return;
    torch.tx = e.clientX; torch.ty = e.clientY;
    torch.lastMove = performance.now();
  };
  window.addEventListener('pointerdown', (e) => { torch.held = true; torchMove(e); }, { passive: true });
  window.addEventListener('pointermove', torchMove, { passive: true });
  const release = () => { torch.held = false; torch.tx = null; };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.addEventListener('pointerleave', release, { passive: true });
  document.documentElement.addEventListener('mouseleave', release);

  function torchFrame(t) {
    const want = torchScene();
    if (want && !torch.on) torchStart();
    if (!want && torch.on) torchStop();
    if (!torch.on) return;
    torchLit(state.items.includes('flashlight'));
    if (!$torch.classList.contains('lit')) return;
    // 마우스는 1.5초 가만히 있으면, 손가락은 떼면 위쪽 가운데로 천천히 돌아감
    const mouseIdle = !torch.held && performance.now() - torch.lastMove > 1500;
    const goal = torch.tx == null || mouseIdle ? torchHome() : { x: torch.tx, y: torch.ty };
    const k = torch.tx == null || mouseIdle ? 0.03 : 0.25;
    torch.x += (goal.x - torch.x) * k;
    torch.y += (goal.y - torch.y) * k;
    const calm = settings.calmFx;
    const jx = calm ? 0 : (Math.random() - 0.5) * 2.4;
    const jy = calm ? 0 : (Math.random() - 0.5) * 2.4;
    const r = Math.min(window.innerWidth, window.innerHeight) * 0.3 * (calm ? 1 : 1 + Math.sin(t * 0.013) * 0.02 + (Math.random() - 0.5) * 0.025);
    $torch.style.setProperty('--tx', `${(torch.x + jx).toFixed(1)}px`);
    $torch.style.setProperty('--ty', `${(torch.y + jy).toFixed(1)}px`);
    $torch.style.setProperty('--tr', `${r.toFixed(1)}px`);
  }

  /* ---------- 한 프레임 ---------- */
  let raf = 0;
  let t0 = performance.now();
  let tremor = { x: 0, y: 0 };
  function frame(t) {
    raf = 0;
    if (document.hidden) return; // 탭이 안 보이면 멈춤 (visibilitychange 에서 다시)
    torchFrame(t);
    const now = performance.now();
    const live = layers.filter((L) => L.ready && (L.el.classList.contains('on') || (L.offAt && now - L.offAt < 1000)));
    if (live.length && enabled()) {
      const m = MOODS[document.body.dataset.mood] || DEFAULT;
      let tx;
      let ty;
      if (now - lastTilt < 1000) { tx = tiltTarget.x; ty = tiltTarget.y; }
      else if (lastMouse) { tx = target.x; ty = target.y; }
      else { // 숨 쉬듯 (8초 주기)
        const a = ((now - t0) / 1000) * (Math.PI * 2 / BREATH_S);
        tx = Math.sin(a) * 0.7;
        ty = Math.sin(a * 2) * 0.25 - Math.cos(a) * 0.2;
      }
      if (m.irregular && !settings.calmFx) { // 불규칙하게 쏠림
        const s = (now - t0) / 1000;
        tx += (Math.sin(s * 0.71) * Math.sin(s * 1.93 + 1.3)) * 0.5;
        ty += (Math.sin(s * 0.53 + 2.1) * Math.sin(s * 1.37)) * 0.35;
      }
      cur.x += (tx - cur.x) * 0.06;
      cur.y += (ty - cur.y) * 0.06;
      let ox = -cur.x * m.s;
      let oy = cur.y * m.s;
      if (m.tremor && !settings.calmFx) { // 미세한 떨림
        tremor.x += ((Math.random() - 0.5) * 0.004 - tremor.x) * 0.5;
        tremor.y += ((Math.random() - 0.5) * 0.004 - tremor.y) * 0.5;
        ox += tremor.x; oy += tremor.y;
      }
      live.forEach((L) => draw(L, ox, oy));
    }
    layers.forEach((L) => { if (L.offAt && now - L.offAt >= 1000) { L.offAt = 0; L.el.classList.remove('depth'); } });
    if (live.length || torch.on || torchScene()) loop();
  }
  function loop() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  document.body.classList.toggle('no-depth', !!settings.noDepth);
  return { show, hideAll, refresh, unlock, loop };
})();
