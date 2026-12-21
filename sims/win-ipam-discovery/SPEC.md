<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ipam-discovery: specification

One concept: **IPAM finds the DC, DNS and DHCP servers and gets access to them through GPO.** Task file:
`docs/tasks/w3/win-ipam-discovery.md`. Model: `sim.js`; tests: `sim.test.js`, one or more per rule below.

## Scene

- Domain `corp.example`: DC1 and DC2 (domain controller + DNS, both name servers of `corp.example`), DHCP1 and DHCP2
  (DHCP, authorized in AD; scopes 10.0.10.0/24 and 10.0.20.0/24), NS-X (a DNS server that isn't Windows, the name
  server of the delegated zone `lab.corp.example`).
- IPAM server IPAM1, a domain member, with its server inventory (server, roles, manageability, access per role) and
  what it has collected (zones, scopes, DC event logs).
- GPOs `IPAM1_DC_NPS`, `IPAM1_DHCP`, `IPAM1_DNS` (once provisioned), each with its link and its security filter.
- A clock (h:mm from 0:00) and each server's next Group Policy refresh.

## State

`t` (minutes), `servers: [{ name, roles, os, applied: {role: bool}, items: {role: {setting: bool}}, lastRefresh }]`,
`ipam: { domains, roles, inventory: [{ server, roles, manageability, access: {role: blocked|unblocked} }], data:
{ zones, scopes, logs } }`, `gpos: [{ name, role, linked, filter }]`, `pending` (the admin's follow-up), `done`,
`log`, `last` (what this step did, for the caption).

## Params

| key | values | default | what |
|---|---|---|---|
| `provisioning` | `gpo` / `manual` | `gpo` | how access is provisioned |
| `setManaged` | bool | on | the admin also sets DHCP2 Managed (off: DHCP2 stays Unspecified) |
| `skipFirewall` | bool | off | manual only: DC2's DNS firewall rule is forgotten |
| `forceAt` | step number or −1 | −1 | the "Force a policy refresh" button: the step after which the admin forces it |

The task's `advance` choice (+5 / +90 min) is not a param: one step is the next event, so time advances by itself
(NOTES.md, deviation 1).

## One step

One event, chosen in this order:

1. **The admin's next action** at `t + 1` min (derived): the script configure discovery → run discovery → provision
   (create GPOs, or set everything by hand) → set Managed; then a follow-up (`pending`): refresh access status
   after a server applied the settings (GPO) or right after Set Managed (manual); retrieve all server data after an
   access refresh, when no managed server is still waiting for its GPO and at least one managed role is unblocked;
   then a forced policy refresh, if the button was pressed (`forceAt ≤ n − 1`, GPO only). A forced refresh pressed
   before Set Managed lands right after it. A forced refresh with nothing new to apply is still a step (the admin did
   it), with no access refresh after it.
2. **The next background Group Policy refresh that applies something**, at its own time. All servers due in the same
   minute go in one step, in scene order. **Tie-break:** a refresh strictly before `t + 1` comes first; at the same
   minute the admin goes first. Refreshes that apply nothing are folded: they happen, but no step stops there.
3. Nothing left: the run ends (at most 20 steps).

## Rules

1. **IPAM is installed on a domain member that is not a DC.** IPAM1 is a member server. Source: Microsoft,
   "Walkthrough: Demonstrate IPAM in Windows Server 2012", "An IPAM server is a domain member computer. You cannot
   install IPAM on an Active Directory domain controller." **Checked.**
2. **Discovery finds DCs, DNS and DHCP servers of the configured domains:** DCs from AD, DHCP servers from AD's list
   of authorized DHCP servers, DNS servers from the NS records of the domain's zone; IPAM supports only Windows (then
   "Microsoft") DHCP, DNS, DC and NPS servers. NPS is not discovered (added by hand; out of scope). NS-X never
   appears: it is not a name server of `corp.example` and isn't Windows. Source: Microsoft, "Getting Started with
   IPAM" (DCs via AD; DHCP from the DHCPServers object in NetServices, "authorized … and that respond to a
   DHCPInform"; DNS by an NS query; NPS added manually) and the Walkthrough ("supports only Microsoft DHCP, DNS, domain
   controllers, and network policy servers"). **Checked;** that a non-Windows NS of the domain itself would be left
   out is *(check)* and not shown.
