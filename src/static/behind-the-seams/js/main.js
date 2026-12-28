const VI = document.documentElement.lang === 'vi';
const T = (en, vi) => (VI ? vi : en);
const BASE = '/behind-the-seams/';
// BEHIND THE SEAMS — interaction. Each module starts from an element with data-module="…".
// Everything still reads without JavaScript; motion is skipped when the visitor prefers reduced motion.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString(T('en-US', 'vi-VN'));
const onView = (el, fn, opt = { threshold: 0.25 }) => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), opt);
  io.observe(el);
};

/* ---------------- chrome: menu, page wipe, reveal, lightbox */
function chrome() {
  const b = $('.hd__menu'), m = $('#menu');
  b?.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open); m.hidden = !open; b.textContent = open ? T('Close', 'Đóng') : T('Menu', 'Menu');
    document.body.style.overflow = open ? 'hidden' : '';
  });

  const html = document.documentElement;
  let w = null; try { w = sessionStorage.getItem('wipe'); sessionStorage.removeItem('wipe'); } catch {}
  if (!reduce && w) {
    html.classList.add('arriving');
    requestAnimationFrame(() => requestAnimationFrame(() => { html.classList.remove('arriving'); html.classList.add('arrived'); }));
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault(); html.classList.add('leaving');
    try { sessionStorage.setItem('wipe', '1'); } catch {}
    setTimeout(() => { location.href = url.href; }, 430);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) html.classList.remove('leaving'); });

  $$('.st, .part__hd, .mech, .gal__it, .acts__it, .rp__list li, .intro__b, .opening__b, .cph__b, .bkh__b, .ps').forEach((el) => {
    el.setAttribute('data-rv', ''); onView(el, (x) => x.classList.add('in'), { threshold: 0.12 });
  });
  $$('.act, .sp').forEach((el) => onView(el, (x) => x.classList.add('in'), { threshold: 0.4 }));

  const lb = $('.lb');
  document.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]'); if (!z || !lb) return;
    const im = z.querySelector('img');
    $('.lb__img', lb).innerHTML = `<img src="${z.dataset.zoom}" alt="${im ? im.alt : ''}">`;
    $('figcaption', lb).textContent = im ? im.alt : '';
    lb.showModal();
  });
  lb && $('.lb__x', lb).addEventListener('click', () => lb.close());
  lb?.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('figure') && !e.target.closest('img')) lb.close(); });
}

/* ---------------- HERO: one model in focus, the next looks waiting behind (V1 reference) */
function hero(root) {
  const looks = $$('.hero__look', root), n = looks.length, count = $('.hero__count', root);
  let i = 0, timer = null, paused = reduce;
  const set = () => {
    looks.forEach((el, k) => { let o = (k - i + n) % n; if (o > n - 2) o -= n; el.dataset.o = o; el.setAttribute('aria-hidden', o !== 0); });
    count.textContent = `0${i + 1} / 0${n}`;
  };
  const go = (d) => { i = (i + d + n) % n; set(); };
  const play = () => { clearInterval(timer); if (!paused) timer = setInterval(() => go(1), 3400); };
  $$('[data-go]', root).forEach((b) => b.addEventListener('click', () => { go(+b.dataset.go); play(); }));
  const pb = $('.hero__pause', root);
  pb.textContent = paused ? T('Play', 'Phát') : T('Pause', 'Dừng'); pb.setAttribute('aria-pressed', paused);
  pb.addEventListener('click', () => { paused = !paused; pb.textContent = paused ? T('Play', 'Phát') : T('Pause', 'Dừng'); pb.setAttribute('aria-pressed', paused); play(); });
  root.addEventListener('mouseenter', () => clearInterval(timer));
  root.addEventListener('mouseleave', play);
  // touch swipe
  let sx = null;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') sx = e.clientX; });
  root.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) { go(e.clientX < sx ? 1 : -1); play(); } sx = null; });
  // "Uncover the other side": the model turns round, the page turns red, then we scroll on
  $('[data-reveal-back]', root)?.addEventListener('click', (e) => {
    e.preventDefault(); clearInterval(timer); root.classList.add('is-back');
    setTimeout(() => { $('#opening')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }, reduce ? 0 : 1100);
    setTimeout(() => { root.classList.remove('is-back'); play(); }, 4000);
  });
  set(); play();
}

