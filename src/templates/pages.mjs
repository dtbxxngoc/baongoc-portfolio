import fs from 'node:fs';
// Page templates. Every page is a plain function of the content JSON,
// so adding a project to content/projects.json creates its page automatically.

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Inline an SVG file, scoping its internal class names so several SVGs can live on one page.
const inlineSvg = (raw, id, attrs = '') =>
  raw
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/cls-(\d+)/g, `${id}-$1`)
    .replace(/<svg /, `<svg ${attrs} `);

export function pages({ site, projects, clean, svg }) {
  // Relative link builder: works on Vercel, in local previews and in any sub-folder host.
  const link = (depth) => (target) => {
    const up = '../'.repeat(depth);
    if (target === 'index') return clean ? up || './' : `${up}index.html`;
    return `${up}${target}${clean ? '' : '.html'}`;
  };
  const asset = (depth) => (p) => `${'../'.repeat(depth)}assets/${p}`;

  const logo = inlineSvg(svg('logo-lockup'), 'lg', 'class="logo-svg" role="img" aria-label="Bao Ngoc — Designed to dominate"');
  const BUILD = Date.now().toString(36);
  // outer contour of the BN symbol: the 'look closer' window on project pages
  const logoShape = (svg('logo-mask').match(/ d="([^"]+)"/) || [])[1] || '';
  const butterflyPath = (svg('butterfly-pink').match(/<path[^>]*?d="([^"]+)"/) || [])[1];
  const butterfly = (cls = '') =>
    `<svg class="${cls}" viewBox="0 0 966 965" aria-hidden="true"><path d="${butterflyPath}"/></svg>`;

  const MASCOT_SIZE = (() => {
    const out = {};
    for (const n of ['01', '02', '03', '04', '05', '06']) {
      try {
        const b = fs.readFileSync(new URL(`../assets/img/editions/doll2d-${n}.webp`, import.meta.url));
        // VP8X header: canvas width/height (24-bit, minus one) at bytes 24–29
        if (b.toString('ascii', 12, 16) === 'VP8X') out[`doll2d-${n}`] = [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      } catch (e) { /* fall back to the default proportions */ }
    }
    return out;
  })();
  // ABOUT — "Identity Unboxed": one doll-box component, six data-driven editions.
  // The edition shown first (data.default) is rendered on the server so it works without JS;
  // about.js swaps every part in place from the JSON below.
  const identityUnboxed = (d, A) => {
    const E = d.editions, cur = E[d.default], n = E.length;
    const pad2 = (k) => String(k).padStart(2, '0');
    const crop = (src, it) => `style="--src:url('${src}');--x:${it.x};--y:${it.y};--z:${it.z}"`;
    const mascotSrc = (e) => A(`img/editions/${e.mascot}.webp`);
    const cssSrc = (e) => `../img/editions/${e.mascot}.webp`; // url() in a CSS variable resolves against about.css
    const photoSrc = (e) => A(`img/${e.photo}.webp`);
    const elSrc = (it) => A(`img/${it.img}.webp`);
    const thumbStyle = (e) => { const [w, h] = MASCOT_SIZE[e.mascot] || [990, 1400]; return `--ar:${(h / w).toFixed(4)};--eye:${e.eye || 0.34}`; };
    const pal = (e) => `--bg:${e.palette.bg};--panel:${e.palette.panel};--ac:${e.palette.accent};--ink:${e.palette.ink}`;
    const data = E.map((e) => ({ ...e, mascotSrc: mascotSrc(e), photoSrc: photoSrc(e), inventory: e.inventory.map((it) => ({ ...it, src: elSrc(it) })) }));
    const moodList = (e) => (e.mood || []).map((w, i) => `<li style="--i:${i}">${esc(w)}</li>`).join('');
    const item = (it, i, e) => `<li class="iu__item" style="--i:${i}"><span class="iu__item-frame"><img src="${elSrc(it)}" alt="${esc(it.name)}" loading="lazy"><span class="iu__word" aria-hidden="true">${esc((e.mood || [])[i] || '')}</span></span></li>`;
    const star = '<svg class="iu-star" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z"/></svg>';
    return `
<!-- INTRO -->
<section class="me" aria-labelledby="me-title">
  <p class="me__label">${esc(d.collection)} · Vol. 01</p>
  <h1 class="me__title" id="me-title" aria-label="${esc(d.intro.title)}"><span>Me, in</span><span>every form.</span></h1>
  <p class="me__p me__p--l">${esc(d.intro.text[0])}</p>
  <div class="me__p me__p--r"><p>${esc(d.intro.text[1])}</p><a class="me__cue" href="#identity">${esc(d.intro.cue)} <span aria-hidden="true">↓</span></a></div>
</section>

<!-- IDENTITY UNBOXED — a doll packaging card: item rail, profile card with heart pages, a diorama room -->
<section class="iu" id="identity" aria-label="${esc(d.title)} — ${esc(d.collection)}">
  <div class="iu__box">
    <span class="iu__handle" aria-hidden="true"></span>
    <header class="iu__top">
      <div class="iu__brand">
        <p class="iu__collection">${esc(d.collection)}</p>
        <h2 class="iu__title">${esc(d.title)}</h2>
      </div>
      <p class="iu__tagline">${esc(d.tagline)}</p>
    </header>
    <p class="iu__badge"><span>Edition</span><strong data-f="num">${cur.number}</strong><span>of ${pad2(n)}</span></p>

    <div class="iu__window" style="${pal(cur)}">
      <ul class="iu__inv" data-f="inventory" aria-label="Inventory">${cur.inventory.map((it, i) => item(it, i, cur)).join('')}</ul>

      <div class="iu__panel">
        <div class="iu__head">
          <div>
            <p class="iu__ed">Edition <span data-f="num">${cur.number}</span> / ${pad2(n)}</p>
            <h3 class="iu__name" data-f="name" aria-live="polite">${esc(cur.name)}</h3>
            <p class="iu__line" data-f="tagline">${esc(cur.tagline)}</p>
          </div>
          <div class="iu__arrows">
            <button class="iu__arrow iu__arrow--prev" type="button" aria-label="Previous edition"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1 3 6l5 5"/></svg></button>
            <button class="iu__arrow iu__arrow--next" type="button" aria-label="Next edition"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m4 1 5 5-5 5"/></svg></button>
          </div>
        </div>
        <div class="iu__pages">
          <section class="iu__page is-on" data-page="about" aria-label="About me">
            <p class="iu__page-tag">About me</p>
            <p class="iu__desc" data-f="desc">${esc(cur.short || cur.desc)}</p>
            <ul class="iu__chips" data-f="mood" aria-label="Mood">${moodList(cur)}</ul>
            <dl class="iu__facts">
              <div><dt>Style</dt><dd data-f="style">${esc(cur.style)}</dd></div>
              <div><dt>Energy</dt><dd data-f="energy">${esc(cur.energy)}</dd></div>
              <div><dt>Signature</dt><dd data-f="signature">${esc(cur.signature)}</dd></div>
            </dl>
          </section>
          <section class="iu__page" data-page="photo" aria-label="Real me" hidden>
            <p class="iu__page-tag">Real me</p>
            <figure class="iu__photo"><div class="iu__card"><img class="is-on" data-f="photo" src="${photoSrc(cur)}" alt="${esc(site.fullName)} — ${esc(cur.name)} look" width="1100" height="1100"></div></figure>
          </section>
          <section class="iu__page" data-page="mood" aria-label="Mood" hidden>
            <p class="iu__page-tag">Mood</p>
            <ul class="iu__mood" data-f="mood">${moodList(cur)}</ul>
          </section>
        </div>
      </div>

      <div class="iu__stage">
        <div class="iu__room">
          <span class="iu__wall iu__wall--back" aria-hidden="true"></span>
          <span class="iu__wall iu__wall--ceil" aria-hidden="true"></span>
          <span class="iu__wall iu__wall--floor" aria-hidden="true"></span>
          <span class="iu__wall iu__wall--left" aria-hidden="true"></span>
          <span class="iu__wall iu__wall--right" aria-hidden="true"></span>
          <div class="iu__doll"><img class="iu__mascot is-on" data-f="mascot" src="${mascotSrc(cur)}" alt="${esc(cur.name)} — 2D mascot of ${esc(site.fullName)}" width="990" height="1400"></div>
        </div>
        <span class="iu__glare" aria-hidden="true"></span>
        <p class="iu__hint" aria-hidden="true">Swipe to switch</p>
      </div>

      <div class="iu__hearts" role="tablist" aria-label="Profile pages">
        ${[['about', 'About me'], ['photo', 'Real me'], ['mood', 'Mood']].map(([k, l], i) => `<button class="iu__heart${i ? '' : ' is-on'}" type="button" role="tab" aria-selected="${!i}" data-page="${k}" aria-label="${l}"><svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21S1 14.3 1 7.2C1 3.7 3.6 1 6.9 1c2.1 0 3.9 1.1 5.1 2.9C13.2 2.1 15 1 17.1 1 20.4 1 23 3.7 23 7.2 23 14.3 12 21 12 21Z"/></svg></button>`).join('')}
      </div>
    </div>

    <footer class="iu__select">
      <p class="iu__select-label">${esc(d.select)}</p>
      <div class="iu__thumbs" role="tablist" aria-label="${esc(d.select)}">${E.map((e, k) => `<button class="iu__thumb${k === d.default ? ' is-active' : ''}" type="button" role="tab" aria-selected="${k === d.default}" tabindex="${k === d.default ? 0 : -1}" data-k="${k}" aria-label="Edition ${e.number} — ${esc(e.name)}" style="--hc:${['#E63D85', '#82C841', '#5299D3', '#45A148', '#F8E74B', '#F5A623'][k % 6]};${thumbStyle(e)}"><span class="iu__thumb-face" aria-hidden="true"><img src="${mascotSrc(e)}" alt="" loading="lazy"></span></button>`).join('')}</div>
    </footer>
    ${star.replace('iu-star', 'iu-star iu-star--a')}${star.replace('iu-star', 'iu-star iu-star--b')}${star.replace('iu-star', 'iu-star iu-star--c')}
  </div>
  <script type="application/json" id="iu-data">${JSON.stringify({ default: d.default, editions: data }).replace(/</g, '\\u003c')}</script>
</section>

<!-- CLOSING -->
<section class="allme" aria-labelledby="allme-title">
  <p class="allme__label">${esc(d.closing.label)}</p>
  <h2 class="allme__title" id="allme-title" aria-label="${esc(d.closing.lines.join(' '))}">${d.closing.lines.map((l, k) => `<span class="allme__l allme__l--${k}" aria-hidden="true">${[...l].map((ch, c) => (ch === ' ' ? ' ' : `<span class="allme__c" style="--c:${c};--i:${k}">${esc(ch)}</span>`)).join('')}</span>`).join('')}</h2>
</section>`;
  };

  // The closing contact block (home + project pages): wing lit by the cursor, letters lean in.
  const contactRow = (cls = 'hcontact__row rv') => {
    const h = site.home;
    return `  <div class="${cls}">
    <ul class="hcontact__links">
      ${site.socials.map((so) => `<li><a href="${esc(so.url)}" target="_blank" rel="noopener">${esc(so.label)}</a></li>`).join('')}
      <li><a href="mailto:${esc(site.email)}">Email</a></li>
    </ul>
    <p class="hcontact__tag">${esc(h.contact.tagline)}</p>
    <p class="hcontact__copy">${esc(h.contact.copyright)}</p>
  </div>`;
  };
  const contactBlock = (L, extra = '', ctaHref = null, row = true) => {
    const h = site.home;
    return `<section class="hcontact${extra}" aria-label="Contact">
  <div class="hcontact__bg" aria-hidden="true"></div>
  <div class="hcontact__glow" aria-hidden="true"></div>
  <h2 class="hcontact__title" aria-label="${esc(h.contact.title.join(' '))}">${h.contact.title
    .map((line) => `<span class="hl" aria-hidden="true">${line.split(' ').map((w) => `<span class="hw${w.toLowerCase() === h.contact.accent.toLowerCase() ? ' is-accent' : ''}">${[...w].map((ch) => `<span class="ch">${esc(ch)}</span>`).join('')}</span>`).join(' ')}</span>`)
    .join('')}</h2>
  <p class="hcontact__text rv">${esc(h.contact.text)}</p>
  <a class="hcontact__cta" href="${ctaHref || L('contact')}" data-cursor="Say hi">${esc(h.contact.cta)} <svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5"/></svg></a>
${row ? contactRow() : ''}
</section>`;
  };

  const layout = ({ depth, path, title, description, body, pageClass, scripts = [], styles = [] }) => {
    const L = link(depth);
    const A = asset(depth);
    // Home is reached from the BN logo, so the menu lists the three other pages only
    const nav = [
      ['work', 'Work', 'sticker_wow_green'],
      ['about', 'About', 'sticker_think_yellow'],
      ['contact', 'Contact', 'sticker_shrug_blue'],
    ];
    // each item glows in its sticker's colour; on hover the page turns to the next colour in the set
    const navColors = ['green', 'yellow', 'blue'];
    return {
      path,
      html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="A personal design portfolio styled as a collectible doll box in hot pink, yellow and baby blue. A 3D doll mascot turns as you scroll the homepage, packaging labels lock in around her, and bento cards lead to project case studies. Includes a sticker menu, a butterfly cursor and a catch-the-butterflies mini game.">
<meta name="description" content="${esc(description || site.seo.description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description || site.seo.description)}">
<meta name="theme-color" content="#E63D85">
<link rel="icon" href="${A('svg/symbol-pink.svg')}" type="image/svg+xml">
<link rel="preload" href="${A('fonts/monument-ultrabold.woff')}" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${A('css/main.css')}?v=${BUILD}">
${styles.map((s) => `<link rel="stylesheet" href="${A(`css/${s}`)}?v=${BUILD}">`).join('\n')}
</head>
<body class="${pageClass}">
<a class="skip" href="#main">Skip to content</a>

<div class="transition" aria-hidden="true">
  <div class="transition__panel">${butterfly('transition__fly')}</div>
</div>

<div class="cursor" aria-hidden="true">${butterfly('cursor__fly')}<span class="cursor__label"></span></div>

<header class="header">
  <div class="header__left">
    <a class="header__symbol" href="${L('index')}" aria-label="Bao Ngoc — home">${inlineSvg(svg('symbol-pink'), 'hs', 'aria-hidden="true"')}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" data-cursor="Menu">
      <img src="${A('img/home/lips.webp')}" alt="" width="94" height="74">
      <span class="sr-only">Menu</span>
    </button>
  </div>
  <nav class="header__nav" aria-label="Main">
    <a href="${L('work')}" class="pill">Work</a>
    <a href="${L('about')}" class="pill">About</a>
    <a href="${L('contact')}" class="pill">Contact</a>
  </nav>
  <div class="header__right">
    <button class="collect" type="button" aria-live="polite" aria-label="Butterfly hunt: butterflies caught" data-tip="Mini game — 3 butterflies are hiding around the site. Click them to catch them all.">
      ${butterfly('collect__icon')}<span class="collect__label">Caught</span><span class="collect__count">0</span><span class="collect__total">/3</span>
    </button>
  </div>
</header>

<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="menu__bg"></div>
  <ul class="menu__list">
    ${nav
      .map(
        ([t, label, sticker], i) => `<li class="menu__item" data-color="${navColors[i]}">
      <a href="${L(t)}"><img class="menu__sticker" src="${A(`img/ui/${sticker}.webp`)}" alt="" width="110" height="110"><span class="menu__num">0${i + 1}</span><span class="menu__label">${label}</span></a>
    </li>`
      )
      .join('\n    ')}
  </ul>
  <div class="menu__foot">
    <span>${esc(site.tagline)}</span>
    <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
  </div>
  <button class="menu__close" type="button">Close ✕</button>
</div>

<main id="main">
${body}
</main>

<footer class="footer">
  <div class="footer__cta">
    <p class="eyebrow">Got a brief?</p>
    <a class="footer__big" href="${L('contact')}" data-cursor="Say hi">${esc(site.home.ctaTitle)}</a>
  </div>
  <div class="footer__row">
    <a class="footer__logo" href="${L('index')}" aria-label="Home">${inlineSvg(svg('symbol-green-pink'), 'fs', 'aria-hidden="true"')}</a>
    <ul class="footer__links">
      <li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
      ${site.socials.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></li>`).join('')}
    </ul>
    <p class="footer__note">© 2026 ${esc(site.fullName)} · ${esc(site.location)}</p>
  </div>
</footer>

<div class="toast" role="status" aria-live="polite"></div>

<div class="gate" aria-hidden="true">
  <img src="${A('img/ui/sticker_pink.webp')}" alt="" width="160" height="160">
  <p class="gate__title">Best viewed on a laptop</p>
  <p>This portfolio is designed for larger screens. Please open it on a laptop or desktop.</p>
</div>

<script>window.__ASSETS__=${JSON.stringify(A(''))};</script>
<script src="${A('js/main.js')}?v=${BUILD}" defer></script>
${scripts.map((s) => `<script src="${A(`js/${s}`)}?v=${BUILD}" defer></script>`).join('\n')}
</body>
</html>
`,
    };
  };

  const card = (p, depth, i, extra = '') => {
    const L = link(depth);
    const A = asset(depth);
    return `<a class="card card--${p.color} ${extra}" href="${L(`work/${p.slug}`)}" data-cursor="View" data-category="${esc(p.category)}" style="--i:${i}">
  <div class="card__media"><img src="${A(`img/projects/${p.cover}`)}" alt="${esc(p.title)} — ${esc(p.subtitle || p.category)}" loading="lazy"></div>
  <div class="card__meta">
    <span class="card__num">${String(i + 1).padStart(2, '0')}</span>
    <h3 class="card__title">${esc(p.title)}</h3>
    <p class="card__sub">${esc(p.subtitle || '')}</p>
    <ul class="card__tags">${[...new Set([p.category, ...(p.tags || [])])].slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <span class="card__arrow" aria-hidden="true">↗</span>
  </div>
</a>`;
  };

  const marquee = (words) => {
    const row = words.map((w) => `<span>${esc(w)}</span>${butterfly('marquee__fly')}`).join('');
    return `<div class="marquee" aria-hidden="true"><div class="marquee__track">${row}${row}${row}${row}</div></div>`;
  };

  // A hidden collectible butterfly for the mini-game.
  const collectible = (id, cls) => `<button class="catch ${cls}" type="button" data-catch="${id}" aria-label="Catch the butterfly">${butterfly()}</button>`;

  const out = [];

  // ---------- HOME ----------
  {
    const depth = 0;
    const L = link(depth);
    const A = asset(depth);
    const h = site.home;
    const mascot2d = A('svg/mascot-full.svg');
    const wallText = (t, n = 6) => Array.from({ length: n }, () => `<span>${esc(t)}</span>`).join('');
    const strip = (text, align = 'right', extra = '') =>
      `<span class="strip strip--${align} ${extra}"><span class="strip__fill"></span>${text ? `<span class="strip__text">${esc(text)}</span>` : ''}</span>`;
    const [r1, r2, r3] = h.hello.rows;
    const extrude = (t, cls = '') => `<span class="ex ${cls}" data-text="${esc(t)}">${esc(t)}</span>`;
    const skDesc = (k) => (k.dv && k.d ? `<span class="sk__d">${esc(k.d)}</span>` : '');
    const featured = (h.homeWorks || []).map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);
    const works = featured.length ? featured : projects.slice(0, 4);

    out.push(
      layout({
        depth,
        path: 'index.html',
        title: site.seo.title,
        pageClass: 'page-home',
        scripts: ['sound.js', 'home.js'],
        styles: ['home.css'],
        body: `
<!-- DOLL BOX JOURNEY — one pinned viewport, one scroll timeline.
     Stage 0 box → 1 enter + HELLO (back wall) → 2 BASED IN HANOI (right wall) → 3 skills (left wall) -->
<button class="sound-btn" type="button" aria-pressed="true" aria-label="Sound on"><span class="sound-btn__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sound-btn__label">Sound</span></button>
<section class="journey" aria-label="Doll box intro">
  <h1 class="sr-only">Hello, I'm Bao Ngoc — ${esc(site.role)}. ${esc(h.based.join('. '))}.</h1>
  <div class="journey__stage">
    <div class="j-bg" aria-hidden="true"></div>
    <div class="j-scene" aria-hidden="true">
      <div class="j-world">
        <!-- outside of the box: cardboard sides give the package real depth -->
        <div class="j-out j-out--left"></div>
        <div class="j-out j-out--right"></div>
        <div class="j-out j-out--top"></div>
        <div class="j-out j-out--bottom"></div>
        <!-- inside of the box -->
        <div class="j-face j-face--back">
          <div class="j-light"></div>
          <div class="hello-wall">
            <div class="hw-row"><span class="hw-word">HELLO,</span><span class="hw-bar"></span></div>
            <div class="hw-row"><span class="hw-bar"></span><span class="hw-word">I'M</span></div>
            <div class="hw-row"><span class="hw-word">BAO</span><span class="hw-bar hw-bar--m"></span><span class="hw-word">NGOC</span></div>
          </div>
          <div class="hw-ticker"><div class="hw-ticker__track"><span>${esc(h.hello.marquee)} ${esc(h.hello.marquee)} </span><span>${esc(h.hello.marquee)} ${esc(h.hello.marquee)} </span></div></div>
        </div>
        ${'<div class="j-slice j-slice--r" style="--i:0"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:1"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:2"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:3"><div class="j-light"></div></div>'}
        <div class="j-face j-face--right">
          <p class="based-wall">${h.based.map((b) => `<span>${esc(b)}</span>`).join('')}</p>
          <p class="pres-label">${esc(h.presence.label)}</p>
          <p class="pres-support">${h.presence.lines.map((l) => `<span>${esc(l)}</span>`).join('')}<strong>${esc(h.presence.accent)}</strong><em>${esc(h.presence.availability)}</em></p>
        </div>
        ${'<div class="j-slice j-slice--l" style="--i:0"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:1"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:2"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:3"><div class="j-light"></div></div>'}
        <div class="j-face j-face--left">
          <ul class="skills-wall">
            ${h.skills.filter((k) => !k.front).map((k) => `<li class="sk sk--${k.a}" data-x="${k.x}" data-y="${k.y}" style="--s:${k.s}">${skDesc(k)}${esc(k.t)}</li>`).join('\n            ')}
          </ul>
        </div>
        <div class="j-face j-face--top"></div>
        <div class="j-face j-face--bottom"></div>
        <!-- front of the box -->
        <div class="j-frame j-frame--t"></div><div class="j-frame j-frame--b"></div><div class="j-frame j-frame--l"></div><div class="j-frame j-frame--r"></div>
      </div>
    </div>
    <canvas class="j-mascot" width="1040" height="1080" role="img" aria-label="3D mascot of Bao Ngoc"></canvas>
    <div class="j-scene j-scene--front" aria-hidden="true">
      <div class="j-world">
        <div class="j-plastic"><span></span></div>
        <div class="j-plate">${inlineSvg(svg('plate-white'), 'pw', 'role="img" aria-label="Bao Ngoc — Designed to dominate"')}</div>
      </div>
    </div>
    <ul class="skills-front" aria-hidden="true">
      ${h.skills.filter((k) => k.front).map((k) => `<li class="sk sk--front sk--${k.a}${k.pin ? ` sk--pin${k.pin}` : ''}" style="--x:${k.x};--y:${k.y};--s:${k.s}">${skDesc(k)}${esc(k.t)}</li>`).join('\n      ')}
    </ul>
    <div class="j-flat" aria-hidden="true">
      <p class="jf-based"><small>${esc(h.presence.label)}</small>${h.based.map((b) => `<span>${esc(b)}</span>`).join('')}</p>
      <p class="jf-support">${h.presence.lines.map((l) => `<span>${esc(l)}</span>`).join('')}<strong>${esc(h.presence.accent)}</strong><em>${esc(h.presence.availability)}</em></p>
      <ul class="jf-skills">${h.skills.filter((k) => !k.front).map((k) => `<li class="sk--${k.a}" style="--x:${k.x};--y:${k.y};--s:${k.s}">${skDesc(k)}${esc(k.t)}</li>`).join('')}</ul>
    </div>
    <div class="j-copy j-copy--id">
      <p class="j-copy__label">${esc(h.identity.label)}</p>
      <p class="j-copy__title">${esc(h.identity.title)}</p>
      <p class="j-copy__sub">${esc(h.identity.sub)}</p>
      <a class="j-copy__cta" href="${L(h.identity.ctaLink)}" data-cursor="About">${esc(h.identity.cta)} <svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5"/></svg></a>
    </div>
    <div class="j-copy j-copy--tool" aria-hidden="true">
      <p class="j-copy__label">${esc(h.toolbox.label)}</p>
      <p class="j-copy__head">${esc(h.toolbox.title)}</p>
    </div>
    <p class="j-echo" aria-hidden="true">${esc(h.presence.marquee)}</p>
    <div class="sr-only">
      <h2>${esc(h.toolbox.title)}</h2>
      <ul>${h.skills.map((k) => `<li>${esc(k.t.replace('\n', ' '))} — ${esc(k.d || '')}</li>`).join('')}</ul>
      <p>${esc(h.presence.lines.join(' '))} ${esc(h.presence.accent)} ${esc(h.presence.availability)}</p>
    </div>
    <p class="j-hint"><span class="scroll-dot"></span>${esc(h.scrollHint)}</p>
    <div class="loader" aria-hidden="true">
      <div class="loader__box"><img class="loader__closed" src="${A('img/home/loader-closed.webp')}" alt=""><img class="loader__open" src="${A('img/home/loader-open.webp')}" alt=""></div>
      <span class="loader__text">Unboxing</span><span class="loader__pct">0%</span>
    </div>
  </div>
</section>

<!-- PHASE B — one fixed backdrop that cross-fades from section to section (no hard edges) -->
<div class="pb-backdrop" aria-hidden="true">
  <div class="pbb pbb--manifesto"><span class="glow glow--a"></span><span class="glow glow--b"></span><span class="glow glow--c"></span><span class="grain"></span></div>
  <div class="pbb pbb--works"><span class="glow glow--a"></span><span class="glow glow--b"></span><span class="glow glow--c"></span><span class="grain"></span></div>
  <div class="pbb pbb--archive"></div>
  <div class="pbb pbb--contact"></div>
</div>

<!-- 04 Manifesto -->
<section class="manifesto pb" aria-label="${esc(h.manifesto.label)}">
  <p class="manifesto__label rv">${esc(h.manifesto.label)}</p>
  <h2 class="manifesto__lines">${h.manifesto.lines.map((pair, i) => `<span class="mf-line mf-line--${i}">${pair.map((t) => `<span>${esc(t)}</span>`).join(' ')}</span>`).join('')}</h2>
  <div class="manifesto__foot rv">
    <p class="manifesto__support">${esc(h.manifesto.support)}</p>
    <p class="manifesto__body">${esc(h.manifesto.body)}</p>
  </div>
  <p class="manifesto__caption">${esc(h.manifesto.caption)}</p>
</section>

<!-- 05 Selected works — 3D card carousel -->
<section class="works pb" aria-label="${esc(h.worksSub)}">
  <header class="works__head rv">
    <p class="works__sub">${esc(h.worksSub)}</p>
    <h2 class="works__title"><span class="works__square"></span><span class="works__words">${esc(h.worksTitle)}</span></h2>
    <p class="works__text">${esc(h.worksText)}</p>
  </header>
  <div class="deck" role="region" aria-roledescription="carousel" aria-label="${esc(h.worksSub)}" tabindex="0">
    ${works
      .map(
        (p, i) => `<article class="slide card--${p.color}" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} of ${works.length}">
      <span class="slide__wrap" aria-hidden="true"></span>
      <div class="slide__media"><img src="${A(`img/projects/${p.cover}`)}" alt="${esc(p.title)}" loading="eager"></div>
      <div class="slide__body">
        <p class="slide__num">Project ${String(i + 1).padStart(2, '0')}</p>
        <h3 class="slide__title">${esc(p.title)}</h3>
        <p class="slide__sub">${esc(p.subtitle || p.category)}</p>
        <p class="slide__text">${esc(p.summary)}</p>
        <a class="slide__more" href="${L(`work/${p.slug}`)}" data-cursor="Open">More</a>
      </div>
    </article>`
      )
      .join('\n    ')}
    <button class="deck__nav deck__nav--prev" type="button" aria-label="Previous project"><svg viewBox="0 0 24 48" aria-hidden="true"><path d="M20 4 4 24l16 20"/></svg></button>
    <button class="deck__nav deck__nav--next" type="button" aria-label="Next project"><svg viewBox="0 0 24 48" aria-hidden="true"><path d="m4 4 16 20L4 44"/></svg></button>
  </div>
  <div class="deck__dots" role="tablist" aria-label="Choose project">${works.map((p, i) => `<button type="button" role="tab" aria-label="${esc(p.title)}" data-go="${i}"></button>`).join('')}</div>
  ${collectible('works', 'catch--works')}
  <div class="works__more">
    <p class="works__cta">${esc(h.worksCta)} <svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5"/></svg></p>
    <a class="btn btn--light works__all" href="${L('work')}">${esc(h.worksButton)} <span aria-hidden="true">→</span></a>
  </div>
</section>

<!-- 06 Creative archive — scattered, draggable work-in-progress prints -->
<section class="archive pb" aria-label="${esc(h.archive.sub)}">
  <svg class="archive__ribbon" viewBox="0 0 1600 260" aria-hidden="true">
    <path id="ribbon-path" d="M-80 150 C 160 30, 360 250, 620 140 S 1060 40, 1260 150 S 1560 230, 1700 110" fill="none"/>
    <use href="#ribbon-path" class="ribbon-band"/>
    <use href="#ribbon-path" class="ribbon-edge"/>
    <text class="ribbon-text" dy="6"><textPath href="#ribbon-path" startOffset="0">${esc(h.archive.tape.repeat(6))}</textPath></text>
  </svg>
  <div class="archive__copy">
    <p class="archive__sub">${esc(h.archive.sub)}</p>
    <h2 class="archive__title">${esc(h.archive.title).split(' ').map((w) => `<span class="aw"><span>${w}</span></span>`).join(' ')}</h2>
    <p class="archive__text">${esc(h.archive.text)}</p>
    <p class="archive__hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5v-1a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v1m0 0a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-5-2.7L4.6 15a1.5 1.5 0 0 1 2.4-1.8L8 14.5"/></svg>${esc(h.archive.hint)}</p>
    <a class="archive__cta" href="${L(h.archive.ctaLink)}">${esc(h.archive.cta)} <svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5"/></svg></a>
  </div>
  <div class="archive__board" aria-hidden="true">
    ${h.archive.pieces.map((pc, i) => `<figure class="polaroid" style="--x:${pc.x};--y:${pc.y};--r:${pc.r}deg;--w:${pc.w};--i:${i}">
      <span class="polaroid__tape"></span>
      <img src="${A(`img/projects/${pc.img}`)}" alt="" loading="lazy" draggable="false">
      <figcaption>${esc(pc.cap)}</figcaption>
    </figure>`).join('\n    ')}
    ${h.archive.stickers.map((st, i) => `<div class="sticker" style="--x:${st.x};--y:${st.y};--r:${st.r}deg;--w:${st.w};--i:${i + 6}"><img src="${A(`img/stickers/${st.img}.webp`)}" alt="" draggable="false"><span class="sticker__foil"></span></div>`).join('\n    ')}
  </div>
</section>

<!-- 07 Contact — wing lit by the cursor, letters lean towards it -->
${contactBlock(L, ' pb')}
`,
      })
    );
  }

  // ---------- WORK INDEX ----------
  {
    const depth = 0;
    const L = link(depth);
    const A = asset(depth);
    const cats = [...new Set(projects.map((p) => p.category))];
    out.push(
      layout({
        depth,
        path: 'work.html',
        title: `Work — ${site.name}`,
        pageClass: 'page-work',
        styles: ['work.css'],
        scripts: ['work.js'],
        body: `
<!-- WORK — the cards in a Pinterest-style masonry on a wide shelf you can drag around.
     Click a card: the camera zooms into it, then the case study opens. -->
<section class="wk" aria-label="Selected projects">
  <div class="wk__view">
    <div class="wk__world">
      <div class="wk__intro wk__item">
        <h1 class="wk__title">Work<span>${String(projects.length).padStart(2, '0')} projects</span></h1>
        <p class="wk__hint"><span>Drag to explore</span><span>Click a box to open</span></p>
      </div>
      ${projects.map((p, i) => card(p, depth, i, 'wk__card wk__item')).join('\n      ')}
    </div>
  </div>
  <div class="wk__ui">
    <div class="filters wk__filters" role="group" aria-label="Filter projects">
      <button class="chip is-active" type="button" data-filter="all" aria-pressed="true">All</button>
      ${cats.map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('\n      ')}
    </div>
    <button class="wk__home" type="button" aria-label="Back to the overview"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
  </div>
</section>
`,
      })
    );
  }

  // ---------- PROJECT PAGES ----------
  projects.forEach((p, i) => {
    const depth = 1;
    const L = link(depth);
    const A = asset(depth);
    const prev = projects[(i - 1 + projects.length) % projects.length];
    const next = projects[(i + 1) % projects.length];
    const meta = [
      ['Category', p.category],
      ['Role', p.role],
      ['Year', p.year],
      ['Scope', (p.tags || []).join(', ')],
    ].filter(([, v]) => v);
    out.push(
      layout({
        depth,
        path: `work/${p.slug}.html`,
        title: `${p.title} — ${site.name}`,
        description: p.summary,
        pageClass: `page-project theme-${p.color}`,
        styles: ['project.css'],
        scripts: ['project.js'],
        body: `
<article class="project">
  <!-- FOCUS — the cover sits behind a frosted plastic sheet; a window in the shape of the BN logo
       follows the cursor, so the visitor has to look closer to see the work. -->
  <section class="focus card--${p.color}" aria-label="${esc(p.title)}">
    <div class="focus__blur" style="background-image:url('${A(`img/projects/${p.cover}`)}')" aria-hidden="true"></div>
    <div class="focus__frames" data-src="${A(`img/projects/${p.cover}`)}" data-shape="${logoShape}" aria-hidden="true"></div>
    <header class="focus__head">
      <p class="focus__eyebrow">${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} · ${esc(p.category)}</p>
      <h1 class="focus__title">${esc(p.title)}</h1>
      <p class="focus__sub">${esc(p.subtitle || '')}</p>
    </header>
    <a class="focus__back" href="${L('work')}">All work</a>
    <p class="focus__hint" aria-hidden="true">Move to look closer</p>
    <span class="focus__melt" aria-hidden="true"></span>
</section>
  <div class="project__body">
    <dl class="project__meta">
      ${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
    </dl>
    <div class="project__text">
      <p class="lead">${esc(p.summary)}</p>
    </div>
  </div>
  <div class="gallery gallery--masonry">
    ${p.images
      .filter((img) => img !== p.cover || p.images.length < 3)
      .map((img, k) => `<figure class="gallery__item"><img src="${A(`img/projects/${img}`)}" alt="${esc(p.title)} — image ${k + 1}" loading="lazy"></figure>`)
      .join('\n    ')}
  </div>
  <!-- SHELF — more work, like a row of book spines on a dark shelf; flows straight into the contact block -->
  <nav class="shelf" aria-label="More projects">
    <div class="shelf__top">
      <p>More work</p>
      <p>${String(projects.length).padStart(2, '0')} projects · ${esc(site.location)}</p>
      <a href="${L(`work/${prev.slug}`)}">← Previous · ${esc(prev.title)}</a>
      <a href="${L(`work/${next.slug}`)}">Next · ${esc(next.title)} →</a>
    </div>
    <div class="shelf__main">
      <div class="shelf__copy">
        <p class="shelf__year">2022–26</p>
        <a class="shelf__next" href="${L(`work/${next.slug}`)}" data-cursor="Next"><span class="shelf__kicker">Next up /</span><span class="shelf__title">${esc(next.title)}</span></a>
      </div>
      <ul class="shelf__books">
        ${projects.map((q, k) => `<li class="book card--${q.color}${q.slug === p.slug ? ' is-here' : ''}" style="--h:${[86, 92, 96, 80, 88, 72, 84, 76][k % 8]}%;--w:${[58, 66, 62, 58, 56, 54, 60, 52][k % 8]}px"><a href="${L(`work/${q.slug}`)}" ${q.slug === p.slug ? 'aria-current="page"' : ''} data-cursor="Open"><span class="book__num">${String(k + 1).padStart(2, '0')}</span><span class="book__title">${esc(q.title)}</span><span class="book__cat">${esc(q.category)}</span></a></li>`).join('')}
      </ul>
    </div>
  </nav>
</article>
${contactBlock(L)}
`,
      })
    );
  });

  // ---------- ABOUT ----------
  {
    const depth = 0;
    const A = asset(depth);
    const a = site.about;
    const L = link(depth);
    out.push(
      layout({
        depth,
        path: 'about.html',
        title: `About — ${site.name}`,
        pageClass: 'page-about',
        styles: ['project.css', 'about.css'],
        scripts: ['about.js', 'project.js'],
        body: `
${identityUnboxed(a.identity, A)}

<!-- USER MANUAL — the designer's feature spread, laid out like a doll magazine -->
<section class="mag" aria-labelledby="mag-title">
  <div class="mag__spread">
    <article class="mag__page mag__page--l">
      <p class="mag__kicker">User manual · Vol. 01 <span>${esc(a.identity.collection)}</span></p>
      <h2 class="mag__title" id="mag-title"><span class="mag__t-meet">Meet</span><span class="mag__t-the">the</span><span class="mag__title-big">Designer!</span></h2>
      <p class="mag__bubble">“${esc(a.philosophy)}”</p>
      <ul class="mag__tags">${a.personality.map((t) => `<li>*${esc(t.title)}</li>`).join('')}</ul>
      <figure class="mag__hero"><img src="${A(`img/${a.identity.editions[1].photo}.webp`)}" alt="${esc(site.fullName)}" width="1100" height="1100" loading="lazy"></figure>
      <p class="mag__lede">${esc(a.intro)}</p>
      <div class="mag__cols">${a.bio.map((b) => `<p>${esc(b)}</p>`).join('')}</div>
      <img class="mag__sticker mag__sticker--a" src="${A('img/ui/sticker_wow_green.webp')}" alt="" width="140" height="140" loading="lazy">
      <p class="mag__folio">${esc(site.fullName)} · ${esc(site.location)}<span>24</span></p>
    </article>
    <article class="mag__page mag__page--r">
      <h3 class="mag__h">Specifications<span>From soft to chrome</span></h3>
      <ul class="mag__faces">${a.identity.editions.map((e) => `<li><img src="${A(`img/${e.photo}.webp`)}" alt="${esc(e.name)} look" width="1100" height="1100" loading="lazy"><span><b>${e.number}</b>${esc(e.name)}</span></li>`).join('')}</ul>
      <dl class="mag__spec">
        ${a.manual.filter((m) => m.key !== 'Warning').map((m) => `<div><dt>${esc(m.key)}</dt><dd>${esc(m.value)}</dd></div>`).join('\n        ')}
      </dl>
      <p class="mag__warn"><span>Warning</span>${esc((a.manual.find((m) => m.key === 'Warning') || {}).value || '')}</p>
      <ol class="mag__traits">
        ${a.personality.map((t, i) => `<li class="mag__trait mag__trait--${t.color}"><span>0${i + 1}</span><strong>${esc(t.title)}</strong><p>${esc(t.text)}</p></li>`).join('\n        ')}
      </ol>
      <p class="mag__fine">Contents: 1 designer · Assembly not required · Ages 0–99</p>
      <img class="mag__sticker mag__sticker--b" src="${A('img/ui/sticker_think_yellow.webp')}" alt="" width="140" height="140" loading="lazy">
      <p class="mag__folio mag__folio--r">${esc(site.role)}<span>25</span></p>
    </article>
  </div>
</section>

${contactBlock(L)}
`,
      })
    );
  }

  // ---------- CONTACT ----------
  {
    const depth = 0;
    const A = asset(depth);
    const c = site.contact;
    const L = link(depth);
    out.push(
      layout({
        depth,
        path: 'contact.html',
        title: `Contact — ${site.name}`,
        pageClass: 'page-contact',
        styles: ['project.css', 'contact.css'],
        scripts: ['project.js', 'contact.js'],
        body: `
${contactBlock(L, ' hcontact--page', '#say-hi', false)}

<!-- SAY HI — a retro pop-up window: fill it in and it opens a ready-to-send email -->
<section class="say" id="say-hi" aria-labelledby="say-title">
  <div class="say__stickers" aria-hidden="true">
    ${[['ui/sticker_pink', 7, 12, 15, -8],['stickers/fly-yellow', 22, 62, 8, 12],['ui/sticker_think_yellow', 9, 64, 12, 6],['stickers/fly-blue', 78, 8, 8, -14],['ui/sticker_wow_green', 80, 30, 13, 9],['stickers/fly-pink', 86, 74, 8, -6],['ui/sticker_shrug_blue', 75, 60, 10, -10],['stickers/fly-lime', 4, 44, 7, 18]].map(([src, x, y, w, r], i) => `<img class="say__st" src="${A(`img/${src}.webp`)}" alt="" draggable="false" loading="lazy" style="--x:${x}%;--y:${y}%;--w:${w}vw;--r:${r}deg;--d:${i * 0.07}s">`).join('')}
  </div>
  <div class="win" role="group" aria-labelledby="say-title">
    <div class="win__bar"><span class="win__dots" aria-hidden="true"><i></i><i></i><i></i></span><span>new_message.exe</span><span aria-hidden="true">${esc(site.location)}</span></div>
    <div class="win__body">
      <p class="win__strip">${esc(c.window.strip)}</p>
      <h2 class="win__title" id="say-title">${esc(c.window.title)}</h2>
      <form class="win__form" novalidate>
        <p class="win__field win__field--to"><span>To</span><b class="win__type" data-type="${esc(site.email)}" aria-label="${esc(site.email)}"></b></p>
        <label class="win__field"><span>Name</span><input name="name" autocomplete="name" required placeholder="${esc(c.window.name)}"></label>
        <label class="win__field"><span>Email</span><input name="email" type="email" autocomplete="email" required placeholder="${esc(c.window.email)}"></label>
        <fieldset class="win__field win__field--topics"><legend>About</legend>
          <div class="win__chips">${c.window.topics.map((t, i) => `<label class="win__chip win__chip--${i % 4}"><input type="checkbox" name="topic" value="${esc(t)}"><span>${esc(t)}</span></label>`).join('')}</div>
        </fieldset>
        <label class="win__field win__field--msg"><span>Message</span><textarea name="message" rows="4" required placeholder="${esc(c.window.message)}"></textarea></label>
        <p class="win__error" role="alert" hidden>${esc(c.window.error)}</p>
        <div class="win__actions">
          <button class="win__send" type="submit">${esc(c.window.send)} <svg class="arr" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4.5 3H9v4.5"/></svg></button>
          <button class="win__copy copy" type="button" data-copy="${esc(site.email)}"><span class="copy__text">Copy email</span><span class="copy__done" aria-hidden="true">Copied!</span></button>
        </div>
      </form>
      <div class="win__done" hidden>
        <p class="win__done-big">${esc(c.window.doneTitle)}</p>
        <p>${esc(c.window.doneText)}</p>
        <div class="win__actions">
          <a class="win__send win__again" href="#say-hi">${esc(c.window.again)}</a>
          <button class="win__copy copy" type="button" data-copy="${esc(site.email)}"><span class="copy__text">${esc(site.email)}</span><span class="copy__done" aria-hidden="true">Copied!</span></button>
        </div>
      </div>
    </div>
    <div class="win__status"><span>${esc(c.note)}</span><ul>${site.socials.map((so) => `<li><a href="${esc(so.url)}" target="_blank" rel="noopener">${esc(so.label)}</a></li>`).join('')}</ul></div>
  </div>
  ${contactRow('hcontact__row say__foot')}
</section>
`,
      })
    );
  }

  return out;
}
