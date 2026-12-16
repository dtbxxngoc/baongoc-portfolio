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

  const cropStyle = (e, it) => `--src:url('${e.mascotSrc}');--x:${it.x};--y:${it.y};--z:${it.z}`;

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
    F('inventory')[0].innerHTML = e.inventory.map((it) => `<li class="iu__item" tabindex="0"><img src="${it.src}" alt="${esc(it.name)}"><span class="iu__tip">${esc(it.name)}</span></li>`).join('');
    F('inventory')[0].classList.remove('swap'); void F('inventory')[0].offsetWidth; F('inventory')[0].classList.add('swap');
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

  /* the designer poster / user manual tabs */
  const tabs = $$('.who__tab');
  const pick = (t) => tabs.forEach((x) => {
    const on = x === t;
    x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (ev) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (!d) return;
      ev.preventDefault(); const nx = tabs[(i + d + tabs.length) % tabs.length]; pick(nx); nx.focus();
    });
  });
})();
