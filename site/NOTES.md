# Agent Awake landing page: notes

Live: https://agentawake.hamardikan.com/ · Worker `agent-awake-site` (static assets only).
Planned 2026-11-25 from `~/workspace/sandbox/showcase-scan/research/agent-awake.md` and the repo.

## Concept

v2 (2026-11-25). The page runs **night to morning**. A Mac left working through the night: a dark room,
a tall window, one small warm light that means "still awake". Then a night train with the laptop in a
bag, a phone lighting up on a bedside table, and at the end the same desk at first light with the lid
closed. Direction: `~/workspace/sandbox/showcase-scan/build/v2/agent-awake/DIRECTION.md`.

### Reference

The skill in `build/v2/SKILL-gemini-frontend-design.md` and the owner's five points in `STANDARD.md`:
full-bleed hero type, two font families, a palette from the subject, custom images, no template chrome.

- **Hero:** image edge to edge from y = 0 behind a borderless header, h1 spanning the width over open
  night sky, one line of copy (19 words), one button. No stat strip, no install box.
- **Type:** Bricolage Grotesque 800 (display, wordmark, h2) and Instrument Sans 400 and 600 (body, labels,
  buttons, the brew command with `tabular-nums`). Both OFL, Latin subset woff2, self-hosted. Sizes below
  the hero: 2rem to 3.25rem (h2), 1.125rem (body, h3 in 600), 0.9375rem (captions, lists, notes, chart labels).
- **Colour:** `--bg #0b1a24`, `--surface #12283a`, `--text #e6eef2`, `--muted #9db2bf`, `--accent #f0a63a`
- **Icon:** drawn in code, not generated: source `assets/brand/icon.svg` (app icon, 824 px tile) and `icon-small.svg` (full-bleed, thicker shapes; favicon, header, apple-touch-icon). `scripts/make-icon.sh` builds the icns and `icon.png`; the site copies are rendered from the small SVG with `scripts/render-svg.mjs`.
  (the one accent: button fill, focus ring, the battery dots and chord), `--dawn #dce6ec` with ink text
  and `--dawn-muted #3f5664`. Amber is never text on dawn (1.62:1). No gradients in CSS; light lives in the images.
- **Images:** four generated paintings (gouache style, shared style line), one per place; real captures stay real.

## Signature object: "A night in the log" (v2, 2026-11-29)

One chart drawn at build time from real minute data, replacing the two-point bag chart. Source: the app's own
`~/.agent-awake/strain.log` and `.1` (40,537 rows on 2026-11-29, 2026-10-16 → 2026-11-29; one row a minute; 12 columns;
no paths or project names; every column is a number, a level or true/false). A trimmed copy is committed:
`site/data/strain-night.tsv` (29 Oct 14:32–20:23 UTC, 187 rows). Rows are byte-identical to the log; the header says file, row range, date.
`site/scripts/night-chart.mjs` reads only that file (never `~/.agent-awake`) and is called from one line in
`build.sh`, filling `{{NIGHT_CHART}}`.

- **A night in the log** (29 Oct, 14:30–20:30 UTC, drawn 1000 wide): stacked lanes on one axis, agent running (count above zero, never the count),
  lid-closed mode, heat hold, lid closed, on battery, Mac asleep (gaps over 10 minutes, shaded across every lane),
  battery %, battery °C with 41 and 44 °C lines. Gaps are gaps: lines break, nothing is interpolated.
- Lid-closed run held back pending the fix in docs/briefs/lid-2026-10-22.md (owner decision 2026-11-29). The 22 Oct run
  (101 minutes, 89% → 65%, peak 42.9 °C) stays out of the page: the Mac stayed awake after lid-closed mode let go. Its chart,
  readings table, JSON block and fixture (`strain-lid-run.tsv`) were deleted from the build; it can be recovered from
  commit b2c44a2 on this branch (the generator then drew both charts). The stop rules are a plain list under the chart.
- Lines are simplified (Ramer–Douglas–Peucker, 0.35 px) so the SVG plus its data block stays about 9 KB. A JSON data block
  next to the chart feeds the scrub readout; it is not executed, so CSP is unchanged.
- Interaction: pointer, or the chart's focus plus Left/Right/PageUp/PageDown/Home/End, moves a cursor and writes that minute
  into an `aria-live="polite"` readout. No animation at all, so reduced motion needs nothing. At narrow widths the
  chart scrolls sideways inside its own box with a visible hint; the page never overflows.
