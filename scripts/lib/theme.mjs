// Design tokens. Cool tones carry structure, warm tones mark what is live or
// what matters most. Change them here and rebuild.
export const T = {
  midnight: '#050915', // panel base
  navy: '#081125', //     panel top, a shade lighter
  hull: '#0c1730', //     chips and raised surfaces
  seam: '#1d2b49', //     hairlines and borders
  atmos: '#5cc8ff', //    cool accent
  dawn: '#ffb454', //     warm accent
  bone: '#edf1fa', //     headings
  fog: '#c1cae0', //      body text
  slate: '#8794b4', //    secondary text
  dusk: '#56637f', //     quiet details
};

// Layout shared by every panel.
export const L = {
  full: 832, //   width of a full-width panel image
  fullPad: 12, // transparent margin left and right of a full-width panel
  tile: 408, //   width of a half-width tile image; two plus a space fit GitHub's 846px column, with room to spare on 1280px screens
  tilePad: 6, //  transparent margin around a tile
  radius: 14,
  inset: 22, //   padding inside a panel
};

/** Panel background: rounded, faint top-to-bottom gradient, hairline border. */
export function panel(doc, x, y, w, h) {
  doc.def(
    `<linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.navy}"/><stop offset="1" stop-color="${T.midnight}"/></linearGradient>`,
  );
  doc.add(`<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${L.radius}" fill="url(#pbg)" stroke="${T.seam}"/>`);
}

// Full-width panels are scaled down a lot on phones. They carry two layers:
// .w (wide) and .n (narrow, larger type), switched by the image's own width.
export const RESPONSIVE = '.n{display:none}@media (max-width:560px){.w{display:none}.n{display:inline}}';

export const REDUCED_MOTION = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
