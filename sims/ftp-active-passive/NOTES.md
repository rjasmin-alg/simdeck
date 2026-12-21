<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# ftp-active-passive: notes

New stepper (task `docs/tasks/w3/ftp-active-passive.md`, catalogue `inet-ftp-active-passive`, §4.2). Rules, numbers and
presets: `SPEC.md`.

## Decisions

- **Kit view K1** (`kit/sequence.js`) for the messages: three lanes, client, NAT router, server. Control rows are
  solid, data rows dashed, a dropped attempt ends in ✕ (`drop` half way for the private address, `lost` at the server
  for the closed passive range), FTPS rows locked. The time column shows the step number of each row, so the five
  phases can be read off the chart. Beside it, page cards: the NAT translation table with the inbound gate (the lookup
  of this step, ✓ or ✗), the address inside `PORT` or `227` worked out (p1 × 256 + p2, private or public), and the two
  connections with their state.
- **Hop by hop only where NAT acts.** Connection opens (SYN) are drawn C→R and R→S (or S→R→C) so the translation and
  the new entry are visible; commands and replies are one arrow C↔S across the router, which does not touch them. With
  the helper on, `PORT` is drawn twice, C→R as sent and R→S rewritten.
- **Five steps in every preset**, as the task says: control connection (with `220`), login (`USER`, `331`, `PASS`,
  `230`), mode (`PORT`/`200` or `PASV`/`227`), data connection attempt, result. `LIST` is sent in step 4 in active mode
  (it triggers the server's connect) and in step 5 in passive mode (after the client's connect succeeds; never after a
  failed one). Step 5 shows `150` after the connection is up, then the listing and `226` (simplified: a server may send
  `150` before it connects).
- **Active failure** shows both reasons (task rule 5): the SYN to 192.168.1.10 is lost on the way ("no route"), and the
  NAT card shows that even 203.0.113.5:50000 has no entry. The server answers `425` after the timeout.
- **Passive failure** (server firewall): the client's connect times out; the server sends nothing more. The control
  connection stays up in both failures.
