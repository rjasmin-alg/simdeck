<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dhcp-authorization: notes

New stepper (task `docs/tasks/w3/win-dhcp-authorization.md`, catalogue `win-dhcp-authorization`, §4.5.4) on kit view
**K1: message sequence chart** (`kit/sequence.js`). Rules and expected numbers: `SPEC.md`.

## Decisions

- **One step, one event**, in this order of checks: the rest of a conversation under way (AD's answer, the replies to
  DHCPINFORM, the offers, REQUEST, ACK), else an admin action, else the next timed event (start-up checks at 0:00, the
  client at 0:30, periodic checks every 60 min). Messages take no time.
- **DHCP1's own start-up check is in every run** (steps 1–2): the authorized path of rule 1 is visible, and the run
  starts from a clean 0:00. That is two steps more than the task's counts (see Deviations).
- **The client switches on at 0:30**, not at once: so `unauthorize` (DHCP1 removed at 0:10) shows DHCP1 still offering
  at 0:30 before its check at 1:00 removes it, and `authorize` shows DHCP2 still silent at 0:30.
- **Admin actions** (buttons, params `authAt` / `unauthAt` = the step pressed at, as `win-dhcp-failover`'s buttons) land
  in a later step at `min(t + 10 min, the next timed event)`, after any conversation under way. Pressed at step 0 they
  land at 0:00, before the servers start ("authorize before the service starts").
- **Folding:** a periodic check that would find the same as before is not a step (it updates "checked"). Without it
  every run would end with two or four identical 1:00 checks. The run follows checks up to 60 min after the last admin
  action (1:00 without one). The longest combination (WG1, unauthorize pressed at step 1, authorize at step 14 or 15)
  ends by itself at exactly 20 steps; the cap at 20 never cuts a run (the presets run 8–11).
- **Workgroup server:** its badge is not ✓/✕ (nobody authorizes it) but "found a domain" / "found no domain". Its
  decision is a note on its lane in the replies step. A server that does not serve answers nothing, DHCPINFORM included,
  so a silent DHCP2 does not stop WG1; ROGUE answers DHCPINFORM without a domain, which does not count.
- **Lane order** C, ROGUE, DHCP1, DHCP2, WG1, AD: ROGUE beside the client because it is on the client's segment and
  answers first (the task listed it after WG1). ROGUE and WG1 are drawn only when their toggle is on (4–6 lanes).
- **Overlapping scopes:** every Windows server offers 10.0.10.100 from the same scope; the caption at DHCP2's
  "listed" answer warns that two serving servers need failover or split ranges (the `authorize` preset).
- **Rogue's result:** 192.168.88.23, gateway 192.168.88.1; the card says "not the company network" and the caption that
  it can't reach the domain controller or 10.0.10.0/24. "No network" in the task is read as "not the company's network".
- **No client retry**: with nobody serving the client stays without an address and the caption says it will keep trying
  (retries and link-local addresses are `dhcp-dora`'s).
- **Concepts, not tools:** Windows, AD, Enterprise Admins and `CN=NetServices` are named because WIN1 teaches the
  Windows Server DHCP role and AD and the concept depends on them. The PowerShell command is in Sources only. The AD
  lookup's protocol is not named ("authorized?" on the chip).
- **Model reuse:** `dhcp-dora` is not in `models/`. Only its rules 3 and 4 (first offer, broadcast REQUEST with the
  server identifier, the others freeing their offers) are reused, as about 30 lines of new code without timers: copying
  `dhcp-dora`'s functions would have brought lease timers and retries this sim does not use. Nothing here is worth
  promoting; `net-dhcp-rogue` should build on `dhcp-dora`.
- **Phone:** with six lanes the chart is narrow: chip fields are hidden there, a few chips and notes are clipped at the
  right edge and two receiver words can overlap under one arrow (the kit's phone layout; no sideways scroll).

## Deviations from the task

- Step counts: `unauthorized-silent` 8 (task 7), `authorize` 11 (6), `workgroup-detects` 10 (5), `rogue-non-windows` 8
  (6), `unauthorize` 11 (6). All five were marked derived and unchecked; the difference is DHCP1's start-up check (2) in
  every run and the full DORA (4) after the server events.
- Lane order (ROGUE second, see above). Badge for WG1 (found / none instead of ✓ / ✕).
- Added state: `started`, `offer`, `pending`, `done`, `lastAction`, `last`; `client.offers` and `client.chosen`.

## Sources

- Microsoft, "Authorize a DHCP server in Active Directory" / "DHCP Server Authorization" *(check: titles cited from
  memory, no URL)*: domain members check AD at start and periodically, workgroup servers detect domain servers with
  DHCPINFORM, Enterprise Admins rights, the list under `CN=NetServices,CN=Services` in the Configuration partition.
- Microsoft, `Add-DhcpServerInDC` (PowerShell) — builder's source only, not on the page.
- Microsoft, DHCP Server events: https://learn.microsoft.com/en-us/windows-server/networking/technologies/dhcp/dhcp-server-events (1046: a domain member that is not authorized;
  1045: a workgroup server that met a domain's server and stopped. 1047, used here before, is the opposite: authorized
  after an upgrade, and serving).
- MS-DHCPE Appendix A, notes 51 and 52: https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-dhcpe/73d899d4-6978-4328-a151-5d20f3ef8271
  (the check runs every hour by default, whatever the server's authorization state). The older https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2008-r2-and-2008/dd145306(v=ws.10)
  says 10 minutes for an unauthorized server; the protocol document is newer and names the current versions.
- Microsoft, DHCP authorization troubleshooting (Enterprise Admins, `NetServices`):
  https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/troubleshooting-guide-dhcp-authorization-failures
- RFC 2131 §3.4 (DHCPINFORM, answered with DHCPACK), §3.1 and §4.3.2 via `sims/dhcp-dora/SPEC.md` (first offer,
  REQUEST with the server identifier).
- Addresses 10.0.10.0/24 and `corp.example` as in `sims/win-dhcp-scope-options`.

Unchecked *(check)*:
- that authorizing and unauthorizing act at the next periodic check and not sooner (some versions may refresh on the
  admin's action or on a service restart);
- that a workgroup server that stopped resumes when no domain server answers a later DHCPINFORM;
- that a DHCP server that isn't Windows (a small router) answers DHCPINFORM at all.

## Term pairs (missing from `kit/glossary.js`; written out in both tables)

| en | hr |
|---|---|
| authorization / authorized | ovlaštenje / ovlašten (ovlašćivanje poslužitelja) |
| unauthorized server | neovlašteni poslužitelj |
| rogue DHCP server | lažni (neovlašteni) DHCP poslužitelj |
| workgroup | radna grupa |
| domain member | član domene |
| event log | dnevnik događaja |
| DHCP snooping | *DHCP snooping* |
| failover | *failover* (as in `win-dhcp-failover`) |

`gateway` → `pristupnik` is in the glossary already (used in the explanation).

## Shared requests

None. `models/` and `kit/` unchanged. (A K1 option to put receiver words under the arrow on narrow desktop lanes would
help six-lane charts; not needed here.)

## Checks

- `node --test sims/win-dhcp-authorization/sim.test.js`: 28 tests, tie-breaks first; every combination of the three
  toggles with buttons pressed at steps −1…20 ends within 20 steps with time never running backwards.
- Mutations (author): 22 of 22 caught (offer order, same-time order, action vs conversation, action time, auth/unauth
  order, unlisted serving, event ids, interval, folding, INFORM answers, what counts as a domain answer, auth/unauth at
  once, rogue not serving, first offer, freeing, silent servers offering, horizon, client time, the button when already
  listed).
- `npm run gate -- win-dhcp-authorization`: pass. Screenshots looked at: the gate's 1920×1080 light, dark, grayscale,
  help, panel hidden and 375×812 in both languages; plus `rogue-non-windows` 8 (light, dark, phone),
  `workgroup-detects` 6, `authorize` 11, `unauthorize` 5 and the six-lane end of `unauthorize` with WG1 and ROGUE
  (1920×1080 and phone).

## Review

A fresh reviewer read the model against SPEC.md and the task, checked the captions over odd combinations and ran its own
mutations on a copy. No model defect; all presets as in SPEC.md.

Fixed from the review:
- captions: "no longer on the list but doesn't know yet" was shown for WG1, which was never on it (now only for domain
  members); the rogue ending said "DHCP1 is authorized and serving all along" even when DHCP1 had been removed (now only
  when it is listed and serving); "an authorized domain server" in the DHCPINFORM answer became "a domain server" (DHCP1
  may already be off the list without knowing); sentences about two or more servers now take the plural verb
  ("DHCP2 and WG1 stay silent", "šute");
- the button hints said "in the next step"; the action lands after the messages under way, and the "done" text says
  "on the list or about to be";
- the unused `up` field is gone from the state;
- tests added for 13 mutations that survived (the horizon bound, an action at 0:00 after the server started, an action
  with nothing left landing at t + 10, the event cleared and the check time kept when a server starts serving, offers
  freed at ACK, ROGUE in every broadcast and never silent, serving rather than listed counting as a domain answer,
  ROGUE's own scope, no check time before the first check): all 13 caught now. The equivalent mutants it listed change
  nothing observable.

Doubtful facts it raised: event 1047 for the workgroup server (since corrected to 1045, see Sources); whether an
unauthorized server also waits 60 min before asking again (older documents suggest
shorter retries; since settled, see Sources); whether unauthorizing from the server's own console signals the service at once; whether workgroup
rogue detection by DHCPINFORM still works unchanged in current Windows Server. It was confident about Enterprise Admins
and `CN=NetServices,CN=Services,CN=Configuration`, and fairly confident about 1046.

## Time

Start 2026-12-21 02:31 CET; see the report for the end.
