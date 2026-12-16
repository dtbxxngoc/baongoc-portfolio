/* =====================================================
   ABOUT — Identity Unboxed
   One component, six editions from #iu-data. Arrows, thumbnails, arrow keys and a
   horizontal swipe all call show(k); every part of the box updates in step while the
   packaging and layout stay put.
   ===================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = $('.iu');
  const raw = $('#iu-data');
  if (!root || !raw) return;
  const { editions: E, default: first } = JSON.parse(raw.textContent);
  // url() inside a CSS variable resolves against the stylesheet, so pictures set from here use absolute paths
  const abs = (u) => new URL(u, location.href).href;
  E.forEach((e) => { e.mascotSrc = abs(e.mascotSrc); e.photoSrc = abs(e.photoSrc); e.inventory.forEach((it) => { it.src = abs(it.src); }); });
  const n = E.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const win = $('.iu__window', root), stage = $('.iu__stage', root), doll = $('.iu__doll', root);
  const thumbs = $$('.iu__thumb', root), card = $('.iu__card', root);
  const F = (name) => $$(`[data-f="${name}"]`, root);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let cur = first;

  // reveal the box when it scrolls into view
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { root.classList.add('is-in'); io.disconnect(); } }), { threshold: 0.15 }).observe(root);

  // preload every edition's pictures once the box is near, so switching never waits
  const preload = () => E.forEach((e) => { new Image().src = e.mascotSrc; new Image().src = e.photoSrc; e.inventory.forEach((it) => { new Image().src = it.src; }); });
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 2500 }); else setTimeout(preload, 1200);


  function setText(name, value, html = false) {
    F(name).forEach((el) => {
      if (html) el.innerHTML = value; else el.textContent = value;
      el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
    });
  }

  function show(k, dir) {
    k = (k + n) % n;
    if (k === cur) return;
    dir = dir || (k > cur ? 1 : -1);
    const e = E[k];
    cur = k;
    // colours
    const p = e.palette;
    win.style.cssText = `--bg:${p.bg};--panel:${p.panel};--ac:${p.accent};--ink:${p.ink}`;
    // words
    setText('num', e.number); setText('name', e.name); setText('tagline', e.tagline);
    setText('style', e.style); setText('energy', e.energy); setText('signature', e.signature); setText('desc', e.short || e.desc);
    // inventory
    F('inventory')[0].innerHTML = e.inventory.map((it, i) => `<li class="iu__item" style="--i:${i}"><span class="iu__item-frame"><img src="${it.src}" alt="${esc(it.name)}"></span></li>`).join('');
    // mood words: the hover pop-out and the Mood page
    const moods = (e.mood || []).map((w, i) => `<li style="--i:${i}">${esc(w)}</li>`).join('');
    F('mood').forEach((el) => { el.innerHTML = moods; });
    pop.classList.remove('is-on');
    // photo: the new picture slides in, the old one slides out the other way
    const oldPh = $('img.is-on', card);
    const ph = new Image();
    ph.src = e.photoSrc; ph.alt = `${oldPh.alt.split(' — ')[0]} — ${e.name} look`;
    card.appendChild(ph);
    const slide = () => {
      ph.classList.add('is-on'); oldPh.classList.remove('is-on');
      if (!reduce) { ph.classList.add(dir > 0 ? 'slide-in-next' : 'slide-in-prev'); oldPh.classList.add(dir > 0 ? 'slide-out-next' : 'slide-out-prev'); }
      setTimeout(() => oldPh.remove(), reduce ? 0 : 620);
    };
    ph.decode ? ph.decode().then(slide, slide) : slide();
    // mascot: the old doll slides out, the new one slides into the same spot
    const old = $('.iu__mascot.is-on', doll);
    const img = new Image();
    img.className = 'iu__mascot';
    img.width = 990; img.height = 1400;
    img.alt = `${e.name} — 2D mascot`;
    img.src = e.mascotSrc;
    doll.appendChild(img);
    const go = () => {
      img.classList.add('is-on', reduce ? 'x' : (dir > 0 ? 'is-in-next' : 'is-in-prev'));
      if (old) {
        old.classList.remove('is-on', 'is-in-next', 'is-in-prev');
        if (reduce) old.remove(); else { old.style.opacity = 1; old.classList.add(dir > 0 ? 'is-out-next' : 'is-out-prev'); setTimeout(() => old.remove(), 520); }
      }
    };
    img.decode ? img.decode().then(go, go) : go();
    // selector
    thumbs.forEach((t, i) => { const on = i === k; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  }

  /* hovering an accessory pops out the edition's four mood words beside it */
  const pop = $('.iu__pop', root), inv = $('.iu__inv', root);
  let popItem = null;
  inv.addEventListener('pointerover', (ev) => {
    if (ev.target.closest('.iu__item') === popItem) return; popItem = ev.target.closest('.iu__item');
    const it = ev.target.closest('.iu__item'); if (!it) return;
    const i = [...inv.children].indexOf(it), words = E[cur].mood || [];
    const pair = [['#E63D85', '#FCE8F2'], ['#82C841', '#1E3A1A'], ['#5299D3', '#EAF6FD'], ['#F8E74B', '#1D0F17']][i % 4];
    const r = it.getBoundingClientRect(), w = win.getBoundingClientRect();
    pop.textContent = words[i] || '';
    pop.style.setProperty('--y', `${r.top + r.height / 2 - w.top}px`);
    pop.style.setProperty('--pc', pair[0]); pop.style.setProperty('--pt', pair[1]);
    pop.classList.remove('is-on'); void pop.offsetWidth; pop.classList.add('is-on');
  });
  inv.addEventListener('pointerleave', () => { pop.classList.remove('is-on'); popItem = null; });

  /* heart buttons: About me / Real me / Mood */
  const hearts = $$('.iu__heart', root), pages = $$('.iu__page', root);
  const page = (h) => {
    const k = h.dataset.page;
    hearts.forEach((x) => { const on = x === h; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); });
    pages.forEach((p) => { const on = p.dataset.page === k; p.hidden = !on; p.classList.toggle('is-on', on); });
  };
  hearts.forEach((h) => h.addEventListener('click', () => page(h)));

  /* the diorama leans toward the cursor; the walls redraw so the room keeps its depth */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      stage.style.setProperty('--px', x.toFixed(4)); stage.style.setProperty('--py', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (ax, ay) => { tx = ax; ty = ay; if (!raf) raf = requestAnimationFrame(tick); };
    win.addEventListener('pointermove', (ev) => {
      const r = stage.getBoundingClientRect();
      aim(Math.max(-1, Math.min(1, (ev.clientX - (r.left + r.width / 2)) / (r.width * 0.9))), Math.max(-1, Math.min(1, (ev.clientY - (r.top + r.height / 2)) / (r.height * 0.7))));
    });
    win.addEventListener('pointerleave', () => aim(0, 0));
  }

  $('.iu__arrow--prev', root).addEventListener('click', () => show(cur - 1, -1));
  $('.iu__arrow--next', root).addEventListener('click', () => show(cur + 1, 1));
  thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  // keyboard: arrows move along the selector (and switch the edition)
  $('.iu__thumbs', root).addEventListener('keydown', (ev) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); const k = ev.key === 'Home' ? 0 : n - 1; show(k); thumbs[k].focus(); return; }
    if (!d) return;
    ev.preventDefault();
    show(cur + d, d);
    thumbs[cur].focus();
  });
  // swipe on the display (phones): a clear horizontal flick switches edition
  let sx = null, sy = 0;
  stage.addEventListener('pointerdown', (ev) => { sx = ev.clientX; sy = ev.clientY; });
  stage.addEventListener('pointerup', (ev) => {
    if (sx === null) return;
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { sx = null; });

  /* the magazine spread drops in when it scrolls into view */
  const allme = $('.allme');
  if (allme) new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { allme.classList.add('is-in'); io.disconnect(); } }), { threshold: 0.3 }).observe(allme);
  const mag = $('.mag');
  if (mag) new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { mag.classList.add('is-in'); io.disconnect(); } }), { threshold: 0.12 }).observe(mag);
})();

