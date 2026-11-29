#!/usr/bin/env node
// Draws the two strain-log charts of the landing page as inline SVG at build time.
// Usage: node night-chart.mjs < index.html > filled.html  (data dir: ../data, or argv[2])
// Fills {{NIGHT_CHART}}, {{LID_CHART}} and {{LID_TABLE}}. Reads only the committed fixtures
// site/data/strain-night.tsv and site/data/strain-lid-run.tsv, never ~/.agent-awake.
// A gap of more than 10 minutes between rows is drawn as a gap (the Mac was asleep); nothing is interpolated.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const GAP = 600; // seconds: a longer silence between two rows is sleep
const STEP = 60; // one row stands for one minute

function load(file) {
  const lines = readFileSync(join(DATA, file), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  const cols = lines[0].split('\t');
  return lines.slice(1).map((l) => {
    const v = Object.fromEntries(l.split('\t').map((x, i) => [cols[i], x]));
    return {
      t: Date.parse(v.time) / 1000,
      bc: Number(v.battery_c),
      pct: Number(v.battery_pct),
      agent: Number(v.agents) > 0,
      mode: v.lid_mode === 'true',
      hold: v.holding === 'true',
      lid: v.lid_closed === 'true',
      bat: v.on_battery === 'true',
    };
  });
}

const r1 = (n) => String(Math.round(n * 10) / 10);
const hhmm = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Ramer-Douglas-Peucker in pixel space: keeps every point that changes the shape by more than eps px
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > best) { best = d; bi = i; }
    }
    if (best > eps) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// consecutive rows no further apart than GAP
function segments(rows) {
  const out = [];
  let cur = [];
  rows.forEach((r, i) => {
    if (i && r.t - rows[i - 1].t > GAP) { out.push(cur); cur = []; }
    cur.push(r);
  });
  if (cur.length) out.push(cur);
  return out;
}