- Palette: night palette, 15 px labels, drawn 1:1. Lane fills use `--surface`; bands `--text`, `--muted`, `--accent`.

### Version evidence (read-only, 2026-11-29)

- Installed bundle `~/Applications/Agent Awake.app`: `CFBundleShortVersionString` 0.1.4, build 32; bundle, Info.plist and binaries
  have mtime 16 Oct 09:40 (+07), the 0.1.4 commit time (09:40:17); nothing under it changed since, so no Sparkle in-place update.
- The log's `lid_mode` column was added in 0.1.3 (CHANGELOG 0.1.3: "`strain.log` records whether lid-closed mode is on"). The first row of
  the file is 2026-10-16T02:15Z and already has that column, so every row on the page was written by 0.1.3 or later code.
- Releases: v0.1.3 and v0.1.4 published 2026-10-16T02:37Z and 02:51Z (`gh release list`).
- Not provable: which of the two binaries was running on 22 and 29 October (reboots 15 Oct 08:54 and 25 Oct 23:12 WIB; the
  app may have been relaunched at any time). Hence the copy "0.1.3 or 0.1.4".
- Machine: `sysctl hw.model` Mac16,8; Apple M4 Pro; MacBook Pro (`system_profiler SPHardwareDataType`).

### Chosen night and runner-ups

Chosen: 29 Oct 15:09–17:27 UTC (22:09–00:27 local): lid closed, on battery, 2 h 18 min of agent work, then the next row 17 minutes later.
It is the cool case: no heat hold, battery temperature at most 33.7 °C. The heat story is the lid run chart. Runner-ups (same shape:
lid closed on battery, lid-closed mode on, last row with an agent, then a gap of 33–35 min): 26 Oct 00:10–02:27 UTC (138 min, 97% → 100%,
next row 03:01); 6 Nov 04:33–10:20 UTC (348 min, 59% → 100%, next row 10:55). The 35-minute run on 22 Oct from 03:36Z was verified
(heat hold true on 35 rows, 84% → 66%, peak 41.6 °C, lid closed, lid-closed mode off).

## Page order

1. Skip link, borderless header (icon, wordmark, links Agents, In a bag, FAQ, Install, GitHub). Hero (image 1): h1, lede (claims 1, 2, 6, 29), one button, trust line with the brew command (claims 19, 21, 30).
2. Awake only while they work (claims 1, 3, 4).
3. Works with the agents you use: agent list with signals, the real Settings capture, hooks (claims 5–9, 26–27).
4. Sleep safeguards with the lid closed: claims 13–16, image 2 band, "A night in the log" (claims 12, 50–56, 63–65), four stop rules as a plain list (claim 14).
5. Pings only when you are away: image 3 (claims 2, 17, 18).
6. Questions (FAQ, native details): claims 31–36.
7. Install: download button, brew command with Copy, signing line, cask line, status (claims 19–25).
8. Open source, MIT on dawn with image 4 (claim 23).
9. More tools by hmrdkn-labs, on the night surface (claim 37). Footer: date, sha, repo, hamardikan.com.

## Image prompts (all with the shared style line)

Style line: "Quiet painterly illustration, matte gouache texture, deep marine night blues with one small warm amber
light, soft edges, no text, no logos, no visible screen UI, calm and still." Sources in `build/v2/agent-awake/art/`.

| # | Subject | Ratio | Used for |
|---|---|---|---|
| 1 | Laptop open on a wooden desk by a tall window at night, amber-white glow, small city low in the window, top 55% empty sky | 16:9 | Hero (phone: 3:4 crop from the right) |
| 2 | Closed laptop in a canvas messenger bag on a night train seat, streaks of light, one amber reading lamp | 3:2 | Bag band |
| 3 | Phone face up on a bedside table, blank screen glowing blue-white, glass of water | 2:3, cropped to 4:5 | Pings. First try came out peach, so the prompt asks for a cool blue-white screen and no cream or pink tint |
| 4 | Same desk at first light, closed laptop, mug, cool silver-blue sky, no amber (style line without the amber clause) | 16:9 | Closing band |

The image tool offers no 4:5, so image 3 is generated 2:3 and cropped. Hero export widths are 1536 (the
source width) and 1024; the tool does not make 2400.

## Revisions after review round 1

