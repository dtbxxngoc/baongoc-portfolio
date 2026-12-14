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
  // The journey is one screen taller than its timeline: during that last screen the manifesto
  // slides up over the final frame (see .journey margin-bottom in home.css).
  const progressOf = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight * 2));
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
  const presLabel = $('.pres-label');
  const presSupport = $('.pres-support');
  const idCopy = $('.j-copy--id');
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
    const a = m(win0 * 0.72, feet0 + win0 * 0.06);   // feet rest on the box floor
    const b = m(vh * 0.52 * k, vh * 0.79);
    const c = m(vh * 0.71 * k, vh * (0.79 + 0.24 * k));
    const d = { hc: c.hc, top: vh * 0.24 - 0.08 * c.hc };
    const e = { hc: c.hc * 1.28, top: vh * 0.19 - 0.08 * c.hc * 1.28 };
    G.mascot = { a, b, c, d, e };

    const dpr = Math.min(2, devicePixelRatio || 1);
    // draw at the size it is shown (up to the video's native 1040 px), so the mascot is never stretched
    canvas.width = Math.round(Math.min(1040, e.hc * 0.963 * dpr));
    canvas.height = Math.round(canvas.width * 1080 / 1040);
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
    const pl = wallPoint(p2, 'right', 0.95, 0.08);
    presLabel.style.left = `${pl.u - G.D + 1}px`; presLabel.style.top = `${pl.v}px`;
    presLabel.style.setProperty('--pres-size', `${Math.min(G.vh * 0.016, G.vw * 0.011) * pl.k}px`);
    const ps = wallPoint(p2, 'right', 0.05, 0.5);
    presSupport.style.left = `${ps.u - G.D + 1}px`; presSupport.style.top = `${ps.v}px`;
    presSupport.style.setProperty('--pres-size', `${Math.min(G.vh * 0.02, G.vw * 0.013) * ps.k}px`);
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
  // The unboxing screen stays up for at least MIN_LOADER ms so the stop-motion box can be enjoyed:
  // the % shown is the slower of the real download and an eased "pretend" timer.
  const MIN_LOADER = 3400;
  const t0 = performance.now();
  let real = 0, shown = 0;
  const tick = () => {
    const fake = 1 - Math.pow(1 - Math.min(1, (performance.now() - t0) / MIN_LOADER), 2);
    shown = Math.max(shown, Math.min(real, fake));
    if (pct) pct.textContent = `${Math.round(shown * 100)}%`;
    if (shown < 1) requestAnimationFrame(tick);
    else setTimeout(() => document.body.classList.add('is-loaded'), 250);
  };
  requestAnimationFrame(tick);
  pool(first, 8, () => { done++; real = done / first.length; })
    .then(() => pool(rest, 4));
  const nearest = (i) => {
    for (let d = 0; d < FRAMES.count; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; }
    return null;
  };
  /* Mascot lighting: the video is soft and was shot on a flat green screen, so each frame is relit to sit
     in the room: a pink halo that bleeds into the walls, a warm rim from the ceiling light, pink rims on
     the sides, and a light colour wash. Masks are blurred by drawing them small and scaling up. */
  let CW = canvas.width, CH = canvas.height; const SM = 6;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [small, sctx] = mk(Math.round(CW / SM), Math.round(CH / SM));
  const [rim, rctx] = mk(CW, CH);
  const LIGHTS = [
    { dx: 0, dy: 0.029, color: '#ffd889', a: 0.95 },     // ceiling light (yellow → pink gradient) from above
    { dx: 0.024, dy: 0.007, color: '#ff3fa6', a: 0.9 },  // hot pink from the left wall
    { dx: -0.024, dy: 0.007, color: '#ff8fd0', a: 0.75 }, // softer pink from the right wall
  ];
  function relight(img) { relightTo(ctx, img); }
  function relightTo(ctx, img) {
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, small.width, small.height);
    sctx.drawImage(img, 0, 0, small.width, small.height);
    // halo behind the figure
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#ff5cb6'; sctx.fillRect(0, 0, small.width, small.height);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(small, -CW * 0.03, -CH * 0.03, CW * 1.06, CH * 1.06);
    ctx.globalAlpha = 1;
    ctx.drawImage(img, 0, 0, CW, CH);
    // rims: the silhouette minus a blurred, shifted copy of itself = a soft band on the lit side
    LIGHTS.forEach((L) => {
      rctx.globalCompositeOperation = 'source-over';
      rctx.clearRect(0, 0, CW, CH);
      rctx.drawImage(img, 0, 0, CW, CH);
      rctx.globalCompositeOperation = 'source-in';
      rctx.fillStyle = L.color; rctx.fillRect(0, 0, CW, CH);
      rctx.globalCompositeOperation = 'destination-out';
      rctx.drawImage(small, L.dx * CW, L.dy * CH, CW, CH);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = L.a;
      ctx.drawImage(rim, 0, 0);
    });
    // colour wash so the skin and hair pick up the room's pink
    ctx.globalAlpha = 0.09; ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#ff2f9a'; ctx.fillRect(0, 0, CW, CH);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  /* Close-up smear (area 3): the face dissolves into a soft, grainy blur in the site palette (plum →
     hot pink → light pink, with pink and yellow ghosts) so the skills take focus and the soft video never
     shows at full zoom. Done in canvas, and only redrawn when the frame or the amount changes. */
  const [lit, lctx] = mk(CW, CH);
  const [blurC, bctx] = mk(CW, CH);
  const [tiny, tctx] = mk(CW, CH);
  const [noise, nctx] = mk(256, 256);
  {
    const d = nctx.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    nctx.putImageData(d, 0, 0);
  }
  const grain = ctx.createPattern(noise, 'repeat');
  const [mid, mctx] = mk(CW, CH);
  function smearInto(v) {
    // 1. blur: step down to a tiny copy and back up (bilinear in both directions = soft, no blocks)
    const sc = 1 / (1 + v * 10);
    const w = Math.max(8, Math.round(CW * sc)), h = Math.max(8, Math.round(CH * sc));
    const w2 = Math.min(CW, w * 2), h2 = Math.min(CH, h * 2);
    [tctx, mctx, bctx].forEach((c) => { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; });
    mctx.clearRect(0, 0, CW, CH); mctx.drawImage(lit, 0, 0, w2, h2);
    tctx.clearRect(0, 0, CW, CH); tctx.drawImage(mid, 0, 0, w2, h2, 0, 0, w, h);
    mctx.clearRect(0, 0, CW, CH); mctx.drawImage(tiny, 0, 0, w, h, 0, 0, w2, h2);
    tctx.clearRect(0, 0, CW, CH); tctx.drawImage(mid, 0, 0, w2, h2, 0, 0, CW, CH);
    // 2. smear: a sideways drag, like a long exposure
    bctx.clearRect(0, 0, CW, CH);
    const steps = 7;
    for (let j = 0; j < steps; j++) {
      const t = j / (steps - 1) - 0.5;
      bctx.globalAlpha = j === (steps - 1) / 2 ? 1 : 0.35;
      bctx.drawImage(tiny, t * v * 60, t * v * -10);
    }
    bctx.globalAlpha = 1;
    // keep the silhouette as a mask so the colour fills never leave the figure
    mctx.clearRect(0, 0, CW, CH); mctx.drawImage(blurC, 0, 0);
    // 3. recolour into the palette, keeping the light and dark of the face
    bctx.globalCompositeOperation = 'color';
    bctx.globalAlpha = 0.85 * v;
    const g = bctx.createLinearGradient(0, 0, CW, CH);
    g.addColorStop(0, '#ff3fa6'); g.addColorStop(0.55, '#e8519d'); g.addColorStop(1, '#ffb6dc');
    bctx.fillStyle = g; bctx.fillRect(0, 0, CW, CH);
    bctx.globalCompositeOperation = 'screen';
    const gy = bctx.createLinearGradient(0, 0, 0, CH * 0.55);
    gy.addColorStop(0, 'rgba(255,242,160,1)'); gy.addColorStop(1, 'rgba(255,242,160,0)');
    bctx.globalAlpha = 0.25 * v; bctx.fillStyle = gy; bctx.fillRect(0, 0, CW, CH);
    // 4. grain
    bctx.globalCompositeOperation = 'overlay';
    bctx.globalAlpha = 0.3 * v; bctx.fillStyle = grain; bctx.fillRect(0, 0, CW, CH);
    bctx.globalAlpha = 1; bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(mid, 0, 0);
    bctx.globalCompositeOperation = 'source-over';
    // 5. ghosts behind (yellow left/down, hot pink right/up), then the smeared face
    const ghost = (color, dx, dy, a) => {
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, CW, CH);
      tctx.drawImage(mid, 0, 0);
      tctx.globalCompositeOperation = 'source-in';
      tctx.fillStyle = color; tctx.fillRect(0, 0, CW, CH);
      tctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a; ctx.drawImage(tiny, dx, dy);
    };
    ghost('#f8e74b', -v * 34, v * 14, 0.4 * v);
    ghost('#ff3fa6', v * 36, -v * 10, 0.55 * v);
    ctx.globalAlpha = 1;
    ctx.drawImage(blurC, 0, 0);
  }
  let lastKey = '';
  function fitBuffers() {
    if (CW === canvas.width && CH === canvas.height) return;
    CW = canvas.width; CH = canvas.height;
    small.width = Math.round(CW / SM); small.height = Math.round(CH / SM);
    [rim, lit, blurC, tiny, mid].forEach((c) => { c.width = CW; c.height = CH; });
    lastKey = '';
  }
  function drawMascot(i, v = 0) {
    fitBuffers();
    const img = nearest(i);
    const key = `${img ? img.src : ''}|${i}|${v.toFixed(2)}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, CW, CH);
    if (!img) return;
    if (v < 0.01) { relight(img); return; }
    // relight into an offscreen canvas, then smear it onto the visible one
    lctx.clearRect(0, 0, CW, CH);
    relightTo(lctx, img);
    smearInto(v);
  }

  /* Project a world point through the camera (same maths as the CSS transform) → screen px. */
  const rad = (d) => d * Math.PI / 180;
  const rotX = ([x, y, z], a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [x, y * c - z * s, y * s + z * c]; };
  const rotY = ([x, y, z], a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [x * c + z * s, y, -x * s + z * c]; };
  function project(pt, cam, ox, oy, objX, objY) {
    let v = rotY(rotX(pt, objX), objY);
    v = [v[0] - cam[0], v[1] - cam[1], v[2] - cam[2]];
    v = rotX(rotY(v, cam[3] + oy), cam[4] + ox);
    const z = v[2] + G.P, k = G.P / Math.max(1, G.P - z);
    return [v[0] * k, v[1] * k, k];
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
    // The mascot stands in the box, so it follows the box when the mouse tilts it: project her standing
    // point with and without the tilt and move/turn her by the difference.
    const objY = oy * (1 - enter), objX = ox * (1 - enter);
    const cam = [x, y, z, yaw, pitch];
    const foot = [0, G.H * 0.3, -G.D * 0.55];
    const pa = project(foot, cam, ox * 0.25, oy * 0.25, objX, objY);
    const pb = project(foot, cam, 0, 0, 0, 0);
    const follow = 1 - range(p, [0.2, 0.3]);

    const s = stage.style;
    s.setProperty('--bg-s', (1 + enter * 0.6).toFixed(3));
    const c1 = ease(range(p, [0.3, 0.38])) * (1 - range(p, [0.44, 0.49]));
    s.setProperty('--c1', c1.toFixed(3));
    idCopy.style.visibility = c1 > 0.02 ? 'visible' : 'hidden';
    s.setProperty('--tool', ease(range(p, [0.82, 0.88])).toFixed(3));
    s.setProperty('--tool2', ease(range(p, [0.93, 0.98])).toFixed(3));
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
      const k = ease(range(p, [a, a + 0.05]));
      el.style.setProperty('--k', k.toFixed(3));
      // blur only while a word is flying in; at rest the text is fully sharp
      el.style.filter = k > 0.01 && k < 0.99 ? `blur(${((1 - k) * 8).toFixed(1)}px)` : 'none';
    });

    // Mascot
    const m = mascotAt(p);
    // From area 2 on, the video is cropped at the chest: keep that crop below the bottom edge of the
    // screen so the figure always stands on the frame instead of floating.
    {
      const bottom = m.box.top + m.box.hc, need = G.vh + 2;
      if (bottom < need) m.box = { ...m.box, top: m.box.top + (need - bottom) * range(p, [0.42, 0.5]) };
    }
    const fk = pa[2] / pb[2];
    s.setProperty('--mh', `${(m.box.hc * lerp(1, fk, follow)).toFixed(1)}px`);
    s.setProperty('--mx', `${(-0.008 * m.box.hc + (pa[0] - pb[0]) * follow).toFixed(1)}px`);
    s.setProperty('--my', `${(m.box.top + (pa[1] - pb[1]) * follow + m.box.hc * (1 - fk) * follow).toFixed(1)}px`);
    s.setProperty('--mry', `${(objY * 0.7 * follow).toFixed(2)}deg`);
    s.setProperty('--mrx', `${(objX * 0.5 * follow).toFixed(2)}deg`);
    s.setProperty('--scrim', (range(p, [0.8, 0.92]) * 0.5).toFixed(3));
    const sv = ease(range(p, [0.84, 0.97]));
    s.setProperty('--ms', `${(sv * 12).toFixed(1)}%`);
    drawMascot(m.frame, sv);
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
  let firstGo = true;
  function go(i) {
    if (!firstGo) window.BNSound?.play('slide');
    firstGo = false;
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

  const manifesto = $('.manifesto');
  function renderManifesto() {
    if (!manifesto || reduce) return;
    const r = manifesto.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const t = clamp((innerHeight - r.top) / (innerHeight + r.height)) - 0.5;
    manifesto.style.setProperty('--mf0', (t * -24).toFixed(2));
    manifesto.style.setProperty('--mf1', (t * 24).toFixed(2));
  }
  function renderWorks() {
    const r = works.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    works.style.setProperty('--mx', mouse.sx.toFixed(3));
    works.style.setProperty('--my', mouse.sy.toFixed(3));
  }

  const archive = $('.archive');
  // the foil is masked by the sticker's own image (absolute URL, so it resolves the same from the stylesheet)
  $$('.sticker').forEach((el) => el.style.setProperty('--src', `url("${el.querySelector('img').src}")`));
  /* ---------- Phase B: cross-fading backdrop + soft reveals ---------- */
  const pbSections = $$('.pb');
  const pbLayers = $$('.pbb');
  function renderBackdrop() {
    // quick hand-over: the next section's backdrop takes over within ~30% of a screen of scrolling
    const enter = pbSections.map((el) => clamp((innerHeight * 0.95 - el.getBoundingClientRect().top) / (innerHeight * 0.3)));
    // layers are stacked in page order, so the incoming one simply covers the outgoing one:
    // the outgoing layer stays fully opaque underneath (no see-through moment, nothing fades out)
    pbLayers.forEach((layer, i) => {
      const o = (enter[i + 1] || 0) >= 1 ? 0 : enter[i];
      layer.style.setProperty('--o', o.toFixed(3));
      layer.style.visibility = o < 0.002 ? 'hidden' : 'visible';
    });
  }
  const rvObs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rvObs.unobserve(e.target); } }), { threshold: 0.2 });
  $$('.rv').forEach((el) => rvObs.observe(el));

  /* Archive ribbon: the text runs along the wavy band */
  const ribbonText = $('.ribbon-text textPath');
  let ribbonOff = 0;
  function renderRibbon() {
    if (!ribbonText || reduce) return;
    const r = archive.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    ribbonOff -= 0.6;
    const len = ribbonText.getComputedTextLength ? ribbonText.getComputedTextLength() / 6 : 1000;
    if (-ribbonOff > len) ribbonOff += len;
    ribbonText.setAttribute('startOffset', ribbonOff.toFixed(1));
  }

  /* ---------- 06 Archive: words rise in, prints float and can be dragged around ---------- */
  if (archive) {
    $$('.aw > span', archive).forEach((w, i) => w.style.setProperty('--wi', i));
    new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && archive.classList.add('is-in')), { threshold: 0.25 }).observe(archive);
    $$('.polaroid, .sticker', archive).forEach((el) => {
      let sx = 0, sy = 0, dx = 0, dy = 0, drag = false;
      el.addEventListener('pointerdown', (e) => {
        drag = true; el.classList.add('is-drag'); el.setPointerCapture(e.pointerId);
        window.BNSound?.play('peel');
        sx = e.clientX - dx; sy = e.clientY - dy;
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag) return;
        dx = e.clientX - sx; dy = e.clientY - sy;
        el.style.setProperty('--dx', `${dx}px`); el.style.setProperty('--dy', `${dy}px`);
        el.style.setProperty('--tilt', `${clamp(e.movementX / 40, -1, 1) * 6}deg`);
      });
      const end = () => { if (drag) window.BNSound?.play('stick'); drag = false; el.classList.remove('is-drag'); el.style.setProperty('--tilt', '0deg'); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    });
  }
  function renderArchive(time) {
    if (!archive || reduce) return;
    const r = archive.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    $$('.polaroid, .sticker', archive).forEach((el, i) => {
      const f = Math.sin(time / 1400 + i * 1.3) * 6 + (r.top / innerHeight) * (i % 2 ? -40 : -70);
      el.style.setProperty('--float', `${f.toFixed(1)}px`);
    });
  }

  /* ---------- 07 Contact: cursor light on the wing, letters lean towards the cursor ---------- */
  const contact = $('.hcontact');
  const chars = contact ? $$('.ch', contact) : [];
  const cta = contact ? $('.hcontact__cta', contact) : null;
  const pointer = { x: -9999, y: -9999, lx: 0.7, ly: 0.4 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  if (contact) {
    chars.forEach((c) => c.style.setProperty('--in', 0));
    new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      chars.forEach((c, i) => setTimeout(() => { c.style.transition = 'opacity .5s, transform .7s cubic-bezier(.2,.9,.2,1.2)'; c.style.setProperty('--in', 1); }, 20 * i));
    }), { threshold: 0.3 }).observe(contact);
  }
  let charBoxes = [];
  const measureChars = () => { charBoxes = chars.map((c) => { const b = c.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2 + scrollY]; }); };
  addEventListener('resize', measureChars); addEventListener('load', measureChars); setTimeout(measureChars, 800);
  function renderContact() {
    if (!contact) return;
    const r = contact.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const inside = pointer.y > r.top && pointer.y < r.bottom;
    const tx = inside ? (pointer.x - r.left) / r.width : 0.7 + Math.sin(performance.now() / 2600) * 0.15;
    const ty = inside ? (pointer.y - r.top) / r.height : 0.35 + Math.cos(performance.now() / 3100) * 0.1;
    pointer.lx += (tx - pointer.lx) * 0.12; pointer.ly += (ty - pointer.ly) * 0.12;
    contact.style.setProperty('--lx', `${(pointer.lx * 100).toFixed(2)}%`);
    contact.style.setProperty('--ly', `${(pointer.ly * 100).toFixed(2)}%`);
    if (reduce) return;
    chars.forEach((c, i) => {
      const b = charBoxes[i]; if (!b) return;
      const dx = pointer.x - b[0], dy = pointer.y - (b[1] - scrollY);
      const d = Math.hypot(dx, dy), k = inside ? Math.max(0, 1 - d / 220) : 0;
      c.style.setProperty('--px', `${(dx * k * 0.03).toFixed(1)}px`);
      c.style.setProperty('--py', `${(-k * 14).toFixed(1)}px`);
      c.style.setProperty("--ps", (1 + k * 0.06).toFixed(3));
    });
    if (cta) {
      const b = cta.getBoundingClientRect();
      const dx = pointer.x - (b.left + b.width / 2), dy = pointer.y - (b.top + b.height / 2);
      const k = Math.max(0, 1 - Math.hypot(dx, dy) / 180);
      cta.style.setProperty('--bx', `${(dx * k * 0.3).toFixed(1)}px`);
      cta.style.setProperty('--by', `${(dy * k * 0.3).toFixed(1)}px`);
    }
  }

  /* ---------- Sound cues along the unboxing ---------- */
  const CUES = [[0.05, 'crinkle'], [0.16, 'whoosh'], [0.27, 'chime'], [0.47, 'whoosh'], [0.64, 'chime'], [0.77, 'whoosh'], [0.86, 'chime']];
  let lastCueP = null;
  function soundCues() {
    const p = progressOf(journey);
    if (lastCueP !== null && Math.abs(p - lastCueP) < 0.2) {
      CUES.forEach(([at, name]) => { if ((lastCueP < at && p >= at) || (lastCueP > at && p <= at)) window.BNSound?.play(name); });
    }
    lastCueP = p;
  }

  /* ---------- Loop ---------- */
  function frame(time = 0) {
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    renderJourney();
    renderWorks();
    renderManifesto();
    renderBackdrop();
    soundCues();
    renderRibbon();
    renderArchive(time);
    renderContact();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
