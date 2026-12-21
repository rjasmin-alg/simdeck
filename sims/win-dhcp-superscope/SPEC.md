<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dhcp-superscope — specification

One concept: **several logical subnets on one segment** (a multinet). A relay hands the DHCP server one address in
`giaddr`; a superscope lets every member scope serve the segment behind that address. Class: stepper. Task:
`docs/tasks/w3/win-dhcp-superscope.md`; catalogue `docs/catalogue.md` §4.5.4.

Every number and rule below is checked by `sim.test.js`. *(check)* marks a vendor rule or number that could not be
confirmed against the vendor's documentation in this session (no network access to it); `NOTES.md` lists them.

Sources, short names: **RFC** = RFC 2131; **URM14** = Uvod u računalne mreže `book/chapters/14-aplikacijski-sloj.md`,
"DHCP preko granica podmreža: opcije i posrednik" and "Primjer 2" (giaddr `192.168.1.113`); **URM09** = the same
book, `09-podmrezavanje.md`; **MS** = Microsoft, "Superscopes" / "Using superscopes" (Windows Server DHCP), cited from
memory *(check)*; **scope-options** = `sims/win-dhcp-scope-options/sim.js` (address helpers, lowest free address).

## 1. The world

| Thing | Value | Source |
|---|---|---|
| Segment | one switch; clients `PC1`…`PC10` (param `clients`, 1–10, default 6) | task |
| Client MACs | `02-5A-30-00-00-01` … `02-5A-30-00-00-0A` (`PCn` ends in n, hex) | chosen here |
| R1, segment interface | primary `10.0.30.1/24`; secondary `10.0.31.1/24` once added (param `secondary`) | task |
| R1, server side | `10.0.0.1/24`; R1 relays to DHCP1 | chosen here |
| DHCP1 | `10.0.0.10` in `10.0.0.0/24` (the server network) | chosen here |
| Scope A | `10.0.30.0/24`, range `10.0.30.10`–`10.0.30.14` (5, toy), option 003 `10.0.30.1` | task |
| Scope B (param `scopeB`) | `10.0.31.0/24`, range `10.0.31.10`–`10.0.31.14` (5, toy), option 003 `10.0.31.1` | task |
| Superscope (param `superscope`, needs `scopeB`) | members A, B in that order | task |
| Wider subnet (param `wide`, the `better-fix` preset) | R1 primary `10.0.30.1/23`; one scope `10.0.30.0/23`, range `10.0.30.10`–`10.0.31.14` with the exclusion `10.0.30.15`–`10.0.31.9` (so the same 10 toy addresses as A + B), option 003 `10.0.30.1`; `scopeB`, `superscope`, `secondary` are ignored | task ("`10.0.30.0/23`-style"); range and exclusion chosen here |

The ranges are toy-sized (5 addresses) so a scope fills in a few steps; the page says so.

## 2. One step and the order of steps

A step is either **one client's exchange** or **one administrator action**. The plan of a run (`plan(p)`) is:

1. clients `PC1` … `PCk` with k = min(`clients`, 5), the size of scope A;
2. then the administrator's actions, each one step, in this order and only when its param is on: **add scope B**
   (`scopeB`), **create the superscope** (`superscope` and `scopeB`), **add the secondary address** (`secondary`);
3. then the remaining clients `PCk+1` … `PCn`.

So the administrator reacts when A is full, and the sixth client comes after. With `wide` there are no actions.
Steps = `clients` + the number of actions. Expected: `scope-full` 6, `second-scope-alone` 7, `superscope` 9,
`no-secondary` 8, `better-fix` 6 (the task's 7 and 2 are a deviation, `NOTES.md`). The most is 10 + 3 = 13.

A client's exchange (state `msgs`, the K1 chart): DHCPDISCOVER (broadcast on the segment) → R1 relays it to DHCP1
with `giaddr` → DHCPOFFER to R1 → R1 to the client; DHCPREQUEST and DHCPACK the same way (8 messages, RFC §4.1,
URM14). Then the client asks by ARP for its gateway: answered (R1 has that address) or not (rule 4). Without an offer
the exchange stops after the relayed DISCOVER with a note on DHCP1 (no offer) and the client has no address. The page
draws each message as one K1 arrow through R1 (the model keeps one record per hop; `NOTES.md`).

## 3. Rules

1. **giaddr is the relay's primary address.** R1 writes the primary address of the interface the broadcast came in
   on, `10.0.30.1`, into `giaddr`, also once it has the secondary `10.0.31.1`. The server picks the scope whose subnet
   contains `giaddr` (RFC §4.3.1; URM14 "Primjer 2"). The client's MAC plays no part in that choice (misconception
   "the server picks the scope by MAC").
   - Tie-break: two scopes whose subnets contain the same `giaddr` cannot exist: scopes on one server must not
     overlap (MS *(check)*); the model rejects such a configuration (`validate` throws).
   - No scope contains `giaddr`: no offer.
