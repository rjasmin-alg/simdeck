<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-wsus-delivery: spec

One concept: **how many bytes an update puts on a branch's slow WAN link, and how long that takes: full files
against express files, a background transfer (BITS) with or without a bandwidth cap, a peer cache among the branch's
clients, and a downstream WSUS server at the branch.**

Task: `docs/tasks/w3/win-wsus-delivery.md` (catalogue §4.5.6). Explorer (no steps): every param change recomputes
the totals. Drawn by the page (no kit view fits byte bars): WSUS-HQ, the WAN link with its speed (and the BITS cap),
the branch with WSUS-BR (when on) and one bar per client.

## Scene

| Thing | Data |
|---|---|
| HQ | `WSUS-HQ`, the upstream server; it stores the update (full files, or the express set) |
| WAN link | `wanMbps`, HQ ↔ branch; background transfers may be capped at `throttleMbps` |
| Branch | `clients` client computers on a LAN (`PC-001` …), optionally `WSUS-BR`, a downstream server |

## Params

| Param | Values | Default | Note |
|---|---|---|---|
| `clients` | 5–200, step 1 | 50 | |
| `wanMbps` | 2 / 10 / 100 | 10 | Mbit/s |
| `throttle` | off / on | off | the task's `throttleMbps` none / 2: on = a BITS cap of 2 Mbit/s (`THROTTLE_MBPS`) |
| `express` | off / on | off | the task's `files` full / express |
| `peerCache` | off / on | off | the task's `peering` none / peer cache |
| `branchServer` | off / on | off | |
| `updateFullMB` | 100–1 500, step 100 | 600 | |

The three two-way choices are switches on the page, so the panel fits one screen (NOTES.md, "Decisions"). The model
turns them back into the task's names (`expand()`): `files`, `peering`, `throttleMbps` (0 = no cap, the task's `null`),
and the rules below use those.

Constants: `expressDeltaMB = updateFullMB / 6` (the toy's 100 MB of 600 MB, kept in proportion when the size
changes; the task gives only the 100 vs 600 pair), `expressStoreFactor = 4`. Units are decimal: 1 GB = 1 000 MB,
1 MB = 8 Mbit.

## Rules

1. **Full or express.** Per-client size `perClientMB` is `updateFullMB` for full files, `expressDeltaMB` for express
   files (the client downloads only the delta it needs). The server that holds the update stores `updateFullMB` for
   full files, `expressStoreFactor × updateFullMB` for express files (WSUS-HQ always; WSUS-BR too when it is on).
   *Source: Microsoft, "Plan your WSUS deployment", express installation files (the factor 4 is the task's toy
   number; the document says express files are several times larger on the server and smaller to download).*
2. **No branch server, no peer cache.** Every client pulls its own copy from HQ: `wanMB = clients × perClientMB`;
   every client's bar is `fromWan = perClientMB`.
3. **Branch server.** WSUS-BR downloads what it stores once: `wanMB = storeMB` (full: `updateFullMB`; express:
   `4 × updateFullMB`). Clients then download `perClientMB` from WSUS-BR over the LAN: `fromServer = perClientMB`.
   *Source: "Plan your WSUS deployment" (downstream servers at branch offices).*
4. **Peer cache** (no branch server). The first client pulls `perClientMB` over the WAN; every other client loads the
   same content from peers on the LAN: `wanMB = perClientMB` (hash metadata ignored). Clients from Windows 10 on do
   this with Delivery Optimization by default, for WSUS content too; clients that still use BITS do it with BranchCache.
   *Source: "Delivery Optimization" and its FAQ; "Configure BranchCache for Windows client updates" (NOTES.md).*
5. **BITS and the cap.** Background transfers use the idle part of the computer's own connection and may be capped
   by policy ("Limit the maximum network bandwidth for BITS background transfers"). **The cap is per computer**: BITS
   does not coordinate across machines. `wanTransfers` = the computers pulling over the WAN at once: every client in
   rule 2, one in rules 3 and 4 (WSUS-BR, or the first peer; WSUS servers download over BITS too).
   `rateMbps = min(wanMbps, wanTransfers × throttleMbps)` when a cap is set, else `wanMbps`;
   `seconds = wanMB × 8 / rateMbps`. *Source: BITS "Group Policies"; "Plan your WSUS
   deployment" (NOTES.md).* The cap does not hold for clients that download through Delivery Optimization (said on the page).
   **Deviation from the task:** the task's rule is `min(link, throttle)` for the whole link, and its `throttled`
   preset (50 clients at 10 Mbit/s capped at 2 → 33 h 20 min) depends on it. With a per-computer cap 50 × 2 Mbit/s
   still fill the link (6 h 40 min, no change), so the preset moves to a single transfer (below; NOTES.md).
