<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# peering-transit: specification

One concept: **who pays whom, tier-1 networks, IXPs**. The student connects networks and follows the money and the
traffic. Class: explorer (the params give the converged result at once; no steps). Task:
`docs/tasks/w3/peering-transit.md`; catalogue `inet-peering-transit` (§4.2).

## Scene

Six autonomous systems, ASNs from RFC 5398 (documentation range 64496–64511):

| AS | ASN | router ID | tier | role |
|---|---|---|---|---|
| T1 | 64496 | 192.0.2.1 | 1 | tier-1 network |
| T2 | 64497 | 192.0.2.2 | 1 | tier-1 network |
| R1 | 64498 | 192.0.2.3 | 2 | regional ISP, customer of T1 |
| R2 | 64499 | 192.0.2.4 | 2 | regional ISP, customer of T2 |
| L1 | 64500 | 192.0.2.5 | 3 | access ISP, customer of R1 |
| L2 | 64501 | 192.0.2.6 | 3 | access ISP, customer of R2 |

Links (in this order, which is also the order of the payments and of the money table):

| id | kind | meaning |
|---|---|---|
| L1-R1 | c2p | L1 customer, R1 provider |
| R1-T1 | c2p | R1 customer, T1 provider |
| L2-R2 | c2p | L2 customer, R2 provider |
| R2-T2 | c2p | R2 customer, T2 provider |
| T1-T2 | p2p | the tier-1 peering |
| R1-R2 | p2p | peering at the IXP; exists only while `ixpPeering` is on |

Every AS originates one prefix of its own (named by the AS; no addresses are needed). The IXP is drawn as a shared hub
between R1 and R2; in the model it is the one p2p link R1-R2.

## Params

| key | values | default | effect |
|---|---|---|---|
| `ixpPeering` | bool | false | R1 and R2 peer at the IXP (the R1-R2 link exists) |
| `dest` | `L2`, `R2`, `T2`, `T1` | `L2` | the traffic runs between L1 and this AS |
| `mbps` | 100–10000, step 100 | 1000 | traffic in each direction, Mbit/s |
| `price` | 0.1–2, step 0.1 | 0.5 | transit price, € per Mbit/s per month |
| `failLink` | `none` or a link id | `none` | that link is down (`R1-R2`: the IXP port) |
| `r2Leaks` | bool | false | R2 breaks rule 3 towards R1 (a route leak) |

Out-of-range numbers are clamped, an unknown `dest` is `L2`, an unknown `failLink` fails nothing (tested).

## Rules

