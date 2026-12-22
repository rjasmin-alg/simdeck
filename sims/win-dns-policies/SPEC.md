<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dns-policies — specification

One concept: **split-horizon answers by client subnet.** A Windows DNS server holds one zone with several *zone
scopes* (the same names, different records); ordered *query resolution policies* pick the scope by the client's
subnet. The first matching policy by processing order wins; no match gives the default scope. Policies, client
subnets and zone scopes are configured on each server separately. Class: stepper, five phases per query, two queries
per preset. Task: `docs/tasks/w3/win-dns-policies.md`; catalogue `docs/catalogue.md` §4.5.3.

Every number and rule below is checked by `sim.test.js` (computed with the model before the page was written; §1 has a
test of its own).
*(check)* marks a vendor rule that could not be confirmed against the vendor's documentation in this session (no
access to it); `NOTES.md` lists them.

## 1. The world

| Thing | Value | Source |
|---|---|---|
| Zone | `corp.example`, AD-integrated, held by DNS1 and DNS2 | task; `win-dns-zone-types` |
| DNS1, DNS2 | domain controllers `10.0.0.10`, `10.0.0.11` | addresses chosen here (`10.0.0.10` is the DNS server of `win-dhcp-policies`) |
| Zone scope *default* | `www A 203.0.113.80` (the zone's own records; AD replicates them to both servers) | task |
| Zone scope *internal* | `www A 10.0.0.80` | task |
| Zone scope *branch* (with `branchPolicy`) | `www A 10.20.0.80` | task |
| Client subnets | `InternalNet 10.0.0.0/8`, `BranchNet 10.20.0.0/16`, `VpnNet 172.16.0.0/16`; `ExternalNet 198.51.100.0/24` only while `blockPolicy` is not off | task (ExternalNet named here) |
| Zone policy `SplitBrainInternal` | zone level, ClientSubnet EQ InternalNet (and VpnNet with `vpnInInternal`) → ALLOW, scope *internal*; order 1, or 2 when `branchPolicy` is on and `swapOrder` off | task |
| Zone policy `BranchOffice` (with `branchPolicy`) | zone level, ClientSubnet EQ BranchNet → ALLOW, scope *branch*; order 1, or 2 with `swapOrder` | task (name chosen here) |
| Server policy `BlockExternal` (`blockPolicy` IGNORE / DENY) | server level, order 1, ClientSubnet EQ ExternalNet → IGNORE or DENY | task preset 5 (name chosen here) |
| DNS2 | the same zone scopes as DNS1 (AD replicates the zone with its scopes); without `policyOnDns2` no client subnets and no policies, with it the same as DNS1 | Microsoft, "Use DNS Policy for Split-Brain DNS in Active Directory" (checked; the task said scopes too were per server) |
| Clients | office `10.0.5.20`, branch `10.20.3.4`, VPN `172.16.0.9`, internet `198.51.100.7` | task |
| Query | `www.corp.example`, type A, no EDNS client-subnet option | task |

## 2. Rules

1. **First match by processing order.** Query resolution policies are evaluated in processing order; the first whose
   criteria match wins and every later one is not evaluated (Microsoft, "DNS Policies Overview" *(check)*).
2. **Criteria.** A criterion `EQ` holds when the query's value is one of its values, `NE` when it is none of them.
   A policy's criteria combine with `AND` (all) or `OR` (any), as the policy says. A policy without criteria matches
   nothing (model choice). Types: ClientSubnet (subnet names), ServerInterfaceIP (the address the query arrived on),
   QType, FQDN (a leading `*.` matches any name under the suffix, not the suffix itself; case ignored), TimeOfDay
   (`HH:MM-HH:MM`, start inclusive, end exclusive, a range may wrap past midnight, start = end is empty; a query
   without a time matches no range) *(check, all but ClientSubnet)*.
3. **Levels.** Server-level policies are evaluated before zone-level ones (*(check)*). Zone-level policies apply only
   to queries for names in their zone (the zone's own name included). A matching server-level policy ends the
   evaluation: zone-level policies are not read.
4. **Actions.** ALLOW answers from the policy's zone scope; DENY answers REFUSED (checked, NOTES.md); IGNORE sends nothing, so the
   client gets no reply and times out. A server-level query resolution policy may only DENY or IGNORE (Microsoft,
   "DNS Policies Overview", checked): the model refuses a server-level ALLOW. A name missing from the chosen scope
   answers NXDOMAIN; the name with another record type answers NOERROR without records (NODATA) (unreachable from the
   params: the query is always A).
5. **Default.** No matching policy → the answer comes from the zone's default scope.
6. **Client subnet.** Matched on the query's source address, or on the EDNS client-subnet option's address when the
   query carries one *(check)* (RFC 7871). An address in no defined client subnet matches no ClientSubnet `EQ`
   criterion (and every `NE` one).
7. **Per server.** Policies and client subnets are configured on each server; AD replication copies the zone **with
   its zone scopes** to the other DNS server, not the policies (Microsoft, "Use DNS Policy for Split-Brain DNS in
   Active Directory", checked) nor the client subnets *(check)*. A policy may only name subnets and scopes defined on
   its own server: the model throws otherwise (Windows refuses to add it *(check)*).
8. **Tie-break: order, not specificity.** Two policies whose subnets overlap: the lower processing order wins,
   even when the other subnet is more specific (`BranchNet /16` inside `InternalNet /8`).
9. **Tie-break: equal processing order** within one level (for zone-level policies: within one zone) is a
   configuration error; the model throws (`swapOrder` swaps 1 and 2, so the params never produce it). Orders are
   numbered per level and per zone: server order 1 and zone order 1, or order 1 in two zones, can coexist.

## 3. Phases (one step each, five per query)

1. **send**: the client sends the query to DNS1 or DNS2; the server finds the client subnets the address is in (all
   of them, e.g. `10.20.3.4` is in BranchNet and InternalNet).
2. **server**: server-level policies by order, up to the first match (or all of them).
3. **zone**: zone-level policies by order, up to the first match; skipped when phase 2 matched.
4. **decide**: the matching policy's action and scope, or the default scope.
5. **answer**: `A 10.0.0.80` and the like (NOERROR), REFUSED, NXDOMAIN, or no reply (timeout).

## 4. State (`initial(params)`, JSON-safe)

`runs: [{ client, ip, server, change, servers: [{ id, ip, subnets: [{ name, cidr }], scopes: { name: [{ name, type,
data }] }, policies: [{ name, order, level, zone, criteria: [{ type, op, values }], condition, action, scope }] }],
query: { client, ip, server, serverIp, name, type, ecs }, trace: [phase entries], answer }]`, `cur: { q, phase }`
(−1/0 at step 0), `zone`.

`change` is what the second query changes (`null` for the first). `trace` grows one entry per step (§3); `answer` is
set in phase 5: `{ rcode: 'NOERROR' | 'REFUSED' | 'NXDOMAIN' | null, records, scope, by }` (`rcode: null` = no reply).

## 5. Params and presets

Params: `client` office / branch / vpn / internet (office); `server` DNS1 / DNS2 (DNS1); `branchPolicy` (off);
`swapOrder` (off); `policyOnDns2` (off); `vpnInInternal` (off); `blockPolicy` off / IGNORE / DENY (off); `then`, the
second query: `none`, another client (`office`, `branch`, `vpn`, `internet`), or the same client with one setting
switched (`vpnInInternal`, `swapOrder`, `policyOnDns2`, `blockAction` IGNORE ↔ DENY) (`internet`). Steps: 5 per query,
so 5 with `then: none`, else 10.

| # | Preset | Params | Steps | Expected |
|---|---|---|---|---|
| 1 | `split-brain` | defaults | 10 | office → `SplitBrainInternal` (zone order 1) → *internal* `10.0.0.80`; internet, in no subnet → no match → *default* `203.0.113.80` |
| 2 | `vpn-missing` | client vpn, then vpnInInternal | 10 | VPN `172.16.0.9` is in VpnNet, which no policy names → *default* `203.0.113.80` (traffic hairpins through the firewall); with VpnNet in the policy → `10.0.0.80` |
| 3 | `order-wins` | client branch, branchPolicy, then swapOrder | 10 | `10.20.3.4` in BranchNet and InternalNet; `BranchOffice` order 1 → *branch* `10.20.0.80`; swapped, `SplitBrainInternal` order 1 → `10.0.0.80` |
| 4 | `second-server` | server DNS2, then policyOnDns2 | 10 | DNS2 holds the *internal* scope but no subnets or policies → *default* `203.0.113.80`; with them → `10.0.0.80` |
| 5 | `ignore-vs-deny` | client internet, blockPolicy IGNORE, then blockAction | 10 | `BlockExternal` (server order 1) matches, zone policies not read: IGNORE → no reply, timeout; DENY → REFUSED |

All presets are derived from the task, not checked against the vendor's walkthroughs. Deviations (the `then` and
`blockPolicy` params, ExternalNet, "not in any subnet" for the VPN client): `NOTES.md`.

## 6. Out of scope

Recursion policies and scopes, zone transfer policies, time-of-day load balancing and weighted scopes, geo-location
by EDNS client subnet in depth, views in other DNS servers (named in the explanation as the generic counterpart).
