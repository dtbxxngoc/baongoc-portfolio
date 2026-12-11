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
  const butterflyPath = (svg('butterfly-pink').match(/<path[^>]*?d="([^"]+)"/) || [])[1];
  const butterfly = (cls = '') =>
    `<svg class="${cls}" viewBox="0 0 966 965" aria-hidden="true"><path d="${butterflyPath}"/></svg>`;

  const layout = ({ depth, path, title, description, body, pageClass, scripts = [], styles = [] }) => {
    const L = link(depth);
    const A = asset(depth);
    const nav = [
      ['index', 'Home', 'sticker_pink'],
      ['work', 'Work', 'sticker_green'],
      ['about', 'About', 'sticker_yellow'],
      ['contact', 'Contact', 'sticker_pink'],
    ];
    const navColors = ['lime', 'blue', 'yellow', 'pink'];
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
<link rel="stylesheet" href="${A('css/main.css')}">
${styles.map((s) => `<link rel="stylesheet" href="${A(`css/${s}`)}">`).join('\n')}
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
    <button class="collect" type="button" aria-live="polite" title="Butterflies collected">
      ${butterfly('collect__icon')}<span class="collect__count">0</span><span class="collect__total">/3</span>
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
<script src="${A('js/main.js')}" defer></script>
${scripts.map((s) => `<script src="${A(`js/${s}`)}" defer></script>`).join('\n')}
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
    <ul class="card__tags">${[p.category, ...(p.tags || []).slice(0, 2)].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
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

    out.push(
      layout({
        depth,
        path: 'index.html',
        title: site.seo.title,
        pageClass: 'page-home',
        scripts: ['home.js'],
        styles: ['home.css'],
        body: `
<!-- DOLL BOX JOURNEY — one pinned viewport, one scroll timeline.
     Stage 0 box → 1 enter + HELLO (back wall) → 2 BASED IN HANOI (right wall) → 3 skills (left wall) -->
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
            <div class="hw-row"><span class="hw-bar"></span><span class="hw-word">I'M</span><span class="hw-bar hw-bar--s"></span></div>
            <div class="hw-row"><span class="hw-word">BAO</span><span class="hw-bar hw-bar--m"></span><span class="hw-word">NGOC</span></div>
          </div>
          <div class="hw-ticker"><div class="hw-ticker__track"><span>${esc(h.hello.marquee)} ${esc(h.hello.marquee)} </span><span>${esc(h.hello.marquee)} ${esc(h.hello.marquee)} </span></div></div>
        </div>
        ${'<div class="j-slice j-slice--r" style="--i:0"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:1"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:2"><div class="j-light"></div></div><div class="j-slice j-slice--r" style="--i:3"><div class="j-light"></div></div>'}
        <div class="j-face j-face--right">
          <p class="based-wall">${h.based.map((b) => `<span>${esc(b)}</span>`).join('')}</p>
          <p class="based-echo">${esc(h.based.join(' '))}</p>
        </div>
        ${'<div class="j-slice j-slice--l" style="--i:0"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:1"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:2"><div class="j-light"></div></div><div class="j-slice j-slice--l" style="--i:3"><div class="j-light"></div></div>'}
        <div class="j-face j-face--left">
          <ul class="skills-wall">
            ${h.skills.filter((k) => !k.front).map((k) => `<li class="sk sk--${k.a}" data-x="${k.x}" data-y="${k.y}" style="--s:${k.s}">${esc(k.t)}</li>`).join('\n            ')}
          </ul>
        </div>
        <div class="j-face j-face--top"></div>
        <div class="j-face j-face--bottom"></div>
        <!-- front of the box -->
        <div class="j-frame j-frame--t"></div><div class="j-frame j-frame--b"></div><div class="j-frame j-frame--l"></div><div class="j-frame j-frame--r"></div>
      </div>
    </div>
    <canvas class="j-mascot" width="900" height="934" role="img" aria-label="3D mascot of Bao Ngoc"></canvas>
    <div class="j-scene j-scene--front" aria-hidden="true">
      <div class="j-world">
        <div class="j-plastic"><span></span></div>
        <div class="j-plate">${inlineSvg(svg('plate-white'), 'pw', 'role="img" aria-label="Bao Ngoc — Designed to dominate"')}</div>
      </div>
    </div>
    <ul class="skills-front" aria-hidden="true">
      ${h.skills.filter((k) => k.front).map((k) => `<li class="sk sk--front sk--${k.a}" style="--x:${k.x};--y:${k.y};--s:${k.s}">${esc(k.t)}</li>`).join('\n      ')}
    </ul>
    <svg class="sr-only" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="j-smear" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.045" numOctaves="2" seed="7" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feGaussianBlur in="d" stdDeviation="0" result="b"/>
        <feColorMatrix in="b" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
        <feOffset class="fx-r" in="r" dx="0" dy="0" result="ro"/>
        <feColorMatrix in="b" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
        <feColorMatrix in="b" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>
        <feOffset class="fx-b" in="bl" dx="0" dy="0" result="bo"/>
        <feBlend in="ro" in2="g" mode="screen" result="rg"/>
        <feBlend in="rg" in2="bo" mode="screen" result="rgb"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="2" result="gr"/>
        <feColorMatrix in="gr" type="saturate" values="0" result="gg"/>
        <feComposite in="gg" in2="rgb" operator="in" result="gi"/>
        <feComposite class="fx-grain" in="gi" in2="rgb" operator="arithmetic" k1="0" k2="0" k3="1" k4="0"/>
      </filter>
    </svg>
    <div class="j-flat" aria-hidden="true">
      <p class="jf-based">${h.based.map((b) => `<span>${esc(b)}</span>`).join('')}</p>
      <ul class="jf-skills">${h.skills.filter((k) => !k.front).map((k) => `<li class="sk--${k.a}" style="--x:${k.x};--y:${k.y};--s:${k.s}">${esc(k.t)}</li>`).join('')}</ul>
    </div>
    <ul class="sr-only">${h.skills.map((k) => `<li>${esc(k.t.replace('\n', ' '))}</li>`).join('')}</ul>
    <p class="j-hint"><span class="scroll-dot"></span>${esc(h.scrollHint)}</p>
    <div class="loader" aria-hidden="true"><span class="loader__text">Unboxing</span><span class="loader__pct">0%</span></div>
  </div>
</section>

<!-- 5. WORKS — 3D card carousel over "moving until the last breath" -->
<section class="works" aria-label="${esc(h.worksTitle)}">
  <div class="works__bg" aria-hidden="true">
    ${h.worksBg.map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join('')}
  </div>
  <h2 class="works__title"><span class="works__square"></span>${esc(h.worksTitle)}</h2>
  <div class="deck" role="region" aria-roledescription="carousel" aria-label="${esc(h.worksTitle)}" tabindex="0">
    ${projects
      .map(
        (p, i) => `<article class="slide card--${p.color}" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} of ${projects.length}">
      <div class="slide__media"><img src="${A(`img/projects/${p.cover}`)}" alt="${esc(p.title)}" loading="${i < 3 ? 'eager' : 'lazy'}"></div>
      <div class="slide__body">
        <p class="slide__num">${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}</p>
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
  <div class="deck__dots" role="tablist" aria-label="Choose project">${projects.map((p, i) => `<button type="button" role="tab" aria-label="${esc(p.title)}" data-go="${i}"></button>`).join('')}</div>
  ${collectible('works', 'catch--works')}
  <a class="btn btn--light works__all" href="${L('work')}">All ${projects.length} works <span aria-hidden="true">→</span></a>
</section>
`,
      })
    );
  }

  // ---------- WORK INDEX ----------
  {
    const depth = 0;
    const cats = [...new Set(projects.map((p) => p.category))];
    out.push(
      layout({
        depth,
        path: 'work.html',
        title: `Work — ${site.name}`,
        pageClass: 'page-work',
        body: `
<section class="page-hero">
  <p class="eyebrow">Selected projects · ${projects.length}</p>
  <h1 class="page-title">Work</h1>
  <div class="filters" role="group" aria-label="Filter projects">
    <button class="chip is-active" type="button" data-filter="all" aria-pressed="true">All</button>
    ${cats.map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('\n    ')}
  </div>
</section>
<section class="bento bento--all">
  ${projects.map((p, i) => card(p, depth, i, `bento__${i % 6}`)).join('\n')}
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
        body: `
<article class="project">
  <header class="project__hero">
    <a class="back" href="${L('work')}">← All work</a>
    <p class="eyebrow">${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} · ${esc(p.category)}</p>
    <h1 class="project__title">${esc(p.title)}</h1>
    <p class="project__sub">${esc(p.subtitle || '')}</p>
  </header>
  <div class="project__cover"><img src="${A(`img/projects/${p.cover}`)}" alt="${esc(p.title)} cover"></div>
  <div class="project__body">
    <dl class="project__meta">
      ${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
    </dl>
    <div class="project__text">
      <p class="lead">${esc(p.summary)}</p>
      <p class="todo">Case study in progress — brief, process and outcome coming soon.</p>
    </div>
  </div>
  <div class="gallery">
    ${p.images
      .filter((img) => img !== p.cover)
      .map((img, k) => `<figure class="gallery__item"><img src="${A(`img/projects/${img}`)}" alt="${esc(p.title)} — image ${k + 1}" loading="lazy"></figure>`)
      .join('\n    ')}
  </div>
  <nav class="pager" aria-label="More projects">
    <a class="pager__prev" href="${L(`work/${prev.slug}`)}"><span class="eyebrow">Previous</span><span class="pager__title">${esc(prev.title)}</span></a>
    <a class="pager__next card--${next.color}" href="${L(`work/${next.slug}`)}" data-cursor="Next"><span class="eyebrow">Next project</span><span class="pager__title">${esc(next.title)} →</span></a>
  </nav>
</article>
`,
      })
    );
  });

  // ---------- ABOUT ----------
  {
    const depth = 0;
    const A = asset(depth);
    const a = site.about;
    const photos = ['silver_full', 'pink_lace', 'subway', 'fur_hat', 'aodai', 'silver_close'];
    out.push(
      layout({
        depth,
        path: 'about.html',
        title: `About — ${site.name}`,
        pageClass: 'page-about',
        body: `
<section class="about">
  <div class="about__photos">
    <div class="stack" data-cursor="Shuffle" role="button" tabindex="0" aria-label="Shuffle photos">
      ${photos.map((ph, i) => `<img class="stack__img" src="${A(`img/photos/${ph}.webp`)}" alt="Portrait of ${esc(site.fullName)}" style="--k:${i}" loading="${i < 2 ? 'eager' : 'lazy'}">`).join('\n      ')}
    </div>
    <p class="stack__hint">Click to shuffle</p>
  </div>
  <div class="about__text">
    <p class="eyebrow">Meet the designer</p>
    <h1 class="page-title page-title--sm">${esc(site.fullName)}</h1>
    <p class="lead">${esc(a.intro)}</p>
    <blockquote class="quote">“${esc(a.philosophy)}”</blockquote>
    ${a.bio.map((b) => `<p>${esc(b)}</p>`).join('\n    ')}
  </div>
</section>

${marquee(site.home.marquee)}

<section class="traits">
  ${a.personality
    .map(
      (t, i) => `<article class="trait trait--${t.color}" style="--i:${i}">
    <span class="trait__num">0${i + 1}</span>
    <h2 class="trait__title">${esc(t.title)}</h2>
    <p>${esc(t.text)}</p>
  </article>`
    )
    .join('\n  ')}
</section>

<section class="manual">
  <div class="manual__card">
    <div class="manual__head">
      <span class="eyebrow">User manual</span>
      <img src="${A('img/ui/sticker_green.webp')}" alt="" width="120" height="120" class="manual__sticker">
    </div>
    <h2 class="section-title">Specifications</h2>
    <dl class="manual__list">
      ${a.manual.map((m) => `<div><dt>${esc(m.key)}</dt><dd>${esc(m.value)}</dd></div>`).join('\n      ')}
    </dl>
    <p class="manual__fine">Contents: 1 designer · Assembly not required · Ages 0–99</p>
  </div>
</section>
`,
      })
    );
  }

  // ---------- CONTACT ----------
  {
    const depth = 0;
    const A = asset(depth);
    const c = site.contact;
    out.push(
      layout({
        depth,
        path: 'contact.html',
        title: `Contact — ${site.name}`,
        pageClass: 'page-contact',
        body: `
<section class="contact">
  <img class="contact__sticker contact__sticker--a" src="${A('img/ui/sticker_pink.webp')}" alt="" width="200" height="200">
  <img class="contact__sticker contact__sticker--b" src="${A('img/ui/sticker_green.webp')}" alt="" width="170" height="170">
  <p class="eyebrow">Contact</p>
  <h1 class="contact__title">${esc(c.title)}</h1>
  <p class="lead">${esc(c.intro)}</p>
  <div class="contact__actions">
    <button class="btn btn--big copy" type="button" data-copy="${esc(site.email)}" data-cursor="Copy">
      <span class="copy__text">${esc(site.email)}</span><span class="copy__done" aria-hidden="true">Copied!</span>
    </button>
    <a class="btn btn--ghost" href="mailto:${esc(site.email)}">Open mail app ↗</a>
  </div>
  <ul class="socials">
    ${site.socials.map((s, i) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener" class="social social--${['blue', 'lime', 'yellow'][i % 3]}" data-cursor="Open">${esc(s.label)} <span aria-hidden="true">↗</span></a></li>`).join('\n    ')}
  </ul>
  <p class="contact__note">${esc(site.location)} · ${esc(c.note)}</p>
</section>
`,
      })
    );
  }

  return out;
}