function chart(o) {
  const rows = o.rows;
  const { id, t0, t1, width: WV, right: R, ticks } = o;
  const L = 44, W = WV - L - R;
  const x = (t) => L + ((t - t0) / (t1 - t0)) * W;

  const bands = [
    ['agent', 'Agent running', 'band-a'],
    ['mode', 'Lid-closed mode on', 'band-a'],
    ['hold', 'Heat hold on (agents wait)', 'band-h'],
    ['lid', 'Lid closed', 'band-m'],
    ['bat', 'On battery power', 'band-m'],
  ];
  const BT = 21, BH = 12, BG = 8; // title row, band height, space below
  let y = 4;
  const body = [];
  const lanes = [];
  const gapsList = [];
  segments(rows).forEach((s, i, all) => {
    if (i) gapsList.push([all[i - 1][all[i - 1].length - 1].t, s[0].t]);
  });

  const laneTop = [];
  for (const [key, title, cls] of bands) {
    laneTop.push(y);
    body.push(`<text class="t" x="${L}" y="${y + 15}">${esc(title)}</text>`);
    const by = y + BT;
    body.push(`<rect class="lane" x="${L}" y="${by}" width="${r1(W)}" height="${BH}"/>`);
    for (const s of segments(rows)) {
      let a = null;
      s.forEach((r, i) => {
        if (r[key] && a === null) a = r.t;
        const last = i === s.length - 1;
        if (a !== null && (!r[key] || last)) {
          const end = (r[key] ? r.t : s[i - 1].t) + STEP;
          const x0 = x(a), w = Math.max(2, x(Math.min(end, t1)) - x0);
          body.push(`<rect class="${cls}" x="${r1(x0)}" y="${by}" width="${r1(w)}" height="${BH}"/>`);
          a = null;
        }
      });
    }
    y = by + BH + BG;
  }
  // asleep lane
  laneTop.push(y);
  body.push(`<text class="t" x="${L}" y="${y + 15}">Mac asleep (more than 10 minutes between rows)</text>`);
  const sy = y + BT;
  body.push(`<rect class="lane" x="${L}" y="${sy}" width="${r1(W)}" height="${BH}"/>`);
  for (const [a, b] of gapsList) {
    body.push(`<rect class="band-s" x="${r1(x(a + STEP))}" y="${sy}" width="${r1(Math.max(2, x(b) - x(a + STEP)))}" height="${BH}"/>`);
  }
  y = sy + BH + BG + 6;

  const plotTop = 4;
  // data lanes
  function dataLane(title, key, lo, hi, h, tickVals, marks, line) {
    const top = y;
    body.push(`<text class="t" x="${L}" y="${top + 15}">${esc(title)}</text>`);
    const py = top + BT + 4, ph = h;
    const yy = (v) => py + ph - ((v - lo) / (hi - lo)) * ph;
    body.push(`<rect class="lane" x="${L}" y="${r1(py)}" width="${r1(W)}" height="${ph}"/>`);
    const ticksSvg = [];
    for (const v of tickVals) {
      ticksSvg.push(`<line class="grid" x1="${L}" y1="${r1(yy(v))}" x2="${r1(L + W)}" y2="${r1(yy(v))}"/>`);
    }
    body.push(`<g>${ticksSvg.join('')}</g>`);
    body.push(`<g class="t mute">${tickVals.map((v) => `<text x="${L - 6}" y="${r1(yy(v) + 5)}" text-anchor="end">${v}</text>`).join('')}</g>`);
    for (const m of marks) {
      const my = r1(yy(m.v));
      body.push(`<g${m.mark ? ` data-mark="${m.mark}"` : ''}><line class="mk ink" x1="${L}" y1="${my}" x2="${r1(L + W)}" y2="${my}"/>` +
        `<text class="t lb" x="${r1(L + W + 8)}" y="${r1(yy(m.v) + (m.dy ?? 5))}">${esc(m.label)}</text></g>`);
    }
    if (line) body.push(line(yy));
    const segs = segments(rows).map((s) => {
      const pts = simplify(s.map((r) => [x(r.t), yy(r[key])]), 0.35);
      return pts;
    });
    const paths = [];
    const dots = [];
    for (const pts of segs) {
      if (pts.length === 1) dots.push(`<circle class="dot" cx="${r1(pts[0][0])}" cy="${r1(pts[0][1])}" r="2.5"/>`);
      else paths.push(`M${pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L')}`);
    }
    body.push(`<path class="data" d="${paths.join('')}"/>`);
    if (dots.length) body.push(`<g>${dots.join('')}</g>`);
    y = py + ph + 14;
    return [py, py + ph];
  }

  const pctLane = dataLane('Battery charge, %', 'pct', o.pct.lo, 100, o.pct.h, o.pct.ticks, o.pct.marks || [], o.pct.line);
  const bcLane = dataLane('Battery temperature, °C', 'bc', 20, 46, 110, [20, 30, 40],
    [{ v: 41, mark: 'heat', label: '41 °C hold', dy: 17 }, { v: 44, label: '44 °C pause', dy: -2 }]);

  // time axis
  const ay = y - 4;
  const axis = [`<line class="axis" x1="${L}" y1="${ay}" x2="${r1(L + W)}" y2="${ay}"/>`];
  const labels = [];
  for (const t of ticks) {
    axis.push(`<line class="axis" x1="${r1(x(t))}" y1="${ay}" x2="${r1(x(t))}" y2="${ay + 6}"/>`);
    labels.push(`<text x="${r1(x(t))}" y="${ay + 24}" text-anchor="middle">${hhmm(t)}</text>`);
  }
  labels.push(`<text x="${r1(L + W + 8)}" y="${ay + 24}">UTC</text>`);
  const H = ay + 34;

  // gap shading and vertical grid behind everything
  const shade = gapsList.map(([a, b]) => `<rect class="gapbg" x="${r1(x(a + STEP))}" y="${plotTop}" width="${r1(Math.max(2, x(b) - x(a + STEP)))}" height="${r1(ay - plotTop)}"/>`).join('');
  const vgrid = ticks.map((t) => `<line class="grid" x1="${r1(x(t))}" y1="${plotTop}" x2="${r1(x(t))}" y2="${ay}"/>`).join('');

  const data = JSON.stringify({
    t0, t1, l: L, w: r1(W), vb: WV, top: plotTop, bottom: r1(ay),
    rows: rows.map((r) => [r.t - t0, r.bc, r.pct, +r.agent, +r.mode, +r.hold, +r.lid, +r.bat]),
  });

  const svg = `<svg class="chart" id="${id}-svg" viewBox="0 0 ${WV} ${r1(H)}" width="${WV}" height="${r1(H)}" role="img" aria-labelledby="${id}-t ${id}-d">` +
    `<title id="${id}-t">${esc(o.title)}</title><desc id="${id}-d">${esc(o.desc)}</desc>` +
    `<g class="gaps">${shade}</g><g>${vgrid}</g>${body.join('')}` +
    `<g class="axis-g">${axis.join('')}</g><g class="t mute">${labels.join('')}</g>` +
    `<line class="cursor" x1="0" y1="${plotTop}" x2="0" y2="${r1(ay)}" hidden/></svg>`;
  return { svg, data, facts: { gaps: gapsList, laneTop, pctLane, bcLane } };
}

