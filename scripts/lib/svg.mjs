// Tiny SVG document builder. Text is drawn as outlined glyphs from the atlas
// (scripts/data/glyphs.json), so it renders identically on every device and
// needs no fonts at view time.
import { readFileSync } from 'node:fs';

const atlas = JSON.parse(readFileSync(new URL('../data/glyphs.json', import.meta.url), 'utf8'));

/** Format a number for SVG output: fixed precision, no trailing zeros. */
export const n = (v, p = 2) => {
  const s = Number(v).toFixed(p);
  const t = s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  return t === '-0' ? '0' : t;
};

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FONT_PREFIX = { display: 'd', text: 't', medium: 'm', bold: 'b' };

export class Doc {
  constructor(width, height, label) {
    this.w = width;
    this.h = height;
    this.label = label;
    this.defs = [];
    this.body = [];
    this.css = [];
    this.glyphs = new Map(); // "font:char" -> id
  }

  add(markup) { this.body.push(markup); return this; }
  def(markup) { this.defs.push(markup); return this; }
  style(css) { this.css.push(css); return this; }

  #glyph(fontKey, ch) {
    const font = atlas.fonts[fontKey];
    if (!font) throw new Error(`Unknown font "${fontKey}". Use one of: ${Object.keys(atlas.fonts).join(', ')}`);
    const g = font.glyphs[ch];
    if (!g) {
      throw new Error(
        `The character "${ch}" (U+${ch.codePointAt(0).toString(16).toUpperCase()}) is not in the ${font.name} atlas. ` +
        'Add it to the character list in scripts/make-atlas.mjs and run "npm run atlas".',
      );
    }
    return g;
  }

  /** Glyph positions in font units for a run of text. */
  #layout(str, fontKey, tracking) {
    const font = atlas.fonts[fontKey];
    const out = [];
    let x = 0;
    let prev = null;
    for (const ch of Array.from(String(str))) {
      const [adv] = this.#glyph(fontKey, ch);
      if (prev !== null) x += (font.kern[prev + ch] || 0) + tracking * font.upm;
      out.push([ch, x]);
      x += adv;
      prev = ch;
    }
    return { glyphs: out, width: x, upm: font.upm };
  }

  /** Width of a run of text in px. */
  measure(str, { font = 'text', size = 13, tracking = 0 } = {}) {
    const { width, upm } = this.#layout(str, font, tracking);
    return (width * size) / upm;
  }

  /** Cap height in px for a font at a size (for vertical centring). */
  cap(font, size) { return (atlas.fonts[font].cap * size) / atlas.fonts[font].upm; }

  /**
   * Draw one line of text. (x, y) is the baseline start, middle or end,
   * depending on `anchor`. Returns the width in px.
   *
   * typed: { start, per } reveals the line one character at a time.
   */
  text(str, x, y, { font = 'text', size = 13, fill = '#fff', anchor = 'start', tracking = 0, opacity, cls, typed } = {}) {
    const { glyphs, width, upm } = this.#layout(str, font, tracking);
    const s = size / upm;
    const wpx = width * s;
    const x0 = anchor === 'middle' ? x - wpx / 2 : anchor === 'end' ? x - wpx : x;
    const uses = [];
    let i = 0;
    for (const [ch, gx] of glyphs) {
      const [, d] = this.#glyph(font, ch);
      if (!d) { i++; continue; } // space
      const key = `${font}:${ch}`;
      if (!this.glyphs.has(key)) this.glyphs.set(key, [`${FONT_PREFIX[font]}${this.glyphs.size.toString(36)}`, d]);
      const id = this.glyphs.get(key)[0];
      const reveal = typed ? ` class="ty" style="animation-delay:${n(typed.start + i * typed.per, 3)}s"` : '';
      uses.push(`<use href="#${id}"${gx ? ` x="${Math.round(gx)}"` : ''}${reveal}/>`);
      i++;
    }
    const attrs = [
      `transform="translate(${n(x0)} ${n(y)}) scale(${n(s, 6)})"`,
      `fill="${fill}"`,
      opacity !== undefined ? `opacity="${n(opacity, 3)}"` : '',
      cls ? `class="${cls}"` : '',
    ].filter(Boolean).join(' ');
    this.body.push(`<g ${attrs}>${uses.join('')}</g>`);
    return wpx;
  }

  /** Greedy word wrap to a pixel width. */
  wrap(str, maxWidth, style = {}) {
    const lines = [];
    let line = '';
    for (const word of String(str).split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.measure(next, style) > maxWidth) { lines.push(line); line = word; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  /** Wrapped text block. Returns the baseline of the last line. */
  paragraph(str, x, y, maxWidth, { lineHeight = 19, ...style } = {}) {
    const lines = this.wrap(str, maxWidth, style);
    lines.forEach((line, i) => this.text(line, x, y + i * lineHeight, style));
    return y + (lines.length - 1) * lineHeight;
  }

  toString() {
    const glyphDefs = [...this.glyphs.values()].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
    const css = this.css.length ? `<style>${this.css.join('')}</style>` : '';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img" aria-label="${esc(this.label)}">` +
      `<title>${esc(this.label)}</title>${css}<defs>${glyphDefs}${this.defs.join('')}</defs>${this.body.join('')}</svg>\n`
    );
  }
}
