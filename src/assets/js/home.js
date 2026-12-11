/* Homepage — Doll Box journey (Revision 01) + Selected works carousel.
   The whole intro is one pinned viewport driven by ONE scroll timeline (no autoplay, no scroll hijack):
     0.00–0.20  Stage 0 → camera travels into the box (frame grows past the screen, plastic + plate fade)
     0.20–0.45  Area 1: HELLO, I'M BAO NGOC appears on the back wall, behind the mascot
     0.45–0.75  Area 2: camera turns right; BASED IN HANOI / AVAILABLE FOR WORK on the right wall; mascot spins
     0.75–1.00  Area 3: camera swings to the left wall, moves down and closer; skills appear; mascot close-up
   The box is a real CSS 3D room seen through a virtual camera. The mascot is the supplied 3D video,
   pre-keyed into transparent frames and drawn in screen space so the camera never double-zooms it. */
(() => {
  const STAGES = { enter: [0.03, 0.2], area1: [0.2, 0.45], area2: [0.45, 0.75], area3: [0.75, 1] };
  const FRAMES = { dir: 'mascot/spin/', count: 129 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = window.__ASSETS__ || 'assets/';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const range = (p, [a, b]) => clamp((p - a) / (b - a));
  const progressOf = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!reduce) addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  /* =====================================================
     JOURNEY
     ===================================================== */
  const journey = $('.journey');
  const stage = $('.journey__stage');
  const worlds = $$('.j-world');
  const canvas = $('.j-mascot');
  const ctx = canvas.getContext('2d');
  const based = $('.based-wall');
  const echo = $('.based-echo');
  const wallSkills = $$('.skills-wall .sk');
  const frontSkills = $$('.skills-front .sk');
  const G = {}; // geometry for the current viewport

  function layout() {
    const vw = innerWidth, vh = innerHeight;
    const P = vh * 1.1;
    const zc1 = P * 0.9;                       // camera distance in area 1
    const W1 = vw * 0.86 * zc1 / P;            // room width once inside (front opening ≈ screen width)
    const H = vh * 0.76 * zc1 / P;             // room height
    const D = zc1 * 0.75;                      // room depth (back wall ≈ half the screen in area 1)
    const F = H * 0.1;                         // frame width (8.34% of the outer box, from the packaging artwork)
    const W0 = H * 0.749;                      // window shape of the closed box (artwork ratio 416.95 : 556.41)
    let z0 = (H + 2 * F) * P / (vh * 0.73);    // closed box = 73% of the screen height (prototype 01)
    z0 = Math.max(z0, (W0 + 2 * F) * P / (vw * 0.86));
    // Camera distance to a side wall so that the wall fills the whole screen.
    const fill = Math.min(D * P / vw, H * P / vh) * 0.9;
    // Frame grows during the entry so that, once inside, the box rim sits on the screen edges (prototype 02).
    const F1 = Math.max(F, (vw * 1.04 * zc1 / P - W1) / 2, (vh * 1.04 * zc1 / P - H) / 2);
    Object.assign(G, { vw, vh, P, zc1, W1, W0, H, D, F, F1, z0, fill });
    const s = stage.style;
    s.setProperty('--P', `${P}px`);
    s.setProperty('--H', `${H}px`);
    s.setProperty('--D', `${D}px`);
    s.setProperty('--DB', `${D * 0.55}px`);

    // Camera poses: x, y, z, yaw (deg), pitch (deg)
    const y0 = -vh * 0.02 * z0 / P;
    G.poses = {
      s0: [0, y0, z0, 0, 0],
      s1a: [0, 0, zc1, 0, 0],
      s1b: [0, 0, zc1 * 0.8, 0, 0],
      s2: [W1 / 2 - fill, 0, -D * 0.5, 90, 0],
      s3: [-(W1 / 2 - fill * 0.92), H * 0.06, -D * 0.5, -90, 0],
    };
    placeWallText();

    // Mascot framing (screen px) — prototype proportions; scaled down on narrow screens.
    const k = Math.min(1, vw / (vh * 0.8));
    const plateTop = -H / 2 - F + 0.74 * (H + 2 * F);           // world y of the plate's top edge
    const feet0 = vh / 2 + (plateTop - y0) * P / z0;
    const win0 = H * P / z0;
    const m = (charH, feet) => { const hc = charH / 0.925; return { hc, top: feet - 0.968 * hc }; };
    const a = m(win0 * 0.72, feet0);
    const b = m(vh * 0.52 * k, vh * 0.79);
    const c = m(vh * 0.71 * k, vh * (0.79 + 0.24 * k));
    const d = { hc: c.hc, top: vh * 0.24 - 0.08 * c.hc };
    const e = { hc: c.hc * 1.28, top: vh * 0.19 - 0.08 * c.hc * 1.28 };
    G.mascot = { a, b, c, d, e };

    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(Math.min(900, e.hc * 0.964 * dpr));
    canvas.height = Math.round(canvas.width * 934 / 900);
  }

  // Map a point given in screen fractions (as drawn in the prototype) onto a wall, for the pose that faces it.
  function wallPoint(pose, wall, fx, fy) {
    const { vw, vh, P, W1, H, D } = G;
    const [cx, cy, cz] = pose;
    const sx = (fx - 0.5) * vw, sy = (fy - 0.5) * vh;
    const dx = wall === 'right' ? W1 / 2 - cx : W1 / 2 + cx;
    const k = dx / P;
    const u = wall === 'right' ? cz + sx * k + D : -cz + sx * k;
    const v = cy + sy * k + H / 2;
    return { u, v, k };
  }
  function placeWallText() {
    const p2 = G.poses.s2, p3 = G.poses.s3;
    // Prototype 04: block right-aligned at 95% width, top at 11% height; cap height ≈ 5% of the screen.
    const b = wallPoint(p2, 'right', 0.95, 0.115);
    based.style.left = `${b.u - G.D + 1}px`; based.style.top = `${b.v}px`;
    based.style.setProperty('--based-size', `${Math.min(G.vh * 0.07, G.vw * 0.052) * b.k}px`);
    const e = wallPoint(p2, 'right', 0.09, 0.885);
    echo.style.left = `${e.u - G.D + 1}px`; echo.style.top = `${e.v}px`;
    echo.style.setProperty('--echo-size', `${Math.min(G.vh * 0.05, G.vw * 0.032) * e.k}px`);
    // Prototype 05: skills around the face, positions in % of the screen.
    wallSkills.forEach((el) => {
      const w = wallPoint(p3, 'left', el.dataset.x / 100, el.dataset.y / 100);
      el.style.left = `${w.u}px`; el.style.top = `${w.v}px`;
      el.style.setProperty('--sk-size', `${Math.min(G.vh * 0.075, G.vw * 0.047) * w.k}px`);
    });
  }
  addEventListener('resize', () => { layout(); });
  layout();

  /* ---------- Mascot frames (transparent WebP keyed from the green-screen video) ---------- */
  const frames = new Array(FRAMES.count);
  const pct = $('.loader__pct');
  const pad = (n) => String(n).padStart(3, '0');
  const load = (i) => new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { frames[i] = img; res(); };
    img.onerror = res;
    img.src = `${base}${FRAMES.dir}${pad(i)}.webp`;
  });
  const first = [], rest = [];
  for (let i = 0; i < FRAMES.count; i++) (i % 4 === 0 || i < 6 ? first : rest).push(i);
  let done = 0;
  const pool = async (list, n, each) => {
    const q = list.slice();
    await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await load(q.shift()); each?.(); } }));
  };
  pool(first, 8, () => { done++; if (pct) pct.textContent = `${Math.round((done / first.length) * 100)}%`; })
    .then(() => { document.body.classList.add('is-loaded'); return pool(rest, 4); });
  const nearest = (i) => {
    for (let d = 0; d < FRAMES.count; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; }
    return null;
  };
  let lastFrame = -1, lastImg = null;
  function drawMascot(i) {
    const img = nearest(i);
    if (img === lastImg && i === lastFrame) return;
    lastImg = img; lastFrame = i;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  /* ---------- Camera ---------- */
  const mixPose = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  function cameraAt(p) {
    const P0 = G.poses;
    if (p < STAGES.enter[1]) return mixPose(P0.s0, P0.s1a, ease(range(p, STAGES.enter)));
    if (p < STAGES.area1[1]) return mixPose(P0.s1a, P0.s1b, ease(range(p, STAGES.area1)));
    if (p < STAGES.area2[1]) {
      const tp = ease(range(p, [0.46, 0.64])), ty = ease(range(p, [0.5, 0.69]));
      const a = P0.s1b, b = P0.s2;
      return [lerp(a[0], b[0], tp), lerp(a[1], b[1], tp), lerp(a[2], b[2], tp), lerp(a[3], b[3], ty), lerp(a[4], b[4], ty)];
    }
    return mixPose(P0.s2, P0.s3, ease(range(p, [0.77, 0.93])));
  }
  function mascotAt(p) {
    const M = G.mascot;
    const mix = (a, b, t) => ({ hc: lerp(a.hc, b.hc, t), top: lerp(a.top, b.top, t) });
    let box, frame;
    if (p < STAGES.enter[1]) { box = mix(M.a, M.b, ease(range(p, STAGES.enter))); frame = 0; }
    else if (p < STAGES.area1[1]) { const t = ease(range(p, STAGES.area1)); box = mix(M.b, M.c, t); frame = t * 4; }
    else if (p < STAGES.area2[1]) { const t = range(p, [0.47, 0.72]); box = mix(M.c, M.d, ease(t)); frame = 4 + t * 112; }
    else { const t = ease(range(p, [0.77, 0.95])); box = mix(M.d, M.e, t); frame = 116 + t * 12; }
    return { box, frame: Math.round(clamp(frame, 0, FRAMES.count - 1)) };
  }

  let jp = progressOf(journey);
  function renderJourney() {
    const r = journey.getBoundingClientRect();
    if (r.bottom < 0) return;
    jp += (progressOf(journey) - jp) * (reduce ? 1 : 0.14);
    if (Math.abs(progressOf(journey) - jp) < 0.0004) jp = progressOf(journey);
    const p = jp;
    const enter = ease(range(p, STAGES.enter));

    // Box shape: the closed (portrait) box widens into the room as the camera enters.
    const W = lerp(G.W0, G.W1, ease(range(p, [0.04, 0.17])));
    stage.style.setProperty('--W', `${W.toFixed(1)}px`);
    stage.style.setProperty('--F', `${lerp(G.F, G.F1, ease(range(p, [0.04, 0.17]))).toFixed(1)}px`);

    // Camera, plus a gentle mouse look that is strongest on the closed box.
    const [x, y, z, yaw, pitch] = cameraAt(p);
    const look = reduce ? 0 : 1 - enter * 0.75;
    const oy = mouse.sx * 14 * look, ox = -mouse.sy * 8 * look;
    const camera =
      `translateZ(${G.P}px) rotateX(${(pitch + ox * 0.25).toFixed(3)}deg) rotateY(${(yaw + oy * 0.25).toFixed(3)}deg) ` +
      `translate3d(${(-x).toFixed(1)}px, ${(-y).toFixed(1)}px, ${(-z).toFixed(1)}px) ` +
      `rotateY(${(oy * (1 - enter)).toFixed(3)}deg) rotateX(${(ox * (1 - enter)).toFixed(3)}deg)`;
    worlds.forEach((w) => { w.style.transform = camera; });

    const s = stage.style;
    s.setProperty('--bg-s', (1 + enter * 0.6).toFixed(3));
    s.setProperty('--mf', `${(range(p, [0.5, 0.66]) * 22).toFixed(1)}%`);
    s.setProperty('--based-out', range(p, [0.76, 0.83]).toFixed(3));
    s.setProperty('--sk-all', range(p, [0.85, 0.95]).toFixed(3));
    s.setProperty('--fill-o', range(p, [0.1, 0.2]).toFixed(3));
    s.setProperty('--bg-o', (1 - range(p, [0.1, 0.2])).toFixed(3));
    s.setProperty('--plate-o', (1 - range(p, [0.04, 0.11])).toFixed(3));
    s.setProperty('--plastic-o', (1 - range(p, [0.1, 0.17])).toFixed(3));
    s.setProperty('--gloss', `${(mouse.sx * 60 + p * 600).toFixed(1)}px`);
    s.setProperty('--out-o', (1 - range(p, [0.12, 0.18])).toFixed(3));
    s.setProperty('--hint-o', (1 - range(p, [0.01, 0.06])).toFixed(3));
    s.setProperty('--hello', ease(range(p, [0.24, 0.38])).toFixed(3));
    s.setProperty('--based', ease(range(p, [0.62, 0.72])).toFixed(3));
    // Skills fly in one by one, synchronized with the close-up.
    const all = [...wallSkills, ...frontSkills];
    all.forEach((el, i) => {
      const a = 0.85 + (i / all.length) * 0.1;
      el.style.setProperty('--k', ease(range(p, [a, a + 0.05])).toFixed(3));
    });

    // Mascot
    const m = mascotAt(p);
    s.setProperty('--mh', `${m.box.hc.toFixed(1)}px`);
    s.setProperty('--my', `${m.box.top.toFixed(1)}px`);
    s.setProperty('--mx', `${(-0.008 * m.box.hc + mouse.sx * 10 * look).toFixed(1)}px`);
    drawMascot(m.frame);
  }

  /* =====================================================
     WORKS carousel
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
  function frame() {
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    renderJourney();
    renderWorks();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
