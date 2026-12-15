/* =====================================================
   PROJECT
   - Focus hero: the cover sits behind a frosted plastic sheet; a window cut in the shape of
     the BN logo follows the cursor and shows the real image underneath, aligned pixel for pixel.
   - Contact block: the wing is lit where the cursor is, letters lean towards it.
   ===================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- focus hero ---------- */
  const hero = $('.focus');
  if (hero) {
    const title = $('.focus__title', hero);
    let c = 0;
    title.innerHTML = title.textContent.split(/(\s+)/).map((w) => (/\s/.test(w) ? w : `<span style="white-space:nowrap">${[...w].map((ch) => `<span class="lt" style="--c:${c++}">${ch}</span>`).join('')}</span>`)).join('');

    const wrap = $('.focus__frames', hero);
    const src = wrap.dataset.src;
    const mob = () => innerWidth < 900;
    const FIXED = []; // only the frame that follows the cursor; everything else stays behind the glass
    const OUTLINE = `<svg class="fr__line" viewBox="0 0 219.83 156.85" preserveAspectRatio="none" aria-hidden="true"><path d="${wrap.dataset.shape}"/></svg>`;
    const make = (cls = '') => {
      const d = document.createElement('div');
      d.className = `fr ${cls}`;
      d.innerHTML = OUTLINE;
      d.style.backgroundImage = `url("${src}")`;
      wrap.appendChild(d);
      return d;
    };
    const fixed = FIXED.map(() => make());
    const cur = make('fr--cursor');
    let cover = { w: 1, h: 1, x: 0, y: 0 };
    const img = new Image();
    img.onload = () => { fit(); };
    img.src = src;
    function fit() {
      const W = hero.clientWidth, H = hero.clientHeight;
      const iw = img.naturalWidth || 1600, ih = img.naturalHeight || 1000;
      const k = Math.max(W / iw, H / ih);
      cover = { w: iw * k, h: ih * k, x: (W - iw * k) / 2, y: (H - ih * k) / 2 };
      FIXED.forEach((f, i) => place(fixed[i], f[0] * W, f[1] * H, f[2] * W, f[3] * H));
      fixed.forEach((el, i) => { el.style.display = mob() && i > 0 ? 'none' : ''; });
    }
    // a frame shows the sharp cover exactly where it sits on the blurred one
    function place(el, x, y, w, h) {
      el.style.width = `${w}px`; el.style.height = `${h}px`;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.backgroundSize = `${cover.w}px ${cover.h}px`;
      el.style.backgroundPosition = `${cover.x - x}px ${cover.y - y}px`;
    }
    addEventListener('resize', fit);

    const p = { x: 0.68, y: 0.55, tx: 0.68, ty: 0.55, inside: false };
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      p.tx = (e.clientX - r.left) / r.width; p.ty = (e.clientY - r.top) / r.height; p.inside = true;
    });
    hero.addEventListener('pointerleave', () => { p.inside = false; });
    (function loop(t) {
      const W = hero.clientWidth, H = hero.clientHeight;
      if (!p.inside && !reduce) { p.tx = 0.66 + Math.sin(t / 2400) * 0.12; p.ty = 0.5 + Math.cos(t / 3100) * 0.1; }
      const k = reduce ? 1 : 0.14;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
      const w = mob() ? W * 0.62 : Math.min(W * 0.3, 520), h = w * (156.85 / 219.83); // the BN logo's proportions
      place(cur, p.x * W - w / 2, p.y * H - h / 2, w, h);
      requestAnimationFrame(loop);
    })(0);
  }

  /* ---------- contact block ---------- */
  const contact = $('.hcontact');
  if (contact) {
    const chars = $$('.ch', contact), cta = $('.hcontact__cta', contact);
    const pt = { x: -9999, y: -9999, lx: 0.7, ly: 0.4 };
    addEventListener('pointermove', (e) => { pt.x = e.clientX; pt.y = e.clientY; }, { passive: true });
    chars.forEach((ch) => ch.style.setProperty('--in', 0));
    new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      chars.forEach((ch, i) => setTimeout(() => { ch.style.transition = 'opacity .5s, transform .7s cubic-bezier(.2,.9,.2,1.2)'; ch.style.setProperty('--in', 1); }, 20 * i));
    }), { threshold: 0.3 }).observe(contact);
    (function loop() {
      const r = contact.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const inside = pt.y > r.top && pt.y < r.bottom;
        const now = performance.now();
        const tx = inside ? (pt.x - r.left) / r.width : 0.7 + Math.sin(now / 2600) * 0.15;
        const ty = inside ? (pt.y - r.top) / r.height : 0.35 + Math.cos(now / 3100) * 0.1;
        pt.lx += (tx - pt.lx) * 0.12; pt.ly += (ty - pt.ly) * 0.12;
        contact.style.setProperty('--lx', `${(pt.lx * 100).toFixed(2)}%`);
        contact.style.setProperty('--ly', `${(pt.ly * 100).toFixed(2)}%`);
        if (!reduce) {
          chars.forEach((ch) => {
            const b = ch.getBoundingClientRect();
            const dx = pt.x - (b.left + b.width / 2), dy = pt.y - (b.top + b.height / 2);
            const k = inside ? Math.max(0, 1 - Math.hypot(dx, dy) / 220) : 0;
            ch.style.setProperty('--px', `${(dx * k * 0.03).toFixed(1)}px`);
            ch.style.setProperty('--py', `${(-k * 14).toFixed(1)}px`);
            ch.style.setProperty('--ps', (1 + k * 0.06).toFixed(3));
          });
          const b = cta.getBoundingClientRect();
          const dx = pt.x - (b.left + b.width / 2), dy = pt.y - (b.top + b.height / 2);
          const k = Math.max(0, 1 - Math.hypot(dx, dy) / 180);
          cta.style.setProperty('--bx', `${(dx * k * 0.3).toFixed(1)}px`);
          cta.style.setProperty('--by', `${(dy * k * 0.3).toFixed(1)}px`);
        }
      }
      requestAnimationFrame(loop);
    })();
  }
})();
