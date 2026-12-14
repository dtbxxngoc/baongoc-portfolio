/* =====================================================
   WORK — the doll-box shelf
   Drag / wheel / arrow keys move a camera over a world wider than the screen (with a
   little inertia). Clicking a card zooms the camera into it, then opens the case study.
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

  /* Pinterest masonry on an endless shelf.
     One "tile" = the intro + all cards in equal columns (each item drops into the shortest
     column; the pictures then grow so every column ends on one line — no holes). The tile is
     repeated 3 × 3 and the camera wraps around, so you can drag forever in any direction. */
  const base = $$('.wk__item', world);
  let tiles = [], tileW = 0, tileH = 0;
  $$('.wk__card img', world).forEach((img) => {
    img.loading = 'eager';
    if (!img.complete) img.addEventListener('load', () => layout(), { once: true });
  });
  // the shelf's rhythm: columns of different widths, picture shapes that alternate between
  // square, landscape and portrait, and columns that start at different heights (staggered)
  const COLS = [1.22, 0.84, 1.08, 0.78, 1.16];
  const SHAPES = [1, 0.62, 1.32, 0.74, 1, 0.56, 1.22, 0.8, 0.66, 1.1];
  const FILLS = [['yellow', 'Handle with care'], ['magenta', 'New in'], ['blue', 'Collect them all'], ['candy', 'Limited edition'], ['tangerine', 'Doll box no.08'], ['baby', 'This side up']];
  const STAGGER = [0, 0.3, 0.12, 0.42, 0.2];
  function layout() {
    const mob = innerWidth < 900;
    const gap = mob ? 14 : 26;
    const widths = mob ? [1.1, 0.9] : COLS;
    const n = widths.length;
    const unit = mob ? (innerWidth - gap * 2) / 2 : clamp(innerWidth * 0.2, 240, 420);
    const colW = widths.map((w) => Math.round(unit * w));
    const colX = colW.map((_, c) => gap / 2 + colW.slice(0, c).reduce((t, w) => t + w + gap, 0));
    const h = Array(n).fill(gap), pics = Array.from({ length: n }, () => []);
    const pos = new Map();
    let k = 0;
    for (const el of base) {
      const img = $('img', el);
      // the intro always opens the first column; cards go to the shortest column
      let c = 0;
      if (img) for (let i = 1; i < n; i++) if (h[i] < h[c] - 1) c = i;
      el.style.width = colW[c] + 'px';
      if (img) el.style.setProperty('--mh', Math.round(colW[c] * SHAPES[k++ % SHAPES.length]) + 'px');
      pos.set(el, { c, x: colX[c], y: h[c] });
      h[c] += el.offsetHeight + gap;
      if (img) pics[c].push(el);
    }
    const end = Math.max(...h);
    // even out the columns: pictures may grow a little (keeps their shape); a bigger leftover
    // becomes a solid colour "packaging" block, so squares and bars mix in and nothing stretches
    const fills = [];
    h.forEach((y, c) => {
      const list = pics[c];
      let extra = end - y;
      if (extra < 1) return;
      const room = list.reduce((t, el) => t + parseFloat(el.style.getPropertyValue('--mh')), 0) * 0.18;
      let grow = Math.min(extra, room);
      if (extra - grow - gap < 130) grow = extra; // too thin for a block (text would spill): let the pictures take it
      if (list.length) list.forEach((el, i) => {
        el.style.setProperty('--mh', parseFloat(el.style.getPropertyValue('--mh')) + grow / list.length + 'px');
        pos.get(el).y += (grow / list.length) * i;
      });
      extra -= list.length ? grow : 0;
      if (extra - gap >= 1) fills.push({ c, x: colX[c], y: end - extra, w: colW[c], h: extra - gap });
    });
    tileW = Math.max(colW.reduce((t, w) => t + w + gap, 0), innerWidth + gap);
    tileH = Math.max(end, innerHeight + gap);
    // stagger: shift whole columns down; what spills over the tile's bottom simply fills the
    // gap at the top of the next tile down, so the pattern stays seamless
    const st = mob ? [0, 0.25] : STAGGER;
    for (const p of pos.values()) p.y += Math.round(st[p.c] * tileH);
    for (const f of fills) f.y += Math.round(st[f.c] * tileH);
    // build the 3 × 3 copies once; the middle one holds the real (focusable) cards
    if (!tiles.length) {
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const mid = i === 1 && j === 1;
        const els = base.map((el) => {
          if (mid) return el;
          const c = el.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          c.removeAttribute('data-reveal'); c.classList.add('is-in'); // copies skip the scroll reveal
          if (c.matches('a')) c.tabIndex = -1;
          world.appendChild(c);
          return c;
        });
        tiles.push({ i, j, els });
      }
    }
    for (const t of tiles) t.els.forEach((el, k) => {
      const p = pos.get(base[k]);
      el.style.width = base[k].style.width;
      el.style.setProperty('--mh', base[k].style.getPropertyValue('--mh'));
      el.style.left = t.i * tileW + p.x + 'px';
      el.style.top = t.j * tileH + p.y + 'px';
    });
    $$('.wk__fill', world).forEach((f) => f.remove());
    let fi = 0;
    for (const t of tiles) for (const f of fills) {
      const d = document.createElement('div');
      const w = FILLS[fi++ % FILLS.length];
      d.className = `wk__fill wk__fill--${w[0]}`;
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = `<span>${w[1]}</span>`;
      Object.assign(d.style, { left: t.i * tileW + f.x + 'px', top: t.j * tileH + f.y + 'px', width: f.w + 'px', height: f.h + 'px' });
      world.appendChild(d);
    }
    world.style.width = tileW * 3 + 'px';
    world.style.height = tileH * 3.5 + 'px';
    keepIn();
  }

  const itemPos = (el) => [el.offsetLeft, el.offsetTop];
  // endless: when the camera leaves the middle tile, jump it by one tile (invisible)
  function keepIn() {
    if (zooming || !tileW) return;
    const shift = (dx, dy) => { goal.x += dx; cam.x += dx; goal.y += dy; cam.y += dy; if (down) { down.gx += dx; down.gy += dy; } };
    while (goal.x > -tileW * 0.5) shift(-tileW, 0);
    while (goal.x < -tileW * 1.5) shift(tileW, 0);
    while (goal.y > -tileH * 0.5) shift(0, -tileH);
    while (goal.y < -tileH * 1.5) shift(0, tileH);
  }
  function overview(instant) {
    goal.z = 1; goal.x = -tileW; goal.y = -tileH + innerHeight * 0.1;
    keepIn();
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
    keepIn();
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    if (moved) { goal.x += vel.x * 14; goal.y += vel.y * 14; keepIn(); }
    view.classList.remove('is-drag');
    down = null;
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
  if (!reduce) { cam.z = 0.9; cam.x = goal.x + innerWidth * 0.05; cam.y = goal.y + innerHeight * 0.06; }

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
