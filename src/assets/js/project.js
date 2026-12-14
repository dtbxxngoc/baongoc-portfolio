/* =====================================================
   PROJECT — looks (display windows)
   Hover: the window's picture wipes in from the edge the cursor came through and wipes out
   through the edge it leaves by. Click: the picture opens to the full screen with its caption;
   a round preview of the next look follows the cursor — click to move on. Close / Esc / scrolling
   past folds it back into its window.
   ===================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const box = $('.looks');
  if (!box) return;
  const looks = $$('.look', box), hits = $$('.look__hit', box);
  const peek = $('.looks__peek', box), peekImg = $('img', peek);
  const n = looks.length;
  let open = -1;

  // headline letters rise in one by one
  const title = $('.looks__title', box);
  let c = 0;
  title.innerHTML = title.textContent.split(/(\s+)/).map((w) => (/\s/.test(w) ? w : `<span style="white-space:nowrap">${[...w].map((ch) => `<span class="ch" style="--c:${c++}">${ch}</span>`).join('')}</span>`)).join('');

  // which edge of the window did the pointer cross?
  const edge = (el, e) => {
    const r = el.getBoundingClientRect();
    const d = { left: e.clientX - r.left, right: r.right - e.clientX, top: e.clientY - r.top, bottom: r.bottom - e.clientY };
    return Object.keys(d).reduce((a, b) => (d[a] < d[b] ? a : b));
  };
  const show = (k, from) => {
    const lk = looks[k];
    if (!lk.classList.contains('is-on')) {
      lk.dataset.from = from;
      lk.style.transition = 'none'; $('img', lk).style.transition = 'none';
      void lk.offsetWidth;
      lk.style.transition = ''; $('img', lk).style.transition = '';
    }
    lk.classList.add('is-on'); hits[k].classList.add('is-on');
  };
  const hide = (k, to) => { looks[k].dataset.from = to; looks[k].classList.remove('is-on'); hits[k].classList.remove('is-on'); };

  hits.forEach((h, k) => {
    h.addEventListener('pointerenter', (e) => { if (open < 0) show(k, edge(h, e)); });
    h.addEventListener('pointerleave', (e) => { if (open < 0) hide(k, edge(h, e)); });
    h.addEventListener('focus', () => { if (open < 0) show(k, 'bottom'); });
    h.addEventListener('blur', () => { if (open < 0) hide(k, 'bottom'); });
    h.addEventListener('click', () => expand(k));
  });

  function expand(k) {
    if (open === k) return;
    const prev = open;
    open = k;
    box.classList.add('is-open');
    looks.forEach((lk, i) => {
      lk.classList.toggle('is-big', i === k);
      lk.classList.remove('is-shown');
      if (i !== k) { lk.classList.remove('is-on'); lk.style.zIndex = i === prev ? 1 : ''; }
    });
    looks[k].classList.add('is-on');
    if (prev >= 0) { // next look: it wipes in over the current one from the right
      looks[k].style.zIndex = 3;
      looks[k].dataset.from = 'right';
      looks[k].style.transition = 'none'; $('img', looks[k]).style.transition = 'none'; looks[k].classList.remove('is-on');
      void looks[k].offsetWidth;
      looks[k].style.transition = ''; $('img', looks[k]).style.transition = '';
      looks[k].classList.add('is-on');
      setTimeout(() => { looks[prev].classList.remove('is-big'); looks[prev].style.zIndex = ''; looks[k].style.zIndex = ''; }, 650);
    }
    setTimeout(() => looks[k].classList.add('is-shown'), 30);
    peekImg.src = $('img', looks[(k + 1) % n]).currentSrc || $('img', looks[(k + 1) % n]).src;
    window.BNSound?.play?.('pop');
  }
  function collapse() {
    if (open < 0) return;
    const k = open;
    open = -1;
    box.classList.remove('is-open');
    looks[k].classList.remove('is-shown', 'is-big');
    looks[k].dataset.from = 'bottom';
    setTimeout(() => { if (open < 0) { looks[k].classList.remove('is-on'); hits[k].classList.remove('is-on'); } }, 700);
    peek.style.setProperty('--ps', 0);
  }
  $('.looks__close', box).addEventListener('click', collapse);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') collapse();
    if (open >= 0 && e.key === 'ArrowRight') expand((open + 1) % n);
    if (open >= 0 && e.key === 'ArrowLeft') expand((open - 1 + n) % n);
  });
  // click anywhere on the open picture → the next look
  looks.forEach((lk) => lk.addEventListener('click', () => { if (open >= 0 && lk.classList.contains('is-big')) expand((open + 1) % n); }));
  // fold back once the visitor scrolls on to the case study
  addEventListener('scroll', () => { if (open >= 0 && box.getBoundingClientRect().bottom < innerHeight * 0.45) collapse(); }, { passive: true });

  // the round preview trails the cursor while a look is open
  let px = -200, py = -200, tx = -200, ty = -200;
  box.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    const overUi = e.target.closest('.looks__close, .looks__back');
    peek.style.setProperty('--ps', open >= 0 && !overUi ? 1 : 0);
  });
  box.addEventListener('pointerleave', () => peek.style.setProperty('--ps', 0));
  (function loop() {
    px += (tx - px) * 0.18; py += (ty - py) * 0.18;
    peek.style.setProperty('--px', px.toFixed(1) + 'px'); peek.style.setProperty('--py', py.toFixed(1) + 'px');
    requestAnimationFrame(loop);
  })();
})();
