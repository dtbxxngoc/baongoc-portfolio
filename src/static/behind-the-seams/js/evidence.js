// THE EVIDENCE — one red thread through six chapters, scrubbed by scroll in both directions.
// Every frame is computed from scroll position alone: the same scroll offset always draws the same picture.
const NS = 'http://www.w3.org/2000/svg';
const VI = document.documentElement.lang === 'vi';
const BASE = '/behind-the-seams/';
const SPANS = [145, 175, 180, 215, 180, 165];
const STARTS = SPANS.map((_, i) => SPANS.slice(0, i).reduce((s, v) => s + v, 0));
const TOTAL = SPANS.reduce((s, v) => s + v, 0);
const ART = ['01', '04', '05', '08', '16', '17'];
const clamp = (v) => Math.max(0, Math.min(1, v));
const ramp = (v, a, b) => clamp((v - a) / (b - a));
const sm = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, t) => a + (b - a) * t;

// HTML anchors per chapter: key → [x, y, align, in, out]  (fractions of the stage)
const LAY = [
  { h: [.40, .12, 'l', 0, .9], f0: [.94, .09, 'r', .37, .9], f1: [.40, .71, 'l', .55, .9], f2: [.68, .71, 'l', .55, .9] },
  { h: [.925, .11, 'r', 0, .9], f0: [.06, .38, 'l', .37, .9], f1: [.06, .11, 'l', .55, .9], f2: [.76, .60, 'l', .55, .9], az: [0, 0, 'l', .37, .9], at: [0, 0, 'l', .37, .9], aw: [0, 0, 'l', .37, .9] },
  { h: [.06, .455, 'l', 0, .9], f0: [.06, .10, 'l', .37, .9], f1: [.06, .715, 'l', .55, .9], f2: [.94, .715, 'r', .55, .9], x1: [.94, .13, 'r', .55, .9] },
  { h: [.06, .10, 'l', 0, .9], q: [.94, .30, 'r', .08, .34], f0: [.94, .30, 'r', .34, .55], grid: [0, 0, 'l', .30, .55], f1: [.20, .34, 'l', .64, .92], f2: [.56, .34, 'l', .68, .92] },
  { h: [.06, .40, 'l', 0, .9], f0: [.94, .09, 'r', .37, .9], f1: [.06, .11, 'l', .55, .9], f2: [.94, .45, 'r', .55, .9], s87: [0, 0, 'l', .45, .9], s1: [0, 0, 'l', .5, .9], s12: [0, 0, 'r', .5, .9] },
  { h: [.925, .11, 'r', 0, 2], f0: [.06, .19, 'l', .37, 2], x25: [0, 0, 'l', .55, 2], f1: [.06, .60, 'l', .55, 2], f2: [.94, .36, 'r', .55, 2], end: [.94, .66, 'r', .69, 2] },
];

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};
const setA = (n, attrs) => { for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, typeof v === 'number' ? +v.toFixed(2) : v); };

// Catmull-Rom through points → cubic Bézier segments (shared tangents keep every join smooth)
function cr(pts) {
  const seg = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    seg.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]);
  }
  return seg;
}
const segD = (segs) => segs.map((s, i) => `${i ? '' : `M${s[0][0].toFixed(1)} ${s[0][1].toFixed(1)}`}C${s[1].map((v) => v.toFixed(1))} ${s[2].map((v) => v.toFixed(1))} ${s[3].map((v) => v.toFixed(1))}`).join('');

// where a point of the photo (fractions u,v of the original 900×1350) lands inside a box drawn with "slice"
function slicePt(b, u, v, fy = .5) {
  const s = Math.max(b.w / 900, b.h / 1350), w = 900 * s, h = 1350 * s;
  return [b.x + (b.w - w) / 2 + u * w, b.y + (b.h - h) * fy + v * h];
}
const tee = (x, y, w, h) => {
  const P = [[.3, 0], [.7, 0], [1, .2], [.86, .4], [.76, .32], [.76, 1], [.24, 1], [.24, .32], [.14, .4], [0, .2]];
  return 'M' + P.map(([a, b]) => `${(x + a * w).toFixed(1)} ${(y + b * h).toFixed(1)}`).join('L') + 'Z';
};