2. **Without a superscope only that one scope serves the segment.** Scope B (`10.0.31.0/24`) on the same server is
   never used for a client behind `giaddr 10.0.30.1`, even with free addresses and even when R1 has `10.0.31.1`
   (MS *(check)*).
   - Expected (`second-scope-alone`): PC1–PC5 get `10.0.30.10`–`.14`; PC6 gets no offer; B has 0 leases, 5 free.
3. **With a superscope all its member scopes serve the segment.** The candidate scopes are the members of the
   superscope that contains the scope picked by `giaddr`, in member order; the server offers from the first one that
   has a free address (MS *(check)*: Windows' order among members is not documented here; the model takes member
   order; "the scope of `giaddr` first" is as plausible, and gives the same in every preset, where A is first).
   - Within a scope: the lowest free address of the range, outside the exclusions (scope-options rule 1, *(check)*).
   - Tie-break: member order, not address order: with members [B, A] and both free, B is used first.
   - Expected (`superscope`): PC6 gets `10.0.31.10` with gateway `10.0.31.1` (option 003 of scope B).
   - All members full: no offer.
4. **The gateway must be an address the router has.** A client reaches the server network (and any host outside its
   own subnet) only when its gateway (option 003 of the scope it leased from) is an address of R1's segment
   interface (primary or secondary) in the client's subnet; a host ARPs directly only for addresses in its own subnet, for any other it ARPs for its gateway (the ARP broadcast itself reaches the whole segment). Two hosts on the same switch in different subnets (`10.0.30.10` and `10.0.31.10`) talk only through R1:
   directly only if they share a subnet (URM09; ARP within a subnet *(check)*). Reachability is recomputed every step
   (adding the secondary fixes clients already served).
   - Expected (`no-secondary`): PC6 has `10.0.31.10`, gateway `10.0.31.1`, nobody answers its ARP → ✕; PC1 ✓.
     PC6 and PC1 cannot talk either. With the secondary (`superscope`): PC6 ✓, and PC6 ↔ PC1 through R1.
5. **A request for an address on the wrong network gets DHCPNAK.** A DHCPREQUEST for an address (INIT-REBOOT or
   REBINDING, relayed with `giaddr`; a RENEWING client unicasts to the server: no relay, no `giaddr`) that is in no candidate scope's subnet (rules 1–3) is answered with DHCPNAK.
   An address on the right network that the server has a lease for, for this client, is ACKed; one leased to another
   client is NAKed (the client's notion of its address is wrong); one it has no record of: the server stays silent (RFC §4.3.2; Windows *(check)*). Model function `answerRequest`; the page shows it only
   in the explanation (no preset, `NOTES.md`).
   - Expected: giaddr `10.0.30.1`, request for `10.0.31.12`: B alone → NAK; A and B in a superscope → not NAK
     (silent without a record, ACK with one).
6. **A full scope and no superscope: no offer**, the client stays without an address (as `dhcp-dora` rule 10).
   - Expected (`scope-full`): PC6 no offer, A has 0 free.
7. **The better fix is one bigger subnet** (`wide`): one scope `10.0.30.0/23`, router `10.0.30.1/23`. Same rules 1–6;
   one subnet, so no superscope and no secondary are needed.
   - Expected (`better-fix`): PC1–PC5 `10.0.30.10`–`.14`; PC6 `10.0.31.10/23`, gateway `10.0.30.1`, reachable; PC6 ↔
     PC1 directly (same subnet).

## 4. State (JSON-safe)

```
{ wide, router: { primary, secondaries: [], uplink }, server,
  scopes: [{ id, subnet, range: [from, to], exclusions, gateway, leases: [{ name, mac, ip }] }],
  superscope: [scopeId] | null,
  clients: [{ name, mac, ip, prefix, gw, scope, reachable }],
  msgs: [{ type, from, to, giaddr, yiaddr, ask, answered, cast }]   // the current step's exchange or admin note
  phase: 'start' | 'served' | 'noOffer' | 'admin',
  cur: index of the current client or null, action: the current admin action or null, took: { scope, ip } | null }
```

## 5. Params and presets

Params: `scopeB` (off), `superscope` (off; shown only with `scopeB`), `secondary` (off), `clients` 1–10 (6), `wide`
(off; hides the other three).

| # | Preset | Params | Steps | Expected |
|---|---|---|---|---|
| 1 | `scope-full` | defaults | 6 | PC6 no offer (giaddr `10.0.30.1` → A, full) |
| 2 | `second-scope-alone` | `scopeB` | 7 | PC6 no offer; B unused |
| 3 | `superscope` | `scopeB`, `superscope`, `secondary` | 9 | PC6 `10.0.31.10`, gw `10.0.31.1`, ✓ |
| 4 | `no-secondary` | `scopeB`, `superscope` | 8 | PC6 `10.0.31.10`, gw `10.0.31.1`, ✕ |
| 5 | `better-fix` | `wide` | 6 | PC6 `10.0.31.10/23`, gw `10.0.30.1`, ✓ |

All presets are derived from the task, not from a vendor screenshot.

## 6. Out of scope

Multicast scopes, failover of superscopes, IPv6, re-addressing a subnet in practice, relays that try secondary
addresses in `giaddr`, lease timers (`dhcp-dora`), options other than 003 (`win-dhcp-scope-options`).