/* ---------------- HIDDEN RECEIPT */
function receipt(root) {
  const b = $('.rc__card', root);
  $$('tbody tr', root).forEach((tr, k) => tr.style.setProperty('--k', k));
  b.addEventListener('click', () => {
    const open = !root.classList.contains('is-open');
    root.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open);
    $('.rc__hint', root).textContent = open ? T('Turn back', 'Lật lại') : T('Turn the tag', 'Lật mác giá');
  });
}

/* ---------------- OUTSIDE THE FRAME: drag the crop edge down */
function frame(root) {
  const view = $('.fr__view', root), h = $('.fr__handle', root);
  let r = 0, drag = false;
  const set = (v) => {
    r = Math.max(0, Math.min(1, v)); root.style.setProperty('--r', r.toFixed(3));
    h.setAttribute('aria-valuenow', Math.round(r * 100)); h.setAttribute('aria-valuetext', r > .98 ? T('Whole picture', 'Toàn bộ khung hình') : `${Math.round(r * 100)}% ${T('uncropped', 'đã mở')}`);
    if (r > .9) { root.classList.add('is-full'); root.style.setProperty('--r', 1); }
  };
  const fromY = (y) => { const b = view.getBoundingClientRect(); const top = b.top + b.height * .42; return (y - top) / (b.height * .58); };
  h.addEventListener('pointerdown', (e) => { drag = true; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', (e) => { if (drag) set(fromY(e.clientY)); });
  h.addEventListener('pointerup', () => { drag = false; if (r < .9) set(r); });
  h.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowRight'].includes(e.key)) { set(r + .1); e.preventDefault(); }
    if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { set(r - .1); e.preventDefault(); }
    if (e.key === 'End' || e.key === 'Enter' || e.key === ' ') { set(1); e.preventDefault(); }
  });
  $('[data-uncrop]', root)?.addEventListener('click', () => set(1));
}

