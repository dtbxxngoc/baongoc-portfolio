/* =====================================================
   CONTACT — the "new message" window pops up, types the address, and turns the
   filled-in form into a ready-to-send email in the visitor's own mail app.
   ===================================================== */
(() => {
  const say = document.querySelector('.say');
  if (!say) return;
  const $ = (s, el = say) => el.querySelector(s);
  const form = $('.win__form'), done = $('.win__done'), err = $('.win__error'), to = $('.win__type');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const typeTo = () => {
    const text = to.dataset.type;
    if (reduce) { to.textContent = text; to.classList.add('is-done'); return; }
    let i = 0;
    const step = () => { to.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, 45 + Math.random() * 50); else to.classList.add('is-done'); };
    setTimeout(step, 600);
  };
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { say.classList.add('is-in'); typeTo(); io.disconnect(); } }), { threshold: 0.3 }).observe(say);

  // the "Let's talk" button above scrolls down to the window
  document.querySelectorAll('a[href="#say-hi"]').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault();
    if (a.classList.contains('win__again')) { done.hidden = true; form.hidden = false; form.reset(); }
    say.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => form.querySelector('input[name="name"]').focus({ preventScroll: true }), reduce ? 0 : 700);
  }));

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = new FormData(form);
    const name = (f.get('name') || '').trim(), email = (f.get('email') || '').trim(), msg = (f.get('message') || '').trim();
    const topics = f.getAll('topic');
    const bad = { name: !name, email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), message: !msg };
    Object.entries(bad).forEach(([k, v]) => form.querySelector(`[name="${k}"]`).closest('.win__field').classList.toggle('is-bad', v));
    if (bad.name || bad.email || bad.message) { err.hidden = false; return; }
    err.hidden = true;
    const subject = `Hello from ${name}${topics.length ? ` — ${topics.join(', ')}` : ''}`;
    const body = `${msg}\n\n—\n${name}\n${email}${topics.length ? `\nAbout: ${topics.join(', ')}` : ''}`;
    location.href = `mailto:${to.dataset.type}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    form.hidden = true; done.hidden = false;
  });
  form.addEventListener('input', (ev) => { const fl = ev.target.closest('.win__field'); if (fl) fl.classList.remove('is-bad'); });
})();

/* stickers: grab to peel one up, drag it anywhere, flick to throw; it swings a little
   with the movement like paper, then lands with a small squash */
(() => {
  const say = document.querySelector('.say');
  if (!say) return;
  let top = 10;
  say.querySelectorAll('.say__st').forEach((el) => {
    const s = { tx: 0, ty: 0, vx: 0, vy: 0, sw: 0, held: false, lx: 0, ly: 0, lt: 0, raf: 0 };
    const set = () => { el.style.setProperty('--tx', `${s.tx.toFixed(1)}px`); el.style.setProperty('--ty', `${s.ty.toFixed(1)}px`); el.style.setProperty('--sw', `${s.sw.toFixed(2)}deg`); };
    const bounds = () => {
      const r = say.getBoundingClientRect(), b = el.getBoundingClientRect();
      return { minX: s.tx - (b.left - r.left), maxX: s.tx + (r.right - b.right), minY: s.ty - (b.top - r.top), maxY: s.ty + (r.bottom - b.bottom) };
    };
    const glide = () => {
      if (s.held) return;
      s.vx *= 0.92; s.vy *= 0.92; s.tx += s.vx; s.ty += s.vy; s.sw *= 0.85;
      const k = bounds();
      if (s.tx < k.minX || s.tx > k.maxX) { s.tx = Math.max(k.minX, Math.min(k.maxX, s.tx)); s.vx *= -0.4; }
      if (s.ty < k.minY || s.ty > k.maxY) { s.ty = Math.max(k.minY, Math.min(k.maxY, s.ty)); s.vy *= -0.4; }
      set();
      if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.sw) > 0.15) s.raf = requestAnimationFrame(glide);
      else { s.raf = 0; el.style.setProperty('--lift', 0); el.classList.remove('is-land'); void el.offsetWidth; el.classList.add('is-land'); }
    };
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      cancelAnimationFrame(s.raf);
      el.setPointerCapture(ev.pointerId);
      s.held = true; s.lx = ev.clientX; s.ly = ev.clientY; s.lt = performance.now(); s.vx = s.vy = 0;
      el.style.zIndex = ++top; el.classList.add('is-held'); el.classList.remove('is-land'); el.style.setProperty('--lift', 1);
    });
    el.addEventListener('pointermove', (ev) => {
      if (!s.held) return;
      const now = performance.now(), dt = Math.max(8, now - s.lt);
      const dx = ev.clientX - s.lx, dy = ev.clientY - s.ly;
      s.tx += dx; s.ty += dy;
      s.vx = s.vx * 0.5 + (dx / dt) * 16 * 0.5; s.vy = s.vy * 0.5 + (dy / dt) * 16 * 0.5;
      s.sw += (Math.max(-12, Math.min(12, s.vx * 0.8)) - s.sw) * 0.25; // paper swings with the drag
      s.lx = ev.clientX; s.ly = ev.clientY; s.lt = now;
      set();
    });
    const drop = () => { if (!s.held) return; s.held = false; el.classList.remove('is-held'); s.raf = requestAnimationFrame(glide); };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  });
})();
