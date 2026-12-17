// Half-width tiles: about, experience, stack and work. Two fit side by side
// on desktop and they stack into one column on a phone.
import { Doc, n } from '../lib/svg.mjs';
import { T, L, panel } from '../lib/theme.mjs';

const W = L.tile;
const X0 = L.tilePad + L.inset; //         left edge of content
const X1 = W - L.tilePad - L.inset; //     right edge of content
const INNER = X1 - X0;
const TOP = L.tilePad + L.inset;
const BOTTOM_PAD = L.tilePad + L.inset;

const TITLE = { font: 'display', size: 13.5, fill: T.bone, tracking: 0.02 };
const CHIP = { font: 'medium', size: 11.5 };
const CHIP_H = 24;

/** Splits chips into rows that fit, keeping the rows a similar length. */
function chipRows(doc, items, maxWidth) {
  const sized = items.map((raw) => {
    const core = raw.startsWith('*');
    const label = core ? raw.slice(1) : raw;
    return { label, core, w: doc.measure(label, CHIP) + 18 + (core ? 9 : 0) };
  });
  let lines = 1;
  let used = 0;
  for (const c of sized) {
    if (used && used + c.w > maxWidth) { lines++; used = 0; }
    used += c.w + 6;
  }
  const target = sized.reduce((sum, c) => sum + c.w + 6, 0) / lines;
  const rows = [[]];
  used = 0;
  for (const c of sized) {
    const current = rows[rows.length - 1];
    const overflow = used + c.w > maxWidth;
    const pastTarget = rows.length < lines && used + c.w / 2 > target;
    if (current.length && (overflow || pastTarget)) { rows.push([]); used = 0; }
    rows[rows.length - 1].push(c);
    used += c.w + 6;
  }
  return rows;
}

/**
 * Draws a wrapping block of chips. A leading * marks a core item: brighter
 * text and a warm tick. Returns the y just below the last row.
 */
function chips(doc, items, x, y, maxWidth) {
  let cy = y;
  for (const rowItems of chipRows(doc, items, maxWidth)) {
    let cx = x;
    for (const { label, core, w } of rowItems) {
      doc.add(`<rect x="${n(cx + 0.5)}" y="${n(cy + 0.5)}" width="${n(w - 1)}" height="${CHIP_H - 1}" rx="6" fill="${T.hull}" stroke="${core ? '#2c4270' : T.seam}"/>`);
      if (core) doc.add(`<rect x="${n(cx + 8)}" y="${n(cy + 7.5)}" width="2.5" height="9" rx="1.25" fill="${T.dawn}"/>`);
      doc.text(label, cx + 9 + (core ? 9 : 0), cy + 16, { ...CHIP, fill: core ? T.bone : T.fog });
      cx += w + 6;
    }
    cy += CHIP_H + 6;
  }
  return cy - 6;
}

/** Height a chip block will take, without drawing it. */
function chipsHeight(items, maxWidth) {
  const probe = new Doc(1, 1, '');
  return chips(probe, items, 0, 0, maxWidth);
}

// A tile is described by a draw function that returns the y where its
// content ends. Rows of tiles share the tallest height so their edges align.
function tile(label, draw, height) {
  const measure = new Doc(W, 10, label);
  const needed = Math.ceil(draw(measure, 9999) + BOTTOM_PAD);
  const H = height ?? needed;
  const doc = new Doc(W, H, label);
  panel(doc, L.tilePad, L.tilePad, W - L.tilePad * 2, H - L.tilePad * 2);
  draw(doc, H);
  return { svg: doc.toString(), needed };
}

/** Build a row of tiles at a common height. */
function row(specs) {
  const height = Math.max(...specs.map(([label, draw]) => tile(label, draw).needed));
  return specs.map(([label, draw]) => tile(label, draw, height).svg);
}

// --- about -----------------------------------------------------------------
function about(cfg) {
  const { statement, facts } = cfg.about;
  const label = `About. ${statement} ${facts.map(([k, v]) => `${k}: ${v}.`).join(' ')}`;
  return [label, (doc) => {
    let y = doc.paragraph(statement, X0, TOP + 15, INNER, { font: 'medium', size: 16.5, lineHeight: 24.5, fill: T.bone });
    y += 20;
    doc.add(`<path d="M${X0} ${n(y)}H${X1}" stroke="${T.seam}"/>`);
    y += 23;
    for (const [key, value] of facts) {
      doc.text(key, X0, y, { font: 'text', size: 12, fill: T.slate });
      doc.text(value, X0 + 104, y, { font: 'medium', size: 12.5, fill: T.fog });
      y += 22;
    }
    return y - 22 + 2;
  }];
}

