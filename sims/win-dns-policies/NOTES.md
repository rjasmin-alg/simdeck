<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dns-policies — notes

Task `docs/tasks/w3/win-dns-policies.md` (thread t-0475, 2026-12-21). Stepper, five phases per query and two queries
per preset, on kit view K4 (rule table, `kit/ruletable.js`) in `'first'` mode. Rules and numbers: `SPEC.md`.

## Decisions

- **K4 is used, not drawn by hand.** The task's Depends on line says "K4 once it exists"; it exists. The policies of
  the server asked are one table in `'first'` mode, server-level rows first, then the zone's: `at` moves to the last
  row read in phase 2, then in phase 3, then to the implicit row ("no policy matches → default scope") in phase 4
  when nothing matched. So the first match wins at once and every row under it is hatched "not evaluated", which is
  exactly the task's legend. No new K4 mode was needed (the coordinator's note: this is the §5.1 first-match evaluator,
  with zone scopes as the action).
- **Two queries per preset: the `then` param.** The task wants "the query twice" for presets with a toggle and gives
  10 steps each, but has no param for it. `then` (a select) is the second query: none, another client asks, or the
  same client with one setting switched (`vpnInInternal`, `swapOrder`, `policyOnDns2`, or the ExternalNet action
  IGNORE ↔ DENY). The panel shows query 1's settings; query 2's table rows that differ carry a "changed for query 2"
  tag, and the answers box names what changed. Switching a setting that has no effect (swap with no branch policy)
  gives the same answer; the caption says so ("the same answer as query 1").
- **Defaults = preset 1** (`split-brain`, 10 steps), so `sim.json` `steps` is 10. `then: none` gives 5.
- **`blockPolicy` param** (off / IGNORE / DENY, default off) and the server-level policy `BlockExternal` on a new
  client subnet `ExternalNet 198.51.100.0/24`: the `ignore-vs-deny` preset needs "a policy for 198.51.100.0/24", and
  the params list has nothing for it. It is server-level, so phase 2 has something to show and a server match visibly
  skips the zone policies (rule 3). ExternalNet exists only while the policy does, so in `split-brain` the internet
  client is "in no client subnet" (rule 6).
- **Policy names** `BranchOffice`, `BlockExternal` chosen here (the task names only `SplitBrainInternal`).
- **Layout.** Top: DNS1 and DNS2 (zone scopes as small record tables, client subnets, policies), then the query's five
  phases and the answers of both queries; below, the K4 table across the stage. Scopes and answer chips share a
  colour **and a glyph** (● default, ■ internal, ▲ branch); REFUSED and "no answer" are dashed red with ✕ / ∅. The
  subnets that contain the client's address get a thick outline and ●; the scope that answers a thick outline and ▶.
- **"Changed"** marks the subnets found in phase 1, the K4 mark cell read in phases 2–4, the scope that answers in
  phase 4, and the trace row of the current phase.
- **Action glyphs** ✓ ALLOW, ✕ DENY, ∅ IGNORE: the task's ⛔ is an emoji in most fonts (colour, not a kit token), so
  ✕ as in K4's verdicts.
- **Croatian "match".** "odgovara" means both "matches" and "answers" — ambiguous in a DNS sim. A policy "se
  podudara" (matches); a scope "daje odgovor" (answers). The task's hr caption ("prvo pravilo koje odgovara") is kept
  in meaning with "se podudara".
- **The rule-7 caption** ("DNS2 has no such policy … the same client gets the public address") is shown only when the
  other server's policies would have matched this client; otherwise the plain "no policy matches" caption.
- **A second query that changes nothing** (swap without the branch policy, IGNORE ↔ DENY with the policy off,
  "policies on DNS2" while asking DNS1) is still offered; the answers box says "nothing changes" and the caption "the
  same answer as query 1".
