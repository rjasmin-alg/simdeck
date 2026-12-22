<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# peering-transit: notes

New explorer (task `docs/tasks/w3/peering-transit.md`, catalogue `inet-peering-transit`, §4.2, wave 3) on kit view K2
(`kit/topology.js`). Rules and expected numbers: `SPEC.md`.

## Decisions

- **Model reused by copy.** `models/` has no BGP model yet, so the decision process (`neighbours`, `ridNum`, `cmpPath`,
  `decidedBy`, `decide`, `copyRoute`, `sameRoute`, `rerun`, `sortRib`, `pathOut`) and the synchronous `round` are
  copied from `sims/bgp-path-selection/sim.js @ 662ba07` (COMMON.md §6); `converge` and `hopsOf` follow
  `sims/cdn-anycast/`. The ASes and links are module constants here, so the functions take no `scene.ases`. New here:
  a relationship on every link (`relOf`), local preference set by relationship (rule 4), the export rule inside the
  round (`exports`, rule 3) with a switch that breaks it at R2, one prefix per AS, traffic both ways and the cost per
  link. Not promoted, not edited.
- **Explorer state is the converged result** for the params; all 112 combinations converge within 6 rounds (tested).
- **Traffic both ways.** The forward and the return path are computed separately (each side's best route to the
  other's prefix); with the leak they differ (out via R2, back via T1), which is exactly where the money surprise is.
  Billing on the larger direction keeps rule 6 one line: a link carrying either direction carries `mbps`.
- **Money in cents.** `price` is turned into whole cents once, so every cost is a whole number of euros for every
  slider step (a float `0.7 × 1000` would show 700.0000000001).
- **Drawing.** 12 columns: T1 and T2 on top, R1 – IXP – R2 in the middle, L1 and L2 at the bottom. The IXP is a K2
  `cloud` card shaded with `--panel` (a hub, not an AS). Each c2p link carries an arrow from customer to provider (a K2
  packet with `move: false`) with a chip: the € amount paid for this traffic, or a bare "€" when the link carries none.
  Each peering carries an "=" chip without an arrow. The traffic's links are K2 `active` links, thickened by page CSS.
  Without IXP peering the R1–IXP–R2 lines are K2 `off` (dashed: both are at the IXP, no session); with the IXP port
  failed, `down` (the cross).
- **Side column**: the traffic (out and back), the money per link (relationship, Mbit/s, who pays whom, total), R1's
  stored routes to the destination with the relationship, LP and the rule that decided, and the IXP box: per side, the
  prefixes it announces to the other (solid), holds back by rule 3 (dashed, struck) or leaks (red double border, "⚠").
  That box is rule 3 made visible.
- **"Changed"** is tracked by the page against the state before the last change, or after a preset against its base
  preset (`presets[].base` in the model), so preset 2 marks the four links whose traffic or payment changed from preset 1,
  preset 4 the links that came back. The money table marks a changed row with "◆" and the highlight (not the kit's
  `sd-changed` outline, which ran over the neighbouring dense rows); an AS card whose bill changed takes K2's `changed`.
- **Captions** (SPEC.md "Caption"): preset 2 uses the task's sentence. When the destination changes, the caption says
  who pays for the new traffic rather than how the bills moved (different traffic).
- **Presets in two columns** (precedent: `yagi`, `xss`), so the panel fits 1080 px.

## Deviations from the task

- **One "failed link" select instead of a toggle per link.** Eleven controls overflowed the panel at 1920×1080 by
  314 px; the select fails one link at a time (option `R1–R2 (IXP port)` is the task's "IXP link fails"). No preset
  needs two failures. Model param `failLink` replaces `link*` toggles.
- **Extra param `dest`** (L2, R2, T2, T1). Preset 3 ("R1 → T2's other customers still goes via T1") needs traffic to
  somewhere behind T2 other than L2, and the scene gives T2 no customer but R2; T2 itself is the destination. T1 is there
  for the leak's "longer route wins" case (rule 4).
- **Extra param `r2Leaks`** (a route leak, RFC 7908 §3.3 type 3). The task lists *route leak* among the terms and rule 3
  cites RFC 7908; the switch makes the export rule something that can be broken and shows the cost of breaking it (R2
  pays T2 for R1's traffic). No preset of its own (a fifth preset did not fit the panel); preset 3's hint points to it.
- **Preset 3's caption** says R2 learned T2's routes from its provider and passes them only to its customer L2 (rule 3),
  rather than "T2's customer routes are not reachable through R2" (R2 is T2's only customer here).
- **Local preference values** 200/150/100 are mine (the task fixes only the order).

## Sources

- L. Gao, "On Inferring Autonomous System Relationships in the Internet", IEEE/ACM ToN 9(6), 2001: customer/provider,
  peer, valley-free export, typical LP order. Not read for this task (not available offline); rules from it are marked
  *(check)* in SPEC.md where no RFC confirms them.
- RFC 9234 §3.1 (checked, 2026-12-21): roles Provider, Customer, Peer, RS, RS-Client; Customer and Peer "MAY propagate
  any route learned from a Customer, or that is locally originated … All other routes MUST NOT be propagated"; a
  Provider "MAY propagate any available route to a Customer"; the roles "do not necessarily represent business
  relationships based on payment agreements". §4: role definitions.
- RFC 7908 §2 (checked): "A route leak is the propagation of routing announcement(s) beyond their intended scope." §3.3
  (checked): Type 3, "Leak of Transit-Provider Prefixes to Peer". §1: nothing on settlement-free peering (the task's
  "RFC 7908 §1 terminology" for rule 2 does not hold; rule 2's "settlement-free" stays *(check)*).
- RFC 4271 §9.1: the decision process (via `bgp-path-selection`).
- `uvod-u-racunalne-mreze/book/chapters/11-usmjeravanje.md` "Dinamičko usmjeravanje": BGP between autonomous systems;
  "autonomni sustav" as the Croatian term.

## Unchecked *(check)*

- "Settlement-free" for peering (Gao 2001; no RFC in the task defines it).
- The typical LP values and Gao 2001's section for the customer > peer > provider order.
- The tier-1 definition ("buys no transit, reaches everything via customers and peers"): no source in the task.
- 95th-percentile billing (mentioned on the page as common practice, not modelled).
- Croatian "davatelj" (provider) follows the glossary's "davatelj internetskih usluga", "preklopnik" (switch) the other sims.
- Term pairs below marked *(check)*.

## Term pairs (not in `kit/glossary.js`; written out in both tables until added)

| English | Croatian | Source |
|---|---|---|
| transit | tranzit | task |
| peering | izravno povezivanje (labels keep *peering*) | task *(check)* |
| customer | korisnik | task |
| provider | davatelj usluge | task |
| Internet exchange point (IXP) | točka razmjene internetskog prometa | task *(check)* |
| tier-1 network | mreža razine 1 | task *(check)* |
| route leak | curenje puteva | task *(check)* |
| autonomous system | autonomni sustav | URM ch11 |
| local preference | lokalna prednost | bgp-path-selection *(check)* |
| valley-free | (left in English, italic) | mine |

## Shared requests (kit view K2)

- **A `changed` mark on links and packet chips**, so "links whose traffic or payment changed" can be marked in the
  drawing itself. Workaround: the money table's rows carry the mark; AS cards whose bill changed take `changed`.
- **A label in the middle of a link** (not beside it, without an arrow): the "=" of a peering. Workaround: a packet with
  `arrow: false, move: false, at: 0.5`.
- **A thickness for `active` links** (the traffic path). Workaround: page CSS on `.sd-topo-link.sd-topo-active`.
- **Promote the BGP engine** to `models/` (fourth copy now: `bgp-path-selection`, `bgp-hijack`, `cdn-anycast`, here).
  What this sim needs on top: a relationship per link, LP derived from it, and an export filter in the round
  (`exports(scene, id, best, neighbour)`) — the smallest change is an optional `exportFilter` argument to `round` that
  defaults to "send to everyone".

## Glossary terms used

None from `kit/glossary.js` (no BGP terms there yet; see Term pairs).

## Review

A fresh reviewer (separate agent, given the code and SPEC.md, not these notes) checked every rule and preset number
by script, ran 30+ mutations in a scratch copy and found: a one-way route reported as "no route"; the export sentence
shown when R2 had no route at all; cause sentences about a peering session that did not exist (port failed without
peering, peering agreed with the port down, a leak with no session); the en explanation saying traffic "does not take
the shortest path" (hr: "not necessarily"); and four test gaps (`changedLinks` ignoring direction, `viaProvider` never
true, `ridNum` joining digits, the IXP list order). All fixed, with tests; the mutations that survived change no state
in this scene (loop prevention, local-first, router IDs as text).

## Timing

Start 2026-12-21 07:18 (task read), done 07:40: about 22 minutes, one session.
