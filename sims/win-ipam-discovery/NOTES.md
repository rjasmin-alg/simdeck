<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ipam-discovery: notes

Built in thread t-0474 from `docs/tasks/w3/win-ipam-discovery.md`. Rules and expected numbers: `SPEC.md`.

## What it shows

Three columns. On the left, the servers of `corp.example` (DC1, DC2, DHCP1, DHCP2, and NS-X, which isn't Windows),
each with the access settings it has per role and its next Group Policy refresh. In the middle, IPAM1 with its
discovery settings, its server inventory (roles, manageability, access per role) and what it has collected. On the
right, the clock and the three GPOs with their link and security filter. A step is the admin's next action or the next
policy refresh that applies something. Five presets, the task's: `gpo-happy`, `not-managed`, `wait-for-refresh`,
`non-windows-dns`, `manual-miss`.

## Decisions and deviations from the task

1. **No `advance` param (+5 / +90 min).** A step is the next event (SPEC "One step"), so the clock jumps by itself
   from 0:06 to the DHCP servers' 1:41 refresh. A choice of step size would only add empty steps, or skip events.
2. **`forceRefresh` is a button** ("Force a policy refresh", key G) that schedules the forced refresh after the
   current step (`forceAt`, in the defaults with no control of its own, as in `win-dhcp-authorization`). Pressed
   before Set Managed, it lands right after Set Managed. It is disabled, with the reason shown, under manual
   provisioning.
3. **`setManaged` is about DHCP2 only** ("DHCP2 set to Managed too"). The admin always sets DC1, DC2 and DHCP1 to
   Managed. The `not-managed` preset needs DHCP2 alone left Unspecified.
4. **Step counts differ from the task's derived ones:** gpo-happy 9 (task 8), not-managed 7 (6), wait-for-refresh 11
   (6), non-windows-dns 7 (4), manual-miss 6 (6). The task does not include the access-status refresh, which is a
   step of its own (rule 6), after every apply. wait-for-refresh has two members waiting for their own refresh, each
   followed by an access refresh. The page opens on the defaults, which are wait-for-refresh's run: `sim.json`
   `steps` 11.
5. **The admin refreshes access status right after a server applies the policy** (an idealisation). In practice the
   admin finds out by checking, or the ServerDiscovery task does it on its own schedule. Retrieval ("Retrieve All
   Server Data") follows the last access refresh, once no managed server is still waiting for its GPO.
6. **Discovery follows Microsoft's mechanism, not just "Windows only".** DCs come from AD, DHCP servers from AD's
   list of authorized servers, and DNS servers from the NS records of the configured domain's zone. NS-X is missing
   for two reasons: it is the name server of the delegated `lab.corp.example` only, and it isn't Windows. The task's
   rule 2 states only the second. The model checks both, and a test adds NS-X to `corp.example`'s NS records to
   show the second alone still keeps it out.
7. **Access is per role, plus a summary.** Microsoft shows one IPAM access status per server, the summary of
   per-access-type statuses (DHCP RPC, DHCP audit share, DNS RPC, event log). The task asks for status per role. The
   page shows a chip per role, and the model's `summary()` is Blocked if any role is (used in captions). Settings are
   grouped by role: DC firewall + groups, DNS firewall + groups + read permission, DHCP firewall + groups + share.
   The DNS read permission comes with GPO provisioning itself (the cmdlet changes the DNS ACL), not with the GPO, so
   it is already ✓ on DC1 and DC2 after the provisioning step (fresh review).
8. **DCs refresh on every 5-minute mark with no offset;** DHCP1's and DHCP2's offsets are fixed (17 and 23 min), so
   their first refreshes are at 1:41 and 1:52, within the 90–120 min window.
9. **Manageability "Unmanaged" is not used.** No preset needs it (it would remove a server from the filters). The
   explanation mentions only Unspecified and Managed, and the legend does too.
10. **Manual provisioning with DHCP2 Unspecified** (manual + toggle off) shows rule 3 alone: DHCP2 is Unblocked, but
    nothing is collected from it.
11. **Tags:** `ip-addressing`, `dhcp`, `dns` (topic `windows-admin`, level `advanced`), as the task's coordinator
    note suggests; `authentication` was not used. All are in `tags.json`.
12. **No kit view.** No kit view fits a server inventory beside GPO cards: K1 has no messages here, K2 has no packets,
    and K4 has no rule being matched. The three columns are HTML in the kit's style.
13. **Croatian "otkrivanje" is neuter:** the task's first caption says "*Discovery* (otkrivanje) je pronašao"; the
    page says "pronašlo je" (fresh review). The rest of the caption is the task's, plus the term pair for *manageability
    status*.
14. **A forced refresh with nothing to apply** (pressed at the end of a run) is still a step with its own caption
    ("no server has anything new to apply"), and no access refresh follows it.

## Reuse

The task names `win-ipam-address-plan` as a soft dependency for "the IPAM server and inventory frame". That sim is
an address planner (blocks and ranges, an address bar). It has no server inventory and no IPAM server card, and
nothing of it is in `models/`. Nothing was copied. The model here is new. `win-ipam-audit` and
`win-ipam-utilisation` were not reused either: they have no discovery or provisioning. If a later IPAM sim needs a
server inventory, `discover()`, `roleOpen()` and `summary()` in `sim.js` are pure and promotable.

## Shared requests

- Glossary terms (below).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| discovery (IPAM server discovery) | otkrivanje | task file |
| provisioning (IPAM access) | priprema pristupa | task file *(check term)* |
| manageability status | status upravljanja | task file |
| access status | status pristupa | task file |
| Group Policy Object | objekt grupnih pravila (GPO) | task file |
| security filtering | sigurnosno filtriranje | task file |
| Group Policy refresh | osvježavanje grupnih pravila | derived |
| Unspecified / Managed | neodređeno / upravljan | task file / derived |
| Blocked / Unblocked | blokiran / odblokiran | derived |
| data collection task | zadatak prikupljanja podataka | task file (used only in the notes) |

## Sources

IPAM "must be installed as a server feature", so the page calls it a feature, not a role
(https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/jj878313(v=ws.11)).

Read 2026-12-21 (Microsoft Learn, through a fetching agent and search):

- "Invoke-IpamGpoProvisioning" (IpamServer module): it "creates and links three group policies", with the suffixes
  `_DHCP`, `_DNS`, `_DC_NPS`; "Managed servers are added to the GPO security filtering"; the filters start empty. It
  also creates the IPAMUG group and changes the DNS ACL (out of scope). **Checked.**
- "Walkthrough: Demonstrate IPAM in Windows Server 2012" (archived, `hh831622`): "An IPAM server is a domain member
  computer. You cannot install IPAM on an Active Directory domain controller."; IPAM "supports only Microsoft DHCP,
  DNS, domain controllers, and network policy servers"; the task table (AddressUtilization 2 h, ServerDiscovery 1
  day, ServerConfiguration 6 h, ServerAvailability 15 min, ServiceMonitoring 30 min, Audit and AddressExpiry 1 day).
  **Checked.**
- "Getting Started with IPAM" (archived, `jj878313`): how discovery works (DCs via AD; DHCP from the DHCPServers
  object in NetServices, authorized and answering DHCPINFORM; DNS by an NS query; NPS added by hand); the access
  settings table (DHCP Users, Event Log Readers, the Dhcpaudit share, DNS read permission, the firewall rules); the
  access status summary and its details per access type; "Retrieve All Server Data"; the GPOs linked to the domain.
  **Checked.**
- "Managing Server Inventory" (archived, `jj878350`) and "Verify Managed Server Access" (`jj878354`): Unspecified is
  the default and changes no filtering; Managed adds the server to the filter, Unmanaged removes it; "Refresh Server
  Access Status" runs the ServerDiscovery task. **Checked.** That page says ServerDiscovery runs every 60 min where
  the Walkthrough says 1 day; nothing here depends on it.
- "Group Policy processing for Windows" and MS-GPOL "Computer Policy Refresh Interval": members every 90 minutes plus
  an offset of 0–30 minutes, DCs every 5 minutes. **Checked.**
- The task's titles "Deploy IPAM server" and "Choose an IPAM provisioning method" (current Learn paths) returned 404;
  the archived pages above cover the same facts.

## Unchecked *(check)*

- Whether the DCs' 5-minute refresh also gets a random offset. The model gives none.
- Whether IPAM would list a non-Windows server that is an NS of the configured zone. The model leaves it out, and no
  preset shows it.
- "priprema pristupa" as the Croatian for *provisioning*.
- The fixed member offsets (17 and 23 min) and the one-minute admin actions are the model's choices.
- Whether IPAM evaluates access status for an Unspecified server (manual provisioning with DHCP2 left Unspecified
  shows it Unblocked).
- In practice IPAM1 may need its own Kerberos ticket refreshed (or a restart) before its new IPAMUG membership counts;
  left out of the model and the page.

## Fresh review (playbook §7.4)

A separate agent re-implemented the model from SPEC.md alone in Python and compared it with `sim.js` over all 112
param combinations (provisioning × setManaged × skipFirewall × forceAt −1…12): step counts, events, times, applies,
inventory, filters and data. **0 mismatches.** It then ran 47 single mutations of `sim.js`: 37 killed, 10 survived.
8 of the survivors are equivalent in this scene (e.g. the "refresh strictly before t + 1" tie-break is never reached by
a refresh in the same minute as the last step; retrieval conditions that the scene's data make redundant). The 2
real gaps were a forced refresh with nothing to apply, and the DHCP share missing from rule 5's list. Both are now
tested, and each test was seen to fail with its mutation.
Page fixes from the review: an empty list in the forced-refresh caption (now "no server has anything new to apply"),
a waiting caption that named the 1:52 background refresh when a forced one was already queued, the button hint
("after this step" was false before Set Managed), "in no filter" under manual provisioning, a singular "applied"
caption after two DCs applied, the Croatian neuter "pronašlo", the term pairs for *manageability status* and *Group
Policy Object*, "dijeljena mapa" for *share*, "dnevnici događaja", and wording drift between hr and en. Factual fix:
the DNS read permission comes from the provisioning, not from the GPO (deviation 7).

## Checks

- `node --test sims/win-ipam-discovery/sim.test.js`: 23 tests.
- `npm run gate -- win-ipam-discovery`: passes (67/67 browser checks).
- A browser sweep of 10 states × 2 languages × light and dark at 1920×1080 (each preset's key steps): no console
  errors, nothing below the stage, no page scroll.

## Time

About 22 min: start 03:54, done 04:16 (2026-12-21), including a fresh review by a separate agent.
