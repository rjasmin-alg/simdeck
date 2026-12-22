<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-wsus-delivery: notes

New explorer (task `docs/tasks/w3/win-wsus-delivery.md`, catalogue `win-wsus-delivery`, §4.5.6, wave 3). No kit view:
the page draws the totals, WSUS-HQ, the link and the branch's client bars itself (byte bars fit none of K1–K5).
Rules and expected numbers: `SPEC.md`.

## Decisions

- **Three switches instead of two-way choices.** `files` (full / express), `peering` (none / peer cache) and
  `throttle` (none / 2 Mbit/s) are toggles on the page (`express`, `peerCache`, `throttle`): with five presets and
  seven controls the panel was 21–225 px too tall for 1920×1080 as choices with hints. The model turns them back into
  the task's names (`expand()`: `files`, `peering`, `throttleMbps` with 0 = no cap) and the state carries those, so
  SPEC.md and the tests speak the task's language. The two hints moved into the explanation. The settings group's own
  reset button is hidden: the transport bar has the same one (`R`).
- **Express delta = full / 6.** The task gives one pair (100 MB of 600 MB) and a size slider 100–1 500 MB; the delta
  keeps that proportion (250 MB of 1 500 MB) rather than staying at 100 MB. A 100 MB update has a 16.7 MB delta (shown
  as 17 MB).
- **Branch server wins over a peer cache (T1).** With both on, the clients' source is WSUS-BR on the LAN; the caption
  says the peer cache adds nothing. The task does not say; this is the simplest reading.
