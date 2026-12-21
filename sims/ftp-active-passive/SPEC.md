<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# ftp-active-passive: specification

One concept: **FTP opens a second connection for data, and NAT breaks it when the server is the one opening it
(active mode).** Task `docs/tasks/w3/ftp-active-passive.md`, catalogue `inet-ftp-active-passive` (§4.2). Stepper,
5 steps in every preset, kit view K1 (message sequence chart). Model `sim.js`; tests `sim.test.js`; words
`strings.js`.

## Scene

Three lanes, left to right: **client** C `192.168.1.10` (private), **NAT router** R (inside the client's network,
outside address `203.0.113.5`), **FTP server** S `198.51.100.20` with its own firewall. Addresses from the task
(RFC 1918 for the client, RFC 5737 documentation ranges for the rest), the client and router as in `nat` (URM ch11
Primjer 4).

| what | value | why |
|---|---|---|
| client's control connection | `192.168.1.10:50001` → `198.51.100.20:21` | port 21 (RFC 959 §3.2 "L"); 50001 chosen |
| client's data listener (active) | `192.168.1.10:50000` | task preset 1 |
| client's data connection (passive) | from `192.168.1.10:50002` | chosen |
| server's data port (active) | 20 | RFC 959 §3.2 "L-1" |
| server's passive range | 30000–30099; PASV picks the first, 30000 | task preset 2 (port 30000); range width chosen |
| NAT outside ports | the lowest free from 61000 up | `nat` model (freePort) |
| login | `USER ana`, `PASS tajna` | invented; the book's Primjer 5 shows the same exchange |

## Parameters

| key | kind | values | default |
|---|---|---|---|
| `mode` | choice | `active` / `passive` | `active` |
| `natHelper` | toggle | the router reads the control connection and rewrites `PORT` | off |
| `serverPassiveRangeOpen` | toggle | the server's firewall lets connections in to 30000–30099 | on |
| `ftps` | toggle | the control connection is encrypted (TLS) | off |

## Rules

1. **Two connections.** FTP has a control connection to the server's port 21, for commands and replies, and separate
   data connections, one for each listing or transfer. *RFC 959 §2.3 (control and data connections), §3.2.*
2. **Active mode.** The client sends `PORT h1,h2,h3,h4,p1,p2`: its own address and a port = p1 × 256 + p2 on which it
   listens. On the transfer command (`LIST`) the **server opens** the data connection from its port 20 to that
   address. `PORT 192,168,1,10,195,80` = 192.168.1.10:50000 (195 × 256 + 80 = 50000). *RFC 959 §3.2, §4.1.2 (PORT),
   §5.3.2 (host-port syntax).*
3. **Passive mode.** The client sends `PASV`; the server replies `227 Entering Passive Mode (h1,h2,h3,h4,p1,p2)` with
   an address and port on which it listens, and the **client opens** the data connection.
   `227 … (198,51,100,20,117,48)` = 198.51.100.20:30000 (117 × 256 + 48 = 30000). *RFC 959 §4.1.2 (PASV), §4.2 (227);
   RFC 1579.*
4. **NAT: inbound needs an entry.** An outbound connection creates an entry (inside address:port ↔ outside
   address:port, with its remote end); an inbound connection is forwarded only to an outside address:port that has an
   entry, and dropped otherwise. *`nat` model (translateOut, translateIn, freePort copied from `sims/nat/sim.js`
   @ ccc7732); URM ch11 "NAT", Primjer 4: "odlazna sesija radi sama, a dolazna ne".*
5. **Active mode through NAT fails twice over.** Without a helper `PORT` carries the private address 192.168.1.10,
   which is not routable on the Internet (RFC 1918 §3: 10/8, 172.16/12, 192.168/16): the server's connection is lost
   on the way. Even sent to the router's outside address 203.0.113.5:50000 it finds no entry and is dropped (the model
   checks both and the page shows both). Passive works: its data connection is outbound, like the control one, and
   gets an entry (61001). *Rules 2–4.*
