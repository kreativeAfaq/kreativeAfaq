// The closing bar and the contact buttons.
import { Doc, n } from '../lib/svg.mjs';
import { T, L, panel, RESPONSIVE } from '../lib/theme.mjs';

export function closing(cfg) {
  const W = L.full;
  const H = 84;
  const px = L.fullPad;
  const py = 6;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const { line, note } = cfg.closing;
  const doc = new Doc(W, H, `${line} ${note}`);
  doc.style(RESPONSIVE);
  panel(doc, px, py, pw, ph);
  const mid = py + ph / 2;

  doc.add('<g class="w">');
  doc.add(`<circle cx="${px + 34}" cy="${mid}" r="8" fill="${T.dawn}" opacity=".16"/><circle cx="${px + 34}" cy="${mid}" r="3.6" fill="${T.dawn}"/>`);
  doc.text(line, px + 54, mid + doc.cap('medium', 17) / 2, { font: 'medium', size: 17, fill: T.bone });
  doc.text(note, px + pw - 28, mid + doc.cap('text', 13.5) / 2, { font: 'text', size: 13.5, fill: T.slate, anchor: 'end' });
  doc.add('</g><g class="n">');
  doc.text(line, W / 2, mid + doc.cap('medium', 31) / 2, { font: 'medium', size: 31, fill: T.bone, anchor: 'middle' });
  doc.add('</g>');
  return { svg: doc.toString() };
}

export function buttons(cfg) {
  const W = 176;
  const H = 52;
  return cfg.buttons.map(({ file, label }) => {
    const doc = new Doc(W, H, label);
    const style = { font: 'bold', size: 13.5, tracking: 0.02 };
    const tw = doc.measure(label, style);
    const start = (W - (tw + 14)) / 2;
    doc.add(`<rect x="6.5" y="6.5" width="${W - 13}" height="${H - 13}" rx="10" fill="${T.hull}" stroke="#2c4270"/>`);
    doc.add(`<rect x="${n(start)}" y="${n(H / 2 - 3)}" width="6" height="6" rx="1.4" fill="${T.dawn}"/>`);
    doc.text(label, start + 14, H / 2 + doc.cap('bold', 13.5) / 2, { ...style, fill: T.bone });
    return [file, { svg: doc.toString() }];
  });
}
