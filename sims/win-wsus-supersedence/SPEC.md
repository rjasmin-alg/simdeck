<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-wsus-supersedence: specification

One concept: **superseded updates pile up; declining and cleanup keep WSUS alive** (task
`docs/tasks/w3/win-wsus-supersedence.md`, catalogue `win-wsus-supersedence`, §4.5.6). The student runs a year of
monthly releases on one WSUS server, with and without a monthly cleanup.

## Scene

- **Month strip** (top): 12 months; the months done are filled, the month just added is marked "changed", the rest
  are dashed. Beside it, this month's releases: client OS cumulative update, server OS cumulative update, framework
  update, 90 definition updates, each with "supersedes …" for the one it replaces.
- **Catalogue** (left, main chart): one stacked bar per month, the catalogue at the end of that month: active (not
  superseded, solid), superseded but not declined (diagonal hatch), declined (dotted). The numbers of the current
  month beside the chart, with the count declined and held this month.
- **Content on disk** (right, top): a line over the months with a GB label on each point.
- **Client scan** (right, bottom): a gauge of the updates a client's scan evaluates, with the number and the factor
  against month 1.
- **Clients**: one line: who reported this month, who is away, who came back.

## State

`{ month, updates: [], newest: { family: index }, clients: [], cleanup: { monthly, declineSuperseded, deleteFiles },
catalogue: { active, supersededOpen, declined }, contentGB, scanCost, history: [], last }`

- update: `{ id, family, seq, released, supersededBy | null, supersededAt | null, approved, declined, declinedAt,
  neededBy, contentGB, files }`. `seq` numbers the updates of a family in release order; `files` is true while the
  content is on the server's disk. The task's fields are all there; `seq`, `supersededAt`, `declinedAt` and `files`
  are added.
- client: `{ id, kind: 'pc' | 'srv', away, installed: { family: seq }, report: { month, installed } | null }`.
  10 workstations `PC-01…PC-10` (client CU, framework, definitions), 2 member servers `SRV-01`, `SRV-02` (server CU,
  framework, definitions), and `offlinePcs` laptops `LT-1…` (like the workstations, but away in months 2–4).