// --- experience ------------------------------------------------------------
function experience(cfg) {
  const items = cfg.experience;
  const label = `Experience. ${items.map((e) => `${e.years}: ${e.role}, ${e.where}.`).join(' ')}`;
  return [label, (doc, H) => {
    doc.text('Experience', X0, TOP + 12, TITLE);
    const railX = X0 + 5;
    const textX = X0 + 24;
    const first = TOP + 48;
    // Spread the entries over the tile's full height when it is taller than needed.
    const natural = 56;
    const gap = H === 9999 ? natural : Math.max(natural, (H - BOTTOM_PAD - 18 - first) / (items.length - 1));
    const last = first + gap * (items.length - 1);
    doc.add(`<path d="M${railX} ${n(first - 4)}V${n(last - 4)}" stroke="${T.seam}" stroke-width="1.5"/>`);
    items.forEach((e, i) => {
      const y = first + gap * i;
      if (e.current) {
        doc.add(`<circle cx="${railX}" cy="${n(y - 4)}" r="8" fill="${T.dawn}" opacity=".16"/><circle cx="${railX}" cy="${n(y - 4)}" r="4" fill="${T.dawn}"/>`);
      } else {
        doc.add(`<circle cx="${railX}" cy="${n(y - 4)}" r="4" fill="${T.midnight}" stroke="${T.slate}" stroke-width="1.5"/>`);
      }
      doc.text(e.role, textX, y, { font: 'bold', size: 13.5, fill: T.bone });
      doc.text(e.years, X1, y, { font: 'medium', size: 11.5, fill: e.current ? T.dawn : T.slate, anchor: 'end' });
      doc.text(e.where, textX, y + 18, { font: 'text', size: 12.5, fill: T.slate });
    });
    return last + 18 + 2;
  }];
}

// --- stack -----------------------------------------------------------------
function stack(group, withLegend) {
  const label = `${group.title}. ${group.groups.map(([k, items]) => `${k}: ${items.map((s) => s.replace(/^\*/, '')).join(', ')}.`).join(' ')}`;
  return [label, (doc) => {
    doc.text(group.title, X0, TOP + 12, TITLE);
    if (withLegend) {
      const legend = 'core tools';
      const lw = doc.measure(legend, { font: 'text', size: 11 });
      doc.add(`<rect x="${n(X1 - lw - 9)}" y="${TOP + 3}" width="2.5" height="9" rx="1.25" fill="${T.dawn}"/>`);
      doc.text(legend, X1 - lw, TOP + 11.5, { font: 'text', size: 11, fill: T.slate });
    }
    let y = TOP + 40;
    for (const [name, items] of group.groups) {
      doc.text(name, X0, y, { font: 'text', size: 12, fill: T.slate });
      y = chips(doc, items, X0, y + 9, INNER) + 22;
    }
    return y - 22;
  }];
}

// --- work ------------------------------------------------------------------
function work(item) {
  const label = `${item.title} (${item.status}). ${item.body} ${item.tags.join(', ')}.`;
  const tagsHeight = chipsHeight(item.tags, INNER);
  return [label, (doc, H) => {
    doc.text(item.title, X0, TOP + 14, { ...TITLE, size: 15 });
    const statusStyle = { font: 'medium', size: 11.5 };
    const sw = doc.measure(item.status, statusStyle);
    doc.text(item.status, X1, TOP + 13, { ...statusStyle, fill: item.live ? T.dawn : T.slate, anchor: 'end' });
    doc.add(`<circle cx="${n(X1 - sw - 9)}" cy="${TOP + 9}" r="3" fill="${item.live ? T.dawn : 'none'}" stroke="${item.live ? T.dawn : T.slate}" stroke-width="1.2"/>`);
    const end = doc.paragraph(item.body, X0, TOP + 44, INNER, { font: 'text', size: 13, lineHeight: 19.5, fill: T.fog });
    // Tags sit on the bottom edge so all four tiles line up.
    const tagsY = H === 9999 ? end + 18 : H - BOTTOM_PAD - tagsHeight;
    return chips(doc, item.tags, X0, tagsY, INNER);
  }];
}

export function tiles(cfg) {
  const out = [];
  const [aboutSvg, expSvg] = row([about(cfg), experience(cfg)]);
  out.push(['about', aboutSvg], ['experience', expSvg]);
  row(cfg.stack.map((g, i) => stack(g, i === 0))).forEach((svg, i) => out.push([cfg.stack[i].file, svg]));
  row(cfg.work.map(work)).forEach((svg, i) => out.push([cfg.work[i].file, svg]));
  return out.map(([name, svg]) => [name, { svg }]);
}
