// Draws assets/telemetry.svg from your GitHub contribution calendar.
// Runs daily in GitHub Actions (.github/workflows/telemetry.yml). No dependencies.
//
//   node scripts/telemetry.mjs             fetch the calendar and draw it
//   node scripts/telemetry.mjs --standby   draw the empty "waiting for first sync" panel
//
// Locally, set GITHUB_TOKEN (any personal access token) and PROFILE_LOGIN.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Doc, n } from './lib/svg.mjs';
import { T, L, panel, RESPONSIVE, REDUCED_MOTION } from './lib/theme.mjs';

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date weekday contributionCount } }
        }
      }
    }
  }`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Quiet to busy: structure blues first, the warm accent only for the busiest days.
const HEAT = ['#0b1630', '#1b3a6e', '#2c66b8', T.atmos, T.dawn];

const plural = (count, word) => `${count.toLocaleString('en-GB')} ${word}${count === 1 ? '' : 's'}`;
const prettyDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

/** Streaks, busiest day and heat levels from the calendar weeks. */
export function summarise(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  const active = days.filter((d) => d.contributionCount > 0);

  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // A day that has not seen a contribution yet does not break the current streak.
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i !== days.length - 1) break;
  }
  const busiest = days.reduce((best, d) => (d.contributionCount > (best?.contributionCount ?? 0) ? d : best), null);

  // Heat levels from the spread of active days. Only the top tenth runs warm.
  const sorted = active.map((d) => d.contributionCount).sort((a, b) => a - b);
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
  const cuts = [q(0.3), q(0.6), q(0.9)];
  const level = (count) => (count === 0 ? 0 : count <= cuts[0] ? 1 : count <= cuts[1] ? 2 : count <= cuts[2] ? 3 : 4);

  return { days, activeDays: active.length, longest, current, busiest, level };
}

/**
 * Renders the panel. Pass `weeks: null` for the standby state shown before
 * the workflow has run for the first time.
 */
export function render({ weeks, total = 0, restricted = 0, updated }) {
  const W = L.full;
  const H = 280;
  const px = L.fullPad;
  const py = 6;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const x0 = px + 28;
  const x1 = px + pw - 28;
  const standby = !weeks;
  const grid = weeks ?? Array.from({ length: 53 }, () => ({ contributionDays: Array.from({ length: 7 }, (_, weekday) => ({ weekday, contributionCount: 0, date: null })) }));
  const stats = summarise(grid);

  const label = standby
    ? 'Contribution activity. Waiting for the first sync.'
    : `Contribution activity: ${plural(total, 'contribution')} in the last 12 months, current streak ${plural(stats.current, 'day')}, longest streak ${plural(stats.longest, 'day')}.`;
  const doc = new Doc(W, H, label);
  doc.style(RESPONSIVE);
  panel(doc, px, py, pw, ph);

  // --- header --------------------------------------------------------------
  doc.add('<g class="w">');
  doc.text('Contributions', x0, py + 36, { font: 'display', size: 13.5, fill: T.bone, tracking: 0.02 });
  if (standby) {
    doc.text('Waiting for the first sync', x0, py + 76, { font: 'bold', size: 24, fill: T.bone });
    doc.text('Run the Telemetry workflow once from the Actions tab. After that it refreshes every day.', x0, py + 98, { font: 'text', size: 13, fill: T.slate });
  } else {
    const tw = doc.text(total.toLocaleString('en-GB'), x0, py + 80, { font: 'bold', size: 32, fill: T.bone });
    doc.text('in the last 12 months', x0 + tw + 10, py + 80, { font: 'text', size: 13.5, fill: T.slate });
    const figures = [
      [plural(stats.current, 'day'), 'Current streak'],
      [plural(stats.longest, 'day'), 'Longest streak'],
      [`${stats.activeDays}`, 'Active days'],
      [stats.busiest?.contributionCount ? `${stats.busiest.contributionCount}` : '0', stats.busiest?.contributionCount ? `Busiest day, ${prettyDate(stats.busiest.date).replace(/ \d{4}$/, '')}` : 'Busiest day'],
    ];
    let fx = x1;
    for (const [value, name] of figures.reverse()) {
      const w = Math.max(doc.measure(value, { font: 'bold', size: 18 }), doc.measure(name, { font: 'text', size: 11.5 }));
      doc.text(value, fx - w, py + 62, { font: 'bold', size: 18, fill: T.bone });
      doc.text(name, fx - w, py + 80, { font: 'text', size: 11.5, fill: T.slate });
      fx -= w + 34;
    }
  }
  doc.add('</g>');

  // Phones get one large line instead of the full header.
  doc.add('<g class="n">');
  if (standby) {
    doc.text('Waiting for the first sync', x0, py + 76, { font: 'bold', size: 38, fill: T.bone });
  } else {
    const tw = doc.text(total.toLocaleString('en-GB'), x0, py + 78, { font: 'bold', size: 50, fill: T.bone });
    doc.text('contributions, last 12 months', x0 + tw + 16, py + 78, { font: 'text', size: 28, fill: T.slate });
  }
  doc.add('</g>');

  // --- calendar ------------------------------------------------------------
  const top = py + 122;
  const pitch = Math.min(14.45, (x1 - x0) / grid.length);
  const cell = pitch - 3.4;
  const left = x1 - pitch * grid.length + 3.4;
  const byLevel = [[], [], [], [], []];
  let today = null;
  let months = '';
  let lastMonth = -1;
  let lastLabelX = -99;
  grid.forEach((week, wi) => {
    const x = left + wi * pitch;
    for (const day of week.contributionDays) {
      const y = top + day.weekday * pitch;
      byLevel[stats.level(day.contributionCount)].push(`M${n(x)} ${n(y)}h${n(cell)}v${n(cell)}h-${n(cell)}z`);
      today = [x, y];
    }
    const first = week.contributionDays[0];
    if (first?.date) {
      const month = Number(first.date.slice(5, 7)) - 1;
      if (month !== lastMonth && x - lastLabelX > 30 && wi < grid.length - 1) {
        if (lastMonth !== -1 || Number(first.date.slice(8, 10)) <= 7) {
          doc.add('<g class="w">');
          doc.text(MONTHS[month], x, top - 9, { font: 'text', size: 10.5, fill: T.slate });
          doc.add('</g>');
          lastLabelX = x;
        }
        lastMonth = month;
      }
    }
  });
  byLevel.forEach((cells, i) => {
    if (cells.length) doc.add(`<path d="${cells.join('')}" fill="${HEAT[i]}" stroke="${HEAT[i]}" stroke-width="1.6" stroke-linejoin="round"/>`);
  });
  if (!standby && today) {
    // The most recent day carries a slow pulse for the first two minutes: the panel is live data.
    doc.style('.now{animation:now 2.4s steps(10) 50 alternate}@keyframes now{from{opacity:.95}to{opacity:.25}}');
    doc.add(`<rect class="now" x="${n(today[0] - 2.3)}" y="${n(today[1] - 2.3)}" width="${n(cell + 4.6)}" height="${n(cell + 4.6)}" rx="3.6" fill="none" stroke="${T.bone}" stroke-width="1.1" opacity=".95"/>`);
  }

  // --- footer --------------------------------------------------------------
  const fy = top + pitch * 7 + 20;
  doc.add('<g class="w">');
  if (!standby) {
    const note = restricted > 0 ? `Updated ${prettyDate(updated)}. ${restricted.toLocaleString('en-GB')} of these are in private repositories.` : `Updated ${prettyDate(updated)}.`;
    doc.text(note, x0, fy, { font: 'text', size: 11.5, fill: T.slate });
  }
  const moreW = doc.measure('More', { font: 'text', size: 11.5 });
  doc.text('More', x1 - moreW, fy, { font: 'text', size: 11.5, fill: T.slate });
  let lx = x1 - moreW - 8;
  for (let i = 4; i >= 0; i--) {
    lx -= 10;
    doc.add(`<rect x="${n(lx)}" y="${n(fy - 9.5)}" width="10" height="10" rx="2.4" fill="${HEAT[i]}"/>`);
    lx -= 3.5;
  }
  doc.text('Less', lx - 4.5 - doc.measure('Less', { font: 'text', size: 11.5 }), fy, { font: 'text', size: 11.5, fill: T.slate });
  doc.add('</g>');

  doc.style(REDUCED_MOTION);
  return doc.toString();
}

async function fetchCalendar(login, token) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-telemetry' },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.errors) {
    throw new Error(`GitHub API request failed (${response.status}): ${JSON.stringify(payload.errors ?? payload.message ?? payload)}`);
  }
  const collection = payload.data?.user?.contributionsCollection;
  if (!collection) throw new Error(`No GitHub user called "${login}".`);
  return collection;
}

async function main() {
  const target = new URL('../assets/telemetry.svg', import.meta.url);
  if (process.argv.includes('--standby')) {
    writeFileSync(target, render({ weeks: null }));
    console.log('assets/telemetry.svg: standby panel written');
    return;
  }
  const login = process.env.PROFILE_LOGIN || process.env.GITHUB_REPOSITORY_OWNER;
  const token = process.env.GITHUB_TOKEN;
  if (!login || !token) throw new Error('Set GITHUB_TOKEN and PROFILE_LOGIN (GitHub Actions sets both for you).');
  const collection = await fetchCalendar(login, token);
  const calendar = collection.contributionCalendar;
  writeFileSync(target, render({
    weeks: calendar.weeks,
    total: calendar.totalContributions,
    restricted: collection.restrictedContributionsCount,
    updated: new Date().toISOString().slice(0, 10),
  }));
  console.log(`assets/telemetry.svg: ${calendar.totalContributions} contributions for ${login}`);
}

// Run only when called directly, so the preview script can import render().
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => { console.error(error.message); process.exit(1); });
}
