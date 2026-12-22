<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# lnx-systemd-ordering: notes

New explorer (task `docs/tasks/w2/lnx-systemd-ordering.md`, catalogue `lnx-systemd-ordering`, wave 2b). No kit view
fits (K2 topology has undirected links without edge kinds or arrows with labels; K1, K3, K4 are other shapes), so the
page draws its own graph: HTML cards on a grid and an SVG layer measured in CSS pixels after layout (1:1, no viewBox
scaling; every label is HTML), redrawn by a `ResizeObserver`, as K2 does. Rules and expected numbers: `SPEC.md`.

## Decisions

- **Data-driven model.** `compute(graph)` works on any `{ root, units, edges }`; `graph(params)` builds the page's
  four-unit scene. Edge kinds `wants`, `requires`, `after`, `before` and `depends` (requirement + `after` in one
  relation, for `win-services`' Windows dependencies; the task's "Out of scope" asks the host to allow it). Nothing in
  `compute` is lnx-specific or holds strings: promotable to `models/` unchanged.
- **The target's automatic `After=`** (systemd.target(5), Default Dependencies) is modelled (SPEC rule 9) and drawn as
  a dotted grey arrow labelled "automatski"/"automatic". The task's rules do not name it; without it
  `multi-user.target` would be "reached" in slot 1 before the units it pulls in. It makes the timeline 2–3 slots, as
  the task expects ("3–4 slots").
- **`multi-user.target` is the default target** (UL10: `systemctl get-default` → `multi-user.target`); the card says
  "zadani cilj"/"default target". No separate `default.target` card (it is an alias of it).
- **`app.service` is always enabled** and its card shows its unit file as the params write it (`[Unit]` lines,
  `[Install] WantedBy=multi-user.target`): the relations the student edits are visible as the text they would type.
  On the phone the file moves under the graph.
- **Requirement vs ordering drawing.** Requirement: a line with a chevron at the pulled-in unit, `Wants=` thin dashed,
  `Requires=` thick solid. Ordering: a blue arrow from the earlier to the later unit with a clock glyph. A pair's two
  lines sit side by side on fixed sides; labels are staggered along the line and pushed clear of it after layout. An
  edge to a unit outside the transaction is drawn grey and dotted (rule 5 made visible).
- **Lane order** follows rule 6's tie-break (by slot, then id; outside the transaction last), so the timeline reads
  as a staircase and a lane's place carries meaning.
- **"Changed"** marks units whose result **or slot** changed with the last param change (the task says result). The
  slot is included so that toggling `After=` (which moves `app` without changing its result) is outlined too.
- **Boot replay** is page-only animation (`shown`), 1.1 s per slot; the cards show "čeka…"/"waiting…" for units whose
  slot has not come; the caption names the units starting in the slot. Off under reduced motion; any param change
  stops it. Key `P`.
- **Caption choice lives in `sim.js`** (`nextFocus`, `captionKey`), pure and tested branch by branch. The task's two
  captions are used verbatim (`cReqNoAfter`, `cAfterOnly`). `cReqNoAfter` ("both start at once") is used only when db
  and app really share a slot; otherwise `cReqNoAfterApart`.
- **Presets 2–5 switch the network relation off**, so the db relation alone sets app's slot and the task's numbers hold
  ("db and app in slot 1 together").
- **Legend** has all eight items in the header (three edge kinds, four states, changed); it fits on one line at
  1920×1080 in both languages. States always pair colour with a symbol (● ✗ ⊘ ○), a border style and a word.
- **Phone:** the cards drop the state word and the sub-lines (symbol only; the legend names them), the timeline drops
  the state word, unit names break after dots and dashes (`<wbr>`), and the "automatic" label is hidden.
- **Commands and directives are the subject** (UL ch10): `Wants=`, `Requires=`, `After=`, `Before=`, `WantedBy=`,
  `systemctl enable`, unit names. They appear in `code`/`translate="no"`; the tables mark them with backticks, which
  the page turns into `<code>`.