- `history[]`: per month `{ month, active, supersededOpen, declined, contentGB, scanCost, declinedNow, freedGB, held }`.
- `last`: the month's events `{ released, superseded, downloadedGB, away, back, ran, declined, declinedCU, held,
  heldCU, freedGB }`. `held` counts the superseded updates that are old enough (rule 3c) but still reported as needed
  (rule 3d); `heldCU` the ones of them with content.

Shape follows `sims/win-wsus-flow` (update, approval, client objects); new: supersedence links, cleanup and the month
timeline. That model's event-time code is not reused (a week in hours against a year in months).

## One step = one month

Month 0 is the start: an empty catalogue, nothing installed. Steps 1–12 are the months, each in five phases:

1. **Releases.** Client CU (0.7 GB), server CU (0.7 GB), framework (0.1 GB), 90 definition updates (no stored
   content): 93 updates a month.
2. **Supersedence.** Each new update supersedes the previous update of its family (rule 1). Within a month the
   definitions supersede each other in order; the first one supersedes last month's last one.
3. **Approvals.** Every update is approved by the admin on release day (toy: always in the month of release;
   automatic approval rules are out of scope: the wizard would skip updates such a rule approved, rule 3). Content is downloaded on approval.
4. **Scan and install.** Every client that is present scans: its report records what it needs (rule 2), then it
   installs the newest approved, not declined update of each of its families. `neededBy` of each update = the number
   of clients whose last report lists it as needed. An absent client keeps its old report. In month 1 the laptops
   that will be away report and leave before they install (rule 7).
5. **Cleanup** (only with "monthly cleanup" on): first decline superseded updates (rule 3, if on), then delete
   unneeded update files (rule 4, if on).

## Rules

1. **Supersedence.** A cumulative update supersedes the previous cumulative update of its family; the old one stays
   in the catalogue (active → superseded, not declined) until it is declined. Framework and definition updates are
   treated the same way (toy). (Microsoft Learn, "Decline superseded updates in Windows Server Update Services
   (WSUS)"; "WSUS maintenance guide for Configuration Manager".)
2. **Need.** A client needs an update of one of its families when it was released by the client's last scan, is not
   declined, and is newer (`seq`) than the update of that family the client had installed at that scan. Having
   installed a newer cumulative update, a client no longer needs the older ones; the newest is never superseded, so
   declining superseded updates never leaves a client without the newest fix. *(check: how a client that has neither
   update reports a superseded one; non-cumulative updates are out of scope.)*
3. **Decline superseded updates.** In a cleanup run of month m, an update is declined when all hold: (a) it is
   superseded, (b) the superseding update is approved, (c) it has been on the server at least 30 days: `m − released
   ≥ 1`, (d) no client's last report lists it as needed (`neededBy = 0`). (Microsoft Learn, "Server Cleanup wizard":
   "The superseded update has been on the server for 30 days or more", "isn't currently reported as needed by any
   client", "The superseding update must be approved for install to a computer group". Not modelled: "isn't
   mandatory", "hasn't been explicitly deployed to a computer group for 90 days or longer" *(check: every update
   here is approved on release day, so under the reading "approved within the last 90 days blocks the decline" the
   real wizard would keep about three months of CUs)*, and that an update
   approved by an automatic rule stays approved and is skipped until it is set to Not Approved.)
4. **Delete unneeded update files.** The same run, after declining, deletes the content of declined updates.
   Declining alone frees no disk space. (Microsoft Learn, "Server Cleanup wizard": "Delete all update files that
   aren't needed by updates or by downstream servers". Order within one run *(check)*: decline, then delete.)
5. **Scan cost.** A client's scan evaluates every update that is not declined (active + superseded open): `scanCost =
   active + supersededOpen`, shown against month 1. Toy: proportional. (Maintenance guide: decline superseded
   updates "to help clients scan more efficiently"; more than 1500 superseded, not declined updates "can cause
   various software update related issues on both the server and client sides".)
6. **Content.** Client CU 0.7 GB, server CU 0.7 GB, framework 0.1 GB (task, toy); definitions are counted but their
   content is not stored.
7. **Offline machines.** `offlinePcs` laptops report in month 1 what they need and leave before installing, are away in
   months 2–4 and report again in month 5 ("come back after 3 months"). While away their month-1 report stands, so what
   it lists as needed is not declined. They have installed nothing, so the report is true: a real client sends an
   install's result soon after the install (MS-WUSP 3.2.4, NOTES.md), so a report of "needed" that lasts for months
   means a machine that never installed.

## Tie-breaks

- **T1 (rule 3c, the task's rule 7):** an update superseded in the month it was released (89 of the 90
  definitions: all but the last) is not declined by that month's run: it has not been on the server 30 days. It goes at the next
  run.
- **T2:** last month's cumulative update, superseded this month, *is* declined by this month's run (on the server a
  month, needed by nobody: every present client reported it installed). The task's wording ("superseded for at least
  30 days") would keep it one month more; see Deviations.
- **T3:** the scan (phase 4) comes before the cleanup (phase 5) in the same month, so a returning machine's report
  counts in that month's run.
- **T4:** decline before delete in one run: an update declined in a run loses its files in the same run.
- **T5:** a declined update is never reported as needed and never installed; an absent client's report is not
  updated.
- **T6:** cleanup off → neither decline nor delete runs, whatever the two toggles say; decline off → delete runs but
  finds nothing to delete.

## Expected numbers (derived by hand, checked by a separate script and pinned in `sim.test.js`)

Per month: 93 updates. Month-end values (active / superseded open / declined, GB, scan):

| Preset | Params | Month 1 | Month 2 | Month 5 | Month 12 |
|---|---|---|---|---|---|
| `no-cleanup` | cleanup off | 4 / 89 / 0, 1.5 GB, 93 | 4 / 182 / 0, 3.0, 186 | 4 / 461 / 0, 7.5, 465 | **4 / 1112 / 0, 18.0 GB, 1116 (×12)** |
| `monthly-cleanup` | cleanup on | 4 / 89 / 0, 1.5, 93 | 4 / 89 / 93, 1.5, 93 | 4 / 89 / 372, 1.5, 93 | **4 / 89 / 1023, 1.5 GB, 93 (×1)** |
| `decline-no-delete` | cleanup on, delete off | as monthly | 3.0 GB | 7.5 GB | **4 / 89 / 1023, 18.0 GB, 93** |
| `offline-machine` | cleanup on, 2 laptops | 4 / 89 / 0, 1.5, 93 | 4 / 181 / 1, 2.3, 185 | 4 / 273 / 188, 3.1, 277 | 4 / 89 / 1023, 1.5, 93 |

- no-cleanup month 12: 24 CUs (22 superseded), 12 framework (11 superseded), 1080 definitions (1079 superseded);
  content 24 × 0.7 + 12 × 0.1 = 18.0 GB; scan 1116 vs 93 = ×12 (the task's numbers).
- monthly-cleanup: every run declines all of last month's updates (93: its two CUs, its framework update and its 90
  definitions, all superseded by now), keeps this month's 89 superseded definitions (T1). Superseded open = 89 (under
  one month's worth), content = this month's CUs and framework = 1.5 GB, scan flat at 93.
- offline-machine: months 2–4 the laptops' month-1 report holds CL-01, FW-01 and the 90 DF-01 (92 updates, 0.8 GB;
  SV-01 goes, no laptop needs it). Month 5 they report again, with nothing installed: they still need the 92 and
  now also CL-04, FW-04, DF-04-* (92), so 184 are held (1.6 GB) and only SV-04 goes; superseded open 89 + 184 = 273,
  3.1 GB, scan 277. They then install month 5's. Month 6: 184 + 93 = 277 declined, back to 89 / 1.5 GB / 93.

## Presets (12 steps each)

1. `no-cleanup` — cleanup off.
2. `monthly-cleanup` — cleanup monthly, decline and delete on.
3. `decline-no-delete` — cleanup monthly, decline on, delete off: catalogue small, disk 18.0 GB.
4. `offline-machine` — cleanup monthly, 2 laptops away months 2–4.

## Deviations from the task

- **30 days on the server, not 30 days superseded** (rule 3c, T2). The task says "has been superseded for at least
  30 days" (marked *check exact conditions*); the Server Cleanup wizard page says "has been on the server for 30
  days or more". Following the page, last month's CU is declined this month, so `monthly-cleanup` keeps 1.5 GB (task:
  "near 3 GB") and 89 superseded open (task: "≤ 2 months' worth"), scan flat at 93 (task: flat). Owner decision.
- Task rule 7 (tie-break) holds as written: an update superseded in its release month is kept until the next run.