function figure(id, c) {
  return `<div class="chart-scroll" tabindex="0" role="region" aria-label="Chart, scrollable: ${id === 'night' ? 'one night' : 'the lid-closed run'}. Arrow keys move through the minutes." data-scrub="${id}">${c.svg}</div>` +
    `<script type="application/json" id="${id}-data">${c.data}</script>`;
}

const night = load('strain-night.tsv');
const lid = load('strain-lid-run.tsv');
const T = (s) => Date.parse(s) / 1000;

const nightChart = chart({
  id: 'night', rows: night, t0: T('2026-10-29T14:30:00Z'), t1: T('2026-10-29T20:30:00Z'), width: 1000, right: 96,
  ticks: [15, 16, 17, 18, 19, 20].map((h) => T(`2026-10-29T${h}:00:00Z`)),
  pct: { lo: 40, h: 90, ticks: [40, 60, 80, 100] },
  title: 'A night in the log, 29 October 2026, UTC: agents, lid, battery charge and battery temperature, one row a minute',
  desc: 'Stacked lanes on one time axis from 14:30 to 20:30 UTC. Lid-closed mode was on and an agent worked until 17:27. The lid was closed from 15:09 and the Mac ran on battery. The battery fell from 64% to 55% and the battery temperature stayed under 34 °C, far below the 41 °C hold line. After the last row with an agent running, at 17:27, the next row is almost 17 minutes later; gaps of more than 10 minutes between rows are shaded as the Mac asleep.',
});
const lidChart = chart({
  id: 'lid', rows: lid, t0: T('2026-10-22T12:40:00Z'), t1: T('2026-10-22T14:50:00Z'), width: 760, right: 96,
  ticks: ['12:40', '13:00', '13:20', '13:40', '14:00', '14:20', '14:40'].map((h) => T(`2026-10-22T${h}:00Z`)),
  pct: { lo: 0, h: 100, ticks: [0, 50, 100],
    marks: [{ v: 10, mark: 'floor', label: '10% floor' }],
    line: (yy) => {
      // 20% an hour, from the charge at the first row of the heat hold, as a reference line
      const start = lid.find((r) => r.hold);
      const a = start.t, b = t1x(lid);
      const v0 = start.pct, v1 = v0 - 20 * ((b - a) / 3600);
      const xs = (t) => 44 + ((t - T('2026-10-22T12:40:00Z')) / (T('2026-10-22T14:50:00Z') - T('2026-10-22T12:40:00Z'))) * (760 - 44 - 96);
      return `<g data-mark="drain"><line class="mk ink dash" x1="${r1(xs(a))}" y1="${r1(yy(v0))}" x2="${r1(xs(b))}" y2="${r1(yy(v1))}"/>` +
        `<text class="t lb" x="${r1(44 + 760 - 44 - 96 + 8)}" y="${r1(yy(v1) + 5)}">20% an hour</text></g>`;
    } },
  title: 'The 101-minute lid-closed run on battery, 22 October 2026, UTC: heat hold, lid, battery charge and battery temperature, one row a minute',
  desc: 'Stacked lanes on one time axis from 12:40 to 14:50 UTC. The lid was closed and the Mac ran on battery from 12:48. The heat hold was on from 12:52 to 14:33. The battery fell from 89% to 65%, slower than the 20% an hour line. Battery temperature rose from 38 °C past the 41 °C hold line at 12:59 to 42.9 °C, below the 44 °C pause line. After 14:33 there are no rows for 11 minutes: the Mac asleep.',
});
function t1x(rows) { return rows[rows.length - 1].t; }