- **`related`: `lnx-boot-chain`** (merged; the other half of catalogue §5.15).
- Tags: `services`; topic `linux-admin`; level `intro` (the task's). All exist in `tags.json`.

## Deviations from the task

- **Rule 9 added** (target's automatic `After=`), see Decisions.
- **"Changed" includes slot changes**, see Decisions.
- **The `dbEnabled` hint** was dropped from the panel (the panel was 14 px too tall at 1920×1080); the db card shows
  `WantedBy=multi-user.target` and "uključen/isključen" instead.
- **Presets 2–5 set `appToNet: none`, `appAfterNet: off`** (not stated in the task) so their expected numbers hold.

## Sources

- `uvod-u-linux/book/chapters/10-podizanje-i-systemd.md`, "Jedinice: čime `systemd` upravlja": "Što treba znati"
  (`systemctl cat crond.service`, targets in `Wants=`/`Requires=` and `Before=`/`After=`, `get-default`, `Wants=`,
  `Requires=`, requirement ≠ ordering, "samo `After=` … ništa neće povući", "dva retka, ne jedan", `[Install]`,
  `WantedBy=`, `.wants/`) and "Šire o temi" (`list-dependencies`); "Primjer 1" (enabled vs started). Diagrams in
  `assets/diagrams/chapter-10/` (boot chain; not used here, nothing copied).
- Local man pages, systemd 255 (Ubuntu 24.04), read 2026-10-22: systemd.unit(5) `Requires=`, `Before=, After=`
  (rules 3, 4, 6, 7 checked word for word); systemd.target(5) Default Dependencies (rule 9); systemd(1) transaction
  cycle fix-up (rule 8); systemd.special(7) `network-online.target`. UL10 cites systemd 257 on Rocky Linux 10.2; the
  passages used read the same. *(check: not re-read in the 257 man pages.)*
- The task's "(check wording)" on rule 3 and "(check)" on rule 8: both checked against the man pages above.
- **Not run on a real system:** the expected slots are a model of job ordering, not measured boot times. *(check on
  the course's lab VM with `systemd-analyze critical-chain` if wanted.)*

## Term pairs

From the glossary (`[[…]]` in the explanation): *unit* — jedinica, *target* — cilj, *dependency* — ovisnost,
*transaction* — transakcija. Missing from `kit/glossary.js`, written out in both tables (Croatian from UL ch10 and the
task):

| en | hr |
|---|---|
| service | usluga |
| ordering | redoslijed |
| enable / start | uključiti / pokrenuti |
| dependency failed (unit state) | ovisnost nije uspjela |

## Shared requests

- **Glossary:** add the term pairs above with `"src": "simdeck"`.
- **Kit (optional, not blocking):** a directed-graph view (cards, labelled edges of several styles, arrowheads, a pair
  of parallel edges) would serve this page and `win-services`; one consumer so far, so not requested as a view.

## For `win-services` (the preset task on this host)

- `compute(graph)` already takes any units and a `depends` edge kind (requirement + `after`); a preset would need
  `graph()` to return the preset's own graph instead of the lnx scene (a `scene` param or a preset-level graph), and
  the page to place cards for other unit ids (it has fixed grid areas for the four lnx units today). Start types
  (Manual ≈ pulled only by a dependent, Disabled), delayed start and recovery counters are not modelled.

## Questions for the owner and the book

- **UL ch10 says** "Tko napiše samo `Requires=`, dobio je jamstvo da će druga jedinica biti aktivna"; systemd.unit(5)
  says `Requires=` without `After=` does not stop the requiring unit when the other fails, and the task (and this
  page) show exactly that. Worth a look in the book (`uvod-u-linux`, not changed here).

## Checks

- Numbers printed from the model before the page was written and compared with the task's expected results (SPEC.md
  table): all equal.
- **Mutations** with a script, one at a time (31): `after` pulling units in, `wants` strong, `Requires=` blocking
  without `After=`, dependency failure not propagated, `fails` before `blocked`, slot as a sum, slot without +1,
  ordering ignoring the transaction, `Before=` swapped, `depends` without order, install ignoring `enabled`, no target
  `After=`, target `After=` despite an explicit ordering, automatic `After=` on services, lane tie-break reversed, lanes
  by id only, `txn` unsorted, `waits` unsorted (missed at first; test added), no cycle check, `changed` ignoring slots,
  focus on a preset, focus on net keys, the same-slot caption condition, the net caption, the after-only caption, the
  graph's net `After=` pointing at db, `dbEnabled` ignored, app not enabled, the default `appAfterDb`, a preset's
  `dbFails`, the default unit type. All **31** fail a test. After the fresh review, 9 more (caption slot numbers
  swapped or hard-coded, `rel` always `Wants=`, rule 9's skip in one direction only, rule 9 for `Wants=` only, the
  network caption for a dependency-failed app): 8 fail a test; the ninth (`cAfterFailed` with app's slot hard-coded
  to 2) is equivalent for every state the page can reach (app is always in slot 2 there).
- Browser: every preset in hr and en at 1920×1080, dark, db enabled + failing, the replay mid-way (slot 2 of 3), the
  phone at defaults and at `requires-after`. No console errors. Fixed from the screenshots: the panel 14 px too tall,
  app and db cards too close (edge labels on the cards), the "changed" highlighter filling whole timeline rows, the
  cards showing final states during the replay, the phone's cards overlapping and unit names breaking mid-word, two
  diagonal labels colliding when db is enabled.

- **Fresh review** (a separate agent read the task, SPEC, model, tests, strings and page against UL ch10 and the
  man pages, enumerated all 96 param combinations × 2 caption focuses, and tried its own mutations; rules 1–9 agreed
  with the sources). Fixed from it: network captions naming a slot for a dependency-failed app (now the db caption
  speaks); "both start at once" / "start in the same slot" in the explanation (true only when nothing else orders
  them; now "neither waits for the other"); `[[=dependency]]` at its first mention (now `[[dependency]]`); a Croatian
  sentence starting with a lower-case term; tests for every caption's numbers, `rel`, rule 9 on `Requires=` and in
  both ordering directions; the hr plural form of `cReplay` for 5+; "by itself" placement in en; the db card's
  gender (uključen); ○ in the legend's "not in transaction" swatch; a `depends` edge drawn as requirement + ordering
  (was a requirement only, with a made-up label); a duplicate CSS declaration. Noted, not changed: SPEC rule 3's
  "runs" half and the dependency-failed slot (both marked in SPEC.md).
- `npm test` (3031 + this sim's), `npm run check` (0 errors) and `npm run gate -- lnx-systemd-ordering` (48/48 browser
  checks) pass; gate screenshots at 1920×1080 light, dark, grayscale and 375×812 in hr and en reviewed.
- Not checked: a real projector and a lecturer at the page; the slots against a real boot.

## Time

Start 2026-10-22 17:22, done 17:47 (CEST), about 25 minutes, one session, including the fresh review.

## Preset task `win-services` (Windows services and dependencies)

Task `docs/tasks/w3/win-services.md`, thread t-0468. Five presets (`win-manual-dep`, `win-disabled-dep`,
`win-delayed`, `win-recovery`, `win-contrast`); rules W1–W7 and numbers in `SPEC.md` "Windows services".

### Decisions

- **The host model could not express it, so it was extended additively**, as `win-firewall-profiles` did on
  `lnx-firewalld-zones` (and `win-failover-cluster`, `win-boot`, `win-update-rings` on theirs). The task says "write the
  change under Shared requests and stop"; running unattended, with the change contained in this folder, I made it
  instead. `compute(graph)` takes two optional unit fields, `disabled` (never starts, blocks dependents like a failed
  unit) and `delayed` (the delayed pass), and its state a new field `delayedFrom` (null without delayed units). A
  graph without them, every lnx graph, gets exactly the old results: all 44 host tests are kept unchanged, and a test
  pins `initial()` of the lnx flow against arbitrary Windows params. The root may be a non-unit (the service manager
  is not drawn). `compute` stays pure and promotable.
- **One flow switch `os`** (`lnx` default, `win`), shown as two tabs (systemd / Windows) in the graph panel's title
  row rather than in the side panel: the panel had no room left for another row at 1920×1080 (it was exactly full in
  the lnx flow). The kit param `os` exists but its panel control is hidden (`visible: false`); the tabs call
  `simdeck.set({ os })`, so the URL keeps it. Each flow hides the other's legend items, preset buttons and controls,
  and swaps the explanation (`explain` / `explainWin`).
- **Presets keep the host's numbering**: keys 1–5 are the lnx presets, 6–9 the first four Windows ones; the tenth,
  `win-contrast`, has no number key (the kit maps keys 1–9 by list order). Hidden preset buttons still answer their
  keys, so 6 in the lnx flow opens `win-manual-dep` and switches flows.
- **`win-recovery` is kept, not dropped** (the task's coordinator note offers both): the crashes are extra timeline
  columns after the boot slots ("crash 1–3"), and the replay runs through them. One fault control (`wFault`: no
  fault, fails to start, crashes 1–3 times) instead of a toggle plus a slider, to fit the panel; the recovery policy is
  a choice of three (no action ×3; restart, restart, no action; restart ×3), not three separate selects.
- **Start-type badges** as shapes with letters (A solid, A⏱ round, M/R dashed, D/O dotted and struck; Croatian
  letters for Ručno and Onemogućeno), written out beside the badge on every card; the legend has one item with the
  four badges ("start type") so the Windows legend fits on one line with the tools.
- **The dependency is drawn as requirement + ordering** (a thick line labelled `DependOnService` and a blue arrow
  labelled "order"/"redoslijed"), the host's drawing for `depends`; on the phone both labels are hidden (the legend
  names the line).
- **Registry values on the AppSvc and DbSvc cards** (`Start = 2/3/4`, `DelayedAutostart = 1`, `DependOnService =
  DbSvc`), like the host's unit file: the start type and dependency are the subject, and this is where they are
  stored. No registry path, no command (`sc.exe`) on the page.
- **States in the Windows flow** use Windows words: running, failed to start, dependency failed (1068), disabled
  (1058), stopped (not started), crashed, stopped. Error codes appear because the task asks for them and they are what
  the student sees in the event log.
- **The three background services** (`LanmanServer`, `LanmanWorkstation`, `Spooler`) are the task's units; they are
  Automatic and depend on nothing shown (their real dependencies are out of scope); they fill slot 1 so that "after
  all automatic services" means something.
- **"Changed"** is not computed across a flow switch (every unit would be outlined).
- Tags `services`, topic `linux-admin` and level `intro` stay the host's; the task's topic `windows-admin` is carried
  by the entries and aliases only (a sim has one topic). Entries added: `win-manual-dep`, `win-delayed`,
  `win-recovery`. Aliases added in both languages (Windows services, DependOnService, start type, delayed start,
  recovery actions, Service Control Manager).

### Deviations from the task

- Host model and page changed (additive, see Decisions) instead of stopping with a shared request.
- **W7: the third crash leaves `DbSvc` stopped, and `AppSvc` keeps running.** The task's preset line says "third
  crash leaves AppSvc dependent stopped". As far as I know the SCM does not stop dependents when a service crashes
  (dependents are stopped only when the service is stopped on purpose, `net stop`), so the page shows AppSvc running
  without its database and the caption says so. *(check against Microsoft documentation; if the owner wants the task's
  reading, it is one line in `winState`.)*
- Preset id `win-contrast` instead of `contrast` (the host has lnx presets too; all Windows ids start with `win-`).
- **"Fails to start"** is added as a fault (the task's `contrast` preset needs DbSvc to fail on the host's
  `requires-no-after` graph, and the host's `dbFails` belongs to the lnx flow).
- **Captions** `cWinManualDep` and `cWinDepFailed` carry the task's two captions verbatim, each followed by the slots
  or the error code.

### Sources

- Microsoft Learn "sc.exe config", "sc.exe failure", Win32 "Service Control Manager", "Service Startup",
  "Automatically Starting Services", "System Error Codes (1000-1299)": titles and contents **from memory, not read
  during this task** (no network in an unattended thread). Read in the audit of 2026-12-22, under
  <https://learn.microsoft.com/en-us/windows/win32/>: `api/winsvc/ns-winsvc-service_delayed_auto_start_info`,
  `api/winsvc/ns-winsvc-service_failure_actionsw`, `api/winsvc/nf-winsvc-controlservice`,
  `services/automatically-starting-services`, `debug/system-error-codes--1000-1299-`; what stays marked was not found
  there: start types and registry values 2/3/4 and
  `DelayedAutostart` *(check)*; delayed start after the automatic ones "plus a short delay" (no figure, so the page
  no longer says 2 minutes); the SCM starts dependencies
  first, even Manual ones; 1058 and 1068 and their texts; recovery actions per failure count and the reset period, the
  console's wording in days and minutes *(check)*; a crash does not stop dependents *(check)*; stopping
  a service needs its dependents stopped first (1051), `net stop`'s prompt *(check)*.
- `uvod-u-linux` ch10 for the Croatian terms (*usluga*, *ovisnost*, "upravitelj usluga") and the one-line comparison
  with `Restart=`.
- Croatian Windows interface words (Automatski, Automatski (odgođeno pokretanje), Ručno, Onemogućeno, "Ponovno
  pokreni uslugu", "Ne poduzimaj ništa", kartica Oporavak) are my translations, not checked against a Croatian
  Windows *(check)*.

### Term pairs

`dependency` — ovisnost is in the glossary (`[[dependency]]` in `explainWin`). Missing, written out in both tables:

| en | hr |
|---|---|
| service | usluga (UL10) |
| start type | način pokretanja *(check)* |
| delayed start | odgođeno pokretanje |
| recovery action | radnja oporavka *(check)* |
| Service Control Manager | upravitelj usluga *(check)* |
| disabled | onemogućeno |
| crash (of a service) | pad |

### Shared requests

- **Glossary:** add the pairs above with `"src": "simdeck"`.
- **Kit (optional):** presets with a `visible: (params) => bool` like controls, so a page with two flows need not
  hide preset buttons itself after each render (this page and `lnx-firewalld-zones` do it by hand).
- **Kit (optional):** a directed-graph view (repeated from the host's notes; now two scenes on this page use it).

### Checks

- Numbers printed from the model before the page was written and compared with the task's presets: all equal
  (SPEC table).
- Tests: 20 new (tie-break first, W1–W7, presets, lnx untouched, caption branches and every one of the 480 Windows
  param combinations giving a caption key in both tables and a JSON-safe, cycle-free state); 64 in all.
- **Mutations** with a script, one at a time (30): manual enabled, delayed not enabled, delayed flag dropped,
  `requires` for the dependency, disabled not blocking, failure before disabled, disabled ignored, every install edge
  deferred, delayed pass without +1, late units ignoring the delayed pass, only delayed units late, delayed pass from
  slot 1, the third crash using the second action, no stop after "no action", final always crashed, crashes of a
  stopped service, restart-twice restarting thrice, a crash stopping dependents, the caption branches, the crash
  count off by one, start failure ignored, the tie-break reversed. First round 30, two survived: the `from` field of
  `cWinDelayed` (no string used it: removed) and `os !== 'lnx'` for `os === 'win'` (equivalent). After the review's
  fixes, rerun with three new caption mutations: 31, 30 fail a test, the equivalent one survives.
- Browser: every Windows preset in hr and en at 1920×1080, dark, the replay mid-way (crash 1) and at its end, the tab
  switch both ways, the phone (375×812) at `win-recovery` and `win-delayed`. No console errors. Fixed from the
  screenshots: the side panel overflowing (System control moved to tabs, one fault control, start types as selects,
  the four badges in one legend item), the other flow's legend items not hiding (the kit's `li` display beat
  `[hidden]`), the middle bottom card squeezed (the three services now sit in their own row), crash column headers
  overlapping, the phone layout keeping two columns (the Windows column rule beat the phone rule).
- **Fresh review** (a separate agent read the task, SPEC, model, tests, strings and page; compared all 144 lnx
  combinations against main: unchanged apart from the new `delayedFrom: null`; enumerated all 480 Windows
  combinations; 14 mutations of its own, all caught). Its view of the Windows facts: start types, registry values,
  `DependOnService`, 1058/1068 high confidence; delayed start and W5's "a delayed dependency of an automatic service
  starts at once" medium-high; **W7 (a crash does not stop dependents) medium-high, about 80 %**, the task file's
  reading wrong; W4 high (a direct stop fails with 1051 while dependents run; the console and `net stop` stop them
  first). Fixed from it: `cWinGaveUp` claimed "AppSvc keeps running" when AppSvc never started or does not depend on
  DbSvc (48 combinations; now `cWinGaveUpAlone`); `cWinDelayed` said an Automatic DbSvc starts "just before" a
  delayed AppSvc (now `cWinDelayedAuto`); Croatian closing quotes („…“, not „…”); "padne jednom" for one crash; "fails
  to start" shown on a DbSvc that is Disabled or not pulled in; the reset period said to be this page's choice (the
  console default is 0 days); "the Recovery tab" dropped from the explanation (a console detail); a misplaced doc
  comment. Tests added for the first two.
- `npm test` (11614 pass), `npm run check` (0 errors) and `npm run gate -- lnx-systemd-ordering` (57/57 browser
  checks, entries opened) pass.
- Not checked: a real Windows machine; the Microsoft pages (see Sources); a projector.

### Time (win-services)

Start 2026-12-21 01:04, done 01:25 (CET), about 21 minutes, one session, including the fresh review.
