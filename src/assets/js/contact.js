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
