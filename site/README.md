# Agent Awake site

The landing page for Agent Awake, at https://agentawake.hamardikan.com/. Plain HTML and CSS with one small script (`page.js`). No framework, no bundler, no third-party requests, no analytics. Served by a Cloudflare Worker with static assets only (`cloudflare.config.ts`, no entrypoint).

`NOTES.md` is the spec: concept, the strain-log charts, image prompts, page order and the claims table. Every sentence on the page maps to a row in that table.

## Layout

- `src/index.html`, `src/404.html`: the pages. `{{PLACEHOLDERS}}` in `index.html` are filled at build time.
- `src/style.css`, `src/page.js`: styles and script (header surface, chart readout, Copy).
- `src/assets/`: fonts (Bricolage Grotesque 800, Instrument Sans 400 and 600, Latin subset, OFL licences in `fonts/`), AVIF and WebP of the four generated images, and the webp Settings capture and icon cut from `assets/` in the repo root.
- `src/_headers`, `src/robots.txt`, `src/favicon.svg`, `src/apple-touch-icon.png`, `src/og.jpg`.
- `scripts/build.sh`: builds `dist/`.
- `scripts/agent-graphic.mjs`, `scripts/agent-graphic.json`: the agents signal matrix, drawn at build time into `{{AGENT_GRAPHIC}}`.
- `scripts/og.mjs`, `scripts/og/template.html`: render `src/og.jpg` (1200×630) and `../assets/screenshots/social-preview.png` (1280×640, for the GitHub social preview; the owner uploads it) from the built page. Run by hand after `npm run build`: `NODE_PATH=~/.cache/agent-awake-pw/node_modules node scripts/og.mjs`. Not called from `build.sh`; commit the new images when the chart or the agent list changes.
- `scripts/verify.mjs`: the audit and screenshot harness for a built `dist/`. Run by hand: `NODE_PATH=~/.cache/agent-awake-pw/node_modules node scripts/verify.mjs dist <out-dir>`. Uses the same Playwright install in `~/.cache/agent-awake-pw` as `og.mjs` (one-time setup in the header of `../scripts/make-icon.sh`).
- `scripts/night-chart.mjs`: draws the strain-log chart from `data/*.tsv` (one line in `build.sh` calls it).

## Build

```sh
npm install        # cf only
npm run build      # bash scripts/build.sh -> dist/
```

The build needs an authenticated `gh`. It makes read-only calls for the latest release, CI on `main`, last push, licence and the Homebrew cask version, and stamps them into the status section with the build date (UTC) and the short git sha. A value it cannot read shows as "No data". The build fails when the cask version differs from the release tag, because the page prints both the brew command and the release.

Everything under `assets/`, plus the stylesheet and scripts, gets an eight-character content hash in its name, and the references are rewritten. `_headers` caches `/assets/*` as immutable on that basis. `dist/` is built in a temporary directory and moved into place.

To look at it: `python3 -m http.server -d dist <free port>`. The python server does not apply `_headers`.

## Deploy

```sh
npm run deploy     # builds, then cf deploy ./dist
```

Run it with the Cloudflare token for this Worker only. No account or zone IDs belong in this repo.

## Things to keep true

- No claim without a row in the claims table in `NOTES.md`. No agent count, no "free", no competitor names, no star or download counts.
- The charts draw only rows of the committed strain-log fixtures in `data/`. Lines connect recorded readings within each segment; on/off samples are shown for one minute. A gap of more than 10 minutes is left unconnected and no reading is invented for it. The build never reads `~/.agent-awake`.
- The charts are fully drawn in the markup. JS only adds the scrub readout (pointer or arrow keys); nothing animates.
- CSP stays strict: no inline script or style, no third-party origins.
- Phone first load stays under 200 KB.
- Colour pairs stay at 4.5:1 for text and 3:1 for UI and focus. Two font families, three sizes below the hero.
- If the agent list changes in `Sources/AgentAwakeCore/AgentCatalog.swift` or the README table, update `scripts/agent-graphic.json` (name, link, signals, whether its hook can wait) and claims 40–43 in `NOTES.md`.
