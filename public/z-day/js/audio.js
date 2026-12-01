// Z-DAY · 사운드: 무드별 배경음 · 효과음 (음원 파일 없이 Web Audio 로 직접 만듦)
// (일반 script 태그로 index.html 의 순서대로 로드. 최상위 const · function 은 모든 파일이 함께 씀)
//  [생존 시작] · [이어하기] 를 누를 때 Sound.unlock() (모바일 자동재생 제한)
//  Sound.scene(mood, extras)  배경음 (1초 교차 페이드). extras: ['rain', 'snow', 'heli']
//  Sound.sfx(name)            효과음: click ok fail gain lose warn page knock scratch whoosh stamp doorBreak
//  Sound.heart(owner, bpm)    심장박동 (여러 곳에서 켜면 가장 빠른 것). bpm 0 이면 그 owner 끔
//  Sound.static(level)        라디오 잡음 (0~1, 0 이면 끔)
//  볼륨 · 켜고 끄기는 settings.sound · settings.volume (⚙️ 설정과 HUD 🔊 버튼)
'use strict';

const SOUND = {
  fade: 1.0,      // 배경음 교차 페이드 (초)
  music: 0.55,    // 배경음 버스 (효과음 대비)
  sfx: 0.9,
};

const Sound = (() => {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuf = null;
  let bg = null;           // 지금 배경음 { key, out, stop }
  let want = { mood: null, extras: [] };
  const hearts = {};       // owner → bpm
  let heartTimer = null;
  let staticNode = null;
  let lastClick = 0;
  let meter = null;        // 출력 크기 측정 (점검용)

  const on = () => !!ctx && settings.sound !== false;
  const vol = () => (settings.sound === false ? 0 : Math.max(0, Math.min(1, settings.volume == null ? 0.4 : settings.volume)));

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      master = ctx.createGain();
      master.gain.value = vol();
      master.connect(ctx.destination);
      meter = ctx.createAnalyser();
      meter.fftSize = 2048;
      master.connect(meter);
      musicBus = gainNode(SOUND.music, master);
      sfxBus = gainNode(SOUND.sfx, master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    applyVolume();
    apply();
  }

  // 볼륨 · 켜고 끄기 · 탭이 안 보일 때 (꺼지면 완전히 멈춤)
  function applyVolume() {
    if (!ctx) return;
    const v = vol();
    master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    const run = v > 0 && !document.hidden;
    if (run && ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!run && ctx.state === 'running') ctx.suspend().catch(() => {});
  }
  document.addEventListener('visibilitychange', applyVolume);

  /* ---------- 기본 부품 ---------- */
  function gainNode(v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function osc(type, freq, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(to); o.start(); return o; }
  function noise(to) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(to); s.start(); return s; }
  function filter(type, freq, q, to) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q != null) f.Q.value = q; f.connect(to); return f; }
  // 느린 흔들림 (param 을 center ± depth 로)
  function lfo(rate, depth, param) { const g = ctx.createGain(); g.gain.value = depth; g.connect(param); return osc('sine', rate, g); }

  // 짧은 소리 하나: 엔벨로프 (attack, decay) 뒤에 저절로 정리
  function blip({ type = 'sine', f0, f1, dur = 0.15, vol: v = 0.2, attack = 0.005, at = 0, filt }) {
    const t = ctx.currentTime + at;
    const g = gainNode(0, sfxBus);
    let target = g;
    if (filt) target = filter(filt.type, filt.freq, filt.q, g);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(target);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
    o.onended = () => g.disconnect();
  }
  function hiss({ dur = 0.2, vol: v = 0.15, type = 'bandpass', freq = 2000, freq1, q = 1, at = 0, attack = 0.01 }) {
    const t = ctx.currentTime + at;
    const g = gainNode(0, sfxBus);
    const f = filter(type, freq, q, g);
    if (freq1) f.frequency.exponentialRampToValueAtTime(freq1, t + dur);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.connect(f);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
    s.onended = () => g.disconnect();
  }

  /* ---------- 배경음 (무드) ---------- */
  // 각각 { out: GainNode(볼륨 0 에서 시작), stop() }
  const LAYERS = {
    // 낮은 실내 소음: 갈색 소음 + 형광등 웅웅
    daily() {
      const out = gainNode(0, musicBus);
      noise(filter('lowpass', 380, 0.5, gainNode(0.07, out)));
      osc('sine', 60, gainNode(0.012, out));
      return { out, timers: [] };
    },
    // 낮게 웅웅거리는 드론
    unease() {
      const out = gainNode(0, musicBus);
      const lp = filter('lowpass', 320, 0.7, out);
      const g = gainNode(0.06, lp);
      osc('sine', 55, g); osc('sine', 55.6, g); osc('triangle', 82.4, gainNode(0.4, g));
      lfo(0.07, 0.025, g.gain);
      return { out, timers: [] };
    },
    // 아주 낮은 드론 + 가끔 삐걱
    dread() {
      const out = gainNode(0, musicBus);
      const g = gainNode(0.07, filter('lowpass', 200, 0.8, out));
      osc('sine', 41, g); osc('sine', 41.4, g);
      noise(filter('lowpass', 110, 0.5, gainNode(0.05, out)));
      lfo(0.11, 0.03, g.gain);
      const creak = () => hiss({ dur: 0.6 + Math.random() * 0.5, vol: 0.05, type: 'bandpass', freq: 500 + Math.random() * 300, freq1: 900, q: 9, attack: 0.15 });
      const timers = [setInterval(() => { if (Math.random() < 0.5) creak(); }, 7000)];
      return { out, timers };
    },
    // 빠른 저음 맥박
    chase() {
      const out = gainNode(0, musicBus);
      osc('sine', 49, gainNode(0.04, filter('lowpass', 180, 0.7, out)));
      const thump = () => {
        const t = ctx.currentTime;
        const g = gainNode(0, out);
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(75, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
        o.connect(g);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.start(t); o.stop(t + 0.25);
        o.onended = () => g.disconnect();
      };
      const timers = [setInterval(thump, 430)];
      return { out, timers };
    },
    // 따뜻한 낮은 화음 (A 장조)
    warm() {
      const out = gainNode(0, musicBus);
      const g = gainNode(0.035, filter('lowpass', 900, 0.5, out));
      [110, 164.8, 220, 277.2].forEach((f, i) => osc(i % 2 ? 'sine' : 'triangle', f, g));
      lfo(0.09, 0.012, g.gain);
      return { out, timers: [] };
    },
    // 바람
    lonely() {
      const out = gainNode(0, musicBus);
      const bp = filter('bandpass', 450, 1.2, gainNode(0.22, out));
      noise(bp);
      lfo(0.06, 220, bp.frequency);
      return { out, timers: [] };
    },
    // 빗소리 (②)
    rain() {
      const out = gainNode(0, musicBus);
      noise(filter('highpass', 900, 0.5, filter('lowpass', 7000, 0.5, gainNode(0.06, out))));
      const drop = () => hiss({ dur: 0.05, vol: 0.02, type: 'bandpass', freq: 2500 + Math.random() * 3000, q: 4 });
      return { out, timers: [setInterval(drop, 110)] };
    },
    // 눈 오는 밤의 바람 (⑦): 조금 높고 가는 바람
    snow() {
      const out = gainNode(0, musicBus);
      const bp = filter('bandpass', 900, 4, gainNode(0.1, out));
      noise(bp);
      lfo(0.13, 350, bp.frequency);
      return { out, timers: [] };
    },
    // 헬기 프로펠러 (⑨)
    heli() {
      const out = gainNode(0, musicBus);
      const g = gainNode(0.06, out);
      noise(filter('lowpass', 260, 0.7, g));
      osc('sawtooth', 70, filter('lowpass', 140, 0.5, gainNode(0.02, out)));
      lfo(11, 0.05, g.gain); // 투투투
      return { out, timers: [] };
    },
  };

  function apply() {
    if (!ctx) return;
    const key = [want.mood || '', ...want.extras].join('+');
    if (bg && bg.key === key) return;
    const t = ctx.currentTime;
    if (bg) {
      const old = bg;
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setValueAtTime(old.out.gain.value, t);
      old.out.gain.linearRampToValueAtTime(0, t + SOUND.fade);
      setTimeout(() => { old.timers.forEach(clearInterval); old.out.disconnect(); }, SOUND.fade * 1000 + 100);
    }
    bg = null;
    const names = [want.mood, ...want.extras].filter((n) => n && LAYERS[n]);
    if (!names.length) return;
    const parts = names.map((n) => LAYERS[n]());
    const out = gainNode(0, musicBus);
    parts.forEach((p) => { p.out.disconnect(); p.out.connect(out); p.out.gain.value = 1; });
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(1, t + SOUND.fade);
    bg = { key, out, timers: parts.flatMap((p) => p.timers) };
  }

  /* ---------- 효과음 ---------- */
  const SFX = {
    click() {
      const now = performance.now();
      if (now - lastClick < 45) return;
      lastClick = now;
      blip({ type: 'triangle', f0: 1400, f1: 900, dur: 0.04, vol: 0.05 });
    },
    ok() { blip({ type: 'triangle', f0: 660, dur: 0.12, vol: 0.12 }); blip({ type: 'triangle', f0: 990, dur: 0.22, vol: 0.12, at: 0.09 }); },
    fail() { blip({ type: 'sine', f0: 140, f1: 70, dur: 0.35, vol: 0.22 }); hiss({ dur: 0.25, vol: 0.08, type: 'lowpass', freq: 500 }); },
    gain() { blip({ type: 'sine', f0: 520, f1: 880, dur: 0.18, vol: 0.12 }); },
    lose() { blip({ type: 'sine', f0: 420, f1: 180, dur: 0.3, vol: 0.12 }); },
    warn() { blip({ type: 'square', f0: 740, dur: 0.09, vol: 0.035, filt: { type: 'lowpass', freq: 1800 } }); blip({ type: 'square', f0: 740, dur: 0.09, vol: 0.035, at: 0.16, filt: { type: 'lowpass', freq: 1800 } }); },
    page() { hiss({ dur: 0.22, vol: 0.07, type: 'bandpass', freq: 1800, freq1: 4200, q: 0.8, attack: 0.06 }); },
    knock() { [0, 0.2, 0.4].forEach((at) => { blip({ type: 'sine', f0: 150, f1: 90, dur: 0.12, vol: 0.2, at }); hiss({ dur: 0.06, vol: 0.06, type: 'bandpass', freq: 450, q: 2, at }); }); },
    scratch() { for (let i = 0; i < 7; i += 1) hiss({ dur: 0.12, vol: 0.07, type: 'bandpass', freq: 2600 + Math.random() * 1500, q: 3, at: i * 0.11 + Math.random() * 0.04, attack: 0.03 }); },
    whoosh() { hiss({ dur: 0.32, vol: 0.2, type: 'bandpass', freq: 400, freq1: 2400, q: 1.2, attack: 0.08 }); },
    // 문이 부서짐: 묵직한 충격 + 나무 쪼개지는 소리
    doorBreak() {
      blip({ type: 'sine', f0: 90, f1: 38, dur: 0.5, vol: 0.4 });
      hiss({ dur: 0.35, vol: 0.22, type: 'lowpass', freq: 700, attack: 0.003 });
      for (let i = 0; i < 5; i += 1) hiss({ dur: 0.07, vol: 0.12, type: 'bandpass', freq: 1500 + Math.random() * 2000, q: 4, at: 0.04 + i * 0.05 + Math.random() * 0.03, attack: 0.002 });
    },
    stamp() { blip({ type: 'sine', f0: 110, f1: 55, dur: 0.28, vol: 0.28 }); hiss({ dur: 0.12, vol: 0.12, type: 'lowpass', freq: 900 }); },
    // 미니게임: 발소리 · 줄 당김 · 가구가 문에 붙음 · 키 입력 · 전송 · 틀림
    step() { blip({ type: 'sine', f0: 95, f1: 60, dur: 0.09, vol: 0.16 }); hiss({ dur: 0.05, vol: 0.05, type: 'lowpass', freq: 600 }); },
    pull() { hiss({ dur: 0.18, vol: 0.1, type: 'bandpass', freq: 900, freq1: 300, q: 1.5, attack: 0.02 }); blip({ type: 'triangle', f0: 300, f1: 420, dur: 0.12, vol: 0.06 }); },
    thud() { blip({ type: 'sine', f0: 120, f1: 50, dur: 0.22, vol: 0.28 }); hiss({ dur: 0.08, vol: 0.08, type: 'lowpass', freq: 800 }); },
    breath() { hiss({ dur: 0.42, vol: 0.05, type: 'bandpass', freq: 650, freq1: 1050, q: 0.9, attack: 0.16 }); }, // 거친 숨 (미니게임 달리기 · 줄 당기기)
    creak() { blip({ type: 'sawtooth', f0: 190, f1: 150, dur: 0.16, vol: 0.02, filt: { type: 'bandpass', freq: 900 } }); hiss({ dur: 0.14, vol: 0.035, type: 'bandpass', freq: 1500, q: 4, attack: 0.02 }); }, // 줄 삐걱
    wind() { hiss({ dur: 1.3, vol: 0.045, type: 'lowpass', freq: 450, freq1: 900, attack: 0.45 }); }, // 옥상 바람
    tap() { blip({ type: 'triangle', f0: 1200, f1: 1000, dur: 0.03, vol: 0.05 }); },
    beep() { blip({ type: 'square', f0: 1320, dur: 0.06, vol: 0.03, filt: { type: 'lowpass', freq: 2600 } }); },
    send() { blip({ type: 'triangle', f0: 880, f1: 1320, dur: 0.16, vol: 0.08 }); },
    buzz() { blip({ type: 'square', f0: 150, dur: 0.18, vol: 0.05, filt: { type: 'lowpass', freq: 900 } }); },
    heart() {
      blip({ type: 'sine', f0: 62, f1: 45, dur: 0.14, vol: 0.2 });
      blip({ type: 'sine', f0: 55, f1: 40, dur: 0.14, vol: 0.14, at: 0.16 });
    },
  };
  function sfx(name) {
    if (!on() || !SFX[name] || document.hidden) return;
    try { SFX[name](); } catch (e) { /* 소리 실패는 무시 */ }
  }

  // 심장박동: 켜진 것 중 가장 빠른 bpm
  function heart(owner, bpm) {
    if (bpm > 0) hearts[owner] = bpm; else delete hearts[owner];
    const fastest = Math.max(0, ...Object.values(hearts));
    clearTimeout(heartTimer);
    heartTimer = null;
    if (!fastest) return;
    const beat = () => {
      const now = Math.max(0, ...Object.values(hearts));
      if (!now) return;
      sfx('heart');
      heartTimer = setTimeout(beat, 60000 / now);
    };
    heartTimer = setTimeout(beat, 60000 / fastest / 2);
  }

  // 라디오 잡음: 목표에 가까울수록 작게
  function staticLevel(level) {
    if (!ctx) return;
    if (!staticNode) {
      if (!(level > 0)) return;
      const g = gainNode(0, sfxBus);
      noise(filter('bandpass', 1600, 0.6, g));
      staticNode = g;
    }
    staticNode.gain.setTargetAtTime(level > 0 ? 0.02 + level * 0.09 : 0, ctx.currentTime, 0.05);
    if (!(level > 0)) { const n = staticNode; staticNode = null; setTimeout(() => n.disconnect(), 300); }
  }

  return {
    unlock,
    applyVolume,
    get ready() { return !!ctx; },
    get playing() { return !!ctx && ctx.state === 'running' && vol() > 0; },
    get state() { return ctx ? ctx.state : 'none'; },
    // 지금 나가는 소리의 크기 (RMS, 0 이면 무음)
    level() {
      if (!meter || ctx.state !== 'running') return 0;
      const a = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(a);
      return Math.sqrt(a.reduce((m, x) => m + x * x, 0) / a.length);
    },
    scene(mood, extras = []) { want = { mood: mood || null, extras }; apply(); },
    sfx,
    heart,
    static: staticLevel,
  };
})();

// 배경음 겹침: ② 는 이미 rain. ⑦ 첫눈 밤에는 바람, ⑨ 헬기 장면에는 프로펠러
COUGH_SCENE.moodFx = { ...(COUGH_SCENE.moodFx || {}), snow: true };
HELI.moodFx = { ...(HELI.moodFx || {}), heli: true };