- M1: body prose is one size (1.125rem). 0.9375rem only for captions, citations, the cask and status lines, table cells and chart labels.
- M2: stop rules were a radio group; now a plain list (the chart they lit is gone, round 2).
- M3: superseded by the night-chart v2: the serious state has no mark (the log has no separate column for it, claim 61).
- M4: heading "Sleep safeguards with the lid closed". No unqualified safety claim.
- S1: agents are grouped by signal set (start, finish and need you; start and finish), every name kept, no count.
- S2, S3: removed with the two-point chart (narrow labels, chord animation). `verify.mjs` screenshots `.trip` as `strip-desktop.png`, `strip-mobile.png`.
- N1: "when the battery temperature exceeds 41 °C". N2: footer says "Built", not "Maintained".

## Real vs missing

- Real: `assets/img/agents-*.webp` (Settings, Agents) and the app icon. Generated images are illustration only.
- Missing: a menu bar panel capture, a screen recording, a phone ping capture. Listed for Dika.
- The hero has a marked capture slot: the `CAPTURE SLOT` comment after the trust line in `src/index.html`. Shot list: `docs/launch/captures.md`.

## Claims table

| # | Claim on the page | Source | Status |
|---|---|---|---|
| 1 | Keeps the Mac awake only while agents work; normal sleep returns when the last one finishes; the screen still turns off and locks. | README.md 36–37 | OK |
| 2 | Pings go to your phone only while you are away (idle, locked, lid closed); at the Mac you get a Mac notification. | README.md 38–40 | OK |
| 3 | When an agent needs you, the Mac stays awake 15 more minutes, then sleeps. | README.md 41–42 | OK |
| 4 | A quiet agent still running a build keeps the Mac awake; one whose process exited is let go. | README.md 43–44 | OK |
| 5 | The agent list (names). | `Sources/AgentAwakeCore/AgentCatalog.swift` lines 48–107, `AgentSpec(id:` entries | OK |
| 6 | Per-agent signal: start/done for all; "needs you" for the agents ticked in the README table. | README.md 79–98 | OK |
| 7 | Detected without setup: herdr panes, and oh-my-pi, Codex and Zed turns. | README.md 100–101 | OK |
| 8 | Connect adds hooks next to yours, keeps a backup; Disconnect removes exactly what it added. | README.md 74–75 | OK |
| 9 | Hooks report to the app without approving or denying tools; they normally return at once (the exception is claim 26); if the app is not running they hold no tools and report no sessions, though a fixed reply that an agent's own protocol expects may still print. | README.md 76–77 at 2d05d45; `HookGate.swift` 3–12 (never decides; anything unexpected lets the tool run at once; waits only in the gate, up to `budget`), `AgentCatalog.swift` gates | OK, checked in code at 5df817d; wording follows main's README after the SECURITY.md correction (replaces "they do nothing if the app is not running", which was false). Not claimed: "print nothing", because `HookAdapter.stdout` prints a fixed reply for Cursor and Antigravity and `heldStdout` prints a note for Claude Code, Codex and Gemini CLI after a hold |
| 10 | REMOVED 2026-11-29 (night-chart): old bag trip, version 0.1.2, 75 minutes, 100% → 59%, nominal. The sentence is no longer on the page. | CHANGELOG.md 26–27 | REMOVED |
| 11 | REMOVED 2026-11-29: 32.8% an hour over that trip. No longer on the page. | Derived from #10 | REMOVED |
| 12 | Hold at battery 41 °C, pause at 44 °C. | CHANGELOG.md 15–16; README.md 140–141 | OK |
| 13 | Measured 33–38 °C at a desk, 42–43.5 °C after half an hour working in a bag; two days of log on a MacBook Pro M4 Pro. | README.md 146–147 | OK (author's measurement) |
| 14 | Lid-closed mode turns itself off at 10% battery or lower while on battery power, when the thermal state is serious, above battery 41 °C, or on drain faster than 20% an hour. These are turn-off conditions, not a promise that the Mac then sleeps (claim 66). | README.md 49–51, 161–178; `SECURITY.md` 20–27; `docs/briefs/lid-2026-10-22.md` 89–119; CHANGELOG.md 3–13 (Unreleased) | OK |
| 15 | Lid-closed mode is off by default; a helper you approve once in System Settings → Login Items. | README.md 163, 166–167 | OK |
| 16 | Lid-closed mode stays off until the lid opens after it turns itself off. Whether the Mac then sleeps is not promised: claim 66. | README.md 49–51, 174–177; CHANGELOG.md 3–13 (Unreleased) | OK |
| 17 | Ping channels: ntfy, Bark, Pushover, Telegram, Discord, Slack. | README.md 119–125 | OK |
| 18 | By default a ping names only the agent and the project folder. | README.md 127–128 | OK |
| 19 | Signed with Developer ID and notarised by Apple; macOS 13 or later, Apple silicon or Intel. | README.md 64; cask `depends_on macos: :ventura` | OK |
| 20 | Updates itself; Settings → General turns that off. | README.md 66 | OK |
| 21 | `brew install --cask hmrdkn-labs/tap/agent-awake` installs 0.1.4. | README.md 61; cask version 0.1.4 (build checks it equals the latest release tag) | OK (clean-machine install not run: open question) |
| 22 | Latest release, its date; CI on main; last push; licence MIT. | `gh` at build time, stamped with the build date | OK (snapshot) |
| 23 | MIT licence; build from source with `swift build && swift test`. | LICENSE; README.md 184–185 | OK |
| 24 | Not in the Mac App Store, because its sandbox forbids the helper. | README.md 199–200 | OK |
| 25 | The Homebrew cask and the latest release are both the printed version, checked on the build date. | `gh` at build time; `build.sh` fails when they differ | OK (snapshot) |
| 26 | The one time hooks wait: the Mac is hot or almost out of memory; the agent pauses before its next tool call, up to ten minutes per call, then goes on. | README.md 140, 142, 152–156; `HookGate.swift` `budget = 600` | OK, checked in code |
| 27 | Antigravity, Cursor, Windsurf and Amp are not held. | README.md 154–156 | OK |
| 28 | Citations link to GitHub blob URLs. The agents "Names" and "Signals" links are pinned at 2d05d45d919c4528b7ba4d8a312ed63174e80258: AgentCatalog.swift L48–L107 (the `AgentSpec(id:` entries), README.md L72–L101 (the "Supported agents" section through the "Without any setup" paragraph). (The CHANGELOG.md L26–L27 link went with the old chart.) | Lines read at those commits | OK |
| 29 | Hero lede: a menu bar app for macOS; agents report start, finish and "needs you" through their own hooks; the Mac stays awake only while they work; the phone is pinged when you are away. | README.md 12–13 (lede), 34–40 (hooks; awake only while work runs; pings while away), 68–70 (menu bar app); claims 1, 2, 6 | OK |
| 30 | Hero trust line: signed with Developer ID and notarised by Apple · macOS 13 or later · the brew command. | README.md 60–64; same as claims 19 and 21 | OK |
| 31 | FAQ battery: awake only while an agent works; the screen still turns off and locks to save battery; lid-closed mode turns itself off at 10% battery or lower while on battery power, on a serious thermal state, above battery 41 °C or on drain above 20% an hour (the four stop rules, claim 14); one recorded trip in a bag with version 0.1.2, 75 minutes, 100% → 59%, macOS thermal level nominal throughout (claim 62, no link). | README.md 36–37, 161–178; `SECURITY.md` 20–27; CHANGELOG.md 0.1.2 entry; `docs/briefs/lid-2026-10-22.md` 89–119; claims 14, 62, 66 | OK |
| 32 | FAQ lid closed: yes with lid-closed mode, off by default, helper approved once in System Settings → Login Items, runs only while work runs; heat is the real risk in a closed bag, prefer AC power; in 0.1.3 and 0.1.4 a closed Mac could stay awake after lid-closed mode turned itself off, so don't count on it to sleep a Mac in a bag; a fix is in the next release (claim 66). | README.md 49–51, 161–178; `docs/briefs/lid-2026-10-22.md` 89–119; CHANGELOG.md 3–13 (Unreleased) | OK |
| 33 | FAQ agents: Claude Code, Codex, Cursor and the others listed on the page; anything else reports through `agentawake`, for example `agentawake run build -- make all`. | README.md 103–109 (the `run` example at 106); claim 5 | OK |
| 34 | FAQ helper: macOS only lets a closed-lid Mac stay awake with root; root only to switch `pmset disablesleep` and, in one case, `pmset sleepnow`; accepts connections only from clients signed with the app's bundle ID and its own Team ID; each acquire request grants a lease of at most 120 seconds, renewed by the app every 30 seconds while work runs; `disablesleep` goes off when the lease runs out, the app quits or crashes, the battery is at 10% or lower while on battery power, or the thermal state is serious. Links SECURITY.md pinned at 7c5570fbb5a53cf3379f109c7b245089ca0a2eeb (corrected version on local main). **That commit is not pushed yet, so the link 404s until it is (owner's call; the pin stays).** | `SECURITY.md` 14–27 at 7c5570f; README.md 163–173; `Sources/AgentAwakeCore/LidGuard.swift` 7 (`renewEvery = 30`) | OK |
| 35 | FAQ what leaves: pings go only to the channels you set up; by default they name only the agent and project folder; updates are checked against a feed on GitHub; the one-minute strain log stays on your Mac. Not claimed: "no telemetry", "nothing goes to us" (not proven at runtime). | README.md 117–128, 145–147; `Resources/Info.plist` 16 `SUFeedURL` | OK |
| 36 | FAQ "How do I remove it?" was dropped. Disconnect removing hooks is claim 8, but nothing in the README or the UI shows how the helper or the app is removed (`HelperInstaller.unregister()` in `Helper.swift` 41 has no caller). | `Sources/AgentAwakeApp` (grep for `HelperInstaller.`) | NOT ON PAGE: open question for the owner |
| 37 | More tools by hmrdkn-labs: five sibling tools, names and one-line pitches verbatim, in order. Each pitch is condensed from that site's own title, meta description and h1 (read live 2026-11-28). | `~/workspace/sandbox/orchestration-2026-11-28/siblings.md` | OK (owner's ask) |
| 38 | Illustration alt text (the `alt="Illustration:` attributes in `site/src/index.html`: laptop at a night desk, bag band, phone, first light; find them by that string, line numbers drift; the og:image:alt in the head is claim 44): each starts "Illustration:" and describes the painting's subject (laptop at a night desk; closed laptop in a bag on a night train; phone on a bedside table; the desk at first light), not product UI. | The generated paintings themselves and their prompts; "Real vs missing" above | OK (artwork, not screenshots) |
| 40 | Agents graphic (a signal matrix, built by `scripts/agent-graphic.mjs` from `scripts/agent-graphic.json`, no third-party marks): every agent in `AgentCatalog.swift` and the README table is a row (19 names, no count printed), in two groups by signal set (claim 6), headed "Tells it when they start, finish and need you" and "Tells it when they start and finish". Each name links to the agent's official site: Claude Code claude.com/product/claude-code, Codex openai.com/codex, Gemini CLI geminicli.com, Qwen Code github.com/QwenLM/qwen-code, Factory Droid factory.com, GitHub Copilot github.com/features/copilot, Devin Local devin.ai, OpenCode opencode.ai, Kilo Code kilo.ai, Amp ampcode.com, oh-my-pi github.com/can1357/oh-my-pi, pi pi.dev, Antigravity antigravity.google, Cursor cursor.com, Windsurf Cascade windsurf.com, Kiro kiro.dev, Goose goose-docs.ai, Augment augmentcode.com, Junie CLI junie.jetbrains.com. | `curl -sIL` on 2026-11-29: all 200 (Codex's developers.openai.com redirected to learn.chatgpt.com, so openai.com/codex is used; factory.ai redirects to factory.com; windsurf.com redirects to devin.ai/desktop, the owner's call whether that is still the right link for Windsurf); claims 5, 6 | OK |
| 41 | Columns Start, Finish, Needs you, per agent. Start and Finish are dots in every row: every `AgentSpec` maps an event to `.start` and one to `.stop`, and every README row ticks "Start / done". Needs you is a dot where the README row ticks "Needs you" and the spec maps an event to `.needsYou` (the plugin agents map every action). Lines at main (README.md / AgentCatalog.swift): Claude Code 81 / 48–52; Codex 82 / 53–56; Gemini CLI 83 / 57–60; Qwen Code 85 / 66–70; Factory Droid 86 / 71–74; GitHub Copilot 87 / 78–81; Devin Local 88 / 89–92; OpenCode 89 / 102; Kilo Code 90 / 103; Amp 97 / 104; oh-my-pi 98 / 106; pi 98 / 107 (plugin maps at 45–46). No "needs you": Antigravity 84 / 63–65; Cursor 91 / 82–84; Windsurf Cascade 92 / 85–88; Kiro 93 / 93–95; Goose 94 / 96–98; Augment (Auggie) 95 / 75–77; Junie CLI 96 / 99–101. | README.md 79–98; `Sources/AgentAwakeCore/AgentCatalog.swift` 44–107, both unchanged between 2d05d45 and main | OK |
| 42 | Hooks sentence "If the app is not running, they hold no tools and report no sessions, though a fixed reply that an agent's own protocol expects may still print." | Same as claim 9 | OK |
| 43 | Column "Can wait" and the legend ("Sends this signal", "Does not", "Can wait before a tool call while the Mac is hot or almost out of memory"): a pause mark for every agent whose `AgentSpec` has a `gate`, a ring for the four without one (Antigravity, Cursor, Windsurf Cascade, Amp). Hidden table text gives each cell as "yes" or "no" under its column heading. | `AgentCatalog.swift` 38–42 (which agents are not gated and why) and the `gate:` argument on lines 52–107; README.md 152–155; claims 26, 27 | OK |
| 44 | `og:image:alt` and `twitter:image:alt` describe the card: the h1 (verbatim), the app icon, the agents matrix (start, finish, needs you), and the night chart with its lane names (the last one "no log rows over 10 minutes (sleep inferred)") and battery charge and temperature. No number except the 10 minutes appears in the alt text; "can wait" is not in the card or the alt text. | The built page: the h1 in `index.html`, `scripts/agent-graphic.mjs` column heads, `scripts/night-chart.mjs` lane names; claims 40–43, 50–55, 65 | OK |
| 45 | `og.jpg` (1200×630, JPEG, under 100 KB) and `assets/screenshots/social-preview.png` (1280×640) are screenshots of `scripts/og/template.html` filled by `scripts/og.mjs` with the built page's own h1, icon, night chart SVG and agents table (the card shows the Start, Finish and Needs you columns in two halves and leaves out "Can wait"). Every word and number in them is already on the page (claims 40–43, 50–55, 65); nothing is painted. The chart title is the page's "A night in the log" heading. | `scripts/og.mjs`, `scripts/og/template.html`, `dist/index.html` | OK; regenerate by hand after the chart or agent list changes |
| 46 | The cards use the page's palette and self-hosted fonts (Bricolage Grotesque 800, Instrument Sans) from `dist/assets`; `og.mjs` aborts any request that is not to its own local server. | `scripts/og.mjs` (`page.route`) | OK |
| 50 | Night chart lead: from 15:09 UTC on 29 October the lid was closed and the Mac ran on battery. | `site/data/strain-night.tsv`: first row with `lid_closed` true is 2026-10-29T15:09:06Z; `on_battery` true in all 187 rows | OK |
| 51 | An agent worked until 17:27 with lid-closed mode on. | Same file: last row with `agents` > 0 is 17:27:06Z; `lid_mode` is true on every row from 15:07:06Z to 17:27:06Z | OK |
| 52 | The battery went from 64% to 55%. | Same file: `battery_pct` 64 at 15:09:06Z (first lid-closed row), 55 at 17:27:06Z | OK |
| 53 | The battery temperature never passed 33.3 °C (from 15:09 to 17:27). | Same file: max `battery_c` over rows 15:09:06Z–17:27:06Z is 33.3 (the whole fixture peaks at 33.7 at 15:07, before the lid closed) | OK |
| 54 | The last row with an agent running is 17:27 and the next row, at 17:43, shows none; the log has no rows between them (almost 17 minutes later). | Same file: 17:27:06Z `agents` 1 → 17:43:56Z `agents` 0 = 16 min 50 s | OK (states what the rows show; the sleep is not claimed as recorded) |
| 55 | Night caption: each lane is one column of the app's own strain log, one row a minute while the Mac is awake; times UTC, the Mac's clock UTC+7; agent lane = agent count above zero; lid-closed mode, heat hold, lid closed, on battery are the on/off columns; charge is `battery_pct`, temperature `battery_c`; shaded gaps (more than 10 minutes between rows) are read as the Mac asleep and the log does not say so; "Lines connect recorded readings within each segment; on/off samples are shown for one minute. Gaps over 10 minutes are left unconnected." (display convention, no synthetic readings). | `Sources/AgentAwakeCore/StrainLog.swift` (header, `append`, "One line a minute"); `Sources/AgentAwakeApp/AgentAwakeApp.swift` 119–128 (`holding` = strain guard holding agents, `lidMode` = `lid.isHeld`, agents = sessions); `date` on the Mac prints WIB (UTC+7); `night-chart.mjs`: boolean rows are drawn `STEP` (60 s) wide, numeric rows are simplified and joined by line segments, and the line breaks wherever consecutive rows are more than 600 s apart | OK. "Asleep" is an inference from gaps, as the caption says; no `pmset -g log` check was made |
| 56 | Machine and build on the caption: MacBook Pro M4 Pro; Agent Awake 0.1.3 or 0.1.4. | `sysctl hw.model` Mac16,8, `machdep.cpu.brand_string` Apple M4 Pro, `system_profiler` Model Name MacBook Pro, Chip Apple M4 Pro (2026-11-29). Version: see "Version evidence" under Signature object | OK for the machine; version is a bound, not a proof |
| 57 | REMOVED 2026-11-29 (round 2): lid-run lead, 22 Oct. Held back pending the fix in docs/briefs/lid-2026-10-22.md. | — | REMOVED |
| 58 | REMOVED 2026-11-29: lid-run caption. | — | REMOVED |
| 59 | REMOVED 2026-11-29: lid-run readings table. | — | REMOVED |
| 60 | REMOVED 2026-11-29: 24% over 101 minutes, 14.3% an hour. | — | REMOVED |
| 61 | Stop-rule list (plain list): the four rules as in claim 14, introduced as "Lid-closed mode turns itself off when any of these holds, and stays off until the lid opens." | Claims 14, 66 | OK |
| 62 | FAQ battery: on one recorded trip in a bag with version 0.1.2, 75 minutes, the battery fell from 100% to 59% while macOS's thermal level stayed nominal (back from the old claim 10, no chart link; the "(41% of the battery)" and 32.8% an hour are not claimed). | CHANGELOG.md 0.1.2 entry (lines 37–39 at 8160337: "stayed 'nominal' through a 75-minute trip in a bag while the battery fell from 100% to 59%") | OK (author's record) |
| 63 | Scrub readout wording: "Agent running", "Lid-closed mode on/off", "Heat hold on/off", "Lid closed/open", "On battery power/mains power"; "No log rows from A to B UTC, over 10 minutes (sleep inferred)." Pointer scrub shows the gap text alone; arrow-key scrub that crosses a gap shows the same text followed by the destination sample. | `page.js` scrub block; same inference as claim 55 | OK (worded as an inference) |
| 64 | Hint "Scroll the chart sideways to see all of it." (shown only when the chart is wider than its column) and the live-region prompt "Move over the chart, or focus it and press the arrow keys, to read one minute of the log." | `style.css` round2 block (`.hint` media queries); `page.js` | OK (interface text) |
| 65 | Chart title and description (`<title>`, `<desc>`) and lane names: facts as in claims 50–56; lane "Heat hold on (agents wait)" = `holding`; "No log rows over 10 min (sleep inferred)" for gaps over 10 minutes between rows (`<desc>` says "no log rows (sleep inferred, not recorded)"). | Fixture; `night-chart.mjs`; README.md 140–142 (hold = agents wait) | OK |
| 66 | Lid-closed sleep caveat (page "Sleep safeguards" paragraph, FAQ "Does it work with the lid closed?", README "Lid-closed mode"): lid-closed mode turns itself off at its stop limits and stays off until the lid opens; in 0.1.3 and 0.1.4 a closed Mac could stay awake after that, so don't count on it to sleep a Mac in a bag; a fix is in the next release. No claim that the fix works on hardware. | `docs/briefs/lid-2026-10-22.md` 89–119 (a closed-lid Mac kept running after the mode ended, down to 4% battery); CHANGELOG.md 3–13 (retry fix under Unreleased); 0.1.3 entry (the earlier "sleeps the Mac" fix) | OK |
| 70 | Pings section: the six channel names are links to ntfy.sh, github.com/Finb/Bark, pushover.net, telegram.org, discord.com, slack.com (all 200 on 2026-11-29, `curl -L`); ntfy, Telegram and Discord carry a monochrome mark, Bark, Pushover and Slack are text only. | Claim 17; "Third-party marks" below | OK |
| 71 | Caption: the list shows the wording of the pings with `shop` as an example folder. | README.md 127 (`"Claude Code · shop is done"`) | OK |
| 72 | Ping title is "<agent> · <folder>" in the default (no task titles) setting. | `HookAdapter.swift` 198–204 (`label`), 20 `Config.swift` `taskTitles` | OK |
| 73 | "… is done" / "Finished after 12m. Nothing else is running, so your Mac can sleep." (the 12m is an example duration; the second sentence appears only when no other session runs). | `Engine.swift` 149–153 (title, body), 81–83 (`sleepNote`), 3–8 (`formatDuration`); hook sends no message for a finished stop, `HookAdapter.swift` 111 | OK |
| 74 | "… needs you" / "Allow Bash? Your Mac stays awake 15m for you to reply." (tool name is the one the agent asked about; default setting hides command detail). | `Engine.swift` 133–136, 15 (`waitGrace` 15 × 60); `HookAdapter.swift` 213–225 (`needsYouMessage`) | OK |
| 75 | "… stopped with an error" / "Rate limit" (example of an error code the hook turns into words; sleep note omitted because it is only added when nothing else runs). | `Engine.swift` 146–148; `HookAdapter.swift` 261–268 (`errorDetail`, `rate_limit` → "Rate limit") | OK (example payload value) |
| 76 | "… went quiet" / "No sign of progress for 10m. It may be stuck." (10m an example). | `Engine.swift` 57–60 | OK |
| 77 | Caption: prompts stay out of pings unless you opt in. | README.md 127–128; `Config.swift` 20–21 | OK |