/* =====================================================
   ME, IN EVERY FORM — the title assembles out of a slow pixel-stretch glitch,
   then glitches again when the pointer sweeps across it: rows smear in the
   direction the pointer moves, harder the faster it goes, with a pink glow.
   ===================================================== */
(() => {
  const title = document.querySelector('.me__title');
  if (!title || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sec = title.closest('.me');
  const spans = [...title.querySelectorAll('span')];
  const cv = document.createElement('canvas');
  cv.className = 'me__glitch'; cv.setAttribute('aria-hidden', 'true');
  title.parentNode.insertBefore(cv, title.nextSibling);
  const ctx = cv.getContext('2d');
  const src = document.createElement('canvas'), sx = src.getContext('2d');
  let W = 0, H = 0, dpr = 1, rect = null;

  function paint() {
    const r = title.getBoundingClientRect(), pr = title.offsetParent.getBoundingClientRect();
    const cs = getComputedStyle(title), fs = parseFloat(cs.fontSize);
    dpr = Math.min(2, devicePixelRatio || 1);
    W = Math.ceil(r.width + fs * 0.6); H = Math.ceil(r.height + fs * 0.12);
    for (const c of [cv, src]) { c.width = W * dpr; c.height = H * dpr; }
    Object.assign(cv.style, { left: `${r.left - pr.left}px`, top: `${r.top - pr.top}px`, width: `${W}px`, height: `${H}px` });
    sx.setTransform(dpr, 0, 0, dpr, 0, 0); sx.clearRect(0, 0, W, H);
    sx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if ('letterSpacing' in sx) sx.letterSpacing = cs.letterSpacing;
    sx.textBaseline = 'alphabetic';
    spans.forEach((sp) => {
      const b = sp.getBoundingClientRect(), txt = sp.textContent.toUpperCase(), m = sx.measureText(txt);
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      const y = b.top - r.top + (b.height - (asc + desc)) / 2 + asc, x = b.left - r.left;
      sx.fillStyle = '#E63D85'; sx.fillText(txt, x + fs * 0.035, y + fs * 0.04);
      sx.fillStyle = '#F7D2E5'; sx.fillText(txt, x, y);
    });
  }

  // energy = how hard it glitches; dir = which way the rows smear (−1 left, +1 right)
  let energy = 0, dir = 1, bands = [], lastBand = 0, raf = 0, ready = false;
  const reband = () => {
    bands = []; let y = 0;
    while (y < H) { const h = 3 + Math.random() * (Math.random() < 0.18 ? 22 : 8); bands.push([y, h, Math.random(), Math.random(), Math.random()]); y += h; }
  };
  function frame(now) {
    energy *= 0.965; // slow fade-out
    if (energy < 0.012) { energy = 0; cv.classList.remove('is-on'); title.classList.remove('is-glitching'); raf = 0; return; }
    if (now - lastBand > 140) { lastBand = now; reband(); } // rows reshuffle a few times a second, not every frame
    const amp = Math.min(1, energy);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const [y, h, a, b, c] of bands) {
      // most rows slide the way the pointer travels, a few lag behind
      const lean = a < 0.8 ? a : -a * 0.4;
      const off = dir * lean * amp * W * 0.06;
      ctx.drawImage(src, 0, y * dpr, W * dpr, h * dpr, off, y, W, h);
      // streak: a sliver of the row dragged out in the travel direction
      if (b < amp * 0.25) {
        const x0 = W * (0.12 + c * 0.7);
        ctx.globalAlpha = 0.7;
        ctx.drawImage(src, x0 * dpr, y * dpr, 2 * dpr, h * dpr, x0 + off, y, dir * W * 0.16 * amp * (0.4 + a), h);
        ctx.globalAlpha = 1;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  const kick = (e, d) => {
    if (!ready) return;
    if (d) dir = d;
    energy = Math.min(1.1, Math.max(energy, e));
    if (!raf) { paint(); reband(); cv.classList.add('is-on'); title.classList.add('is-glitching'); raf = requestAnimationFrame(frame); }
  };

  // the pointer: speed sets the strength, horizontal travel sets the direction
  let px = null, pt = 0;
  sec.addEventListener('pointermove', (ev) => {
    const r = title.getBoundingClientRect();
    const near = ev.clientY > r.top - 40 && ev.clientY < r.bottom + 40 && ev.clientX < r.right + 60;
    const now = performance.now();
    if (px !== null && near) {
      const vx = (ev.clientX - px) / Math.max(8, now - pt); // px per ms
      if (Math.abs(vx) > 0.15) kick(Math.min(0.6, Math.abs(vx) * 0.25), Math.sign(vx));
    }
    px = ev.clientX; pt = now;
  });
  sec.addEventListener('pointerleave', () => { px = null; });

  title.classList.add('is-glitching'); // hidden until the first, slow assembly
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => {
    ready = true;
    try { kick(0.6, Math.random() < 0.5 ? -1 : 1); } catch (e) { title.classList.remove('is-glitching'); }
  }, 450));
  addEventListener('resize', () => { if (!raf && ready) paint(); });
})();