6. **NAT helper** (application-level gateway). With the helper on and a readable control connection, the router
   rewrites `PORT` to its outside address and a free outside port (61001, so `PORT 203,0,113,5,238,73`) and creates
   that entry in advance (inside 192.168.1.10:50000 ↔ outside 203.0.113.5:61001, remote 198.51.100.20:20). The
   server's connection to 203.0.113.5:61001 then finds the entry and reaches the client: active works. **With FTPS**
   the control connection is encrypted, the helper cannot read `PORT`, nothing is rewritten and no entry is made:
   active fails as in rule 5. Passive needs no helper and works with FTPS. *RFC 2663 §2.9 (ALG); RFC 3022 §4.2 (FTP
   support: rewriting PORT) (check); RFC 4217 (FTPS; the 220 greeting is sent before `AUTH TLS`, §4).*
7. **Passive moves the problem to the server.** The client's data connection is inbound at the server: the server's
   firewall must let connections in to its configured passive port range. Range closed: the client's SYN is dropped at
   the server, no listing. The range does not matter in active mode (the server's own connection is outbound there).
   *RFC 1579 (check: section).*
8. **Clear text.** In plain FTP `USER` and `PASS` travel readable on the control connection; with FTPS they are
   encrypted. *RFC 2577 §5–6 via URM ch14 "FTP" and Primjer 5.*

### Tie-breaks

- **Outside ports** go to the lowest free one from 61000 up in the order the entries are made: control 61000, then the
  helper's entry or the passive data connection 61001 (never both: the helper acts only in active mode).
- **The helper acts only when** `natHelper && !ftps && mode === 'active'`. In passive mode it has nothing to rewrite
  (the `227` concerns the server's side, which has no NAT here).
- **The server's firewall** is consulted only for an inbound data connection to the passive range (passive mode). The
  control connection to port 21 is always allowed.
- **Failure order in active mode:** the private address is checked first (it never reaches the router); the page also
  shows the outside-address lookup (no entry) so both reasons are visible.
- **The control connection stays up** after a failed data connection; the server answers `425 Can't open data
  connection` after its connect times out (active). In passive the client's connect times out and nothing more is
  sent (no `LIST`).

## Steps (5 in every preset)

| n | phase | rows |
|---|---|---|
| 1 | control connection | C→R SYN :21, R→S SYN (from 203.0.113.5:61000, entry made), S→C `220` |
| 2 | login | `USER ana`, `331`, `PASS tajna`, `230` (FTPS: a "TLS" note first, every control row from here on locked; the `220` of step 1 is in clear) |
| 3 | mode | active: `PORT` (with helper: C→R original, R→S rewritten; helper + FTPS: a note that it cannot read), `200`; passive: `PASV`, `227` |
| 4 | data connection | active: `LIST`, then S's SYN from :20 (lost on the way to a private address, or S→R→C through the helper's entry); passive: C→R SYN to :30000 (entry 61001), R→S (✕ at S when the range is closed) |
| 5 | result | open: (passive `LIST`), `150`, the listing (data), `226`; failed active: timeout note, `425`; failed passive: timeout note at C |

## Presets (expected outcome at step 5)

| id | params | outcome |
|---|---|---|
| `active-through-nat` | active | `PORT 192,168,1,10,195,80`; SYN to 192.168.1.10:50000 lost (private); 203.0.113.5:50000 has no entry; `425` |
| `passive-through-nat` | passive | `227 (198,51,100,20,117,48)`; entry 50002 ↔ 61001; `150`, `226` |
| `active-with-helper` | active, helper | `PORT 203,0,113,5,238,73`; entry 50000 ↔ 61001 made by the helper; `150`, `226` |
| `helper-vs-ftps` | active, helper, FTPS | helper cannot read `PORT`; as `active-through-nat`; the caption says passive would work |
| `server-firewall` | passive, range closed | entry 61001 made, SYN dropped at the server; no listing |

## Out of scope

EPRT/EPSV and IPv6 (RFC 2428, named in the explanation), FXP, SFTP (a different protocol over SSH), `AUTH TLS`/`234`
(shown as one "TLS" note), data-channel protection (`PROT`), commands beyond those listed, NAT on the server's side.