Left off the page (unresolved, research §8–9): any agent count; the word "free"; competitor
names; download or update-check counts; stars and forks (0).

## Search (v3)

Title, description, og/twitter text and the agents h2 now carry the query "keep Mac awake while AI agents work" and the named agents (SEO.md in the build folder has the research). JSON-LD `WebSite` + `SoftwareApplication` + `Person` in the head; `softwareVersion` comes from the release at build time and the line is dropped when none was read. The og image is `og.jpg` (89,903 bytes). `sitemap.xml` is written by the build; `robots.txt` points to it; an IndexNow key file sits at the root (not submitted yet). CSP `connect-src` is `'self'` so Lighthouse can fetch robots.txt. No new product claims; not rich-result eligible (no ratings or offers, none invented).

## Revisions 2026-11-28 (marketing)

From `docs/briefs/marketing-audit.md` and the owner's decisions (no agent count, no "free", no competitors, no counts; no demo yet).

- Hero lede says what it is (a menu bar app for macOS) and what differs (hooks, awake only while working, phone ping). New trust line under the one button: signing, macOS 13, the brew command. The command is selectable in one tap; no Copy button in the hero, so the button stays the only one.
- The four paintings carry alt text starting "Illustration:" (also `og:image:alt`). None is decorative; the Settings capture keeps its UI description.
- New FAQ before Install: five questions, native `<details>`, no JS. "How do I remove it?" left off (claim 36).
- Footer `foot-more` line replaced by a "More tools by hmrdkn-labs" section on the night surface above the footer (claim 37). Whiteboard moved there from the footer line.
- Header nav gets "FAQ".

