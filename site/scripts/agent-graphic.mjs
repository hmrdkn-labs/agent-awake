// Prints the agents signal matrix: one <table>, a row per agent in agent-graphic.json, grouped by signal set.
// Each cell is a 48x32 SVG drawn here (an amber dot per signal sent, joined by a line; a ring for one not sent;
// a pause mark when the agent's hook can wait) next to hidden "yes"/"no" text, so the table reads the same without
// the drawing. Then the legend, with the same marks. build.sh puts the output where index.html has {{AGENT_GRAPHIC}}.
// The data mirrors Sources/AgentAwakeCore/AgentCatalog.swift and the README "Supported agents" table (NOTES.md, claim 40).
import { readFileSync } from "node:fs";

const agents = JSON.parse(readFileSync(new URL("agent-graphic.json", import.meta.url), "utf8"));

const W = 48, H = 32, CX = W / 2, CY = H / 2;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
// each distinct drawing is defined once and referenced with <use>, which keeps the markup small
const defs = new Map();
const svg = (body) => {
  if (!defs.has(body)) defs.set(body, `ag-${defs.size}`);
  return `<svg class="ag-m" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><use href="#${defs.get(body)}"/></svg>`;
};
const DOT = `<circle class="ag-d" cx="${CX}" cy="${CY}" r="5.5"/>`;
const RING = `<circle class="ag-o" cx="${CX}" cy="${CY}" r="3"/>`;
const PAUSE = `<path class="ag-p" d="M${CX - 3.5} ${CY - 6}v12M${CX + 3.5} ${CY - 6}v12"/>`;
const line = (x1, x2) => `<path class="ag-l" d="M${x1} ${CY}H${x2}"/>`;

const SIGNALS = [["start", "Start"], ["finish", "Finish"], ["needsYou", "Needs you"]];
const GROUPS = [
  ["Tells it when they start, finish and need you", (a) => a.needsYou],
  ["Tells it when they start and finish", (a) => !a.needsYou],
];

const cell = (mark, on) => `<td>${svg(mark)}<span class="ag-vh">${on ? "yes" : "no"}</span></td>`;

function row(a) {
  // a dot is joined to its neighbours, so a row reads as one line that runs as far as the agent reports
  const cells = SIGNALS.map(([key], i) => {
    if (!a[key]) return cell(RING, false);
    const left = i > 0 && a[SIGNALS[i - 1][0]] ? line(0, CX) : "";
    const right = i < SIGNALS.length - 1 && a[SIGNALS[i + 1][0]] ? line(CX, W) : "";
    return cell(left + right + DOT, true);
  });
  cells.push(cell(a.hold ? PAUSE : RING, a.hold));
  return `<tr><th scope="row"><a href="${esc(a.url)}" rel="noopener">${esc(a.name)}</a></th>${cells.join("")}</tr>`;
}

const cols = [...SIGNALS.map(([, label]) => label), "Can wait"];
const out = [
  `<table class="ag"><caption class="ag-vh">Which signals each agent sends, and whether it can wait</caption>`,
  `<thead><tr><th scope="col"><span class="ag-vh">Agent</span></th>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead>`,
];
for (const [title, pick] of GROUPS) {
  const rows = agents.filter(pick);
  if (!rows.length) throw new Error(`agent-graphic: no agent in "${title}"`);
  out.push(`<tbody><tr><th class="ag-g" colspan="${cols.length + 1}" scope="rowgroup">${title}</th></tr>`, ...rows.map(row), `</tbody>`);
}
out.push(
  `</table>`,
  `<ul class="cap ag-legend">`,
  `<li>${svg(DOT)}Sends this signal</li>`,
  `<li>${svg(RING)}Does not</li>`,
  `<li>${svg(PAUSE)}Can wait before a tool call while the Mac is hot or almost out of memory</li>`,
  `</ul>`,
);
out.unshift(
  `<svg class="ag-vh" width="0" height="0" aria-hidden="true"><defs>${[...defs].map(([body, id]) => `<g id="${id}">${body}</g>`).join("")}</defs></svg>`,
);
process.stdout.write(out.join("\n"));
