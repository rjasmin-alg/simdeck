# win-dhcp-authorization: Authorizing a DHCP server

<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

Task: `docs/tasks/w3/win-dhcp-authorization.md` (catalogue `win-dhcp-authorization`, §4.5.4). Class: stepper. Kit view
**K1: message sequence chart** (`kit/sequence.js`).

**One concept:** an unauthorized Windows server stays silent; rogue servers that aren't Windows don't.

Sources, short names used below: **MS-AUTH** = Microsoft, "Authorize a DHCP server in Active Directory" / "DHCP Server
Authorization" (titles cited from memory, *check*); **MS-EV** = Microsoft, DHCP Server events 1045 and 1046 (https://learn.microsoft.com/en-us/windows-server/networking/technologies/dhcp/dhcp-server-events);
**RFC** = RFC 2131; **DORA** = `sims/dhcp-dora/SPEC.md` (the model this one builds on). "Derived" means the task chose
the value for the story, not a source.

## Scene

| Lane | Kind | Address | Scope it hands out | Source |
|---|---|---|---|---|
| C, the client | a domain computer switched on at 0:30 | none until it is bound | – | task |
| ROGUE (param `rogue`) | a DHCP server that isn't Windows (other DHCP software or a small router) on the client's own segment | 192.168.88.1 | 192.168.88.0/24: offers .23, gateway .1 | task |
| DHCP1 | Windows, domain member | 10.0.10.2 | 10.0.10.100–.199, gateway 10.0.10.1 | derived |
| DHCP2 | Windows, domain member | 10.0.10.3 | the same scope (an overlapping copy) | derived |
| WG1 (param `wg1`) | Windows, workgroup (not in the domain) | 10.0.10.4 | the same scope | derived |
| AD | the domain `corp.example`: the list of authorized DHCP servers in the Configuration partition, `CN=NetServices,CN=Services` | – | – | task, MS-AUTH *(check)* |