/* ---------------- TRACE THE GARMENT */
function trace(root) {
  const track = $('.tr__track', root), items = $$('.tr__st', root), c = $('.tr__count', root);
  const upd = () => {
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 0 ? track.scrollLeft / max : 1;
    root.style.setProperty('--p', p.toFixed(3));
    const k = Math.min(items.length - 1, Math.round(p * (items.length - 1)));
    c.textContent = `${String(k + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  };
  track.addEventListener('scroll', upd, { passive: true });
  $$('[data-step]', root).forEach((b) => b.addEventListener('click', () => {
    track.scrollBy({ left: +b.dataset.step * (items[0].offsetWidth + 20), behavior: reduce ? 'auto' : 'smooth' });
  }));
  upd();
}

/* ---------------- SPEED: tapes extend when seen */
function speed(root) {
  $('.sp__again', root).addEventListener('click', () => { root.classList.remove('in'); void root.offsetWidth; setTimeout(() => root.classList.add('in'), 60); });
}

/* ---------------- ANTICIPATION LOOP */
async function loop(root) {
  const data = (await content()).loop, nodes = $$('.lp__node', root), text = $('.lp__text', root);
  let k = 0, t = null;
  const set = (i) => { k = i; nodes.forEach((n, j) => n.setAttribute('aria-pressed', j === i)); text.textContent = data[i].text; root.style.setProperty('--k', i + 1); };
  nodes.forEach((n, i) => n.addEventListener('click', () => { set(i); clearInterval(t); }));
  const run = () => { if (!reduce) t = setInterval(() => set((k + 1) % nodes.length), 2600); };
  onView(root, run);
  $('.lp__break', root).addEventListener('click', (e) => {
    clearInterval(t); root.classList.add('is-broken'); e.currentTarget.hidden = true; $('.lp__after', root).hidden = false;
    text.textContent = T('Paused. Nothing new arrives until you decide.', 'Đã dừng. Không có gì mới xuất hiện cho đến khi bạn quyết định.');
  });
  set(0);
}

/* ---------------- 48-HOUR RULE: reflection only, no score */
function fortyeight(root) {
  const qs = $$('.fe__q', root), done = $('.fe__done', root);
  const when = new Date(Date.now() + 48 * 3600e3);
  $('.fe__when', root).textContent = when.toLocaleDateString(T('en-GB', 'vi-VN'), { weekday: 'long', day: 'numeric', month: 'long' });
  let i = 0;
  const next = () => {
    qs[i].hidden = true; i += 1;
    if (i < qs.length) { qs[i].hidden = false; $('.fe__text', qs[i]).setAttribute('tabindex', '-1'); $('.fe__text', qs[i]).focus(); }
    else { done.hidden = false; $('.fe__time', root).textContent = '47:59'; }
  };
  qs.forEach((q) => {
    $$('.fe__ans button', q).forEach((b) => b.addEventListener('click', () => { $$('.fe__ans button', q).forEach((x) => x.setAttribute('aria-pressed', x === b)); setTimeout(next, reduce ? 0 : 350); }));
    $('.fe__skip', q).addEventListener('click', next);
  });
  $('.fe__again', root).addEventListener('click', () => { done.hidden = true; i = 0; qs.forEach((q, k) => { q.hidden = k > 0; $$('[aria-pressed]', q).forEach((x) => x.removeAttribute('aria-pressed')); }); $('.fe__time', root).textContent = '48:00'; });
}

/* ---------------- RED THREAD down the investigation: dashed (conceal) → solid (expose) → stitched (repair) */
function thread(root) {
  const main = $('main'), dots = $$('[data-thread-dot]');
  const [pa, pb, pc] = ['.thread__a', '.thread__b', '.thread__c'].map((s) => $(s, root));
  const clip = $('.thread__clip', root);
  const draw = () => {
    const mb = main.getBoundingClientRect();
    root.style.height = `${main.scrollHeight}px`;
    const pts = dots.map((d) => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - mb.left, r.top + r.height / 2 - mb.top]; });
    if (pts.length < 2) return;
    const seg = (a, b) => {
      let d = `M${a[0]} ${a[1]}`;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const y0 = a[1] + (b[1] - a[1]) * (s - 1) / steps, y1 = a[1] + (b[1] - a[1]) * s / steps;
        const x = a[0] + (s % 2 ? 1 : -1) * Math.min(30, innerWidth * .02);
        d += ` C${x} ${y0 + (y1 - y0) * .3} ${x} ${y0 + (y1 - y0) * .7} ${a[0]} ${y1}`;
      }
      return d;
    };
    const end = [pts[pts.length - 1][0], main.scrollHeight - 40];
    const all = [...pts, end];
    pa.setAttribute('d', all.slice(0, 3).map((p, i, a) => (i ? seg(a[i - 1], p).replace(/^M[^C]+/, '') : `M${p[0]} ${p[1]}`)).join(''));
    pb.setAttribute('d', all.slice(2, 5).map((p, i, a) => (i ? seg(a[i - 1], p).replace(/^M[^C]+/, '') : `M${p[0]} ${p[1]}`)).join(''));
    pc.setAttribute('d', all.slice(4).map((p, i, a) => (i ? seg(a[i - 1], p).replace(/^M[^C]+/, '') : `M${p[0]} ${p[1]}`)).join(''));
  };
  const reveal = () => { const y = scrollY + innerHeight * .7 - (main.getBoundingClientRect().top + scrollY); clip.setAttribute('height', reduce ? main.scrollHeight : Math.max(0, y)); };
  draw(); reveal();
  addEventListener('resize', () => { draw(); reveal(); });
  addEventListener('load', () => { draw(); reveal(); });
  addEventListener('scroll', reveal, { passive: true });
  new ResizeObserver(draw).observe(main);
}

/* ---------------- CAMPAIGN: filter + poster viewer with shareable #poster-NN */
async function gallery(root) {
  const posters = (await content()).posters, dlg = $('.pv'), items = $$('.gal__it', root);
  const chapters = Object.fromEntries($$('.gal__filters button', root).map((b) => [b.dataset.f, b.textContent]));
  $$('.gal__filters button', root).forEach((b) => b.addEventListener('click', () => {
    $$('.gal__filters button', root).forEach((x) => x.setAttribute('aria-pressed', x === b));
    items.forEach((it) => it.classList.toggle('is-off', b.dataset.f !== 'all' && !it.dataset.ch.split(' ').includes(b.dataset.f)));
  }));
  let cur = 0;
  const show = (id, push = true) => {
    cur = posters.findIndex((p) => p.id === id); if (cur < 0) return;
    const p = posters[cur];
    const im = $('.pv__art img', dlg); im.src = `${BASE}assets/posters/poster-${p.id}.webp`; im.alt = `${T('Poster', 'Poster')} ${p.id}: ${p.title}. ${p.subject}`;
    $('.pv__no', dlg).textContent = `[ Poster ${p.id} / 16 ]`;
    $('.pv__t', dlg).textContent = p.title;
    $('.pv__th', dlg).textContent = p.theme; $('.pv__su', dlg).textContent = p.subject;
    $('.pv__copy', dlg).textContent = p.copy; $('.pv__q', dlg).textContent = p.question;
    $('.pv__ch', dlg).innerHTML = p.chapter.map((c) => `<a href="${BASE}${VI ? 'vi/' : ''}investigation.html#${c}">${T('Read', 'Đọc')}: ${chapters[c]} →</a>`).join('<br>');
    const rel = posters.filter((x) => x.id !== p.id && x.chapter.some((c) => p.chapter.includes(c))).slice(0, 6);
    $('.pv__rel ul', dlg).innerHTML = rel.map((x) => `<li><button data-id="${x.id}" aria-label="Poster ${x.id}: ${x.title}"><img src="${BASE}assets/posters/poster-${x.id}-sm.webp" alt="" width="520" height="780"></button></li>`).join('');
    if (push) history.replaceState(null, '', `#poster-${p.id}`);
    if (!dlg.open) dlg.showModal();
    $('.pv__info', dlg).scrollTop = 0;
  };
  const close = () => { dlg.close(); history.replaceState(null, '', location.pathname); };
  root.addEventListener('click', (e) => { const a = e.target.closest('[data-open]'); if (!a) return; e.preventDefault(); show(a.dataset.open); });
  $('.pv__rel', dlg).addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) show(b.dataset.id); });
  $('.pv__prev', dlg).addEventListener('click', () => show(posters[(cur + 15) % 16].id));
  $('.pv__next', dlg).addEventListener('click', () => show(posters[(cur + 1) % 16].id));
  $('.pv__x', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') $('.pv__next', dlg).click(); if (e.key === 'ArrowLeft') $('.pv__prev', dlg).click(); });
  $('.pv__copylink', dlg).addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(location.href); e.target.textContent = T('Link copied', 'Đã sao chép link'); } catch { e.target.textContent = location.hash; }
    setTimeout(() => { e.target.textContent = T('Copy link', 'Sao chép link'); }, 1600);
  });
  const fromHash = () => { const m = location.hash.match(/^#poster-(\d\d)$/); if (m) show(m[1], false); };
  addEventListener('hashchange', fromHash); fromHash();
}

/* ---------------- SOCIAL: a ring of phone frames (V3 reference) */
function social(root) {
  const ring = $('.soc__ring', root), n = $$('.soc__card', root).length;
  let r = 0, t = null;
  const turn = (d) => { r += d; ring.style.setProperty('--rot', `${-r * 360 / n}deg`); };
  $$('[data-r]', root).forEach((b) => b.addEventListener('click', () => { clearInterval(t); turn(+b.dataset.r); }));
  if (!reduce) onView(root, () => { t = setInterval(() => turn(1), 2600); });
  let sx = null;
  ring.parentElement.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  ring.parentElement.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 30) { clearInterval(t); turn(e.clientX < sx ? 1 : -1); } sx = null; });
}