// facts for the readings table and the captions
const ix = (f) => lid.findIndex(f);
const holdStart = lid[ix((r) => r.hold)];
const first41 = lid[ix((r) => r.bc >= 41)];
const peak = Math.max(...lid.map((r) => r.bc));
const peakAt = lid[ix((r) => r.bc === peak)];
const lastHoldLid = [...lid].reverse().find((r) => r.hold && r.lid);
const lastHold = [...lid].reverse().find((r) => r.hold);
const holdRows = lid.filter((r) => r.hold && r.lid);
const nextAfter = lid[lid.indexOf(lastHold) + 1];
const facts = {
  holdRows: holdRows.length, holdStart: [hhmm(holdStart.t), holdStart.pct, holdStart.bc], first41: [hhmm(first41.t), first41.pct, first41.bc],
  peak: [peak, hhmm(peakAt.t)], lastLid: [hhmm(lastHoldLid.t), lastHoldLid.pct, lastHoldLid.bc], lastHold: hhmm(lastHold.t),
  next: nextAfter && hhmm(nextAfter.t), gapMin: nextAfter && Math.round((nextAfter.t - lastHold.t) / 60),
  drainPerHour: ((holdStart.pct - lastHoldLid.pct) / ((lastHoldLid.t - holdStart.t + 60) / 3600)),
  agentOff: hhmm(lid.find((r, i) => i && lid[i - 1].agent && !r.agent).t),
  night: night.length, lidRows: lid.length,
};
if (process.env.FACTS) { console.error(JSON.stringify(facts, null, 1)); console.error(JSON.stringify([nightChart.facts.gaps.map((g) => g.map(hhmm)), lidChart.facts.gaps.map((g) => g.map(hhmm))])); }

const row = (what, r) => `<tr><th scope="row">${what}</th><td>${hhmm(r.t)}</td><td>${r.pct}%</td><td>${r1(r.bc)}&nbsp;°C</td></tr>`;
const table = `<table class="readings">
          <caption>Readings from the lid-closed run (minutes of the log, UTC)</caption>
          <thead><tr><th scope="col">Moment</th><th scope="col">Time</th><th scope="col">Battery</th><th scope="col">Battery temperature</th></tr></thead>
          <tbody>
            ${row('Heat hold begins', holdStart)}
            ${row('Battery passes 41&nbsp;°C', first41)}
            ${row('Peak, first reached', peakAt)}
            ${row('Last row with the lid closed and the hold on', lastHoldLid)}
          </tbody>
        </table>`;

let html = readFileSync(0, 'utf8');
const fill = (k, v) => { html = html.split(`{{${k}}}`).join(v); };
fill('NIGHT_CHART', figure('night', nightChart));
fill('LID_CHART', figure('lid', lidChart));
fill('LID_TABLE', table);
process.stdout.write(html);