The subnet 10.0.10.0/24 and `corp.example` are the ones `win-dhcp-scope-options` uses. Lanes left to right: C, ROGUE,
DHCP1, DHCP2, WG1, AD (ROGUE next to the client because it sits on the client's segment; the task listed it after WG1).
ROGUE and WG1 are drawn only when their param is on.

Time `t` is in minutes from DHCP1's and DHCP2's service start (0:00). Messages take no time.

## State

```
{ t, ad: { authorized: [ip…] },
  servers: [{ id, kind: windowsDomain|windowsWorkgroup|other, ip, started, serving, auth: yes|no|found|none|null,
              lastCheck, event: 1045|1046|null, scope, offer }],
  client: { state: OFF|SELECTING|REQUESTING|BOUND|INIT, lease: { addr, gw, server } | null, offers: [id…], chosen },
  msgs: [rows], pending, done: { start: {id: bool}, client, auth, unauth }, lastAction, last }
```

`auth` is what the server itself last found: `yes` / `no` from AD (a domain member), `found` / `none` from its DHCPINFORM
(a workgroup server: a domain server answered, or nobody did), `null` before its first check. ROGUE has no `auth`.
`rows` of `msgs` are the chart: `{ kind: 'msg', n, t, type, from, to: [ids], cast: b|u|ad, f, re: { id: code } }` or
`{ kind: 'note', n, t, lane, what, who }`.

## One step

Exactly one event, in this order of checks:

1. **The rest of a conversation under way** (`pending`): AD's answer to a check, the replies to a DHCPINFORM, the
   offers to a DISCOVER, the REQUEST after the offers, the ACK after the REQUEST.
2. **An admin action** pressed at step k lands in a step after k (authorize DHCP2 first, unauthorize DHCP1 next) at
   `min(t + 10 min, max(t, next timed event))`: 10 minutes after the moment shown, or earlier if a timed event comes
   sooner. *Tie-break:* a conversation under way finishes first (check 1).
3. **The next timed event:** a Windows server's start-up check (0:00), the client switching on (0:30), a periodic
   check (every 60 min after a server's last one). *Tie-break:* at the same time, servers in the order DHCP1, DHCP2,
   WG1, then the client.

**Folding.** A periodic check whose answer leaves the server as it is (still listed and serving, still not listed and
silent, a workgroup server that finds the same as before) is routine: it updates `lastCheck` and is not a step. The
run follows periodic checks up to one interval (60 min) after the last admin action, or up to 1:00 without one; the
run ends when only routine checks are left there. At most 20 steps (the longest combination ends by itself at 20; the presets
run 8–11).

## Rules

1. **A domain-member Windows DHCP server asks AD before it serves**, at service start and then every 60 min (MS-DHCPE Appendix A, notes 51 and 52).
   It looks for its own address in the authorized list. Listed: it serves (answers DISCOVER, REQUEST and DHCPINFORM).
   Not listed: it does not answer clients and logs event **1046** (MS-AUTH, MS-EV). The question and the
   answer are a step each (dotted arrows, "AD lookup").
2. **Authorizing needs Enterprise Admins rights** (or rights delegated on `NetServices`) (MS-AUTH). Not
   modelled: the admin buttons always succeed; the caption of the action says who may do it.
3. **A workgroup Windows DHCP server** cannot ask AD. At start and every 60 min it broadcasts DHCPINFORM
   on its segment (RFC §3.4). Servers that serve answer with DHCPACK; a domain server's answer names its domain. If any
   answer names a domain, it stops serving and logs event **1045** (MS-EV); if none does, it serves (MS-AUTH, "rogue
   detection" *(check)*). A server that doesn't serve answers nothing, so a silent DHCP2 does not count.
4. **Authorizing and unauthorizing take effect at the server's next check, not at once** *(check)* (MS-AUTH). The AD
   list changes at the action; the server keeps its state until its next periodic check.
5. **A server that isn't Windows doesn't know about AD**: it serves from the start and answers every DISCOVER and
   DHCPINFORM (RFC 2131 has no authorization). Its answer to DHCPINFORM names no domain, so it doesn't stop WG1
   *(check: that a small router answers DHCPINFORM at all)*.
6. **The client takes the first offer it receives** (DORA rule 3). *Tie-break:* ROGUE answers first (it is on the
   client's segment); the Windows servers then in the order DHCP1, DHCP2, WG1. Offers to one DISCOVER arrive together
   in one step; every later one is "late, ignored". REQUEST is broadcast with the chosen server's identifier; a server
   that offered and was not chosen frees its offer (DORA rule 4). The chosen server's ACK binds the client. No offer:
   the client stays without an address (a real client keeps retrying; not modelled).
7. **Authorization is not a security control against rogues**: it only keeps Windows servers polite. A rogue answers
   whatever the AD list says, and AD lists nothing about it. The defence against rogues is DHCP snooping
   (`net-dhcp-rogue`, out of scope).

Every Windows scope offers its first address, 10.0.10.100, so two serving Windows servers offer the same address
(overlapping scopes: the caption warns that they need failover or split ranges).

## Params

| Param | Values | Default |
|---|---|---|
| `dhcp2Authorized` | toggle: DHCP2 is in the AD list from the start | off |
| `wg1` | toggle: WG1 present | off |
| `rogue` | toggle: ROGUE present | off |
| `authAt` | button "authorize DHCP2": the step it was pressed at; −1 not pressed | −1 |
| `unauthAt` | button "unauthorize DHCP1": the step it was pressed at; −1 not pressed | −1 |

DHCP1 is always in the AD list at the start. "Authorize DHCP2" does nothing when DHCP2 is already listed.

## Presets and expected runs

| # | id | Params | Steps | Expected |
|---|---|---|---|---|
| 1 | `unauthorized-silent` | defaults | 8 | 1–2 DHCP1 asks, listed, serves; 3–4 DHCP2 asks, not listed, silent, 1046; 5 DISCOVER at 0:30 (DHCP2 "silent"); 6 only DHCP1 offers 10.0.10.100; 7 REQUEST; 8 ACK: client 10.0.10.100 from DHCP1 |
| 2 | `authorize` | `authAt: 4` | 11 | 5 admin adds DHCP2 at 0:10 (DHCP2 still ✕, silent); 6–9 DORA at 0:30, DHCP1 only; 10–11 DHCP2's check at 1:00: listed, serves; caption: overlapping scopes |
| 3 | `workgroup-detects` | `wg1: true` | 10 | 5 WG1 broadcasts DHCPINFORM at 0:00; 6 DHCP1 answers (`corp.example`), DHCP2 silent: WG1 stops, 1045; 7–10 DORA, DHCP1 only, WG1 "silent" |
| 4 | `rogue-non-windows` | `rogue: true` | 8 | 6 ROGUE offers 192.168.88.23 first, DHCP1's 10.0.10.100 late, ignored; 7 REQUEST names ROGUE, DHCP1 frees its offer; 8 ACK: client 192.168.88.23, gateway 192.168.88.1, not the company network; DHCP1 authorized and serving all along |
| 5 | `unauthorize` | `unauthAt: 4` | 11 | 5 admin removes DHCP1 at 0:10; 6–9 DORA at 0:30: DHCP1 still offers and binds the client; 10–11 DHCP1's check at 1:00: not listed, silent, 1046 |

The task's counts (7, 6, 5, 6, 6) were derived and unchecked; the counts above include DHCP1's own start-up check in
every run and the whole DORA (four steps), as in `dhcp-dora`.

Other numbers: the admin action at 0:10 is `min(0:00 + 10, 0:30)`; the next check after 0:00 is 1:00; with an action at
0:10 the run follows checks up to 1:10, so 1:00 is the last.

## Out of scope

DHCP snooping and trusted ports (`net-dhcp-rogue`), failover, IPv6, delegation of rights in AD, client retries and
link-local addresses, lease renewal.