- **The BITS cap is per computer** (the fresh review's finding, accepted): the Group Policy setting applies on each
  machine and BITS does not coordinate across machines. The WAN rate is `min(link, transfers × cap)`, where transfers
  is every client when each pulls from HQ, and one when WSUS-BR or the first peer pulls (WSUS servers download over BITS
  too). So 50 capped clients still fill a 10 Mbit/s link (the caption says so: the cap does not protect the
  WAN), and the cap stretches a transfer only where one computer pulls. A cap whose sum is not below the link is drawn
  dashed, "no effect" (T2).
- **Peer cache:** PC-001 is the client that pulls over the WAN (T3); all clients are at the same baseline, so one
  copy, or one delta, serves all. Hash metadata is ignored (task rule 4).
- **Bars:** 25 per row, one per client, height = what the client downloads as a share of the full update (express
  bars are one sixth). Source by pattern and colour: WAN solid, WSUS-BR dotted, peer hatched. "Changed" is a yellow
  pill with an ink border just above a bar (the kit's yellow plus ink), and the kit's yellow plus outline on the
  totals, the link speed and the cap.
- **Totals:** megabytes over the WAN with a meter against "everyone pulls the full file from HQ" (`baselineMB`, never
  exceeded: even express + branch server is 4 × full against ≥ 5 × full); time at the rate actually used; what each
  client downloads, with the WAN share per client; what WSUS-HQ (and WSUS-BR) store.
- **Captions** are the task's two, templated with the current numbers ("50 clients, 600 MB each, over a 10 Mbit/s
  link: 30 GB and 6 h 40 min. …" instead of "nearly seven hours"), plus one per other case (peer cache, branch server
  full, branch server express) and a sentence for the cap and for T1.
- **Units** decimal (1 GB = 1 000 MB, 1 MB = 8 Mbit), said in the explanation; time rounded to the minute from 60 s.
- **Names:** WSUS, BITS, BranchCache, Delivery Optimization and Group Policy are Windows features the course teaches
  (COMMON.md §1). The coordinator note on the catalogue wording (BranchCache for WSUS
  clients, Delivery Optimization only for Microsoft's cloud content) was wrong: Delivery Optimization serves WSUS content
  too, by default since Windows 10 1607. The explanation says so in "On current Windows".

## Deviations from the task

- Param names `express`, `peerCache`, `throttle` (booleans) on the page and in the URL instead of `files`, `peering`,
  `throttleMbps` (see Decisions); the state still has the task's names. `throttleMbps` is 0 for "no cap", not `null`.
- State `wanMB` and `seconds` instead of `wanBytes` and `hours` (the page formats them).
- Captions carry the live numbers rather than "nearly seven hours".
- **Rule 5 and preset 5.** The task's rule caps the whole link (`min(link, throttle)`) and its `throttled` preset is
  50 clients at 10 Mbit/s capped at 2 Mbit/s → 33 h 20 min. The policy is per computer, so that scene really takes
  6 h 40 min either way (now shown, with a caption that the cap does not protect the WAN). The preset `throttled` is
  now WSUS-BR alone over the link, capped: 600 MB at 2 Mbit/s = 40 min instead of 8 min, the task's "same bytes,
  longer". **Owner decision** (for `docs/tasks/OPEN.md`): keep the per-computer model and the moved preset (as built),
  or go back to the task's whole-link cap.
- The subtitle (`concept`) says "a peer cache at the branch", not "delivery optimization peers": see the coordinator
  note in the task file. **Owner decision** (for `docs/tasks/OPEN.md`, which a thread may not edit): keep the catalogue
  entry's wording "delivery optimization peers at a branch", or change it to "peer caching (BranchCache) at a branch".

## Sources

- Task file, model and presets.
- Microsoft Learn, opened in the audit (2026-12-22):
  - "Plan your WSUS deployment" (express files: smaller downloads, larger storage on the server; downstream servers; "WSUS
    uses the … (BITS) protocol for all its file transfer tasks", server synchronizations included): <https://learn.microsoft.com/en-us/windows-server/administration/windows-server-update-services/plan/plan-your-wsus-deployment>
  - "Delivery Optimization" (works with WSUS; used instead of BranchCache when both are on): <https://learn.microsoft.com/en-us/windows/deployment/do/waas-delivery-optimization>, FAQ: <https://learn.microsoft.com/en-us/windows/deployment/do/waas-delivery-optimization-faq>
  - "Configure BranchCache for Windows client updates" (Delivery Optimization by default since Windows 10 1607, "even when
    the updates are retrieved from WSUS"): <https://learn.microsoft.com/en-us/windows/deployment/update/waas-branchcache>
  - BITS "Group Policies" (a computer policy that limits background transfers only): <https://learn.microsoft.com/en-us/windows/win32/bits/group-policies>
  - "Windows Updates using forward and reverse differentials" (express for 1803 and older): <https://learn.microsoft.com/en-us/windows/deployment/update/forward-reverse-differentials>

## Unchecked *(check)*

- The express store factor 4 and the delta of one sixth: the task's toy numbers; the real ratio depends on the update.
- The exact Group Policy title "Limit the maximum network bandwidth for BITS background transfers".

## Term pairs (not in `kit/glossary.js`, written out in `strings.js`)

| en | hr |
|---|---|
| express installation files | ekspresne instalacijske datoteke |
| delta | razlika (delta) |
| peer caching | dijeljenje među susjednim računalima |
| background transfer | prijenos u pozadini |
| bandwidth throttling | ograničenje propusnosti |
| WAN link | WAN veza |

## Shared requests

- None for the kit. A `models/` promotion is not needed: nothing here is reused by a later task, and nothing was
  copied from `win-wsus-flow` (its model is an event timeline; only the names WSUS-HQ / WSUS-BR and the HQ/branch
  picture are reused).

## Checks

- Numbers: the five presets and four more cases were computed by a separate script from the rules before the model
  was written (SPEC.md, "Expected numbers"); the model agrees and `sim.test.js` pins them.
- 19 tests: 4 tie-breaks, one or more per rule (rule 5 per computer: one transfer, the first peer, 50 clients filling
  the link, 5 clients at 100 Mbit/s), the time format, presets, `changed`, normalisation, the switch names, the generic
  block. Rules over a grid of 720 parameter combinations.
- Mutations, one at a time on a copy (22): branch server vs peer-cache precedence, the cap active when equal, the cap
  ignoring the link, the last client pulling instead of the first, the store factor, the delta divisor, express not
  stored larger, one copy instead of N, a branch server fetching per client, a branch server storing full files for
  express, a peer cache putting N copies on the WAN, MB not multiplied by 8, the uncapped time, minute rounding, the
  minute threshold, WSUS-BR storing when off, `peerIdle` without a branch server, `changed` ignoring size, `changed`
  ignoring the rate, size not snapped to its step, the cap value, the baseline: all 22 fail a test. After the review's
  fixes, run again with 4 more (the cap for the whole link instead of per computer, one transfer counted for every
  mode, `changed` ignoring the cap's state, `throttleActive` with no cap): all 26 fail a test.

## Fresh review

A separate agent read the code against SPEC.md and the task, made 26 mutations (24 caught; the two survivors, `clamp`
taking booleans and `throttleActive` with no cap, now have tests) and drove the page headless. Fixed from it: the BITS
cap modelled for the whole link instead of per computer (rule 5, preset 5, above); the "each client downloads" tile
said "of that over the WAN" with a WAN share larger than the download (branch server + express, few clients): now
"WAN total per client"; Croatian numeral agreement in the peer caption ("ostalih 4 uzima" → plural forms with a noun);
the cap badge not marked when the link change made it stop binding, and the rate in "Time at …" never marked; SPEC.md
still describing choices; the time format's 59.5 s threshold; the explanation's BITS sentence ("idle part of the
link": BITS sees only the computer's own connection); the term rule in two places; "pravila grupe" as the other win-*
sims write it; the bar-scale wording; one line on clients asking a peer cache at the same time.
- Gate: `npm run gate -- win-wsus-delivery` passes (52/52 browser checks); screenshots at 1920×1080 light, dark,
  grayscale and 375×812 in both languages reviewed, plus every preset and the 200-client and 5-client extremes.

## Time

2026-12-21: start 05:45, first gate green 05:55, fresh review and its fixes, done 06:05 (gate green, status ready):
20 minutes, one session.
