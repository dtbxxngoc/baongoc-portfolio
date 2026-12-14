/* =====================================================
   WORK — the doll-box shelf
   Drag / wheel / arrow keys move a camera over a shelf wider than the screen (with a
   little inertia and soft edges). Clicking a card zooms the camera into it, then opens the case study.
   ===================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const wk = $('.wk');
  if (!wk) return;
  const view = $('.wk__view', wk), world = $('.wk__world', wk);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // camera = position of the world's top-left (px) and zoom
  const cam = { x: 0, y: 0, z: 1 }, goal = { x: 0, y: 0, z: 1 };
  let vel = { x: 0, y: 0 };
  let zooming = false;

  /* Pinterest-style masonry on one bounded shelf (it has edges you can feel).
     Columns of different widths; each card drops into the shortest column; picture shapes
     alternate square / landscape / portrait; some columns start lower (a colour block fills
     the space above), and every column ends on one line — no holes. More projects later simply
     add columns, so the shelf grows sideways. */
  const base = $$('.wk__item', world);
  let W = 0, H = 0;
  $$('.wk__card img', world).forEach((img) => {
    img.loading = 'eager';
    if (!img.complete) img.addEventListener('load', () => layout(), { once: true });
  });
  const COLS = [1.22, 0.84, 1.08, 0.78, 1.16];
  const SHAPES = [1, 0.62, 1.32, 0.74, 1, 0.56, 1.22, 0.8, 0.66, 1.1];
  const STAGGER = [0, 0.55, 0, 0.42, 0];
  const FILLS = [['yellow', 'Handle with care'], ['magenta', 'New in'], ['baby', 'Collect them all'], ['candy', 'Limited edition'], ['tangerine', 'Doll box no.08'], ['lime', 'This side up']];
  function layout() {
    const mob = innerWidth < 900;
    const gap = mob ? 14 : 26;
    const cards = base.length - 1;
    const n = mob ? 2 : clamp(Math.round(Math.sqrt(cards * 1.8)), 4, 12);
    const unit = mob ? (innerWidth - gap * 3) / 2 : clamp(innerWidth * 0.3, 280, 520);
    const colW = Array.from({ length: n }, (_, c) => Math.round(unit * (mob ? 1 : COLS[c % COLS.length])));
    const M = mob ? gap : innerWidth * 0.05, T = innerHeight * (mob ? 0.13 : 0.15), B = innerHeight * (mob ? 0.24 : 0.16);
    const colX = colW.map((_, c) => M + colW.slice(0, c).reduce((t, w) => t + w + gap, 0));
    const fills = [];
    const h = colW.map((w, c) => {
      const off = mob ? 0 : Math.round(STAGGER[c % STAGGER.length] * unit);
      if (off - gap < 130) return T;
      fills.push({ c, y: T, h: off - gap });
      return T + off;
    });
    const pics = colW.map(() => []), pos = new Map();
    let k = 0;
    for (const el of base) {
      const img = $('img', el);
      let c = 0; // the intro always opens the first column
      if (img) for (let i = 1; i < n; i++) if (h[i] < h[c] - 1) c = i;
      el.style.width = colW[c] + 'px';
      if (img) el.style.setProperty('--mh', Math.round(colW[c] * SHAPES[k++ % SHAPES.length]) + 'px');
      pos.set(el, { x: colX[c], y: h[c] });
      h[c] += el.offsetHeight + gap;
      if (img) pics[c].push(el);
    }
    const end = Math.max(...h);
    h.forEach((y, c) => {
      const list = pics[c];
      let extra = end - y;
      if (extra < 1) return;
      const room = list.reduce((t, el) => t + parseFloat(el.style.getPropertyValue('--mh')), 0) * 0.3;
      let grow = Math.min(extra, room);
      if (extra - grow - gap < 130) grow = extra; // too thin for a block: the pictures take it
      if (list.length) list.forEach((el, i) => {
        el.style.setProperty('--mh', parseFloat(el.style.getPropertyValue('--mh')) + grow / list.length + 'px');
        pos.get(el).y += (grow / list.length) * i;
      });
      extra -= list.length ? grow : 0;
      if (extra - gap >= 1) fills.push({ c, y: end - extra, h: extra - gap });
    });
    for (const [el, p] of pos) { el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; }
    $$('.wk__fill', world).forEach((f) => f.remove());
    fills.forEach((f, i) => {
      const d = document.createElement('div');
      const w = FILLS[i % FILLS.length];
      d.className = `wk__fill wk__fill--${w[0]}`;
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = `<span>${w[1]}</span>`;
      Object.assign(d.style, { left: colX[f.c] + 'px', top: f.y + 'px', width: colW[f.c] + 'px', height: f.h + 'px' });
      world.appendChild(d);
    });
    W = colX[n - 1] + colW[n - 1] + M;
    H = end - gap + B;
    world.style.width = W + 'px';
    world.style.height = H + 'px';
    keepIn(true);
  }

  const itemPos = (el) => [el.offsetLeft, el.offsetTop];
  // the shelf's edges: hard stop normally; while dragging you can pull a little past (rubber band)
  const span = (size, view) => (size <= view ? [(view - size) / 2, (view - size) / 2] : [view - size, 0]);
  function keepIn(hard = !(down && moved)) {
    if (zooming || !W) return;
    const [x0, x1] = span(W, innerWidth), [y0, y1] = span(H, innerHeight);
    const band = (v, lo, hi) => (v < lo ? lo + (v - lo) * 0.3 : v > hi ? hi + (v - hi) * 0.3 : v);
    goal.x = hard ? clamp(goal.x, x0, x1) : band(goal.x, x0, x1);
    goal.y = hard ? clamp(goal.y, y0, y1) : band(goal.y, y0, y1);
  }
  function overview(instant) {
    goal.z = 1; goal.x = 0; goal.y = 0;
    keepIn(true);
    if (instant) Object.assign(cam, goal);
  }

  /* drag with inertia; a short press without movement is a click */
  world.addEventListener('dragstart', (e) => e.preventDefault()); // links/images must not start a native drag
  let down = null, moved = false;
  view.addEventListener('pointerdown', (e) => {
    if (zooming || e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, gx: goal.x, gy: goal.y };
    moved = false; vel = { x: 0, y: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!moved && Math.hypot(dx, dy) > 6) { moved = true; view.classList.add('is-drag'); }
    if (!moved) return;
    vel = { x: e.movementX, y: e.movementY };
    goal.x = down.gx + dx; goal.y = down.gy + dy;
    keepIn(false);
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    view.classList.remove('is-drag');
    const was = moved;
    down = null;
    if (was) { goal.x += vel.x * 14; goal.y += vel.y * 14; keepIn(true); }
    setTimeout(() => { moved = false; }, 0);
  });
  view.addEventListener('wheel', (e) => {
    if (zooming) return;
    e.preventDefault();
    goal.x -= (e.shiftKey ? e.deltaY : e.deltaX) * 1.1;
    goal.y -= (e.shiftKey ? 0 : e.deltaY) * 1.1;
    keepIn();
  }, { passive: false });
  addEventListener('keydown', (e) => {
    const step = 160, k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!k || zooming) return;
    goal.x += k[0]; goal.y += k[1]; keepIn();
  });
  $('.wk__home', wk).addEventListener('click', () => overview(false));

  /* filters: matching boxes stay bright, others fade; the camera glides to the first match */
  $$('.wk__filters .chip', wk).forEach((c) => c.addEventListener('click', () => {
    $$('.wk__filters .chip', wk).forEach((x) => { x.classList.toggle('is-active', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const f = c.dataset.filter;
    let first = null, best = Infinity;
    const cx = (innerWidth / 2 - goal.x), cy = (innerHeight / 2 - goal.y);
    $$('.wk__card', wk).forEach((card) => {
      const on = f === 'all' || card.dataset.category === f;
      card.classList.toggle('is-dim', !on);
      if (!on) return;
      const d = Math.hypot(card.offsetLeft + card.offsetWidth / 2 - cx, card.offsetTop + card.offsetHeight / 2 - cy);
      if (d < best) { best = d; first = card; }
    });
    if (f === 'all' || !first) return;
    const [fx, fy] = itemPos(first);
    goal.x = innerWidth / 2 - (fx + first.offsetWidth / 2);
    goal.y = innerHeight / 2 - (fy + first.offsetHeight / 2);
    keepIn();
  }));

  /* click → zoom into the card, then open it */
  world.addEventListener('click', (e) => {
    const card = e.target.closest('.wk__card');
    if (!card) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (moved || zooming) return;
    if (reduce) { location.href = card.href; return; }
    zooming = true; wk.classList.add('is-zooming');
    const [ox, oy] = itemPos(card);
    const z = Math.min(innerWidth / card.offsetWidth, innerHeight / card.offsetHeight) * 1.08;
    goal.z = z;
    goal.x = innerWidth / 2 - (ox + card.offsetWidth / 2) * z;
    goal.y = innerHeight / 2 - (oy + card.offsetHeight / 2) * z;
    setTimeout(() => { location.href = card.href; }, 760);
  }, true);
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    zooming = false; wk.classList.remove('is-zooming'); overview(false);
  });
  addEventListener('resize', layout);

  // gentle intro: the shelf drifts into place
  layout();
  overview(true);
  if (!reduce) { cam.z = 0.94; cam.x = goal.x + innerWidth * 0.03; cam.y = goal.y + innerHeight * 0.04; }

  function frame() {
    const k = zooming ? 0.09 : 0.14;
    cam.x += (goal.x - cam.x) * k;
    cam.y += (goal.y - cam.y) * k;
    cam.z += (goal.z - cam.z) * k;
    world.style.transform = `translate3d(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px, 0) scale(${cam.z.toFixed(4)})`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