- **Panel fit.** The server choice and the ExternalNet select sit side by side; short preset labels ("Dva odgovora",
  "Bez VPN-a", "Redoslijed", "Drugi DNS", "IGNORE/DENY") so each fits one line; tighter control gaps. With the swap
  toggle visible the panel still fits 1920×1080 in hr. Every preset × step (110 renders, hr and en) was checked at
  1920×1080: no box overflows, no page scroll, no console errors, no "undefined"/"null".
- **Model extras** reachable only from tests: criteria other than ClientSubnet (ServerInterfaceIP, QType, FQDN with a
  `*.` wildcard, TimeOfDay with ranges past midnight), AND/OR, NE, the EDNS client-subnet address, zone policies of
  another zone, a server-level ALLOW, NXDOMAIN from a scope without the name, and the configuration errors (equal
  order, a subnet or scope the server lacks).

## Deviations from the task

- `then` and `blockPolicy` params added (above); `ExternalNet` added as a fourth subnet while `blockPolicy` is on.
- `vpn-missing`: the task says the VPN client is "not in any subnet", but its own scene defines `VpnNet
  172.16.0.0/16`. Kept VpnNet: the client is in VpnNet, which **no policy names** — the same answer (public address,
  hairpin), and closer to the real mistake. The no-subnet case is shown by the internet client in `split-brain`.
- ⛔ → ✕ for DENY (above).
- **Rule 7: zone scopes replicate.** The task says policies, client subnets **and zone scopes** are per server. Microsoft's
  "Use DNS Policy for Split-Brain DNS in Active Directory" (looked up in this session) says the zone scopes of an
  AD-integrated zone replicate with the zone, and only the policies stay on each server. The model follows Microsoft:
  DNS2 holds the same scopes as DNS1 but no policies (and no client subnets, *(check)*). This makes `second-server`
  sharper: DNS2 has the *internal* scope and still answers with the public address. The task file should be corrected.
- **Server-level ALLOW is refused.** "DNS Policies Overview" says server-level query resolution policies may only DENY
  or IGNORE; the model's first version answered a server-level ALLOW from the default scope. Now a configuration error.
- The task's state shape `servers[].policies[].criteria[]` is kept; subnets and scopes are per server too (rule 7), so
  they live in each server object rather than top-level `subnets` / `scopes`. `query` and `trace` are per run.

## Reuse (COMMON.md §6)

`models/` has no DNS model. `win-dns-zone-types` models replication scopes and zone placement, not answers; nothing
of its code was needed beyond the shape of the world (DCs holding `corp.example`, servers by id). The evaluator here
is pure and promotable (`matchPolicy`, `resolve(server, query)`, `configErrors`, `subnetsOf`): a `dns-policy` model,
or a general first-match model shared with `rule-first-match`, could take it unchanged.

## Sources

- Microsoft Learn, found by web search in this session (titles confirmed; only search excerpts read):
  "DNS Policies Overview" (https://learn.microsoft.com/windows-server/networking/dns/deploy/dns-policies-overview:
  levels, ALLOW/DENY/IGNORE, server level only DENY/IGNORE, distinct processing orders, first matching policy applies),
  "Use DNS Policy for Split-Brain DNS in Active Directory"
  (https://learn.microsoft.com/windows-server/networking/dns/deploy/dns-sb-with-ad: zone scopes replicate through AD,
  policies stay on each server, client subnets or the server interface as criteria), "Use DNS Policy for Split-Brain
  DNS Deployment" (https://learn.microsoft.com/windows-server/networking/dns/deploy/split-brain-dns-deployment: by the
  server interface). Cited from memory: "Add-DnsServerQueryResolutionPolicy", "Add-DnsServerClientSubnet",
  "Add-DnsServerZoneScope" *(check)*.
- RFC 7871 (EDNS client subnet): the option carries a client address prefix.
- RFC 1035 §4.1.1 (RCODE 5 REFUSED, 3 NXDOMAIN).
- `sims/win-dns-zone-types` (the zone and its servers).

## Checked