6. **Time ignores** protocol overhead and other traffic on the link (said on the page).

### Tie-breaks

- **T1: branch server and peer cache both on → the branch server wins.** The clients' update source is WSUS-BR on
  the LAN; nothing comes over the WAN for a peer to share. WAN and bars are rule 3's; the page says the peer cache
  adds nothing (`peerIdle`).
- **T2: a cap whose sum equals or exceeds the link changes nothing.** One transfer at 2 Mbit/s on a 2 Mbit/s link, or
  50 clients × 2 = 100 Mbit/s on a 100 Mbit/s link: `rateMbps` = the link, the same time as with no cap;
  `throttleActive` is false (`wanTransfers × throttleMbps` strictly below the link only). `throttleBelowLink` says
  whether one computer's cap is below the link (the page then explains that many computers still fill it).
- **T3: the first client in order is the one that pulls over the WAN** under a peer cache (`PC-001`, index 0). All
  clients are at the same baseline (toy), so one copy (one delta) serves all.
- **T4: express with a branch server fetches the whole express set**, four times the full file, although each client
  then needs only one sixth of it: here express files make the WAN carry more, not less.

## Derived values

`wanMB`, `wanTransfers`, `rateMbps`, `seconds`, `secondsUncapped`, `throttleActive`, `throttleBelowLink`, `perClient[i] = { fromWan, fromServer, fromPeer }` (exactly one non-zero, equal to
`perClientMB`), `baselineMB = clients × updateFullMB` (everyone pulls the full file from HQ; the meter's 100 %),
`wanSharePerClientMB = wanMB / clients` (the WAN total shared out, not what came to a client over the WAN), `storeHqMB`,
`storeBrMB` (0 when off), `peerIdle`.
The task's `wanBytes` and `hours` are `wanMB` and `seconds` (the page formats them).

## Time format

Under 59.5 s: whole seconds. From 59.5 s (which would round to "60 s"): rounded to the whole minute, written `h` and `min` (`6 h 40 min`, `8 min`).

## Expected numbers (presets)

Derived from the rules, checked by `scratch` arithmetic (NOTES.md, "Checks") and pinned in `sim.test.js`.

| # | Preset | Params (on top of defaults) | WAN | Rate | Time | Bars |
|---|---|---|---|---|---|---|
| 1 | `full-from-hq` | — | 50 × 600 = 30 000 MB = 30 GB | 10 | 24 000 s = 6 h 40 min | 50 × WAN 600 |
| 2 | `express-from-hq` | `files: express` | 50 × 100 = 5 000 MB = 5 GB | 10 | 4 000 s = 1 h 7 min | 50 × WAN 100; HQ stores 2 400 MB |
| 3 | `peer-cache` | `peering: peerCache` | 600 MB | 10 | 480 s = 8 min | 1 × WAN 600, 49 × peer 600 |
| 4 | `branch-server-express` | `branchServer: on, files: express` | 4 × 600 = 2 400 MB = 2.4 GB | 10 | 1 920 s = 32 min | 50 × server 100 |
| 5 | `throttled` | `branchServer: on, throttle: on` | 600 MB | 2 | 2 400 s = 40 min (8 min uncapped) | 50 × server 600 |

More numbers the tests pin: branch server with full files, 600 MB, 480 s; express + peer cache, 100 MB, 80 s; 200
clients × 1 500 MB full at 2 Mbit/s, 300 000 MB, 1 200 000 s = 333 h 20 min; the cap at 2 Mbit/s on a 2 Mbit/s link,
24 000 MB × 8 / 2 for 40 clients: 96 000 s either way; the task's preset 5 (50 clients, 10 Mbit/s, cap on): 24 000 s,
the cap changes nothing; 5 clients at 100 Mbit/s capped: 10 Mbit/s together; peer cache capped: 2 400 s.

## Captions

The two captions of the task, as templates with the current numbers (`{n}` clients, `{size}`, `{link}`, `{wan}`,
`{time}`): one per case (full from HQ, express from HQ, peer cache, branch server full, branch server express), plus a
sentence for the cap (active on one transfer, active on many, not below the link, many computers still fill the link)
and for T1. Words in `strings.js`.

## Out of scope

The delta algorithm, QoS on the WAN, cloud update services in depth, multicast imaging, LAN time, BITS job priorities.