3. **Discovered servers start Unspecified; IPAM manages only servers set to Managed.** Unspecified changes no
   security filter. Source: Microsoft, "Managing Server Inventory"; Set-IpamServerInventory ("If you specify a value
   of Managed …, IPAM gathers data from the server"). **Checked.**
4. **GPO provisioning creates `<prefix>_DC_NPS`, `<prefix>_DHCP`, `<prefix>_DNS`, linked to the domain, with empty
   security filters; setting a server Managed adds it to the filter of each GPO matching its roles.** DC1 and DC2 go
   into `IPAM1_DC_NPS` and `IPAM1_DNS`, DHCP1 and DHCP2 into `IPAM1_DHCP`. Source: Microsoft,
   "Invoke-IpamGpoProvisioning" ("creates and links three group policies", suffixes `_DHCP`, `_DNS`, `_DC_NPS`,
   "Managed servers are added to the GPO security filtering", filters start empty); "Getting Started with IPAM"
   (linked to the domain). **Checked.**
5. **A server gets the settings only when it applies the GPO:** at its next background refresh or a forced refresh.
   DCs refresh every 5 min, members every 90 min plus a random offset of 0–30 min. The model fixes the offsets:
   DHCP1 at 1:41 (then every 107 min), DHCP2 at 1:52 (then every 113 min); DCs on every 5-minute mark. The settings
   per role: DC firewall + local group (Event Log Readers); DNS firewall + local group (event log access) + DNS read
   permission; DHCP firewall + local groups (DHCP Users, Event Log Readers) + the audit log share. **The DNS read
   permission is not in a GPO:** GPO provisioning sets it on the DNS servers itself, at the provisioning step
   ("Invoke-IpamGpoProvisioning" changes the DNS ACL); manual provisioning sets it by hand. Sources: Microsoft, "Group Policy processing for
   Windows" and MS-GPOL ("90 minutes … offset … 0 to 30 minutes"; DCs every 5 minutes), **checked**; whether the
   DCs' 5 minutes also get an offset is *(check)*, the model gives them none. Settings: "Getting Started with IPAM",
   access settings table, **checked**, grouped by role in the model (derived).
6. **IPAM access turns Unblocked only after the GPO is applied and IPAM refreshes access status;** data arrives
   after that, when it is retrieved. Refresh Server Access Status runs the ServerDiscovery task; "Retrieve All Server
   Data" runs the collection tasks (scheduled otherwise, e.g. address utilisation every 2 h). Discovery itself checks
   access, so discovered servers show Blocked. Source: Microsoft, "Verify Managed Server Access", "Getting Started
   with IPAM", Walkthrough task table. **Checked.** That the admin refreshes right after each apply is the model's
   idealisation (derived).
7. **Manual provisioning sets the same settings by hand on each server, at once;** one missed setting leaves that
   role Blocked while the server's other roles work. Source: "Getting Started with IPAM" (manual method, same access
   settings). **Checked** for the settings; the missed-rule outcome is derived.
8. **Access is per role; a server with two roles needs the settings of both.** DC1 (DC + DNS) is unblocked for DNS
   only when the DNS settings are present, whatever its DC settings. The server's summary is Blocked if any of its
   roles is. Source: "Getting Started with IPAM" (the summary of "all the applicable role-based access statuses";
   details per access type: DHCP RPC, DHCP audit share, DNS RPC, event log). **Checked;** the model groups the access
   types by role (derived).
9. **Data collected:** from each Managed server, for each Unblocked role: DC → its event log, DNS → the zones it
   hosts (`corp.example`), DHCP → its scope. Unspecified servers are never collected, even if unblocked (manual
   provisioning with DHCP2 left Unspecified). `lab.corp.example` lives only on NS-X, so IPAM never sees it.

## Presets and expected numbers

Checked by the model run (`sim.test.js`, "presets").

| # | id | params | steps | end |
|---|---|---|---|---|
| 1 | `gpo-happy` | forceAt 6 | 9 | DCs apply at 0:05, unblocked at 0:06; forced refresh 0:07; DHCP unblocked 0:08; data 0:09 |
| 2 | `not-managed` | setManaged off, forceAt 4 | 7 | forced refresh at 0:05 applies on DC1, DC2, DHCP1; DHCP2 not in `IPAM1_DHCP`'s filter, Blocked for good; one scope collected |
| 3 | `wait-for-refresh` | (defaults) | 11 | DCs 0:05; DHCP1 applies at 1:41 (unblocked 1:42), DHCP2 at 1:52 (1:53); data 1:54 |
| 4 | `non-windows-dns` | forceAt 4 | 7 | 4 servers found, NS-X not; zone `corp.example` from DC1 and DC2; `lab.corp.example` not seen |
| 5 | `manual-miss` | manual, skipFirewall | 6 | DC2: DC unblocked, DNS blocked; zone collected from DC1 only |

The page opens on the defaults (`wait-for-refresh`'s run): 11 steps, `sim.json` `steps`. Discovery always finds 4
servers.

## Out of scope

IPAM role-based access, multi-forest IPAM, refreshing IPAM1's own Kerberos ticket after it joins IPAMUG, the IPAM database, utilisation and audit views (`win-ipam-utilisation`,
`win-ipam-audit`), NPS, the IPAMUG group and the DNS ACL change Invoke-IpamGpoProvisioning also makes, AD
replication delay of the GPO.