export function init(root) {
  const sec = root.closest('.evd'), stage = root.querySelector('.evs__stage'), svg = root.querySelector('.evs__svg');
  const groups = [...root.querySelectorAll('.evc')];
  const idx = [...root.querySelectorAll('.evs__idx li')], prov = [...root.querySelectorAll('.evp__s')];
  const mq = matchMedia('(min-width: 900px) and (min-height: 620px)');
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  let live = false, W = 0, H = 0, top0 = 0, travel = 1, scenes = [], seam = null, raf = 0, last = -1;
  const texts = groups.map((g) => [...g.querySelectorAll('[data-k]')].map((n) => ({ n, k: n.dataset.k })));

  const progress = () => clamp((scrollY - top0) / travel);

  function build() {
    W = stage.clientWidth; H = stage.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const X = (f) => f * W, Y = (f) => f * H;
    const defs = el('defs', {}, svg);
    const hatch = el('pattern', { id: 'ev-hatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 7, class: 'ev-hatch' }, hatch);
    const layer = (cls) => el('g', { class: cls }, svg);
    const back = layer('ev-back'), photos = layer('ev-photos'), marks = layer('ev-marks'), thread = layer('ev-thread'), top = layer('ev-top');
    const G = groups.map((_, i) => ({ back: el('g', {}, back), ph: el('g', {}, photos), mk: el('g', {}, marks), tp: el('g', {}, top) }));
    const href = (i) => `${BASE}assets/evidence/art-${ART[i]}.webp`;
    const image = (parent, i, b, fy = .5, extra = {}) => el('image', { href: href(i), x: b.x, y: b.y, width: b.w, height: b.h, preserveAspectRatio: `xMidY${fy === 0 ? 'Min' : fy === 1 ? 'Max' : 'Mid'} slice`, ...extra }, parent);
    const clip = (id, shape, attrs) => { const c = el('clipPath', { id }, defs); return el(shape, attrs, c); };
    const pin = (p, x, y, r = 3) => el('circle', { cx: x, cy: y, r, class: 'ev-pin' }, p);
    const dash = (n) => { const L = n.getTotalLength(); n.style.strokeDasharray = `${L} ${L}`; return L; };
    const drawTo = (n, L, q) => { n.style.strokeDashoffset = L * (1 - q); n.style.opacity = q > 0 ? 1 : 0; };

    // positions of HTML labels
    texts.forEach((list, i) => list.forEach((t) => {
      const a = LAY[i][t.k]; if (!a) return;
      if (a[0] || a[1]) { t.n.style.left = a[2] === 'r' ? '' : `${a[0] * 100}%`; t.n.style.right = a[2] === 'r' ? `${(1 - a[0]) * 100}%` : ''; t.n.style.top = `${a[1] * 100}%`; }
      t.n.classList.toggle('is-r', a[2] === 'r');
      t.a = a;
    }));
    const box = (i, k) => { const t = texts[i].find((x) => x.k === k); if (!t) return null; const r = t.n.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
    const place = (i, k, x, y) => { const t = texts[i].find((q) => q.k === k); if (t) { t.n.style.left = `${x}px`; t.n.style.top = `${y}px`; } };
    const knots = [];
    const P = []; // thread points per chapter

    // ---------------------------------------------------------------- 01 THE SURFACE: tag → rail → five garments
    {
      const g = G[0], b = { x: X(.06), y: Y(.12), w: X(.25), h: Y(.76) };
      const cp = clip('ev-c1', 'path', { d: `M${b.x} ${b.y + b.h * .03}L${b.x + b.w * .8} ${b.y}L${b.x + b.w} ${b.y + b.h * .1}L${b.x + b.w * .93} ${b.y + b.h}L${b.x + b.w * .05} ${b.y + b.h * .97}Z` });
      image(g.ph, 0, b, .5, { 'clip-path': 'url(#ev-c1)' });
      const hole = slicePt(b, .158, .387);
      const railY = Y(.48), rx0 = X(.39), rx1 = X(.88);
      knots[0] = [X(.375), Y(.185)];
      P[0] = [hole, [hole[0] + X(.03), hole[1] - Y(.16)], [X(.2), Y(.1)], knots[0], [X(.36), Y(.38)], [rx0, railY], [X(.6), railY], [rx1, railY], [X(.935), Y(.54)], [X(.955), Y(.66)]];
      const tees = [], cx = [.45, .54, .63, .72, .81], tw = X(.07), th = Y(.15);
      cx.forEach((c, k) => {
        const hook = el('path', { d: `M${X(c)} ${railY}v${Y(.03)}`, class: 'ev-guide' }, g.mk);
        const t = el('path', { d: tee(X(c) - tw / 2, railY + Y(.03), tw, th), class: k === 4 ? 'ev-tee ev-tee--red' : 'ev-tee' }, g.mk);
        tees.push({ hook, t, L: dash(t), Lh: dash(hook) });
      });
      const f0 = box(0, 'f0');
      const lead = el('path', { d: `M${X(.81)} ${f0.y + f0.h + 8}V${railY + Y(.03)}`, class: 'ev-guide' }, g.mk);
      const Ll = dash(lead); const p1 = pin(g.tp, X(.81), railY + Y(.03)), p2 = pin(g.tp, X(.81), f0.y + f0.h + 8);
      scenes[0] = (u) => {
        tees.forEach((o, k) => { const q = sm(ramp(u, .14 + k * .035, .26 + k * .035)); drawTo(o.hook, o.Lh, q); drawTo(o.t, o.L, q); });
        tees[4].t.style.fillOpacity = sm(ramp(u, .37, .55));
        const q = sm(ramp(u, .4, .55)); drawTo(lead, Ll, q); p1.style.opacity = p2.style.opacity = q;
      };
    }

    // ---------------------------------------------------------------- 02 THE RISE: seven slits, tracks, a measured time scale
    {
      const g = G[1], R = { x: X(.30), y: Y(.14), w: X(.40), h: Y(.48) };
      const n = 7, sw = R.w / n, F = [X(.76), Y(.30)];
      const ib = { x: R.x, y: R.y - R.w * 1.5 * .06, w: R.w, h: R.w * 1.5 };
      const strips = [];
      for (let k = 0; k < n; k++) {
        const r = clip(`ev-c2-${k}`, 'rect', { x: R.x + k * sw, y: R.y, width: sw, height: R.h });
        image(g.ph, 1, ib, 0, { 'clip-path': `url(#ev-c2-${k})` });
        const cxk = R.x + (k + .5) * sw;
        const track = el('path', { d: `M${F[0]} ${F[1]}C${lerp(F[0], cxk, .4)} ${F[1] - Y(.12)} ${cxk} ${R.y - Y(.12)} ${cxk} ${R.y - Y(.015)}`, class: 'ev-guide' }, g.back);
        const tp = pin(g.back, cxk, R.y - Y(.015), 2.5);
        strips.push({ r, cxk, track, tp, L: dash(track) });
      }
      const arcs = [];
      for (let k = 0; k < n - 1; k++) {
        const a = strips[k].cxk, b2 = strips[k + 1].cxk, yb = R.y + R.h + Y(.012);
        const arc = el('path', { d: `M${a} ${yb}Q${(a + b2) / 2} ${yb + Y(.07) * (k % 2 ? .6 : 1)} ${b2} ${yb}`, class: 'ev-guide ev-guide--t' }, g.back);
        arcs.push({ arc, L: arc.getTotalLength(), dot: pin(g.back, a, yb, 2.6) });
      }
      // time scale: 0–26 weeks
      const ax0 = X(.30), ax1 = X(.70), wk = (ax1 - ax0) / 26, yA = Y(.79), yZ = Y(.745), yT = Y(.835);
      const axis = el('g', { class: 'ev-axis' }, g.mk);
      el('path', { d: `M${ax0} ${yA}H${ax1}`, class: 'ev-guide' }, axis);
      for (let w = 0; w <= 26; w += 2) { el('path', { d: `M${ax0 + w * wk} ${yA - (w % 4 ? 3 : 6)}v${w % 4 ? 6 : 12}`, class: 'ev-guide' }, axis); if (w % 4 === 0 || w === 26) el('text', { x: ax0 + w * wk, y: yA + 22, class: 'ev-tick' }, axis).textContent = w; }
      const band = el('rect', { x: ax0 + 5 * wk, y: yZ - 7, width: wk, height: 14, class: 'ev-band' }, g.mk);
      const lz = el('path', { d: `M${ax0} ${yZ}H${ax0 + 5.5 * wk}`, class: 'ev-line ev-line--red' }, g.mk);
      const lt = el('path', { d: `M${ax0} ${yT}H${ax0 + 26 * wk}`, class: 'ev-line' }, g.mk);
      const Lz = dash(lz), Lt = dash(lt);
      const z0 = pin(g.tp, ax0, yZ, 3.5), t0 = pin(g.tp, ax0, yT, 3.5), te = pin(g.tp, ax0 + 26 * wk, yT, 3.5);
      place(1, 'az', ax0 + 6 * wk + 12, yZ - 9); place(1, 'at', ax0 + 8 * wk, yT + 10); place(1, 'aw', ax1 + 34, yA + 10);
      knots[1] = [X(.962), Y(.15)];
      P[1] = [[X(.975), Y(.42)], knots[1], [X(.9), Y(.22)], F, [X(.728), Y(.5)], [X(.718), Y(.72)], [X(.7), Y(.93)], [X(.45), Y(.95)], [X(.12), Y(.92)], [X(.03), Y(.84)]];
      scenes[1] = (u) => {
        strips.forEach((s, k) => {
          const q = sm(ramp(u, .14 + k * .025, .3 + k * .01)), w = (sw - 5) * q;
          setA(s.r, { x: s.cxk - w / 2, width: Math.max(0, w) });
          drawTo(s.track, s.L, sm(ramp(u, .1 + k * .02, .3 + k * .015))); s.tp.style.opacity = ramp(u, .25, .32);
        });
        const a = ramp(u, .14, .69);
        arcs.forEach((o, k) => { o.arc.style.opacity = ramp(u, .2, .3); const p = o.arc.getPointAtLength(o.L * ((a * 1.6 + k * .17) % 1)); setA(o.dot, { cx: p.x, cy: p.y }); o.dot.style.opacity = ramp(u, .2, .3); });
        const m = sm(ramp(u, .37, .55));
        axis.style.opacity = ramp(u, .33, .4);
        drawTo(lz, Lz, ramp(m, 0, .35)); drawTo(lt, Lt, m); band.style.opacity = ramp(m, .3, .45);
        z0.style.opacity = t0.style.opacity = axis.style.opacity; te.style.opacity = ramp(m, .95, 1);
      };
    }

    // ---------------------------------------------------------------- 03 THE INSIDE: a stream, three folds, seven drops settling
    {
      const g = G[2], b = { x: X(.36), y: Y(.11), w: X(.28), h: Y(.78) }, y0 = Y(.645), A = Y(.024), x0 = X(.08), x1 = X(.95);
      const wave = (x) => y0 + A * Math.sin((x - x0) / X(.115)) * (0.6 + 0.4 * Math.cos((x - x0) / X(.31)));
      const folds = [
        [[.33, .22], [.55, .15], [.6, .58], [.38, .66]],
        [[.47, .3], [.7, .26], [.66, .74], [.44, .7]],
        [[.4, .5], [.62, .46], [.6, .88], [.36, .84]],
      ].map((q, k) => el('path', { d: 'M' + q.map(([a, c]) => `${X(a)} ${Y(c)}`).join('L') + 'Z', class: `ev-fold ev-fold--${k}` }, g.back));
      image(g.ph, 2, b, .5, { 'clip-path': 'url(#ev-c3)' });
      clip('ev-c3', 'path', { d: `M${b.x + b.w * .06} ${b.y}H${b.x + b.w}V${b.y + b.h * .94}L${b.x + b.w * .9} ${b.y + b.h}H${b.x}V${b.y + b.h * .05}Z` });
      knots[2] = [X(.035), Y(.475)];
      const wp = [];
      for (let x = x0; x <= x1 + 1; x += X(.02)) wp.push([x, wave(x)]);
      P[2] = [[X(.025), Y(.7)], knots[2], [X(.05), Y(.6)], ...wp, [X(.975), Y(.5)]];
      const dx = [.16, .26, .73, .8, .87, .2, .93].sort((a, c) => a - c);
      const drops = dx.map((f) => ({ x: X(f), stem: el('path', { class: 'ev-guide' }, g.mk), d: el('circle', { r: 6, class: 'ev-drop' }, g.mk) }));
      // corner leaders ending in pinholes (from 044042)
      const lead = (k, toX) => { const r = box(2, k); const y = r.y + r.h * .32; const p = el('path', { d: `M${r.x < W / 2 ? r.x + r.w + 10 : r.x - 10} ${y}H${toX}`, class: 'ev-guide' }, g.mk); const L = dash(p); const pn = pin(g.tp, toX, y, 3); return { p, L, pn, k }; };
      const leads = [lead('f0', b.x + b.w * .2), lead('x1', b.x + b.w * .85), lead('f1', b.x + b.w * .15), lead('f2', b.x + b.w * .9)];
      // 4:1 washhouse bars beside the lower-right fact
      const f2 = box(2, 'f2'), bx = f2.x + f2.w - 120, by = f2.y - 34;
      const bars = [el('rect', { x: bx, y: by, width: 120, height: 7, class: 'ev-bar' }, g.mk), el('rect', { x: bx + 90, y: by + 12, width: 30, height: 7, class: 'ev-bar ev-bar--tq' }, g.mk)];
      scenes[2] = (u) => {
        folds.forEach((f, k) => { const q = sm(ramp(u, .14 + k * .05, .3 + k * .05)); f.style.opacity = q; f.style.transform = `translateY(${(1 - q) * 30}px)`; });
        const s = 1 - sm(ramp(u, .37, .55));
        drops.forEach((o, k) => {
          const vis = sm(ramp(u, .16 + k * .02, .28 + k * .02)), y = wave(o.x), top = y - Y(.16) * s * (.7 + .3 * ((k * 37) % 5) / 5);
          o.stem.setAttribute('d', `M${o.x} ${y}V${top}`); o.stem.style.opacity = vis * (s > .02 ? 1 : 0);
          setA(o.d, { cx: o.x, cy: top - 6 * s }); o.d.style.opacity = vis;
        });
        leads.forEach((o, k) => { const q = sm(ramp(u, (k === 0 ? .4 : .55) + k * .02, (k === 0 ? .52 : .66) + k * .02)); drawTo(o.p, o.L, q); o.pn.style.opacity = q; });
        const bq = sm(ramp(u, .6, .68)); bars.forEach((r) => { r.style.opacity = bq; });
      };
    }

    // ---------------------------------------------------------------- 04 THE ILLUSION: tag field fills to 67, then paper and labour
    {
      const g = G[3], b = { x: X(.40), y: Y(.12), w: X(.24), h: Y(.76) };
      const ph = image(g.ph, 4, b, .5);
      const tag = slicePt(b, .48, .2);
      const s = Math.min(X(.27), Y(.56)), gx = X(.06), gy = Y(.25), c = s / 10;
      const pat = el('pattern', { id: 'ev-tag', patternUnits: 'userSpaceOnUse', x: gx, y: gy, width: s, height: s }, defs);
      el('image', { href: href(4), x: -s * .55, y: -s * .02, width: s * 2.4, height: s * 3.6, preserveAspectRatio: 'xMidYMid slice' }, pat);
      const cells = [];
      for (let k = 0; k < 100; k++) {
        const x = gx + (k % 10 + .5) * c, y = gy + (Math.floor(k / 10) + .5) * c;
        cells.push(el('circle', { cx: x, cy: y, r: c * .38, class: 'ev-cell' }, g.mk));
      }
      place(3, 'grid', gx, gy + s + 12);
      knots[3] = [X(.035), Y(.13)];
      P[3] = [[X(.975), Y(.5)], [X(.985), Y(.22)], [X(.86), Y(.085)], [X(.66), Y(.1)], tag, [X(.4), Y(.09)], [X(.2), Y(.085)], knots[3], [X(.026), Y(.4)], [X(.024), Y(.7)], [X(.03), Y(.92)]];
      let lastFill = -1;
      scenes[3] = (u) => {
        const fill = Math.floor(67 * ramp(u, .12, .34) + 1e-6);
        if (fill !== lastFill) { cells.forEach((n, k) => n.classList.toggle('on', k < fill)); lastFill = fill; }
        const out = 1 - sm(ramp(u, .55, .64));
        g.mk.style.opacity = sm(ramp(u, .08, .14)) * out;
        ph.style.opacity = out;
      };
    }

    // ---------------------------------------------------------------- 05 THE FUTURE: two lenses, then a 100-unit strip
    {
      const g = G[4], C = [X(.5), Y(.39)], r = Y(.19), ib = { x: C[0] - r * 2.3, y: C[1] - r * 1.6, w: r * 4.6, h: r * 3.4 };
      const cA = clip('ev-c5a', 'circle', { cx: C[0], cy: C[1], r }), cB = clip('ev-c5b', 'circle', { cx: C[0], cy: C[1], r });
      
      image(g.ph, 3, ib, .5, { 'clip-path': 'url(#ev-c5a)' }); image(g.ph, 3, ib, .5, { 'clip-path': 'url(#ev-c5b)' });
      const lens = el('circle', { cx: C[0], cy: C[1], r, class: 'ev-lens', 'clip-path': 'url(#ev-c5a)' }, g.mk);
      const oA = el('circle', { r, class: 'ev-guide' }, g.mk), oB = el('circle', { r, class: 'ev-guide' }, g.mk);
      const vA = el('path', { class: 'ev-guide ev-guide--t' }, g.back), vB = el('path', { class: 'ev-guide ev-guide--t' }, g.back);
      const pins = [pin(g.tp, 0, 0, 3.5), pin(g.tp, 0, 0, 3.5)];
      // strip: 87 · 1 · 12
      const sx0 = X(.1), sx1 = X(.9), sy = Y(.79), sh = 16, u1 = (sx1 - sx0) / 100;
      const s87 = el('rect', { x: sx0, y: sy, height: sh, class: 'ev-s87' }, g.mk);
      const s1 = el('rect', { x: sx0 + 87 * u1, y: sy, width: u1, height: sh, class: 'ev-s1' }, g.mk);
      const s12 = el('rect', { x: sx0 + 88 * u1, y: sy, height: sh, fill: 'url(#ev-hatch)', class: 'ev-s12' }, g.mk);
      const frame = el('rect', { x: sx0 + 87 * u1 - 5, y: sy - 5, width: u1 + 10, height: sh + 10, class: 'ev-frame' }, g.tp);
      const l1 = el('path', { d: `M${sx0 + 87.5 * u1} ${sy + sh + 6}V${sy + sh + Y(.045)}`, class: 'ev-guide' }, g.mk);
      place(4, 's87', sx0, sy + sh + 10); place(4, 's1', sx0 + 87.5 * u1 - 40, sy + sh + Y(.045) + 4); place(4, 's12', sx1, sy - 30);
      const s12t = texts[4].find((t) => t.k === 's12'); if (s12t) { s12t.n.style.left = ''; s12t.n.style.right = `${W - sx1}px`; }
      knots[4] = [X(.035), Y(.43)];
      const m1 = sx0 + 87.5 * u1;
      P[4] = [[X(.03), Y(.92)], [X(.02), Y(.62)], knots[4], [X(.05), Y(.66)], [X(.12), Y(.73)], [X(.5), Y(.745)], [m1 - 18, sy - 14], [m1, sy - 22], [m1 + 18, sy - 10], [m1 + 14, sy + sh + 12], [m1 + 30, sy + sh + 4], [X(.93), Y(.86)], [X(.985), Y(.6)], [X(.98), Y(.24)], [X(.965), Y(.085)]];
      scenes[4] = (u) => {
        const d = 2 * r * .72 * sm(ramp(u, .14, .37)) * (1 - .25 * sm(ramp(u, .9, 1)));
        const a = [C[0] - d / 2, C[1]], b2 = [C[0] + d / 2, C[1]];
        setA(cA, { cx: a[0] }); setA(cB, { cx: b2[0] }); setA(oA, { cx: a[0], cy: a[1] }); setA(oB, { cx: b2[0], cy: b2[1] });
        setA(lens, { cx: b2[0] }); lens.style.opacity = ramp(d, r * .1, r * .4);
        vA.setAttribute('d', `M${a[0]} ${Y(.12)}V${Y(.66)}`); vB.setAttribute('d', `M${b2[0]} ${Y(.12)}V${Y(.66)}`);
        const h = d > 0.5 && d < 2 * r ? Math.sqrt(r * r - d * d / 4) : null;
        pins.forEach((p, k) => { if (h === null) { p.style.opacity = 0; return; } setA(p, { cx: C[0], cy: C[1] + (k ? h : -h) }); p.style.opacity = 1; });
        const q = sm(ramp(u, .37, .55));
        setA(s87, { width: 87 * u1 * ramp(q, 0, .8) }); s1.style.opacity = ramp(q, .8, .9); setA(s12, { width: 12 * u1 * ramp(q, .85, 1) });
        const f = sm(ramp(u, .6, .69)); frame.style.opacity = f; l1.style.opacity = ramp(q, .9, 1);
      };
    }

    // ---------------------------------------------------------------- 06 THE RESISTANCE: from a specimen to a whole flower
    {
      const g = G[5];
      const small = { x: X(.5) - X(.06), y: Y(.47) - X(.09), w: X(.12), h: X(.18) };
      const fin = { x: X(.45) - Y(.72) / 3, y: Y(.12), w: Y(.72) * 2 / 3, h: Y(.72) };
      const regs = [0, 1, 2, 3].map(() => el('rect', { width: 7, height: 7, class: 'ev-reg' }, g.tp));
      // four windows; each shows the same photograph at its own scale
      const macro = [
        { r: { x: X(.30), y: Y(.56), w: X(.11), h: Y(.2) }, f: [.42, .2], s: 3.2 },
        { r: { x: X(.42), y: Y(.42), w: X(.11), h: Y(.2) }, f: [.55, .23], s: 2.4 },
        { r: { x: X(.54), y: Y(.28), w: X(.11), h: Y(.2) }, f: [.5, .38], s: 1.8 },
        { r: { x: X(.66), y: Y(.14), w: X(.11), h: Y(.2) }, f: [.5, .55], s: 1.25 },
      ];
      const tile = (B, k) => ({ x: B.x + (k % 2) * B.w / 2, y: B.y + Math.floor(k / 2) * B.h / 2, w: B.w / 2, h: B.h / 2 });
      const W2 = macro.map((m, k) => {
        const c = clip(`ev-c6-${k}`, 'rect', {});
        const im = el('image', { href: href(5), preserveAspectRatio: 'none', 'clip-path': `url(#ev-c6-${k})` }, g.ph);
        const edge = el('rect', { class: 'ev-win' }, g.mk);
        return { c, im, edge };
      });
      const imgFor = (B) => ({ x: B.x, y: B.y, w: B.w, h: B.h });
      const macroImg = (m) => { const w = m.r.w * m.s * 2.2, h = w * 1.5; return { x: m.r.x + m.r.w / 2 - m.f[0] * w, y: m.r.y + m.r.h / 2 - m.f[1] * h, w, h }; };
      const mixB = (a, b2, t) => ({ x: lerp(a.x, b2.x, t), y: lerp(a.y, b2.y, t), w: lerp(a.w, b2.w, t), h: lerp(a.h, b2.h, t) });
      // marks beside 75%: three solid, one outlined and stitched back together
      const f0 = box(5, 'f0'), mk = [0, 1, 2, 3].map((k) => el('path', { d: tee(f0.x + k * 46, f0.y - 54, 36, 40), class: k < 3 ? 'ev-tee ev-tee--ink' : 'ev-tee ev-tee--re' }, g.mk));
      place(5, 'x25', f0.x, f0.y + f0.h + 10);
      const stem = slicePt(fin, .515, .86);
      knots[5] = [X(.962), Y(.15)];
      P[5] = [[X(.965), Y(.085)], knots[5], [X(.985), Y(.32)], [X(.985), Y(.62)], [X(.95), Y(.9)], [X(.72), Y(.94)], [X(.6), Y(.92)], [stem[0] + X(.02), stem[1] + Y(.07)], stem];
      scenes[5] = (u) => {
        const a = sm(ramp(u, .14, .37)), b2 = sm(ramp(u, .37, .55));
        W2.forEach((o, k) => {
          const m = macro[k];
          const R0 = tile(small, k), R1 = m.r, R2 = tile(fin, k);
          const I0 = imgFor(small), I1 = macroImg(m), I2 = imgFor(fin);
          const R = b2 > 0 ? mixB(R1, R2, b2) : mixB(R0, R1, a), I = b2 > 0 ? mixB(I1, I2, b2) : mixB(I0, I1, a);
          const gap = 3 * Math.min(a, 1 - b2) * 2;
          setA(o.c, { x: R.x + gap, y: R.y + gap, width: Math.max(0, R.w - gap * 2), height: Math.max(0, R.h - gap * 2) });
          setA(o.im, { x: I.x, y: I.y, width: I.w, height: I.h });
          setA(o.edge, { x: R.x + gap, y: R.y + gap, width: Math.max(0, R.w - gap * 2), height: Math.max(0, R.h - gap * 2) });
          o.edge.style.opacity = Math.min(a, 1 - b2) > .02 ? 1 : 0;
        });
        const B = b2 > 0 ? fin : mixB(small, { x: X(.3), y: Y(.14), w: X(.47), h: Y(.62) }, a);
        [[B.x - 10, B.y - 10], [B.x + B.w + 3, B.y - 10], [B.x - 10, B.y + B.h + 3], [B.x + B.w + 3, B.y + B.h + 3]].forEach((p, k) => setA(regs[k], { x: p[0], y: p[1] }));
        regs.forEach((r) => { r.style.opacity = 1 - b2 * .6; });
        const mq2 = sm(ramp(u, .55, .65)); mk.forEach((m) => { m.style.opacity = mq2; });
      };
    }

    // ---------------------------------------------------------------- the persistent seam
    // make every chapter start exactly where the previous one ended
    for (let i = 1; i < P.length; i++) P[i][0] = P[i - 1][P[i - 1].length - 1];
    const flat = []; const bounds = [];
    P.forEach((pts, i) => { (i ? pts.slice(1) : pts).forEach((p) => flat.push(p)); bounds.push(flat.length - 1); });
    const segs = cr(flat);
    const paths = []; let from = 0;
    bounds.forEach((to, i) => { const d = segD(segs.slice(from, to)); from = to; const p = el('path', { d, class: 'ev-seam' }, thread); paths.push({ p, L: p.getTotalLength() }); });
    const tip = el('circle', { r: 4.5, class: 'ev-tip' }, thread);
    const discs = knots.map((k) => el('circle', { cx: k[0], cy: k[1], r: 15, class: 'ev-knot' }, thread));
    seam = (t) => {
      let tipP = null;
      paths.forEach((o, i) => {
        const s = STARTS[i], w = SPANS[i];
        const head = i ? sm(ramp(t, s - .02 * SPANS[i - 1], s + .55 * w)) : .06 + .94 * sm(ramp(t, 0, .55 * w));
        const tail = i < 5 ? ramp(t, s + .9 * w, STARTS[i + 1] + .14 * SPANS[i + 1]) : 0;
        if (head <= tail + 1e-4 || head === 0) { o.p.style.opacity = 0; return; }
        o.p.style.opacity = 1;
        o.p.style.strokeDasharray = `${(head - tail) * o.L} ${o.L * 3}`;
        o.p.style.strokeDashoffset = -tail * o.L;
        if (head > 0) tipP = o.p.getPointAtLength(head * o.L);
      });
      if (tipP) { setA(tip, { cx: tipP.x, cy: tipP.y }); tip.style.opacity = 1; } else tip.style.opacity = 0;
      discs.forEach((d, i) => { const u = (t - STARTS[i]) / SPANS[i]; const v = (i ? sm(ramp(u, -.02, .1)) : 1) * (i === 5 ? 1 : 1 - sm(ramp(u, .9, 1))); d.setAttribute('r', (15 * v).toFixed(2)); });
    };
    G.forEach((g, i) => { g.all = [g.back, g.ph, g.mk, g.tp]; });
    scenes.G = G;
    last = -1;
  }

  function frame() {
    raf = 0;
    const p = progress(); if (p === last) return; last = p;
    const t = p * TOTAL;
    const U = SPANS.map((w, i) => clamp((t - STARTS[i]) / w));
    let cur = 0; U.forEach((u, i) => { if (t >= STARTS[i]) cur = i; });
    groups.forEach((g, i) => {
      const u = U[i];
      const on = (u > 0 && u < 1) || (i === 0 && t <= 0) || (i === 5 && u >= 1) || (i === cur);
      g.style.visibility = on ? 'visible' : 'hidden';
      scenes.G[i].all.forEach((n) => { n.style.display = on ? '' : 'none'; });
      if (!on) return;
      const out = i === 5 ? 1 : 1 - sm(ramp(u, .9, 1));
      scenes.G[i].ph.style.opacity = (i === 0 ? 1 : sm(ramp(u, 0, .12))) * out;
      scenes.G[i].back.style.opacity = out;
      scenes.G[i].tp.style.opacity = out;
      if (i !== 3) scenes.G[i].mk.style.opacity = out;
      scenes[i](u);
      texts[i].forEach((x) => {
        const a = x.a; if (!a) return;
        const o = (i === 0 && x.k === 'h' ? 1 : sm(ramp(u, a[3], a[3] + .07))) * (1 - sm(ramp(u, a[4], a[4] + .06)));
        x.n.style.opacity = o.toFixed(3); x.n.style.transform = `translateY(${((1 - Math.min(1, o * 1.5)) * 14).toFixed(1)}px)`;
      });
    });
    seam(t);
    idx.forEach((li, i) => li.classList.toggle('on', i === cur));
    prov.forEach((s, i) => s.classList.toggle('on', i === cur));
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function measure() {
    const r = root.getBoundingClientRect();
    top0 = r.top + scrollY - (parseFloat(getComputedStyle(stage).top) || 0);
    travel = Math.max(1, root.offsetHeight - stage.offsetHeight);
  }
  function setMode() {
    live = mq.matches && !rm.matches;
    sec.classList.toggle('evd--live', live);
    if (!live) return;
    root.style.setProperty('--ev-travel', TOTAL / 100);
    build(); measure(); last = -1; frame();
  }
  let rt = 0;
  const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { if (live) { build(); measure(); last = -1; frame(); } }, 120); };
  addEventListener('scroll', () => { if (live) queue(); }, { passive: true });
  addEventListener('resize', onResize);
  mq.addEventListener('change', setMode); rm.addEventListener('change', setMode);
  // decode the photographs before laying out, then again once fonts settle
  Promise.all(ART.map((a) => { const im = new Image(); im.src = `${BASE}assets/evidence/art-${a}.webp`; return im.decode().catch(() => {}); })).then(() => { if (live) onResize(); });
  document.fonts?.ready.then(() => { if (live) onResize(); });
  setMode();
}
