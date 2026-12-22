<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ipam-reconcile: notes

Built in thread t-0476 from `docs/tasks/w3/win-ipam-reconcile.md`. Rules and expected numbers: `SPEC.md`.

## What it shows

One table for the range 10.0.10.0/24. Rows are ranges, then every address any side knows of. Columns show what IPAM
records, the simulator's comparison (✓ ≠ ? ⧉), the DHCP servers, DNS, and what is really on the network. Above the table are
the clock, IPAM's last and next run, IPAM's in-use count and the reconcile direction. ⌛ marks a server item IPAM hasn't
collected yet. A step is one event: a change made outside IPAM, something a client does, a collection run, the admin's
reconcile, or the admin's comparison with lease history. There are six presets: the task's five, plus `both-changed`
(deviation 6).

## Decisions and deviations from the task

1. **Collection every 6 hours, not "every few hours".** Microsoft's task table gives 6 h for ServerConfiguration
   (DHCP and DNS configuration) and 2 h for AddressUtilization. Server 2016 collects DNS records every 6 h. With slots
   at 0:00, 6:00, 12:00 and 18:00, the task's "run at 12:00" holds: the scene starts at 10:00, the last run was at
   6:00, and the change is at 10:05 (the task says 10:00, which would be the same minute as the start).
2. **IPAM has no "Reconcile" button and no "mismatch" status (fresh research).** Its inventory has sync columns (DHCP
   Reservation Sync, DNS Host Record Sync, DNS PTR Record Sync: None, NotAttempted, CreateSuccess, …). These record
   whether IPAM's own pushes worked. Microsoft's remedy for drift is manual: edit the IPAM record, or use Create DHCP
   Reservation / Create DNS records. The concept is the task's, and the page keeps it: one "reconcile" action, the
   admin picking the source of truth, and the verdicts ✓ ≠ ? ⧉ (overlap is IPAM's real `Overlapping` flag). The
   explanation says in both languages that IPAM does this by hand and that the comparison column and the status names
   are the simulator's own.
   The captions call it *reconcile* (usklađivanje), as the task does, without naming a product action.
3. **What a run adds by itself.** New scopes become ranges (Microsoft: automatic). New reservations become reserved
   addresses, but not by IPAM itself ("IP address blocks and individual IP addresses are not automatically added to the
   IPAM database", https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/jj878303(v=ws.11)): a script the admin has scheduled (Invoke-IpamDhcpLease) imports them. It is
   folded into the run here, and the page names the script, because the task's preset 1 says the reservation is "then listed as reserved". Leases never become
   records (Microsoft: "IPAM does not automatically add DHCP leases"), so the `dynamic` assignment of the task's state
   is never used. IPAM keeps the collected leases only for its in-use count.
4. **The overlap preset reconciles too (4 steps).** Its fourth step is the admin trying reconcile: nothing is copied,
   because both sides agree that both scopes exist, so ⧉ stays. That step shows the misconception "reconcile fixes the
   error".
5. **Steps that differ from the task's derived counts:** outside-change 3 (task 4). The steps are change, lease, run;
   nothing is flagged, so there is no reconcile. The others match: dns-mismatch 5, overlap 4, stale-reservation 4,
   wrong-direction 5. A user printing to `prn-2` before and after the reconcile is an event of its own. The task's
   "One step" lists only changes, runs and reconciles, but without these events the DNS presets would not show the
   printer being unreachable. The page opens on the defaults (outside-change): `sim.json` `steps` 3.
6. **An extra preset and toggle, `both-changed` / `ipamToo`,** for rule 7 (the tie-break). No task preset reaches it.
   An IPAM admin sees .45 free in IPAM and records it for SRV-7 while DHCP1 already reserves it for CAM-1. The run
   flags ≠ and changes nothing. Server → IPAM takes CAM-1's reservation. IPAM → server deletes it, but CAM-1 keeps its
   lease and SRV-7 is on its way to the same address.
7. **A fifth column, "on the network".** The task's scene has three columns. Without the devices that are really
   there, the audience can't see that the printer at .20 is unreachable, that two laptops share .120, or that PRN-9 is
   gone. The column is ground truth for the audience. IPAM doesn't see it.
8. **The DHCP server registers DNS names for its leases** (CAM-1 gets A and PTR when it leases). Without that, the
   reservation imported at 12:00 would show DNS "not found" and the simple preset would end in a flag. Whether DHCP1
   does this depends on its DNS settings *(check)*.
9. **Scope .10–.200 with exclusion .10–.49.** A Windows reservation must lie in the scope's range and may lie in an
   exclusion (Microsoft, checked). The task's "DHCP1 serves .50–.200" is the pool after the exclusion.
10. **The prn-2 change moves both A and PTR** and removes PTR .20. Whether DNS Manager removes the old PTR when an A
    record is edited isn't documented (forum answers disagree). The scene has the person move both by hand, so the
    question does not arise.
11. **Stale threshold: 30 days** (the task's "N days"), leases 8 days (the Windows default). PRN-9's lease expired on
    day 8; at day 60 the comparison shows 60 days. The task's "printer retired 60 days ago" is played out: retire at
    10:05, then a jump of 60 days in which the other clients renew.
12. **"Run collection now" is a button** (key P; C is the kit's). It sets `collectAt`, the step after which a manual
    run starts 5 min later, as in `win-ipam-discovery`'s forced refresh. It does not move the 6-hour schedule. It works
    once per run of the sim. Pressed early in the overlap action, it shows that reconcile cannot stop the double lease
    either.
13. **The direction control is disabled for the retired printer,** with the reason shown: nothing is flagged, so there
    is nothing to reconcile.
14. **Tags:** `ip-addressing`, `dhcp`, `dns` (topic `windows-admin`, level `advanced`), as the task's coordinator note
    suggests. `authentication` was not used. All are in `tags.json`.
15. **Title:** "IPAM i stvarnost" / "IPAM vs reality", the task's title. The longer first try made the Croatian
    header wrap and pushed the panel past 1080 px.

## Kit views

**K4 (rule table) is not used,** though the task names it. A comparison of three sources has no ordered rule list,
no request matched row by row, no deciding row and no skipped rows. K4's marks would say something false here (as
`win-ipam-address-plan` found). No other view fits either: K1 has no messages, K2 no packets, K3 no equal blocks. The
table is HTML in the kit's style.

## Reuse

`win-ipam-address-plan` (the soft dependency) plans blocks and ranges in a bar. It has no servers, no collection and no
comparison, and nothing of it is in `models/`. Its range objects ({ start, size }) are not the scope ranges here
({ from, to, server }), so nothing was copied. If a later IPAM sim needs the comparison, `dnsStatus`,
`reservationStatus`, `overlaps`, `collect`, `reconcile` and `stale` in `sim.js` are pure and promotable.

## Shared requests

- **kit: `.sd-ctl { display: flex }` beats the `hidden` attribute,** so a control with `visible: false` still shows
  (kit.css line 285, set in `syncState`, kit.js ~718). Smallest fix: `.sd-ctl[hidden] { display: none; }` in kit.css.
  This page works around it in its own CSS. `win-ipam-discovery`'s `skipFirewall` toggle is probably affected too.
- Glossary terms (below).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| reconcile | usklađivanje | task file |
| data collection | prikupljanje podataka | task file |
| source of truth | izvor istine | task file |
| mismatch | neslaganje | task file |
| overlapping ranges | preklapajući rasponi | task file |
| stale reservation | zastarjela rezervacija | task file |
| failover (DHCP) | preuzimanje | derived *(check term)* |
| inventory (address) | popis adresa | task file (used only in these notes) |
| lease / reservation / scope / exclusion | zakup / rezervacija / opseg / isključenje | URM book usage *(check)* |

## Sources

Read 2026-12-21 (Microsoft Learn and archived TechNet, through a research agent):

- "Walkthrough: Demonstrate IPAM in Windows Server 2012" (`hh831622`): the task table (ServerConfiguration 6 h,
  "Collects configuration information from DHCP and DNS servers"; AddressUtilization 2 h). **Checked.**
- "DNS Resource Record Management" (Server 2016): "dynamically collects DNS data every six hours… includes DNS zone and
  resource record information". **Checked.**
- "Managing IP Address Space" (`jj878303`): "IP address ranges are automatically entered into the IPAM database when
  DHCP scopes are discovered… IP address blocks and individual IP addresses are not automatically added"; "IPAM does
  not automatically add DHCP leases"; the DHCP Reservation Sync column. **Checked.**
- "MSFT_IPAM_Address class": the sync status values (None, NotAttempted, CreateSuccess, CreateFailure, DeleteSuccess,
  DeleteFailure). **Checked.**
- "Multi-server Management" (`jj878329`): collection is at scope and zone level; drift is synchronised by hand from the
  IP ADDRESS SPACE node. **Checked.**
- "Get-IpamRange": the `Overlapping` property, "IP ranges are marked overlapping if they belong to same address space
  and their start and end IP addresses overlap". **Checked.**
- "Can't add a DHCP reservation that is outside of the scope distribution range": a reservation must be in the
  distribution range, and one in an exclusion range still works. **Checked.**
- "Set-DhcpServerSetting": conflict detection attempts default 0 (the double lease caption). **Checked.**
- The task's titles "IPAM: manage IP addresses", "IPAM data collection tasks", "Manage IP address blocks and ranges":
  no single page by those names was found. The pages above cover the same facts.

## Unchecked *(check)*

- Whether a failover scope pair shows as one range or two in IPAM's address space (Microsoft: the scope "is displayed
  on both" servers; the range view isn't stated). The model treats a failover pair as one range (rule 4); no preset
  uses it.
- The status names (consistent, mismatch, not found): the simulator's (deviation 2).
- The DHCP server registering names for leases (deviation 8).
- The 8-day lease as the default for this scope; the 30-day stale threshold; the 5-min manual start and the 15-min
  admin actions (the model's choices).
- "preuzimanje" as the Croatian for DHCP *failover*.

## Fresh review (playbook §7.4)

A separate agent re-implemented the model from SPEC.md alone and compared it with `sim.js` over all 128 param
combinations (action × ipamToo × direction × collectAt −1…6). All six expected runs matched; 22 combinations differed,
from two bugs and one ambiguity, all fixed:

- a run wiped a pending follow-up (dns with the button after the reconcile lost its check print); a follow-up now keeps
  its time and no run cancels it (SPEC "One step" 4, which was ambiguous about it);
- the lease after an early IPAM → server reconcile left two A and two PTR records for cam-1; registration now replaces.

Of 58 single mutations, 16 survived. Six were real test gaps: the button at later steps, reconcile once per run of the
sim, compare only after the 60 days, ipamEdit only while .45 is free, the PTR .20 removal, and the follow-up. The rest
were equivalent in every reachable state, three of them rule-5 branches no param reaches. New tests cover all six gaps
and those three branches (on hand-built states). Each test was seen to fail with its mutation (11 of 11).
Page fixes from the review: a "nothing to copy" caption shown when IPAM → server had written cam-1's records (now
"IPAM writes the A and PTR records…"); "again" on a print with no earlier print; "IPAM won't know until 12:00" with a
manual run already due at 10:10 (the next run shown is now the manual one); the last-run box stuck on day 0 at day
60 (folded runs now count as IPAM's last run, and the box shows the day); Croatian plurals for "zauzetih adresa" and
"dana"; "za IPAM ne postoji" in the explanation; clitic order "krivu je promjenu"; the explanation now says new
reservations are added too.

## Checks

- `node --test sims/win-ipam-reconcile/sim.test.js`: 29 tests. Each rule and tie-break was broken once (13 mutations
  of `sim.js`, then 11 more after the review); every mutation was caught by at least one test.
- `npm run gate -- win-ipam-reconcile`: passes (67/67 browser checks).
- A browser sweep of 13 states × 2 languages at 1920×1080 (each preset's key steps): no console errors, no page
  scroll, nothing overflowing the stage.

## Time

About 23 min: start 04:47, done 05:10 (2026-12-21), including a research agent and a fresh review by a separate agent.
