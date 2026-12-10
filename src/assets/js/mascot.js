/* Homepage doll box: the 3D mascot turns as you scroll.
   The mascot is a pre-rendered video split into transparent WebP frames
   (assets/mascot/spin = 360° turn, assets/mascot/idle = standing loop).
   Scroll position picks the frame, smoothed so it glides like the A./CHEN reference. */
(() => {
  const CONFIG = {
    spin: { dir: 'mascot/spin/', count: 128 },
    idle: { dir: 'mascot/idle/', count: 13, fps: 7.5, loop: [0, 12] }, // gentle sway: ping-pong over the first frames
    spinEnd: 0.82,        // share of the scroll track used for the full turn
    smoothing: 0.12,      // 0–1, lower = floatier
    labelsAt: [0.12, 0.26, 0.4, 0.54, 0.68], // when each packaging label locks in
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = (window.__ASSETS__ || 'assets/');
  const track = document.querySelector('.box-track');
  const stage = document.querySelector('.box-stage');
  const box = document.querySelector('.box');
  const canvas = document.querySelector('.mascot');
  if (!track || !canvas) return;
  const ctx = canvas.getContext('2d');
  const labels = [...document.querySelectorAll('.label')];
  const name = document.querySelector('.box__name');
  const glare = document.querySelector('.box__glare');
  const pct = document.querySelector('.loader__pct');

  /* ---------- Load frames: every 4th spin frame + idle first, the rest in the background ---------- */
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
  const first = [];
  for (let i = 0; i < CONFIG.spin.count; i += 4) first.push(['spin', i]);
  for (let i = CONFIG.idle.loop[0]; i <= CONFIG.idle.loop[1]; i++) first.push(['idle', i]);
  let done = 0;
  const step = ([kind, i]) => load(kind === 'spin' ? spin : idle, (kind === 'spin' ? CONFIG.spin : CONFIG.idle).dir, i)
    .then(() => { done++; if (pct) pct.textContent = `${Math.round((done / first.length) * 100)}%`; });

  // Small concurrency pool so the browser isn't flooded.
  const pool = async (jobs, n) => {
    const q = jobs.slice();
    await Promise.all(Array.from({ length: n }, async () => { while (q.length) await step(q.shift()); }));
  };
  pool(first, 8).then(() => {
    document.body.classList.add('is-loaded');
    const rest = [];
    for (let i = 0; i < CONFIG.spin.count; i++) if (!spin[i]) rest.push(['spin', i]);
    pool(rest, 4);
  });

  // Nearest frame that has finished loading.
  const nearest = (arr, i) => {
    for (let d = 0; d < arr.length; d++) {
      if (arr[i - d]) return arr[i - d];
      if (arr[i + d]) return arr[i + d];
    }
    return null;
  };

  /* ---------- Canvas sizing (sharp on Retina, capped at 2x) ---------- */
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    // offset* ignores CSS transforms (the zoom), so the bitmap stays at layout size.
    canvas.width = Math.round(canvas.offsetWidth * dpr);
    canvas.height = Math.round(canvas.offsetHeight * dpr);
  };
  addEventListener('resize', size);
  size();

  /* ---------- Scroll → progress ---------- */
  let target = 0, p = 0;
  const readScroll = () => {
    const r = track.getBoundingClientRect();
    const total = r.height - innerHeight;
    target = Math.min(1, Math.max(0, -r.top / total));
  };
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();
  p = target;

  /* ---------- Mouse tilt (box) + parallax (mascot) ---------- */
  let mx = 0, my = 0, cmx = 0, cmy = 0;
  if (!reduce) {
    stage.addEventListener('pointermove', (e) => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    });
    stage.addEventListener('pointerleave', () => { mx = 0; my = 0; });
  }

  /* ---------- Render loop ---------- */
  let idleWeight = 1, idleClock = 0, last = performance.now();
  const draw = (img, alpha) => {
    if (!img || alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  const frame = (now) => {
    const dt = Math.min(64, now - last); last = now;
    p += (target - p) * (reduce ? 1 : CONFIG.smoothing);
    if (Math.abs(target - p) < 0.0005) p = target;

    // Spin progress 0→1 across the first part of the track, eased at both ends.
    const sp = Math.min(1, p / CONFIG.spinEnd);
    const eased = sp < 0.5 ? 2 * sp * sp : 1 - Math.pow(-2 * sp + 2, 2) / 2;
    const spinIndex = Math.round(eased * (CONFIG.spin.count - 1));

    // Idle loop plays only while the visitor hasn't started scrolling.
    const wantIdle = !reduce && p < 0.01 ? 1 : 0;
    idleWeight += (wantIdle - idleWeight) * 0.15;
    if (wantIdle) idleClock += dt;
    const [a, b] = CONFIG.idle.loop;
    const span = b - a;
    const t = Math.floor((idleClock / 1000) * CONFIG.idle.fps) % (span * 2);
    const idleIndex = a + (t <= span ? t : span * 2 - t);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (idleWeight > 0.02) draw(nearest(idle, idleIndex), idleWeight);
    if (idleWeight < 0.98) draw(nearest(spin, spinIndex), 1 - idleWeight);
    ctx.globalAlpha = 1;

    // Camera: mascot rises toward the viewer as she turns (zoom like A./CHEN).
    const zoom = 1 + eased * 0.22;
    cmx += (mx - cmx) * 0.08; cmy += (my - cmy) * 0.08;
    canvas.style.setProperty('--ms', zoom.toFixed(3));
    canvas.style.setProperty('--mx', `${(-cmx * 24).toFixed(1)}px`);
    canvas.style.setProperty('--my', `${(eased * -2 - cmy * 14).toFixed(1)}px`);
    box.style.setProperty('--ry', `${(cmx * 6).toFixed(2)}deg`);
    box.style.setProperty('--rx', `${(-cmy * 4).toFixed(2)}deg`);
    glare.style.setProperty('--gx', `${(cmx * 30 + p * 40).toFixed(1)}%`);

    // Big name behind the doll grows and fades as she turns.
    name.style.setProperty('--ns', (1 + p * 0.5).toFixed(3));
    name.style.setProperty('--no', Math.max(0, 1 - p * 1.3).toFixed(3));

    // Packaging labels lock in one by one.
    labels.forEach((l, i) => l.classList.toggle('is-on', reduce || p >= CONFIG.labelsAt[i]));

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