1. **Transit (customer → provider).** On a c2p link the customer pays the provider and in return reaches the whole
   Internet; the provider announces the customer's routes to everyone. *Source:* Gao 2001 §2 (customer-provider);
   RFC 9234 §3.1 and §4 (roles Provider, Customer: "is a transit provider/customer of the remote AS"; a provider "MAY
   propagate any available route to a Customer"). Checked against RFC 9234 text.
2. **Peering.** Two peers exchange traffic between their own customers (and their own prefixes) only, usually without
   payment (settlement-free). *Source:* RFC 9234 §3.1: a Peer may be sent only routes learned from a customer or
   locally originated (checked). "Settlement-free" is not defined in RFC 9234 or RFC 7908 (checked: absent; RFC 9234
   §3.1 says the roles "do not necessarily represent business relationships based on payment agreements"); it is from
   Gao 2001's description of peering *(check)*.
3. **Export rule (valley-free).** A route learned from a customer, or the AS's own prefix, is announced to every
   neighbour; a route learned from a peer or a provider is announced only to customers. When an AS's best route may
   not go to a neighbour, it sends that neighbour a withdrawal (BGP announces only its best route). *Source:* RFC 9234
   §3.1 (checked: Customer and Peer "MAY propagate any route learned from a Customer, or that is locally originated
   … All other routes MUST NOT be propagated"); Gao 2001 (valley-free paths). **Breaking it**: with `r2Leaks`, R2
   announces every best route to its peer R1, including those learned from its provider T2. That is RFC 7908 §3.3,
   Type 3, "Leak of Transit-Provider Prefixes to Peer" (checked). R2 still follows the rule towards T2 and L2; R1
   always follows it.
4. **Route preference.** The receiving AS sets local preference by who sent the route: customer 200, peer 150,
   provider 100; then the shortest AS path; then the lowest router ID of the advertising neighbour (bgp-path-selection
   rules 3, 4, 6; RFC 4271 §9.1.2.2). The values are a convention *(check)*; only their order matters (Gao 2001 §5,
   "typical local preference" customer > peer > provider *(check)*). The scene's order is a last guard, never reached.
   *Tie-breaks:* equal LP → shorter path; equal LP and length → lower router ID (192.0.2.1 < 192.0.2.2, compared as
   numbers). LP decides before length: a longer peer route beats a shorter provider route.
5. **Tier-1.** A tier-1 network reaches every destination without buying transit: all its best routes come from
   customers and peers. *Source:* common definition *(check: no RFC defines "tier-1"; the task names none)*. Here T1
   and T2 have no provider by construction; the test checks that with every link up both reach all five other ASes
   and none of their best routes comes from a provider. Consequence: with T1-T2 down, L1 and L2 have no route to each
   other (unless R1 and R2 peer), and L1 never reaches T2's side through the R1-R2 peering.
6. **Cost (teaching simplification).** Traffic runs both ways, `mbps` each way: out along L1's best route to the
   destination's prefix, back along the destination's best route to L1's prefix (the two may differ). When only one
   direction has a route (possible with the leak and a failed link: out L1 R1 R2 T2, while T2 has no route to L1), that
   direction still flows and is billed and the other carries nothing (tested); the caption says nothing comes back. A link is billed
   on the larger direction, so a link that carries either direction carries `mbps`. On a c2p link the customer pays
   the provider `price × mbps` € a month; a p2p link costs nothing per Mbit/s. IXP port and membership fees are left
   out (stated on the page). Prices are held in cents (`round(price × 100)`) so every cost is a whole number of euros
   (tested for every slider step and several volumes). Real transit is often billed at the 95th percentile *(check)*:
   mentioned on the page, not modelled.

## One computation

For every AS as origin: the origin holds a local route (empty AS path); in synchronous rounds every AS whose best
changed tells each neighbour over an up link its best path with its own ASN prepended, or a withdrawal when rule 3
forbids it or it has none; a receiver drops a path holding its own ASN (loop prevention), replaces what that neighbour
sent before, stores the path with the LP of rule 4, and reruns the decision; until no best changes. Every combination
of the params converges within 6 rounds (tested over all 112 combinations of `ixpPeering`, `r2Leaks`, `failLink`,
`dest`). Traffic follows each AS's best `from` hop by hop; a converged table has no forwarding loop (tested).

## State

```
{ dest, mbps, price, leak,
  rel:      [{ id, a, b, kind: 'c2p'|'p2p', ixp, up }],
  paths:    { 'L1>dest': [ids] | null, 'dest>L1': [ids] | null },  out, back (the same two)
  links:    [{ id, a, b, kind, ixp, up, out: sender | null, back: sender | null, mbps, cost }],
  payments: [{ link, payer, payee, mbps, cost }], total,
  rib:      R1's stored routes for dest's prefix { rib: [{ from, rel, lp, path }], best, by },
  ixp:      null | { R2toR1: [{ origin, sends, why }], R1toR2: [...] },   // while the R1-R2 link is up
  reach:    { as: { to: [ids], viaProvider } },
  rounds, converged }
```

`why` is `own`, `customer` (learned from a customer), `toCustomer`, `blocked` (learned from a provider or peer, the
neighbour is not a customer), `leak`, or `none`. The IXP lists show, per side, its own prefix, its customer's, then the
two tier-1s'.

**Changed** (legend "traffic or payment changed"): a link whose traffic (`mbps`, `out`, `back`) or `cost` differs from
the state before the last param change; an AS card whose bill changed. After a preset, the comparison is with its
**base** preset (below), so the marks tell the preset's story; preset 1 has no base and marks nothing.

## Presets

All from rules 1–6, at 1000 Mbit/s and 0.5 €/Mbit/s (computed by `sim.js`, checked by a script before coding and by
the tests):

| # | id | params | base | result |
|---|---|---|---|---|
| 1 | `transit-only` | defaults | — | out L1 R1 T1 T2 R2 L2, back the reverse; L1→R1 500, R1→T1 500, L2→R2 500, R2→T2 500; total 2000 €; T1-T2 carries 1000 Mbit/s for 0 € |
| 2 | `ixp-peering` | `ixpPeering` | 1 | out L1 R1 R2 L2; R1 has [64496 64497 64499 64501] from T1 (LP 100) and [64499 64501] from R2 (LP 150), LP decides; payments L1→R1 500, L2→R2 500 (R1 and R2 −500 € each); changed links R1-T1, R2-T2, T1-T2, R1-R2 |
| 3 | `no-free-transit` | `ixpPeering`, `dest` T2 | 2 | out L1 R1 T1 T2, back T2 T1 R1 L1; R2's routes to T2 and T1 are `blocked` towards R1; L1→R1 500, R1→T1 500 |
| 4 | `peering-down` | `ixpPeering`, `failLink` R1-R2 | 2 | back to preset 1's path and its four payments; R1 and R2 0 € → 500 € |

Preset 3 shows "R1 → T2's other customers still goes via T1" with T2 itself as the destination: the scene gives T2
no customer but R2 (deviation, NOTES.md). Turning on `r2Leaks` from preset 3 gives the route leak: out L1 R1 R2 T2
(R1 picks the peer route [64499 64497], LP 150 over 100), back T2 T1 R1 L1 (R2 does not leak to T2, so T2 still
reaches L1 only via T1); payments L1→R1 500, R1→T1 500 (the return traffic), R2→T2 500: R2 pays for R1's traffic.
With the leak and `dest` T1, R1 takes [64499 64497 64496] over T1 directly: a longer route, preferred by LP.

## Caption

The cause of the last change (one sentence, or "several settings changed"), the traffic's path (one way, or out and
back when they differ, or no route), then the rule in play: the split without T1-T2; the leak; the export rule (peering
on, destination a tier-1, and R2 does hold a route there that rule 3 blocks); the LP choice at R1. Cause sentences
check that a session exists: failing the IXP port with no peering, agreeing to peer while the port is down, and a leak
with no session each have their own sentence. Then, while the caption stays within about 320 characters: how the
bills moved (same destination) or who pays for the traffic now. Preset 2's change uses the task's caption sentence,
but only when the traffic went through T1 before (after T1-T2 failed nobody was paying, so the sentence would be
false).
