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
  E.forEach((e) => { e.mascotSrc = abs(e.mascotSrc); e.photoSrc = abs(e.photoSrc); });
  const n = E.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const win = $('.iu__window', root), stage = $('.iu__stage', root), doll = $('.iu__doll', root);
  const lines = $('.iu__lines', root), details = $('.iu__details', root);
  const thumbs = $$('.iu__thumb', root), card = $('.iu__card', root);
  const F = (name) => $$(`[data-f="${name}"]`, root);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let cur = first;

  // reveal the box when it scrolls into view
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { root.classList.add('is-in'); io.disconnect(); } }), { threshold: 0.15 }).observe(root);

  // preload every edition's pictures once the box is near, so switching never waits
  const preload = () => E.forEach((e) => { new Image().src = e.mascotSrc; new Image().src = e.photoSrc; });
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 2500 }); else setTimeout(preload, 1200);

  const cropStyle = (e, it) => `--src:url('${e.mascotSrc}');--x:${it.x};--y:${it.y};--z:${it.z}`;

  /* detail boxes around the doll, each tied by a thin line to the point on the outfit */
  function drawDetails(e) {
    if (getComputedStyle(details).display === 'none') return;
    const S = stage.getBoundingClientRect(), D = doll.getBoundingClientRect();
    const size = Math.min(100, Math.max(70, innerWidth * 0.07)), gapY = size + 34;
    const pts = e.inventory.map((it, i) => ({ it, i, px: D.left - S.left + it.x * D.width, py: D.top - S.top + it.y * D.height, side: it.x < 0.5 ? 'l' : 'r' }));
    // balance the sides: never more than two boxes on one side
    const left = pts.filter((p) => p.side === 'l'), right = pts.filter((p) => p.side === 'r');
    while (left.length > 2) { const p = left.sort((a, b) => b.it.x - a.it.x).shift(); p.side = 'r'; right.push(p); }
    while (right.length > 2) { const p = right.sort((a, b) => a.it.x - b.it.x).shift(); p.side = 'l'; left.push(p); }
    const place = (list, side) => {
      list.sort((a, b) => a.py - b.py);
      let y = 24;
      list.forEach((p) => {
        p.by = Math.min(Math.max(p.py - size / 2, y), S.height - size - 60);
        y = p.by + gapY;
        p.bx = side === 'l' ? Math.max(16, (D.left - S.left) * 0.5 - size / 2) : Math.min(S.width - size - 16, D.right - S.left + (S.right - D.right) * 0.5 - size / 2);
      });
    };
    place(left, 'l'); place(right, 'r');
    details.innerHTML = pts.map((p) => `<div class="iu__detail" style="--i:${p.i};left:${p.bx}px;top:${p.by}px;width:${size}px"><span class="iu__detail-crop" style="${cropStyle(e, p.it)}"></span><span class="iu__detail-name">${esc(p.it.name)}</span></div>`).join('');
    lines.setAttribute('viewBox', `0 0 ${S.width} ${S.height}`);
    lines.innerHTML = pts.map((p) => {
      const x1 = p.side === 'l' ? p.bx + size : p.bx, y1 = p.by + size / 2;
      return `<line x1="${x1}" y1="${y1}" x2="${p.px}" y2="${p.py}"/><circle cx="${p.px}" cy="${p.py}" r="4"/>`;
    }).join('');
  }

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
    setText('style', e.style); setText('energy', e.energy); setText('signature', e.signature); setText('desc', e.desc);
    // inventory
    F('inventory')[0].innerHTML = e.inventory.map((it) => `<li class="iu__item" tabindex="0" style="${cropStyle(e, it)}"><span class="iu__tip">${esc(it.name)}</span></li>`).join('');
    F('inventory')[0].classList.remove('swap'); void F('inventory')[0].offsetWidth; F('inventory')[0].classList.add('swap');
    // photo: a quick card flip, the picture changes while it is edge-on
    const photo = F('photo')[0];
    if (reduce) { photo.src = e.photoSrc; } else {
      card.classList.remove('is-flip'); void card.offsetWidth; card.classList.add('is-flip');
      setTimeout(() => { photo.src = e.photoSrc; }, 300);
    }
    photo.alt = `${photo.alt.split(' — ')[0]} — ${e.name} look`;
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
      drawDetails(e);
    };
    img.decode ? img.decode().then(go, go) : go();
    // selector
    thumbs.forEach((t, i) => { const on = i === k; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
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

  // first layout of the detail boxes (and again on resize, once the doll image is ready)
  const firstImg = $('.iu__mascot', doll);
  const init = () => drawDetails(E[cur]);
  if (firstImg.complete) requestAnimationFrame(init); else firstImg.addEventListener('load', init, { once: true });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(init, 150); });
})();