- DENY answers REFUSED and IGNORE sends no reply: "if the action is DENY, the server returns REFUSED", "If the action is
  IGNORE, the DNS server drops the query"
  (https://learn.microsoft.com/en-us/powershell/module/dnsserver/add-dnsserverqueryresolutionpolicy). The same page's
  text on `-Action` says "Respond with SERV_FAIL", so the source disagrees with itself; the model keeps REFUSED.
- *Split-brain* is Microsoft's word for the deliberate design (the pages above) and is also used for the fault that
  `dns-secondary-expiry` shows; the explanation says so.

## Unchecked *(check)*

- Server-level policies are evaluated before zone-level ones, and a server-level match ends the evaluation (the
  overview's flowchart was not read).
- A name missing from the chosen scope gives NXDOMAIN, the name with another type NODATA (model choice).
- The client subnet is matched on the EDNS client-subnet address when the query carries one.
- Client subnets are not replicated by AD (policies are not: checked; zone scopes are: checked); Windows refuses a
  policy naming a subnet or scope the server lacks.
- Criterion details: AND is the default condition; FQDN wildcard `*.` matches names under the suffix only; TimeOfDay
  start inclusive, end exclusive, ranges may wrap midnight; criteria with no values are not possible.
- Equal processing order is refused (the model throws; Windows may renumber instead).
- Microsoft's split-brain walkthrough may match on the server interface rather than the client subnet; the AD
  variant uses client subnets. The task's presets use client subnets throughout.
- Microsoft's Croatian UI words for *zone scope*, *client subnet*, *processing order*.

## Term pairs (written out in both tables)

| en | hr | note |
|---|---|---|
| DNS policy | DNS pravilo (*policy*) | the task's pair; `kit/glossary.js` has `policy` → "politika" (uvod-u-linux), so `[[policy]]` would render the other word. Same open point as `win-dhcp-policies` |
| zone scope | opseg zone (*zone scope*) | |
| default scope | zadani opseg (*default scope*) | |
| client subnet | podmreža klijenta | |
| processing order | redoslijed obrade | |
| split-brain / split-horizon DNS | razdvojeni DNS (*split-brain*) | |
| query resolution policy | pravilo za razlučivanje upita | chosen here |
| hairpin | *hairpin* | left in English |
| timeout | istek vremena (*timeout*) | |

## Shared requests

- **kit.css:** `.sd-ctl { display: flex }` beats the `hidden` attribute a param's `visible()` sets (same request as
  `win-dhcp-scope-options` and `win-dhcp-policies`). Worked around in the page CSS.
- **K4:** `Simdeck.ruleTable.verdict(ok, text)` takes a string only; an outcome that is data (a scope name) needs
  `translate="no"`, so the page builds the same `span.sd-rt-verdict` itself. Smallest change: accept a node as `text`.

## Tags

Topic `windows-admin`, tag `dns`, level `advanced` (all in `tags.json`). Suggested `learn.json` leaf: the one that holds
`win-dns-zone-types` (DNS on Windows Server), after it.

## Time

Start to done in one session on 2026-12-21, 04:17–05:05 (about 48 min: reading 6, spec, model and tests 8, page and
layout fits 15, fresh review 6, its fixes, the vendor look-up and final checks 13).

## Review

A fresh reviewer read the diff against SPEC.md, rendered all presets × steps in hr and en, and ran 82 mutants of
sim.js (58 killed). Fixed from it: the SPEC §1 numbers (server and client addresses, CIDRs) now have a test; NODATA
instead of NXDOMAIN for a name with another type; per-zone order numbering stated and tested; the skipped zone level
counts only its zone; tests for a lowercase-insensitive name, the apex in its zone, `by` on IGNORE, an empty TimeOfDay
range. It also flagged that AD replicates zone scopes, which led to the look-up and the rule-7 change above. Page:
"odgovara" ambiguity, the rule-7 caption shown only when it is true, the no-match decision in the trace ("no policy →
default"), the term rule (English first) in titles and the explanation, `capInNone` names the address, the
`thenPolicyOnDns2` quote matches its label, dead strings removed. The other survivors are equivalent (fields the page
does not read, guards `stateAt` never reaches).
