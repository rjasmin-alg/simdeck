<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-wsus-supersedence: notes

New stepper (task `docs/tasks/w3/win-wsus-supersedence.md`, catalogue `win-wsus-supersedence`, §4.5.6, wave 3). No
kit view: the stage is drawn in HTML/CSS (stacked bars, a line in an SVG drawn with non-scaling strokes and HTML
labels, a gauge). Rules, tie-breaks and expected numbers: `SPEC.md`.

## Decisions

- **The 30-day rule is "on the server", not "superseded".** The task's rule 3 says "has been superseded for at least
  30 days" and asks to check the exact conditions. Microsoft Learn's "Server Cleanup wizard" page lists "The superseded
  update has been on the server for 30 days or more". The model follows the page: in a monthly model, last month's
  cumulative update (released a month ago, superseded this month) is declined by this month's run. The task's own
  tie-break (rule 7: superseded in its release month → kept until the next run) holds unchanged. **Owner decision**
  (for `docs/tasks/OPEN.md`): keep the documented rule (as built), or switch to the task's wording. The switch is one
  line in `sim.js` (`m - u.released` → `m - u.supersededAt`) plus the pinned numbers in `sim.test.js`; the
  `monthly-cleanup` preset would then keep two CUs (3.0 GB, the task's "near 3 GB") and 182 superseded open.
- **One step = one month** in five phases (releases, supersedence, approvals, scan and install, cleanup); 12 steps.
  Month 0 is the empty server.
- **Updates are individual objects**, 93 a month (1116 in a year), so every definition is subject to the same rules as
  the CUs (no batch shortcut). Replay of 12 months takes well under a second.
- **Approvals:** all updates are approved by the admin in their release month; automatic approval rules are out of
  scope (the real wizard skips what such a rule approved, so the model avoids them rather than contradict its source). Content is downloaded on approval.
- **Clients:** 10 workstations, 2 member servers, and `offlinePcs` laptops. "Need" is the client's last report: an
  update of its families, released by its last scan, not declined, newer than what it had installed at that scan. The
  report is taken before the install, so a present client needs only this month's updates; superseded ones are
  needed only by a stale or returning report.
- **Offline machines:** "machines that come back after 3 months" is read as: they report in month 1 what they need, leave
  before installing, are away in months 2–4 and report again in month 5. Their month-1 report holds CL-01, FW-01 and the
  90 DF-01 (92 updates) in months 2–4; on return they still need those and also month 4's, so 184 are held one more run.
  Until the audit (2026-12-22) they installed in month 1 and the server still counted those updates as needed; a real
  client reports an install soon after it (MS-WUSP 3.2.4, <https://msdn.microsoft.com/en-us/library/cc252004.aspx>).
- **Decline before delete** in one run (rule 4): an update declined in a run loses its files in the same run.
- **Scan cost** is the count of updates not declined, shown with the factor against month 1 (toy, proportional).
- **Toggles:** "decline" and "delete files" are disabled with a reason while the monthly cleanup is off (they apply
  only when it runs), following the kit's `disabled` control spec.
- **Names:** WSUS and the Server Cleanup Wizard are named (the course teaches WSUS, COMMON.md §1). The framework update
  is "framework" (no product name); update IDs (`CL-05`, `SV-05`, `FW-05`, `DF-05-xx`) and laptop names are data
  (`translate="no"`).
- **Captions** for the task's two given sentences are used as written (the second with the current GB, so it is right
  at every month: "still at 10.5 GB" in month 7, 18.0 GB in month 12). Month 12 opens with a one-year summary.
- **Entries** (`sim.json`): `no-cleanup`, `decline-no-delete`, `offline-machine`; `monthly-cleanup` is the contrast in
  each and has no entry of its own.

## Deviations from the task

- **Expected numbers of `monthly-cleanup`** (task: derived, unchecked): content 1.5 GB, not "near 3 GB"; superseded
  open 89 (under one month's worth, within "≤ 2 months' worth"); scan flat at 93. Cause: the 30-day rule above.
- **The task's second caption** reads "Declining shrank the catalogue clients scan" ("katalog koji klijenti
  provjeravaju"): declined updates stay in the catalogue and in its bars, so "shrank the catalogue" alone was wrong
  on the page.
- **`offline-machine`** holds the month-1 updates in months 2–5 and also month 4's in month 5 (a returning machine reports what
  it lacks before it installs). The task's sentence ("not declined until they report the newer cumulative update; then
  declined at the next run") holds: both go in month 6.
- **State fields added:** `seq`, `supersededAt`, `declinedAt`, `files` on each update; `newest`, `history`, `last`.
- **Model reuse:** `models/` has no WSUS model, and `win-wsus-flow`'s model is an event-time week (hours) that does not
  fit a monthly timeline. The update and client objects follow its shape; no code was copied. The reusable part here
  (release / supersede / approve / scan / clean over plain data) is promotable as it stands.

## Sources

- Microsoft Learn, "Server Cleanup wizard" (Windows Server, WSUS, manage): the wizard's options; the superseded-update
  criteria quoted in SPEC.md rule 3; auto-approved updates stay approved and are skipped until set to Not Approved.
  Read on 2026-12-21.
- Microsoft Learn, "Decline superseded updates in Windows Server Update Services (WSUS)" (Configuration Manager
  troubleshooting): declining superseded updates by script with an exclusion period. Read on 2026-12-21.
- Microsoft Learn, "Windows Server Update Services (WSUS) maintenance guide for Configuration Manager" (the task's "The
  complete guide to Microsoft WSUS and Configuration Manager SUP maintenance", retitled): decline superseded updates "to
  help clients scan more efficiently"; problems above 1500 superseded, not declined updates. Read on 2026-12-21.
- The task's "Use the Server Cleanup Wizard" is the older TechNet title of the wizard page (WSUS 3.0 SP2; its
  superseded criterion was worded "have not been approved for 30 days or more", per a search summary, not opened). The
  task's "Update supersedence in WSUS" was not found under that name; the pages above cover it.

## Checks

- **Numbers:** an independent script (per-month formulas from the rules, not the model) produced the four presets'
  month-by-month catalogue, GB and scan values; the model matches it exactly. `sim.test.js` pins months 1, 2, 5 and 12
  of every preset, every month of `monthly-cleanup` and months 1–6 and 12 of `offline-machine`.
- **Tests:** 28: six tie-breaks, one or more per rule, the four presets, the generic block.
- **Mutations** (one at a time, 26): dropping the supersede link, ignoring the superseding update's approval, 30 days
  as 0 or 2 months, age from supersededAt (the task's wording), need ignored, `>=` for `>`, report month ignored,
  report after install, away ignored, away one month shorter, delete hitting every superseded update, delete before
  decline, decline freeing disk, scan counting declined, content counting declined, definitions storing content,
  cleanup always running, declined updates reported as needed, cleanup before scan, no download on approval, either
  toggle ignored, CU size, the held count dropped: 25 caught. The survivor, installing a declined update, is
  equivalent: the newest update of a family is never declined, and clients install only the newest.
- **Fresh review** (a separate agent read the code against SPEC.md, re-read the Microsoft pages, made 28 mutations of
  its own and stepped every preset in both languages in the browser): code and numbers match SPEC; the "on the
  server 30 days" reading is sound. 22 of its mutations were caught; of the 6 survivors, one was a real gap (install
  ignoring approval: now tested in rule 3b), two were page-equivalent but now pinned (a late delete run frees a
  year's files; the history's freed GB), three equivalent. Fixed from it: definitions were said to be approved by an
  automatic rule, which the cited page says the wizard skips (now all approvals are the admin's); the wizard's 90-day
  condition marked *(check)* and named in the explanation; the held and back captions with one laptop (singular
  forms); "declining shrank the catalogue" (declined updates stay in it) now "the catalogue clients scan"; the steady
  89 superseded definitions explained in the run box ("too new (< 30 days)") every month; hr term order "odbije
  (*decline*)", "CU" introduced in the explanation, "manje od 30 dana"; the explanation no longer names a
  documentation title ("the vendor's maintenance guidance").
- `npm run gate -- win-wsus-supersedence`: passes; screenshots at 1920×1080 light, dark, grayscale and 375×812 in both
  languages reviewed, plus no-cleanup 12, monthly-cleanup 12 (dark), decline-no-delete 6 and 12, offline-machine 3 and
  5, month 0 and 1, and the full phone page.

## Unchecked *(check)*

- How a client that has installed neither a superseded update nor its successor reports the superseded one (the
  model: needed, rule 2).
- The order of "decline superseded" and "delete unneeded update files" within one wizard run (the model: decline
  first; Microsoft's maintenance script sets the decline option before the file cleanup, but no page states the run
  order).
- The wizard's other criteria for superseded updates ("isn't mandatory", "hasn't been explicitly deployed to a computer
  group for 90 days or longer") and the auto-approval caveat are not modelled; the explanation names the caveat.
- Content sizes (0.7 / 0.7 / 0.1 GB) and 90 definitions a month are the task's toy numbers.

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| supersedence | zamjena ažuriranja (nadomještanje) | task |
| superseded update | zamijenjeno ažuriranje | task |
| cumulative update | kumulativno ažuriranje | task |
| decline | odbijanje | task |
| cleanup | čišćenje | task |
| catalogue | katalog | task |
| scan | provjera | task |

## Shared requests

- **A stacked bar chart and a line chart in the kit.** This page draws both itself (`.ws-bar`, `.ws-disk`); other
  "a quantity over steps" sims would reuse them. The three fill patterns (solid, diagonal hatch, dots, and dots on
  the highlighter for "changed") would make good legend shapes too; the page defines `ws-active`, `ws-open` and
  `ws-declined` swatches.
- **A WSUS model in `models/`**: `win-wsus-flow`, `win-wsus-groups`, `win-wsus-client-cycle`, `win-wsus-cloned-id` and
  this sim each carry their own update/client objects; a shared shape (update with supersedence, client with its last
  report) could be promoted from here.

## Time

Start 2026-12-21 05:16; model and numbers checked 05:22; tests, page and gate passing 05:30; fresh review fixed,
status ready, gate passing again 05:40: about 25 min.