/* ---------------- ARCHIVE PILE: pick a spread up (V2 reference) */
function archive(root) {
  const items = $$('.arch__item', root), card = $('.arch__card', root), n = items.length;
  const name = (img) => (img.alt || T('Spread', 'Trang đôi')).replace(/,? layout render/i, '');
  const lay = (top) => {
    items.forEach((el, k) => {
      const o = (k - top + n) % n;
      const seed = (k * 37) % 11;
      el.style.setProperty('--x', `${(seed - 5) * 1.6 + (o ? o * 1.2 : 0)}%`);
      el.style.setProperty('--y', `${o ? (seed % 4) * 3 + o * 2.2 : 0}%`);
      el.style.setProperty('--rot', `${o ? (seed - 5) * 1.5 : -1}deg`);
      el.style.zIndex = n - o; el.classList.toggle('is-top', o === 0);
    });
    const img = $('img', items[top]);
    $('.arch__n', card).textContent = `[ ${String(top + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')} ]`;
    $('.arch__name', card).textContent = img.alt.replace(/^(Book|Sách), /, '');
    $('.arch__info', card).textContent = T('Click another spread to bring it forward, or enlarge this one.', 'Bấm vào trang khác để đưa lên trên, hoặc phóng to trang này.');
    $('.arch__open', card).dataset.zoom = img.src;
  };
  items.forEach((el, k) => el.addEventListener('click', () => lay(k)));
  $('.arch__open', card).addEventListener('click', () => {});
  lay(0);
}

