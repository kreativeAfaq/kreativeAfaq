// Builds every static panel in assets/ from profile.config.mjs.
// No dependencies:  node scripts/build.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import config from '../profile.config.mjs';
import { hero } from './panels/hero.mjs';
import { tiles } from './panels/tiles.mjs';
import { closing, buttons } from './panels/closing.mjs';
import { render as telemetry } from './telemetry.mjs';

const out = new URL('../assets/', import.meta.url);
mkdirSync(out, { recursive: true });

const files = [['hero', hero(config)], ...tiles(config), ['closing', closing(config)], ...buttons(config)];

// The contribution panel is drawn by the daily workflow. Until it has run
// once, ship an honest "waiting for first sync" panel in its place.
if (!existsSync(new URL('telemetry.svg', out))) files.push(['telemetry', { svg: telemetry({ weeks: null }), info: 'standby until the workflow runs' }]);

for (const [name, { svg, info }] of files) {
  writeFileSync(new URL(`${name}.svg`, out), svg);
  console.log(`assets/${name}.svg`.padEnd(34), `${(svg.length / 1024).toFixed(1)} KB`.padStart(9), info ? `  ${info}` : '');
}
