// Hero: the name over a dotted Earth at dawn, with a live link drawn from
// where the work is built to where it runs.
import { readFileSync } from 'node:fs';
import { Doc, n } from '../lib/svg.mjs';
import { T, L, panel, RESPONSIVE, REDUCED_MOTION } from '../lib/theme.mjs';

const globe = JSON.parse(readFileSync(new URL('../data/globe.json', import.meta.url), 'utf8'));
const rad = (d) => (d * Math.PI) / 180;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c.join(',')})`;

// Small seeded generator so the star field is the same on every build.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// View: the camera sits above (LON0, LAT0); north is up.
const LON0 = 36;
const LAT0 = -5;
const R = 400;

function toView(lon, lat) {
  const l = rad(lon - LON0);
  const p = rad(lat);
  const p0 = rad(LAT0);
  return [
    Math.cos(p) * Math.sin(l),
    Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l),
    Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l),
  ];
}

export function hero(cfg) {
  const W = L.full;
  const H = 424;
  const px = L.fullPad;
  const py = 6;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const cx = W / 2;
  const apex = 208; // y of the top of the globe
  const cy = apex + R;
  const bottom = py + ph;
  const { from, to } = cfg.link;

  const doc = new Doc(W, H, `${cfg.name}, ${cfg.role}. ${cfg.tagline} Based in ${from.label}, working with the ${to.label}.`);
  doc.style(RESPONSIVE);
  panel(doc, px, py, pw, ph);
  doc.def(`<clipPath id="pc"><rect x="${px + 1}" y="${py + 1}" width="${pw - 2}" height="${ph - 2}" rx="${L.radius - 1}"/></clipPath>`);

  const screen = ([x, y]) => [cx + R * x, cy - R * y];

  // Sun sits just behind the lower right limb: dawn breaks over the east.
  const sunAngle = rad(57);
  const sunRaw = [Math.sin(sunAngle), Math.cos(sunAngle), -0.16];
  const sunLen = Math.hypot(...sunRaw);
  const sun = sunRaw.map((v) => v / sunLen);
  const sunPt = [cx + R * Math.sin(sunAngle), cy - R * Math.cos(sunAngle)];

  // --- stars -------------------------------------------------------------
  const rand = rng(20261217);
  let stars = '';
  for (let i = 0; i < 90; i++) {
    const x = px + 8 + rand() * (pw - 16);
    const y = py + 8 + rand() * (ph - 16);
    const size = 0.5 + rand() * rand() * 1.1;
    const a = 0.18 + rand() * 0.55;
    if (Math.hypot(x - cx, y - cy) < R + 10) continue; // behind the globe
    if (y > 50 && y < 182 && x > 110 && x < W - 110) continue; // keep the title clear
    stars += `<circle cx="${n(x, 1)}" cy="${n(y, 1)}" r="${n(size)}" fill="${rand() > 0.8 ? T.atmos : T.bone}" opacity="${n(a)}"/>`;
  }
  doc.add(`<g>${stars}</g>`);

  // --- globe -------------------------------------------------------------
  doc.def(
    `<radialGradient id="halo" cx="${cx}" cy="${cy}" r="${R * 1.1}" gradientUnits="userSpaceOnUse">` +
      `<stop offset="${n(1 / 1.1, 4)}" stop-color="${T.atmos}" stop-opacity=".34"/><stop offset=".94" stop-color="${T.atmos}" stop-opacity=".10"/><stop offset="1" stop-color="${T.atmos}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="disc" cx="${cx}" cy="${cy}" r="${R}" gradientUnits="userSpaceOnUse">` +
      `<stop offset=".55" stop-color="#040a18"/><stop offset=".9" stop-color="#071634"/><stop offset="1" stop-color="#0e2a5c"/></radialGradient>` +
    `<radialGradient id="sun" cx="${n(sunPt[0])}" cy="${n(sunPt[1])}" r="230" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".05" stop-color="#ffd79a" stop-opacity=".75"/><stop offset=".22" stop-color="${T.dawn}" stop-opacity=".26"/><stop offset=".55" stop-color="${T.dawn}" stop-opacity=".07"/><stop offset="1" stop-color="${T.dawn}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="limb" x1="${cx - R * 0.8}" y1="0" x2="${cx + R * 0.86}" y2="0" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0" stop-color="${T.atmos}" stop-opacity=".25"/><stop offset=".55" stop-color="${T.atmos}" stop-opacity=".9"/><stop offset=".86" stop-color="#ffe0ad"/><stop offset="1" stop-color="#fff6e6"/></linearGradient>`,
  );

  let g = '';
  g += `<circle cx="${cx}" cy="${cy}" r="${n(R * 1.1)}" fill="url(#halo)"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#disc)"/>`;

  // Graticule: faint parallels and meridians.
  let grid = '';
  const trace = (points) => {
    let d = '';
    let pen = false;
    for (const [lon, lat] of points) {
      const v = toView(lon, lat);
      const [sx, sy] = screen(v);
      if (v[2] <= 0.01 || sy > bottom + 4) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${n(sx, 1)} ${n(sy, 1)}`;
      pen = true;
    }
    return d;
  };
  for (let lat = 15; lat <= 75; lat += 15) grid += trace(Array.from({ length: 181 }, (_, i) => [-180 + i * 2, lat]));
  for (let lon = -180; lon < 180; lon += 15) grid += trace(Array.from({ length: 46 }, (_, i) => [lon, i * 2]));
  g += `<path d="${grid}" fill="none" stroke="#2a4274" stroke-width=".6" opacity=".42"/>`;

  // Land: one dot per sample, coloured by how much dawn light reaches it.
  const NIGHT = [86, 124, 204];
  const DAY = [255, 196, 120];
  const buckets = new Map();
  for (const [lat, count, runs] of globe.rows) {
    for (let r = 0; r < runs.length; r += 2) {
      for (let i = runs[r]; i < runs[r] + runs[r + 1]; i++) {
        const lon = -180 + (360 * (i + 0.5)) / count;
        const v = toView(lon, lat);
        if (v[2] <= 0.03) continue;
        const [sx, sy] = screen(v);
        if (sy > bottom + 2 || sx < px - 2 || sx > px + pw + 2) continue;
        const light = smooth(-0.12, 0.62, v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2]);
        const edge = smooth(0.02, 0.34, v[2]);
        const lightStep = Math.round(light * 5);
        const edgeStep = Math.max(1, Math.round(edge * 3));
        const key = `${lightStep}:${edgeStep}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push([sx, sy]);
      }
    }
  }
  // Each dot is a dash as long as it is thick. Squares this small read as
  // dots and cost a fraction of round caps to redraw while the link animates.
  let dots = '';
  let dotCount = 0;
  for (const [key, list] of [...buckets].sort()) {
    const [lightStep, edgeStep] = key.split(':').map(Number);
    const t = lightStep / 5;
    const alpha = (0.62 + 0.34 * t) * (edgeStep / 3);
    const width = 1.1 + 0.45 * (edgeStep / 3) + 0.2 * t;
    const d = list.map(([x, y]) => `M${n(x - width / 2, 1)} ${n(y, 1)}h${n(width)}`).join('');
    dotCount += list.length;
    dots += `<path d="${d}" stroke="${rgb(mix(NIGHT, DAY, t))}" stroke-width="${n(width)}" opacity="${n(alpha)}"/>`;
  }
  g += `<g fill="none">${dots}</g>`;

  // Limb light and the sunrise.
  g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#limb)" stroke-width="1.2"/>`;
  g += `<circle cx="${n(sunPt[0])}" cy="${n(sunPt[1])}" r="230" fill="url(#sun)"/>`;
  doc.add(`<g clip-path="url(#pc)">${g}</g>`);

  // --- the link ------------------------------------------------------------
  const a = toView(from.lon, from.lat);
  const b = toView(to.lon, to.lat);
  const omega = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const along = (t, lift) => {
    const k1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const k2 = Math.sin(t * omega) / Math.sin(omega);
    const s = 1 + lift * Math.sin(Math.PI * t);
    return screen([(a[0] * k1 + b[0] * k2) * s, (a[1] * k1 + b[1] * k2) * s]);
  };
  const STEPS = 64;
  const poly = (lift) => Array.from({ length: STEPS + 1 }, (_, i) => along(i / STEPS, lift));
  const toPath = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x, 1)} ${n(y, 1)}`).join('');
  const arcPts = poly(0.115);
  const arcLen = arcPts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - arcPts[i][0], p[1] - arcPts[i][1]), 0);
  const A = screen(a);
  const B = screen(b);
  const len = n(arcLen + 1, 1);

  doc.def(
    `<linearGradient id="arc" x1="${n(A[0])}" y1="${n(A[1])}" x2="${n(B[0])}" y2="${n(B[1])}" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0" stop-color="${T.dawn}"/><stop offset=".5" stop-color="#f2e3d0"/><stop offset="1" stop-color="${T.atmos}"/></linearGradient>`,
  );
  // One pulse every 8s: out from the source, a packet crosses, the far end
  // answers. Browsers redraw the whole image on every frame while a loop is
  // running, so it plays `pulses` times (2 minutes by default) and then rests.
  const pulses = cfg.link.pulses ?? 15;
  const loop = `8s steps(48) 3.2s ${pulses}`; // about 24 redraws a second while a pulse is moving
  doc.style(
    `.draw{animation:draw 1.7s cubic-bezier(.5,0,.2,1) 1.2s backwards}@keyframes draw{from{stroke-dashoffset:${len}}}` +
    `.pkt{animation:pkt ${loop}}@keyframes pkt{0%{stroke-dashoffset:18}27%,100%{stroke-dashoffset:-${len}}}` +
    `.ping{transform-box:fill-box;transform-origin:center;opacity:0}` +
    `.p1{animation:p1 ${loop}}@keyframes p1{0%{transform:scale(.35);opacity:.9}24%,100%{transform:scale(2.6);opacity:0}}` +
    `.p2{animation:p2 ${loop}}@keyframes p2{0%,25%{transform:scale(.35);opacity:0}26%{transform:scale(.35);opacity:.9}50%,100%{transform:scale(2.6);opacity:0}}` +
    `.ty{animation:ty .01s steps(1) backwards}@keyframes ty{from{opacity:0}}` +
    `.fade{animation:fade .7s ease-out 2.7s backwards}@keyframes fade{from{opacity:0}}`,
  );

  let link = '';
  link += `<path d="${toPath(poly(0))}" fill="none" stroke="${T.bone}" stroke-width=".8" stroke-dasharray="1.5 4" opacity=".3"/>`;
  link += `<path class="draw" d="${toPath(arcPts)}" fill="none" stroke="url(#arc)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="${len}"/>`;
  link += `<path class="pkt" d="${toPath(arcPts)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="18 ${n(arcLen * 3, 0)}" stroke-dashoffset="18"/>`;
  const node = ([x, y], colour, ping) =>
    `<circle class="ping ${ping}" cx="${n(x, 1)}" cy="${n(y, 1)}" r="7" fill="none" stroke="${colour}" stroke-width="1.2"/>` +
    `<circle cx="${n(x, 1)}" cy="${n(y, 1)}" r="7" fill="${colour}" opacity=".16"/>` +
    `<circle cx="${n(x, 1)}" cy="${n(y, 1)}" r="3.2" fill="${colour}"/><circle cx="${n(x, 1)}" cy="${n(y, 1)}" r="1.3" fill="#fff"/>`;
  link += node(A, T.dawn, 'p1') + node(B, T.atmos, 'p2');
  doc.add(`<g clip-path="url(#pc)">${link}</g>`);

  // --- callouts (wide layout only) ---------------------------------------
  const callout = (pt, side, colour, label, note) => {
    const labelStyle = { font: 'bold', size: 12.5, tracking: 0.01 };
    const noteStyle = { font: 'text', size: 11 };
    const w = Math.max(doc.measure(label, labelStyle), doc.measure(note, noteStyle)) + 38;
    const h = 42;
    const x = side === 'left' ? px + 26 : px + pw - 26 - w;
    const y = 214;
    const anchor = side === 'left' ? [x + w, y + h - 10] : [x, y + h - 10];
    doc.add(`<g class="w fade">`);
    doc.add(`<path d="M${n(pt[0], 1)} ${n(pt[1], 1)}L${n(anchor[0], 1)} ${n(anchor[1], 1)}" stroke="${colour}" stroke-width=".8" opacity=".55"/>`);
    doc.add(`<rect x="${n(x)}" y="${y}" width="${n(w)}" height="${h}" rx="8" fill="${T.midnight}" fill-opacity=".82" stroke="${T.seam}"/>`);
    doc.add(`<rect x="${n(x + 12)}" y="${y + 12}" width="5" height="5" rx="1" fill="${colour}"/>`);
    doc.text(label, x + 25, y + 18.5, { ...labelStyle, fill: T.bone });
    doc.text(note, x + 25, y + 33, { ...noteStyle, fill: T.slate });
    doc.add(`</g>`);
  };
  callout(B, 'left', T.atmos, to.label, to.note);
  callout(A, 'right', T.dawn, from.label, from.note);

  // --- title ---------------------------------------------------------------
  doc.text(cfg.name.toUpperCase(), cx, 112, { font: 'display', size: 56, fill: T.bone, anchor: 'middle', tracking: 0.06 });
  doc.add(`<g class="w">`);
  doc.text(cfg.role, cx, 149, { font: 'medium', size: 17.5, fill: T.bone, anchor: 'middle', tracking: 0.03, typed: { start: 0.3, per: 0.03 } });
  doc.text(cfg.tagline, cx, 173, { font: 'text', size: 13.5, fill: T.slate, anchor: 'middle', tracking: 0.01 });
  doc.add(`</g><g class="n">`);
  doc.text(cfg.role, cx, 164, { font: 'medium', size: 31, fill: T.bone, anchor: 'middle', tracking: 0.02 });
  doc.add(`</g>`);

  doc.style(REDUCED_MOTION);
  return { svg: doc.toString(), info: `${dotCount} land dots` };
}