/* ---------------- BOOK: chapter list with a floating preview, mechanism closed/open */
function chapters(root) {
  const f = $('.chs__float', root), im = $('img', f);
  if (!matchMedia('(hover: hover)').matches) return;
  $$('.chs__row', root).forEach((r) => {
    r.addEventListener('mouseenter', () => { im.src = r.dataset.img; f.classList.add('on'); });
    r.addEventListener('mouseleave', () => f.classList.remove('on'));
    r.addEventListener('mousemove', (e) => { f.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 120}px)`; });
  });
}
function mech(root) {
  $$('.mech__sw button', root).forEach((b) => b.addEventListener('click', () => {
    $$('.mech__sw button', root).forEach((x) => x.setAttribute('aria-pressed', x === b));
    root.classList.toggle('is-open', b.dataset.s === 'open');
  }));
}

/* ---------------- COST PER WEAR: price ÷ wears, the wheel turns with every wear */
function cpw(root) {
  const f = $('form', root), price = f.price, wears = f.wears, range = f.wr, out = $('.cpw__out b', root), err = $('.cpw__err', root), disc = $('.cpw__disc', root);
  const calc = () => {
    const p = Number(price.value), w = Number(wears.value);
    const bad = [];
    price.setAttribute('aria-invalid', !(p >= 0) || price.value === ''); wears.setAttribute('aria-invalid', !(w > 0));
    if (price.value === '' || !(p >= 0)) bad.push(T('Price cannot be negative or empty.', 'Giá không được để trống hoặc âm.'));
    if (!(w > 0)) bad.push(T('Number of wears must be more than zero.', 'Số lần mặc phải lớn hơn 0.'));
    err.hidden = !bad.length; err.textContent = bad.join(' ');
    if (bad.length) { out.textContent = '—'; return; }
    out.textContent = fmt(p / w);
    disc.style.setProperty('--rot', `${Math.min(w, 400) * 7.2}deg`);
    if (w <= 200) range.value = w;
  };
  [price, wears].forEach((x) => x.addEventListener('input', calc));
  range.addEventListener('input', () => { wears.value = range.value; calc(); });
  $$('[data-w]', root).forEach((b) => b.addEventListener('click', () => { price.value = 199000; wears.value = b.dataset.w; calc(); }));
  calc();
}

/* ---------------- EXAMINE YOUR GARMENT */
function examine(root) {
  const pts = $$('.ex__pt', root), li = $$('.ex__list li', root);
  const set = (i) => { pts.forEach((p, k) => p.setAttribute('aria-pressed', k === i)); li.forEach((l, k) => l.classList.toggle('on', k === i)); };
  pts.forEach((p, i) => p.addEventListener('click', () => { set(i); if (innerWidth < 900) li[i].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
  li.forEach((l, i) => l.addEventListener('click', () => set(i)));
}

/* ---------------- RE:WEAR: paper layers drift at different speeds (V4 reference) */
function scrap(root) {
  if (reduce) return;
  const ls = $$('[data-depth]', root);
  const run = () => { const y = scrollY; ls.forEach((l) => l.style.setProperty('--sy', (-y * l.dataset.depth).toFixed(1))); };
  addEventListener('scroll', run, { passive: true }); run();
}

let _c;
function content() { return (_c ||= fetch(BASE + (VI ? 'vi/' : '') + 'content.json').then((r) => r.json())); }

const evidence = (el) => import('./evidence.js').then((m) => m.init(el));
const MODULES = { hero, receipt, frame, trace, speed, loop, fortyeight, evidence, gallery, social, archive, chapters, mech, cpw, examine, scrap };
chrome();
$$('[data-module]').forEach((el) => { try { MODULES[el.dataset.module]?.(el); } catch (e) { console.error(el.dataset.module, e); } });