- **Helper:** acts only in active mode on a readable control connection. It takes the next free outside port (61001)
  rather than keeping 50000, through the same `freePort` as every other entry. In passive mode it does nothing (no NAT on
  the server's side in this scene). With FTPS a note on the router lane says it cannot read `PORT`.
- **FTPS:** `AUTH TLS`/`234` are folded into one "TLS from here on" note at the start of step 2; every control row after
  it is locked. The `220` greeting of step 1 stays in clear (RFC 4217 §4: it comes before `AUTH TLS`). Data-channel protection (`PROT`) is out of scope, so data rows are drawn without a lock.
- **Clear text** (rule 8) is the word "clear text" at the server on the `PASS` row, plus the step-2 caption. No
  eavesdropper column: it would cost the chart width the NAT cards need.
- **Params stay enabled** in every mode; their hints say when they matter (helper: active only; passive range: passive
  only). Changing one recomputes at the same step, which shows that it changes nothing there.
- **Login** `ana`/`tajna` is invented, as in the book's Primjer 5 (a demo account).
- No product or tool names; FTP commands and reply codes appear because they are the subject.
- **Phone:** the lanes stack (kit); long chips (`PORT …`, `227 (…)`) are clipped at the side, as the kit documents, and
  the page never scrolls sideways (checked at 375×812, step 4).

## Deviations from the task

- Kit view K1 exists, so the chart uses it (the task's fallback, drawing one's own, is not needed).
- The NAT model is copied from `sims/nat/sim.js @ ccc7732` (PAT only: `freePort`, `translateOut`, `translateIn`), because
  `nat` is not in `models/` (COMMON.md §6). `translateOut`/`translateIn` take the outside address instead of nat's
  `{ mode, pool }`; behaviour for PAT is the same.
- The legend has no separate item for "arrow direction = who opens it": the SYN arrows carry it, and the address card
  says in words who opens the data connection. Adding a legend swatch for it would duplicate the line swatch.
- The server's passive range (30000–30099) and the client's control and passive data ports (50001, 50002) are chosen;
  the task gives only 50000 and 30000.

## Sources

- RFC 959 §2.3, §3.2 (ports L and L-1), §4.1.2 (PORT, PASV), §4.2 (replies 150, 200, 220, 226, 227, 230, 331, 425),
  §5.3.2 (host-port syntax).
- RFC 1579 "Firewall-Friendly FTP" (PASV through firewalls); RFC 1918 §3 (private ranges); RFC 2428 (EPRT/EPSV, named
  in the explanation without the number); RFC 2577 §5–6 (clear-text passwords); RFC 2663 §2.9 (ALG); RFC 3022 §4.2
  (FTP support) *(check)*; RFC 4217 §4 (FTPS: greeting, then `AUTH TLS`).
- URM ch14 "FTP: prijenos datoteka i njegova nesigurnost" and Primjer 5 (USER/PASS in clear text, FTPS vs SFTP);
  URM ch11 "NAT" and Primjer 4 ("odlazna sesija radi sama, a dolazna ne"); `sims/nat/` (model and addresses).

### Unchecked *(check)*

- RFC 3022 §4.2 for the PORT rewrite (SPEC rule 6) and the RFC 1579 section for the server's passive range (rule 7).
- The task's Croatian terms marked (check): upravljačka veza, podatkovna veza, pomoćnik za protokol. The page says
  "pomoćnik za FTP u usmjerniku" (more concrete for students).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| control connection | upravljačka veza | task (check) |
| data connection | podatkovna veza | task (check) |
| active / passive mode | aktivni / pasivni način | task |
| application-level gateway (NAT helper) | pomoćnik za FTP (pomoćnik za protokol) | task (check) |
| translation table | tablica prijevoda | `nat` NOTES, URM ch11 |
| (table) entry, mapping | zapis (u tablici NAT-a) | task, URM ch11 |
| router | usmjernik | URM |
| clear text | čisti tekst | URM ch14 |

`firewall` (vatrozid) is in the glossary and used as `[[firewall]]`.

## Shared requests

- **Glossary:** add the pairs above with `"src": "simdeck"`.
- **models/:** promote nat's PAT functions (`freePort`, `translateOut`, `translateIn`) so this sim, `nat`,
  `port-forwarding` and `cgnat` share one copy; this sim then drops its copy.
- **K1 (small):** a `re` word and `fields` on the same short arrow collide (the view does not reserve room for both);
  this page drops `fields` on those rows. A width check or a second line for `re` would let both stay.

## Checks

- `node --test sims/ftp-active-passive/sim.test.js`: 23 tests. Each rule and tie-break was broken once (15 mutations:
  free port, entry reuse, PORT encode/decode, RFC 1918 range, helper vs FTPS, helper's entry, inbound lookup, firewall
  ignored or applied to active, FTPS lock, data port 20, PASV port, LIST after a failed passive connect, private address
  first); every one made a test fail.
- A fresh reviewer read the diff against `SPEC.md` (2026-12-21). It found no serious defect. It fixed: the 220 greeting
  locked under FTPS, two SPEC citations, Croatian case and wording ("nema zapisa", "popis" throughout), English
  "solves", an English word in the hr caption, a label overlap on the dropped SYN, the order of the helper's entry in the
  caption, two unused strings. Its surviving mutations (outside hop source, reply codes, entry owners, note lanes,
  "changed", reuse on half the key, 172.31, rounding in the encoding, the helper flag) now fail tests; one left is
  equivalent (the helper's free-port search from 61001 gives 61001 either way). The `nomap` branch (a public target with
  no entry) cannot be reached with these params and is kept as a guard.
- `npm run gate -- ftp-active-passive`: pass (67 browser checks). Screenshots reviewed: 1920×1080 light, dark,
  grayscale in hr and en, 375×812, and each preset at steps 3–5 in both languages.
- Not checked: a real projector and clicker.

## Time

Start 2026-12-21 06:59, done 07:14 (one session).
