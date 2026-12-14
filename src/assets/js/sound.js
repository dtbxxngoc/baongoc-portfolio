/* =====================================================
   HOME — sound effects (Web Audio, no audio files)
   Small synthesised sounds that feel like opening a real doll box:
   plastic crinkle, cardboard whoosh, sparkle chimes, sticker peel/stick,
   soft plastic ticks on hover and a candy "pop" on click.
   Browsers only allow sound after a click/tap/key press, so the first
   interaction unlocks audio. The toggle remembers the visitor's choice.
   ===================================================== */
(() => {
  const KEY = 'bn-sound';
  const store = {
    get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
    set: (v) => { try { localStorage.setItem(KEY, v); } catch {} },
  };
  let on = store.get() !== 'off';
  let ctx = null, out = null, noiseBuf = null;
  const btn = document.querySelector('.sound-btn');
  const label = btn && btn.querySelector('.sound-btn__label');

  function paint() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    const ready = ctx && ctx.state === 'running';
    label.textContent = !on ? 'Sound off' : ready ? 'Sound on' : 'Click for sound';
  }

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.55;
      out.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().then(paint);
    paint();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, unlock, { passive: true }));

  /* ---------- building blocks ---------- */
  function env(g, t0, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  function tone({ f = 800, f2 = f, t = 0, dur = 0.1, type = 'sine', gain = 0.1, a = 0.005 }) {
    const t0 = ctx.currentTime + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    env(g, t0, a, gain, dur);
    o.connect(g); g.connect(out);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise({ t = 0, dur = 0.1, type = 'bandpass', f = 2000, f2 = f, q = 1, gain = 0.1, a = 0.004 }) {
    const t0 = ctx.currentTime + t;
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t0);
    fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    env(g, t0, a, gain, dur);
    s.connect(fl); fl.connect(g); g.connect(out);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }

  /* ---------- the sounds ---------- */
  const SOUNDS = {
    // soft plastic tick
    hover() { tone({ f: 2300, f2: 2900, dur: 0.045, gain: 0.035 }); },
    // candy pop
    click() {
      tone({ f: 620, f2: 190, dur: 0.13, type: 'triangle', gain: 0.2 });
      noise({ f: 3200, q: 1.4, dur: 0.035, gain: 0.07 });
    },
    // cellophane window crinkling
    crinkle() {
      for (let i = 0; i < 16; i++) {
        noise({ t: Math.random() * 0.6, f: 3500 + Math.random() * 4000, q: 3, dur: 0.015 + Math.random() * 0.03, gain: 0.05 + Math.random() * 0.08 });
      }
    },
    // moving through the cardboard box
    whoosh() {
      noise({ type: 'lowpass', f: 260, f2: 2200, q: 0.8, dur: 0.38, gain: 0.12, a: 0.12 });
      noise({ type: 'lowpass', f: 2200, f2: 300, q: 0.8, t: 0.3, dur: 0.45, gain: 0.08, a: 0.02 });
    },
    // sparkle when a line of text appears
    chime() {
      [1318.5, 1975.5, 2637].forEach((f, i) => tone({ f, t: i * 0.07, dur: 0.7, type: 'triangle', gain: 0.06, a: 0.004 }));
      tone({ f: 5274, t: 0.2, dur: 0.25, gain: 0.02 });
    },
    // carousel card sliding
    slide() {
      noise({ type: 'bandpass', f: 900, f2: 2600, q: 0.9, dur: 0.28, gain: 0.08, a: 0.06 });
      tone({ f: 1600, f2: 2100, t: 0.2, dur: 0.05, gain: 0.03 });
    },
    // peeling a sticker / lifting a print
    peel() { noise({ type: 'highpass', f: 700, f2: 6000, q: 0.7, dur: 0.24, gain: 0.09, a: 0.02 }); },
    // pressing it back down
    stick() {
      tone({ f: 150, f2: 70, dur: 0.09, gain: 0.22 });
      noise({ type: 'lowpass', f: 1200, dur: 0.03, gain: 0.06 });
    },
  };

  let lastHover = 0;
  function play(name) {
    if (!on || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
    if (name === 'hover') {
      const now = performance.now();
      if (now - lastHover < 70) return;
      lastHover = now;
    }
    try { SOUNDS[name](); } catch {}
  }
  window.BNSound = { play };

  /* ---------- interface wiring ---------- */
  if (btn) {
    btn.addEventListener('click', () => {
      unlock();
      on = !on;
      store.set(on ? 'on' : 'off');
      paint();
      if (on) setTimeout(() => play('chime'), 30);
    });
    paint();
  }
  const HOVERABLE = 'a, button, .polaroid, .sticker, .deck__dots button';
  let hovered = null;
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest(HOVERABLE);
    if (el && el !== hovered) play('hover');
    hovered = el;
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('.sound-btn')) return;
    if (e.target.closest('a, button')) play('click');
  });
})();
