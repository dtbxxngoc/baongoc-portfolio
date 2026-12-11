/* Homepage motion. Four independent scenes, one shared render loop.
   1 UNBOX   – CSS 3D doll-box room; scroll dollies the camera inside while the 3D mascot turns
   2 HELLO   – rows slide in from alternate sides, splatter strips unroll, extrusion follows the mouse
   3 PROFILE – "Based in Hanoi" → camera pushes in on the doll → skills float in at different depths
   4 WORKS   – 3D card carousel (arrows, keys, drag, dots, click side card)
   Tweak timings in CONFIG; nothing else needs to change. */
(() => {
  const CONFIG = {
    spin: { dir: 'mascot/spin/', count: 128 },
    idle: { dir: 'mascot/idle/', count: 13, fps: 7.5 },
    unbox: { dollyEnd: 0.72, spinEnd: 0.92, insideAt: 0.55, maxYaw: 12 },
    smoothing: 0.12,
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = window.__ASSETS__ || 'assets/';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const progressOf = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  /* ---------- Shared mouse (−0.5…0.5), smoothed ---------- */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!reduce) {
    addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  }

  /* =====================================================
     1. UNBOX
     ===================================================== */
  const unbox = $('.unbox');
  const stage = $('.unbox__stage');
  const canvas = $('.mascot');
  const ctx = canvas.getContext('2d');
  const pct = $('.loader__pct');
  const geo = {};

  // Box geometry from the prototype: frame 750×1000, window inset 62 / 85 / 55.
  function layout() {
    const vw = innerWidth, vh = innerHeight;
    let bh = vh * 0.78;
    if (bh * 0.75 > vw * 0.46) bh = (vw * 0.46) / 0.75;
    const bw = bh * 0.75;
    const fs = bw * 0.083, ft = bh * 0.085, fb = bh * 0.055;
    const ww = bw - fs * 2, wh = bh - ft - fb;
    const top = Math.max(96, vh * 0.15);
    Object.assign(geo, {
      vw, vh, ww, wh, fs, ft, fb,
      d: wh * 0.9,
      p: vh * 1.15,
      cx: vw / 2,
      cy: top + ft + wh / 2,
    });
    // Camera stops once the front opening has grown past the screen edges.
    const cover = Math.max(vw / ww, vh / wh) * 1.15;
    geo.Tend = geo.p * (1 - 1 / cover);
    const s = stage.style;
    for (const k of ['ww', 'wh', 'd', 'p', 'cx', 'cy', 'fs', 'ft', 'fb']) s.setProperty(`--${k}`, `${geo[k]}px`);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.offsetWidth * dpr);
    canvas.height = Math.round(canvas.offsetHeight * dpr);
  }
  addEventListener('resize', layout);
  layout();

  // Frames: every 4th spin frame + idle first, the rest in the background.
  const pad = (n) => String(n).padStart(3, '0');
  const spin = new Array(CONFIG.spin.count);
  const idle = new Array(CONFIG.idle.count);
  const load = (arr, dir, i) => new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { arr[i] = img; res(); };
    img.onerror = res;
    img.src = `${base}${dir}${pad(i)}.webp`;
  });
  const job = ([kind, i]) => kind === 'spin' ? load(spin, CONFIG.spin.dir, i) : load(idle, CONFIG.idle.dir, i);
  const first = [];
  for (let i = 0; i < CONFIG.spin.count; i += 4) first.push(['spin', i]);
  for (let i = 0; i < CONFIG.idle.count; i++) first.push(['idle', i]);
  let done = 0;
  const pool = async (jobs, n, onEach) => {
    const q = jobs.slice();
    await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await job(q.shift()); onEach?.(); } }));
  };
  pool(first, 8, () => { done++; if (pct) pct.textContent = `${Math.round((done / first.length) * 100)}%`; }).then(() => {
    document.body.classList.add('is-loaded');
    const rest = [];
    for (let i = 0; i < CONFIG.spin.count; i++) if (!spin[i]) rest.push(['spin', i]);
    pool(rest, 4);
  });
  const nearest = (arr, i) => {
    for (let d = 0; d < arr.length; d++) { if (arr[i - d]) return arr[i - d]; if (arr[i + d]) return arr[i + d]; }
    return null;
  };

  let up = progressOf(unbox), idleW = 1, idleClock = 0;
  function renderUnbox(dt) {
    up += (progressOf(unbox) - up) * (reduce ? 1 : CONFIG.smoothing);
    const U = CONFIG.unbox;
    const dolly = ease(range(up, 0.04, U.dollyEnd));
    const spinP = ease(range(up, 0, U.spinEnd));
    const T = dolly * geo.Tend;

    // The room sways with the doll's turn, plus a little mouse look.
    const yaw = Math.sin(spinP * Math.PI * 2) * U.maxYaw + mouse.sx * 10;
    const pitch = -mouse.sy * 6 + dolly * 2;
    // Doll moves back as the camera moves in, so she grows gently and never passes the back wall.
    const mz = -geo.d * (0.55 + 0.4 * dolly);

    // Keep her on-screen size steady: the video itself pushes in to her face at the end.
    const P = geo.p, z0 = -geo.d * 0.55;
    const grow = (P / (P - (T + mz))) / (P / (P - z0));
    const mscale = (1 + 0.12 * dolly) / grow;
    const s = stage.style;
    s.setProperty('--mscale', mscale.toFixed(3));
    s.setProperty('--T', `${T.toFixed(1)}px`);
    s.setProperty('--yaw', `${yaw.toFixed(2)}deg`);
    s.setProperty('--pitch', `${pitch.toFixed(2)}deg`);
    s.setProperty('--mz', `${mz.toFixed(1)}px`);
    s.setProperty('--tunnel-s', (1 + dolly * 1.4).toFixed(3));
    s.setProperty('--tunnel-r', `${(dolly * 10 + mouse.sx * 2).toFixed(2)}deg`);
    s.setProperty('--gloss', `${(mouse.sx * 30 + up * 120).toFixed(1)}%`);
    stage.classList.toggle('is-inside', dolly > U.insideAt);

    // Idle sway before scrolling, cross-fading into the scroll-driven spin.
    const wantIdle = !reduce && up < 0.01 ? 1 : 0;
    idleW += (wantIdle - idleW) * 0.15;
    if (wantIdle) idleClock += dt;
    const span = CONFIG.idle.count - 1;
    const t = Math.floor((idleClock / 1000) * CONFIG.idle.fps) % (span * 2);
    const idleIndex = t <= span ? t : span * 2 - t;
    const spinIndex = Math.round(spinP * (CONFIG.spin.count - 1));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const draw = (img, a) => { if (!img || a <= 0.01) return; ctx.globalAlpha = a; ctx.drawImage(img, 0, 0, canvas.width, canvas.height); };
    if (idleW > 0.02) draw(nearest(idle, idleIndex), idleW);
    if (idleW < 0.98) draw(nearest(spin, spinIndex), 1 - idleW);
    ctx.globalAlpha = 1;
  }

  /* =====================================================
     2. HELLO
     ===================================================== */
  const hello = $('.hello');
  const rows = $$('.hello__row');
  function renderHello() {
    const r = hello.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    hello.style.setProperty('--ex', (0.7 - mouse.sx * 1.8).toFixed(2));
    hello.style.setProperty('--ey', (0.7 - mouse.sy * 1.8).toFixed(2));
    rows.forEach((row, i) => {
      const rr = row.getBoundingClientRect();
      // 0 when the row is entering at the bottom, 1 when it reaches 55% of the screen
      const k = reduce ? 1 : ease(clamp((innerHeight - rr.top) / (innerHeight * 0.55)));
      const dir = Number(row.dataset.dir);
      row.style.setProperty('--shift', ((1 - k) * 38 * dir).toFixed(2));
      row.querySelectorAll('.strip').forEach((s) => s.style.setProperty('--reveal', clamp(k * 1.25 - 0.25).toFixed(3)));
    });
  }

  /* =====================================================
     3. PROFILE (based in Hanoi → close-up + skills)
     ===================================================== */
  const profile = $('.profile');
  const pStage = $('.profile__stage');
  const skills = $$('.skill');
  function renderProfile() {
    const r = profile.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = reduce ? 0.9 : progressOf(profile);
    const s = pStage.style;
    s.setProperty('--mx', mouse.sx.toFixed(3));
    s.setProperty('--my', mouse.sy.toFixed(3));
    // Doll rises in while the section arrives (before it pins).
    const enter = clamp(1 - r.top / innerHeight);
    const rise = ease(enter);
    const zoom = ease(range(p, 0.3, 0.62));
    s.setProperty('--doll-y', (25 + (1 - rise) * 40 - zoom * 3).toFixed(2));
    s.setProperty('--doll-s', (1 + zoom * 0.24).toFixed(3));
    s.setProperty('--bg-s', (1 + zoom * 0.08).toFixed(3));
    // "Based in Hanoi" slides in, then lifts away as the camera pushes in.
    s.setProperty('--based-x', ((1 - rise) * 30).toFixed(2));
    s.setProperty('--based-y', (-zoom * 18).toFixed(2));
    s.setProperty('--based-o', (1 - range(p, 0.32, 0.55)).toFixed(3));
    // Skills fly in from depth one by one.
    skills.forEach((el, i) => {
      const a = 0.5 + i * 0.035;
      el.style.setProperty('--k', ease(range(p, a, a + 0.14)).toFixed(3));
    });
  }

  /* =====================================================
     4. WORKS carousel
     ===================================================== */
  const works = $('.works');
  const deck = $('.deck');
  const slides = $$('.slide', deck);
  const dots = $$('.deck__dots button');
  let active = 0;
  const n = slides.length;
  function go(i) {
    active = (i + n) % n;
    slides.forEach((sl, k) => {
      let o = k - active;
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      sl.style.setProperty('--o', o);
      sl.style.setProperty('--a', Math.abs(o));
      sl.classList.toggle('is-active', o === 0);
      sl.setAttribute('aria-hidden', o !== 0);
      sl.style.setProperty('--tx', '0deg'); sl.style.setProperty('--ty', '0deg');
    });
    dots.forEach((d, k) => d.setAttribute('aria-selected', k === active));
  }
  $('.deck__nav--prev').addEventListener('click', () => go(active - 1));
  $('.deck__nav--next').addEventListener('click', () => go(active + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.go))));
  slides.forEach((sl, k) => sl.addEventListener('click', (e) => {
    if (!sl.classList.contains('is-active')) { e.preventDefault(); go(k); }
  }));
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  });
  // Keyboard arrows also work while the section is on screen.
  addEventListener('keydown', (e) => {
    if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const r = works.getBoundingClientRect();
    if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5 || deck.contains(document.activeElement)) return;
    if (e.key === 'ArrowRight') go(active + 1);
    if (e.key === 'ArrowLeft') go(active - 1);
  });
  // Drag / swipe
  let dragX = null;
  deck.addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button')) dragX = e.clientX; });
  addEventListener('pointerup', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX; dragX = null;
    if (Math.abs(dx) > 60) go(active + (dx < 0 ? 1 : -1));
  });
  // Active card tilts toward the mouse (2.5D)
  deck.addEventListener('pointermove', (e) => {
    if (reduce) return;
    const sl = slides[active];
    const r = sl.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    if (Math.abs(x) > 0.6 || Math.abs(y) > 0.6) return;
    sl.style.setProperty('--ty', `${(x * 8).toFixed(2)}deg`);
    sl.style.setProperty('--tx', `${(-y * 6).toFixed(2)}deg`);
  });
  deck.addEventListener('pointerleave', () => { slides[active].style.setProperty('--tx', '0deg'); slides[active].style.setProperty('--ty', '0deg'); });
  go(0);

  function renderWorks() {
    const r = works.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    works.style.setProperty('--mx', mouse.sx.toFixed(3));
    works.style.setProperty('--my', mouse.sy.toFixed(3));
  }

  /* ---------- Loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    renderUnbox(dt);
    renderHello();
    renderProfile();
    renderWorks();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
