/* =====================================================
   WORK — POSTCARD JOURNEY
   Scroll position → which stamp is in the centre (a float, so everything glides).
   STAMP CAROUSEL  stamps slide sideways; the page takes the centre project's colour
   ROUTE LINE      a dotted flight path through the stamps, drawn up to where you are
   TILT DROP       incoming stamps hang at -10° and drop level as they arrive (CSS, from --d)
   STAMP DIVE      clicking the centre stamp grows its picture to full screen, then opens it
   ===================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pj = $('.pj');
  if (!pj) return;
  const stage = $('.pj__stage', pj);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const COLORS = {
    pink: ['#E63D85', '#fff'], magenta: ['#E63D85', '#fff'], green: ['#45A148', '#fff'], lime: ['#82C841', '#1D0F17'],
    blue: ['#5299D3', '#fff'], yellow: ['#F8E74B', '#1D0F17'], orange: ['#F5A623', '#1D0F17'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

  const wraps = $$('.stamp-wrap', pj);
  const titles = $$('.pj__title', pj);
  const subs = $$('.pj__sub', pj);
  const now = $('.pj__now', pj), total = $('.pj__total', pj);
  let list = wraps.map((_, i) => i);          // indices of visible (filtered) stamps
  let f = 0;                                  // displayed position (float index into list)

  const pad = (n) => String(n).padStart(2, '0');
  function setCount() {
    pj.style.setProperty('--n', list.length);
    total.textContent = pad(list.length);
  }

  function target() {
    const r = pj.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    return p * (list.length - 1);
  }
  function scrollToIndex(k) {
    const r = pj.getBoundingClientRect();
    const y = scrollY + r.top + (k / Math.max(1, list.length - 1)) * (r.height - innerHeight);
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ROUTE LINE: a wave through the stamp positions, rebuilt on resize */
  const route = $('.pj__route', pj);
  const ghost = $('.pj__route-ghost', pj), line = $('.pj__route-line', pj);
  let spacing = 1;
  function buildRoute() {
    const w = innerWidth, h = innerHeight;
    spacing = Math.min(w * 0.32, h * 0.58);
    if (w < 900) spacing = w * 0.78;
    route.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const n = list.length, y0 = h * 0.5;
    let d = `M ${w / 2 - spacing * 0.9} ${y0 + h * 0.18}`;
    for (let k = 0; k < n; k++) {
      const x = w / 2 + k * spacing;
      const up = k % 2 ? -1 : 1;
      d += ` C ${x - spacing * 0.55} ${y0 + up * h * 0.32}, ${x - spacing * 0.2} ${y0 - up * h * 0.36}, ${x + spacing * 0.5} ${y0 + up * h * 0.3}`;
    }
    ghost.setAttribute('d', d); line.setAttribute('d', d);
  }

  /* filters rebuild the journey with only the matching stamps */
  $$('.chip', pj).forEach((c) => c.addEventListener('click', () => {
    $$('.chip', pj).forEach((x) => { x.classList.toggle('is-active', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const v = c.dataset.filter;
    list = [];
    wraps.forEach((w, i) => {
      const show = v === 'all' || w.dataset.category === v;
      w.classList.toggle('is-hidden', !show);
      if (show) list.push(i);
    });
    setCount(); buildRoute();
    f = 0; scrollToIndex(0);
  }));

  $('.pj__btn--prev', pj).addEventListener('click', () => scrollToIndex(Math.max(0, Math.round(f) - 1)));
  $('.pj__btn--next', pj).addEventListener('click', () => scrollToIndex(Math.min(list.length - 1, Math.round(f) + 1)));
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') scrollToIndex(Math.min(list.length - 1, Math.round(f) + 1));
    if (e.key === 'ArrowLeft') scrollToIndex(Math.max(0, Math.round(f) - 1));
  });

  /* STAMP DIVE */
  const dive = $('.pj__dive');
  const diveImg = $('img', dive);
  pj.addEventListener('click', (e) => {
    const a = e.target.closest('.stamp');
    if (!a) return;
    const w = a.closest('.stamp-wrap');
    const k = list.indexOf(+w.dataset.i);
    e.preventDefault(); e.stopImmediatePropagation();
    if (k !== Math.round(f)) { scrollToIndex(k); return; }      // side stamp: travel to it first
    const img = $('.stamp__img img', a), r = $('.stamp__img', a).getBoundingClientRect();
    if (reduce) { location.href = a.href; return; }
    diveImg.src = img.currentSrc || img.src;
    Object.assign(dive.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, transition: 'none', borderRadius: '0' });
    dive.classList.add('is-on');
    void dive.offsetWidth;
    Object.assign(dive.style, {
      transition: 'left .7s cubic-bezier(.7,0,.2,1), top .7s cubic-bezier(.7,0,.2,1), width .7s cubic-bezier(.7,0,.2,1), height .7s cubic-bezier(.7,0,.2,1)',
      left: '0px', top: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`,
    });
    setTimeout(() => { location.href = a.href; }, 720);
  }, true);
  addEventListener('pageshow', (e) => { if (e.persisted) dive.classList.remove('is-on'); });

  /* render */
  function render() {
    const t = target();
    f += (t - f) * (reduce ? 1 : 0.12);
    if (Math.abs(t - f) < 0.0005) f = t;

    // background + ink blend between the two nearest projects
    const k0 = Math.floor(f), k1 = Math.min(list.length - 1, k0 + 1), tt = f - k0;
    const c0 = COLORS[wraps[list[k0]].dataset.color] || COLORS.pink;
    const c1 = COLORS[wraps[list[k1]].dataset.color] || COLORS.pink;
    stage.style.setProperty('--pj-bg', mix(hex(c0[0]), hex(c1[0]), tt));
    stage.style.setProperty('--pj-ink', (tt < 0.5 ? c0 : c1)[1]);

    wraps.forEach((w, i) => {
      const k = list.indexOf(i);
      if (k < 0) return;
      const d = k - f, a = Math.abs(d);
      w.style.setProperty('--d', d.toFixed(3));
      w.style.setProperty('--a', a.toFixed(3));
      w.style.zIndex = String(20 - Math.round(a * 2));
      w.classList.toggle('is-active', a < 0.5);
      w.style.visibility = a > 2.6 ? 'hidden' : 'visible';
      const td = titles[i], sd = subs[i];
      td.style.setProperty('--d', d.toFixed(3)); td.style.setProperty('--a', a.toFixed(3));
      sd.style.setProperty('--d', d.toFixed(3)); sd.style.setProperty('--a', a.toFixed(3));
    });
    titles.forEach((el, i) => { if (list.indexOf(i) < 0) el.style.setProperty('--a', 9); });
    subs.forEach((el, i) => { if (list.indexOf(i) < 0) el.style.setProperty('--a', 9); });

    // route slides with the stamps and is drawn up to the current one
    route.style.transform = `translateX(${(-f * spacing).toFixed(1)}px)`;
    // reveal the bright line only up to the centre stamp (clip in the route's own coordinates)
    const cx = innerWidth / 2 + f * spacing;
    line.style.clipPath = `inset(-100% ${(innerWidth - cx).toFixed(1)}px -100% -100%)`;

    now.textContent = pad(Math.round(f) + 1);
    requestAnimationFrame(render);
  }

  setCount();
  buildRoute();
  addEventListener('resize', buildRoute);
  requestAnimationFrame(render);
})();