## Third-party marks

Unmodified apart from one added `fill="currentColor"` on the path (and `aria-hidden`/no `<title>` when inlined in the page; the name next to each mark is real text). Not affiliated with or endorsed by any of these services; the marks are their owners' trademarks. Official brand kits were not downloaded programmatically (telegram.org/brand and discord.com/branding are pages, not stable file URLs); Simple Icons paths are the fallback the brief allows.

The agents section carries no third-party mark: its graphic is drawn by `scripts/agent-graphic.mjs` from dots, rings, lines and a pause mark (claims 40–43).

| Name | File | Source | Licence | Fetched |
|---|---|---|---|---|
| ntfy | `src/assets/pings/ntfy.svg` | https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/ntfy.svg (Simple Icons, source https://ntfy.sh) | Simple Icons CC0 1.0; mark is the ntfy project's (Apache-2.0 code; no brand guideline found) | 2026-11-29 |
| Telegram | `src/assets/pings/telegram.svg` | Simple Icons `telegram.svg`, source https://telegram.org/tour/screenshots; brand page https://telegram.org/brand | CC0 1.0 wrapper; trademark of Telegram, used only to name the channel | 2026-11-29 |
| Discord | `src/assets/pings/discord.svg` | Simple Icons `discord.svg`, source and guidelines https://discord.com/branding | CC0 1.0 wrapper; trademark of Discord, used only to name the channel; kept single-colour and unaltered per the branding page | 2026-11-29 |
| Bark | none (text only) | https://github.com/Finb/Bark | Not in Simple Icons; the repo's app icon is a colour raster app icon with no stated mark licence, so no mark used | 2026-11-29 |
| Pushover | none (text only) | https://pushover.net/ | Not in Simple Icons; no downloadable brand kit found | 2026-11-29 |
| Slack | none (text only) | https://slack.com/media-kit | Removed from Simple Icons; Slack's guidelines restrict recolouring the hashtag logo, so text only | 2026-11-29 |
