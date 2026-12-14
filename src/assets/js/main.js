/* Shared interactions for every page.
   Each feature is a small self-contained function; delete one line in init() to switch it off. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- Butterfly cursor: follows with lag, banks into the direction of travel ---------- */
  function cursor() {
    const el = $('.cursor');
    if (!el || !fine) return;
    document.documentElement.classList.add('has-cursor');
    const label = $('.cursor__label', el);
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, rot = 0, idle = 0;
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; idle = 0; }, { passive: true });
    addEventListener('pointerdown', () => el.classList.add('is-down'));
    addEventListener('pointerup', () => el.classList.remove('is-down'));
    document.addEventListener('pointerleave', () => (el.style.opacity = 0));
    document.addEventListener('pointerenter', () => (el.style.opacity = 1));

    const k = reduce ? 1 : 0.2;
    (function loop() {
      const dx = tx - x, dy = ty - y;
      x += dx * k; y += dy * k;
      const speed = Math.hypot(dx, dy);
      const target = Math.max(-35, Math.min(35, dx * 0.6));
      rot += (target - rot) * 0.15;
      idle++;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.style.setProperty('--rot', `${rot}deg`);
      el.style.setProperty('--flap', speed > 1.5 || idle < 30 ? 'running' : 'paused');
      requestAnimationFrame(loop);
    })();

    // Contextual label + colour per element.
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('a, button, [role="button"], [data-cursor]');
      if (!t) return;
      el.classList.add('is-hover');
      label.textContent = t.dataset.cursor || '';
      label.style.display = t.dataset.cursor ? '' : 'none';
    });
    document.addEventListener('pointerout', (e) => {
      const t = e.target.closest('a, button, [role="button"], [data-cursor]');
      if (t && !t.contains(e.relatedTarget)) el.classList.remove('is-hover');
    });
  }

  /* ---------- Page transitions: magenta panel wipes in, page changes, panel wipes out ---------- */
  function transitions() {
    const t = $('.transition');
    if (!t || reduce) return;
    const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
      set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
      del: (k) => { try { sessionStorage.removeItem(k); } catch {} } };
    if (ss.get('bn-transition')) {
      ss.del('bn-transition');
      t.classList.add('is-entering');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        t.classList.add('is-entered');
        setTimeout(() => t.classList.remove('is-entering', 'is-entered'), 800);
      }));
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.protocol.startsWith('mailto')) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      closeMenu?.();
      t.classList.add('is-leaving');
      ss.set('bn-transition', '1');
      setTimeout(() => (location.href = url.href), 520);
    });
    // Restore state when coming back via the browser's back button.
    addEventListener('pageshow', (e) => { if (e.persisted) t.classList.remove('is-leaving'); });
  }

  /* ---------- Mascot menu: full-screen overlay with colour shift per hovered link ---------- */
  let closeMenu;
  function menu() {
    const btn = $('.menu-btn');
    const m = $('#menu');
    if (!btn || !m) return;
    const items = $$('.menu__item', m);
    const open = () => {
      m.hidden = false;
      requestAnimationFrame(() => m.classList.add('is-open'));
      btn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
      $('a', m)?.focus({ preventScroll: true });
    };
    closeMenu = () => {
      if (!m.classList.contains('is-open')) return;
      m.classList.remove('is-open');
      m.removeAttribute('data-hover');
      btn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      setTimeout(() => (m.hidden = true), 700);
      btn.focus({ preventScroll: true });
    };
    btn.addEventListener('click', open);
    $('.menu__close', m).addEventListener('click', closeMenu);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
      if (e.key === 'Tab' && m.classList.contains('is-open')) {
        const f = $$('a, button', m);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    items.forEach((li) => {
      const a = $('a', li);
      const on = () => m.setAttribute('data-hover', li.dataset.color);
      a.addEventListener('pointerenter', on);
      // keyboard focus recolours the menu; the automatic focus when the menu opens by mouse does not
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) on(); });
    });
    $('.menu__list', m).addEventListener('pointerleave', () => m.removeAttribute('data-hover'));
  }

  /* ---------- Header gets a solid backdrop once content scrolls under it ---------- */
  function header() {
    const h = $('.header');
    const hero = $('.journey');
    const update = () => {
      const limit = hero ? hero.offsetHeight - innerHeight * 0.5 : 20;
      h.classList.toggle('is-solid', scrollY > limit);
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- Mark the current page in the nav ---------- */
  function currentNav() {
    const here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
    $$('.header__nav a').forEach((a) => {
      const p = new URL(a.href).pathname.replace(/\.html$/, '');
      if (here === p || (p.endsWith('/work') && here.includes('/work/'))) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- Scroll reveal ---------- */
  function reveal() {
    const els = $$('.section-head, .card, .trait, .manual__card, .gallery__item, .project__body, .contact__actions, .socials');
    els.forEach((el) => el.setAttribute('data-reveal', ''));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Intro statement: words light up as you scroll ---------- */
  function words() {
    const el = $('[data-words]');
    if (!el) return;
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', el);
    const update = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      const n = Math.round(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle('is-on', i < n));
    };
    addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- Work filters ---------- */
  function filters() {
    const chips = $$('.chip');
    if (!chips.length) return;
    const cards = $$('.bento--all .card');
    chips.forEach((c) => c.addEventListener('click', () => {
      chips.forEach((x) => { x.classList.toggle('is-active', x === c); x.setAttribute('aria-pressed', x === c); });
      const f = c.dataset.filter;
      let i = 0;
      cards.forEach((card) => {
        const show = f === 'all' || card.dataset.category === f;
        card.classList.toggle('is-hidden', !show);
        card.classList.remove('is-in');
        if (show) { card.style.setProperty('--i', i++); void card.offsetWidth; card.classList.add('is-in'); }
      });
    }));
  }

  /* ---------- About: shuffle the photo stack ---------- */
  function stack() {
    const s = $('.stack');
    if (!s) return;
    const shuffle = () => {
      if (s.classList.contains('is-shuffling')) return;
      s.classList.add('is-shuffling');
      setTimeout(() => {
        s.appendChild(s.firstElementChild);
        $$('.stack__img', s).forEach((img, k) => img.style.setProperty('--k', k));
        s.classList.remove('is-shuffling');
      }, reduce ? 0 : 380);
    };
    s.addEventListener('click', shuffle);
    s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shuffle(); } });
  }

  /* ---------- Contact: copy email ---------- */
  function copy() {
    $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { location.href = `mailto:${b.dataset.copy}`; return; }
      b.classList.add('is-copied');
      setTimeout(() => b.classList.remove('is-copied'), 1600);
    }));
  }

  /* ---------- Mini game: catch 3 butterflies hidden on the homepage ---------- */
  function game() {
    const counter = $('.collect');
    if (!counter) return;
    const count = $('.collect__count', counter);
    const toast = $('.toast');
    let caught = new Set(store.get('bn-caught') || []);
    const render = () => {
      count.textContent = caught.size;
      counter.classList.toggle('is-done', caught.size >= 3);
      $$('[data-catch]').forEach((b) => { if (caught.has(b.dataset.catch)) b.remove(); });
    };
    const say = (msg) => {
      toast.textContent = msg;
      toast.classList.add('is-on');
      clearTimeout(say.t);
      say.t = setTimeout(() => toast.classList.remove('is-on'), 2600);
    };
    $$('[data-catch]').forEach((b) => b.addEventListener('click', () => {
      caught.add(b.dataset.catch);
      store.set('bn-caught', [...caught]);
      b.classList.add('is-caught');
      counter.classList.remove('is-bump'); void counter.offsetWidth; counter.classList.add('is-bump');
      count.textContent = caught.size;
      if (caught.size >= 3) { counter.classList.add('is-done'); say('All 3 caught — limited edition unlocked!'); rain(); }
      else say(`Butterfly caught · ${caught.size}/3`);
      setTimeout(() => b.remove(), 900);
    }));
    counter.addEventListener('click', () => {
      if (caught.size >= 3) { rain(); say('You already own the limited edition ✦'); }
      else say(`${3 - caught.size} butterfl${3 - caught.size > 1 ? 'ies' : 'y'} still hiding on the homepage`);
    });
    render();
  }
  function rain() {
    if (reduce) return;
    const base = window.__ASSETS__ || 'assets/';
    const imgs = ['sticker_pink', 'sticker_green', 'sticker_yellow'];
    for (let i = 0; i < 18; i++) {
      const img = new Image();
      img.src = `${base}img/ui/${imgs[i % 3]}.webp`;
      img.className = 'confetti';
      img.alt = '';
      img.style.left = `${Math.random() * 95}vw`;
      img.style.animationDelay = `${Math.random() * 0.6}s`;
      img.style.setProperty('--r', `${(Math.random() - 0.5) * 720}deg`);
      img.addEventListener('animationend', () => img.remove());
      document.body.appendChild(img);
    }
  }

  /* Typesetting rule: never leave one word alone on the last line of a paragraph or heading.
     The last space of each text block becomes a no-break space (CSS text-wrap: pretty does the rest). */
  function noOrphans() {
    document.querySelectorAll('main p, main li, main h1, main h2, main h3, main figcaption, .menu p').forEach((el) => {
      if (el.closest('.sk, .hw-ticker, .archive__tape, .j-echo, .works__bg')) return;
      if (el.textContent.trim().split(/\s+/).length < 3) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let last = null, n;
      while ((n = walker.nextNode())) if (/\S\s+\S/.test(n.nodeValue) || (/\s/.test(n.nodeValue) && n.nodeValue.trim())) last = n;
      if (!last) return;
      last.nodeValue = last.nodeValue.replace(/ +([^ ]+)$/, '\u00A0$1'); // spaces only: keeps intended line breaks
    });
    // words of one or two letters ("a", "of", "to", "&") never end a line: they move down with the next word
    document.querySelectorAll('main p, main li, main h1, main h2, main h3, main figcaption, .menu p').forEach((el) => {
      if (el.closest('.sk, .hw-ticker, .archive__tape, .j-echo, .works__bg')) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) n.nodeValue = n.nodeValue.replace(/(^|[\s\u00A0])([\p{L}\d&]{1,2}) +(?=\S)/gu, '$1$2\u00A0');
    });
  }

  function init() {
    noOrphans();
    cursor();
    menu();
    transitions();
    header();
    currentNav();
    reveal();
    words();
    filters();
    stack();
    copy();
    game();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
