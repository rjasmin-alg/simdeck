<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# smtp-dialogue: SPEC

One concept: **an SMTP session typed by hand: HELO/EHLO, MAIL FROM, RCPT TO, DATA, and what the reply codes say.**
Task `docs/tasks/w3/smtp-dialogue.md`, catalogue `inet-smtp-dialogue` (§4.2). Stepper, kit view K1.

## Scene

| | value | source |
|---|---|---|
| client | `democli1`, `192.168.180.100`, says `EHLO klijent.lab.example` | UL ch18 (`ip -br addr` on democli1), UL ch20 transcripts |
| server | `demosrv1`, `192.168.180.1`, port 25, greeting `220 demosrv1.lab.local ESMTP` | UL ch20 (the product name after `ESMTP` is left out, COMMON.md §1) |
| own domains | `lab.example` | UL ch20 (`mydestination … lab.example`) |
| trusted networks | `127.0.0.1/32`, `192.168.180.1/32` (the book's value in force: the server alone) | UL ch20 `postconf mynetworks` |
| trusted, toggle on | adds `192.168.180.0/24` (the whole lab segment, the book's *default* list) | UL ch20 `postconf -d mynetworks` |
| authenticated | always `false` (AUTH is out of scope) | task |
| senders | `student@lab.example` (own), `netko@drugdje.example` (foreign) | UL ch20 |
| recipients | `student@lab.example` (local), `meta@vani.example` (external) | UL ch20 |
| queue ids | `3C1F25A0D4`, then `3C1F25A0D4 + 0x1111·k` in hex for the k-th message of a session | invented |

## State (after each step)

`{ transcript: [{ who: 'C'|'S', line, text?, n }], session: { connected, greeted, mailFrom|null, rcpts[], refused[],
inData, dataLines, queuedId|null, letter|null, closed, messages }, server: { ownDomains, trustedNets, clientIp,
authenticated }, lastReply|null, log[], phase, event, n }`. `refused[]` holds `{ to, code }` of this transaction's
refused recipients; `letter` is the last queued letter `{ from, to[], queuedId }`; `text` names a word the page adds to
a transcript line (the letter's subject and body).

`log[]` holds one entry per step: `{ n, cmd, client: [lines], reply: [lines] | null, code, enhanced, event, relay }`.
`phase` (the server's badge): `null` (no connection) · `connected` · `greeted` · `mail` · `rcpt` · `data` · `done`.
Derived in this order (tie-break): closed → `done`; inData → `data`; an accepted RCPT → `rcpt`; MAIL accepted →
`mail`; greeted → `greeted`; connected → `connected`.

## Steps

The params hold a **script**: the client's commands in order, as tokens `helo`, `ehlo`, `mail`, `rcpt`, `rcpt-x`,
`data`, `dot`, `quit`. Step 1 is always the connection and the server's 220 greeting; step k ≥ 2 sends token
`script[k-2]` and the server's reply. So `steps = 1 + script.length`, at most 20 (script ≤ 19 tokens). The page's
command buttons replace the token after the current step and drop the rest ("queued for the next step", COMMON.md §11).
`mail` uses the param `sender` (`own` or `foreign`).

## Rules

1. **Server speaks first:** step 1 gives `220 demosrv1.lab.local ESMTP`, no enhanced code (RFC 5321 §3.1, §4.3.2;
   RFC 2034 §3: no enhanced code in the greeting).
2. **EHLO → multi-line 250**, 11 lines exactly as UL ch20: `250-demosrv1.lab.local`, `250-PIPELINING`,
   `250-SIZE 10240000`, `250-VRFY`, `250-ETRN`, `250-STARTTLS`, `250-ENHANCEDSTATUSCODES`, `250-8BITMIME`, `250-DSN`,
   `250-SMTPUTF8`, `250 CHUNKING`. Every line but the last has a hyphen after the code; the last has a space
   (RFC 5321 §4.2.1). `HELO` → one line `250 demosrv1.lab.local`, no capability list (RFC 5321 §4.1.1.1). Either
   sets `greeted` and clears any transaction, as RSET does (RFC 5321 §4.1.4).
3. **Transaction = MAIL, RCPT…, DATA**; the line holding only `.` ends the data and confirms the transaction
   (RFC 5321 §3.3; UL ch20). After it, `mailFrom`, `rcpts` and `inData` are cleared (RFC 5321 §4.1.1.4) and the
   session is ready for another MAIL (badge back to `greeted`).
4. **DATA → 354** `354 End data with <CR><LF>.<CR><LF>`; the message block and the dot → `250 2.0.0 Ok: queued as
   <id>` (RFC 5321 §4.3.2, §4.1.1.4). The block is one step: `From: <sender>`, `To: <first accepted recipient>`,
   `Subject: …`, an empty line, one body line, `.` (the subject and body are language strings).
5. **Bad sequence → 503 5.5.1** (RFC 5321 §4.1.4, §4.3.2; RFC 3463 X.5.1 invalid command). Checks in order
   — the order and the reply texts are **this sim's choice**, not one server's exact behaviour: the book's server
   refuses MAIL before EHLO only when "HELO required" is on (off by default), and answers DATA after only refused
   recipients with `554 5.5.1 Error: no valid recipients`; RFC 5321 allows either 503 or 554 there and the task's rule 5
   asks for 503
   (tie-break: the first failing one answers):
   - MAIL, RCPT or DATA before HELO/EHLO → `503 5.5.1 Error: send HELO/EHLO first` (the client MUST greet first,
     RFC 5321 §4.1.4; this server enforces it).
   - MAIL during a transaction → `503 5.5.1 Error: nested MAIL command` (RFC 5321 §4.1.4).
   - RCPT without MAIL → `503 5.5.1 Error: need MAIL command`.
   - DATA without MAIL → `503 5.5.1 Error: need MAIL command`; DATA with MAIL but no accepted RCPT →
     `503 5.5.1 Error: need RCPT command` (task rule 5; RFC 5321 §3.3 also allows 554 "no valid recipients" here).
6. **MAIL FROM is not checked:** any sender, own or foreign, gets `250 2.1.0 Ok` (RFC 7208 §1, cited in UL ch20).
7. **Relay decision at RCPT** (UL ch20 `smtpd_relay_restrictions` = permit trusted networks, permit authenticated,
   defer the rest). Order (tie-break):
   1. recipient domain in `ownDomains` (case-insensitive, exact match; `x.lab.example` is not `lab.example`) →
      `250 2.1.5 Ok`, relay `local`;
   2. else client IP in a trusted network → `250 2.1.5 Ok`, relay `trusted`;
   3. else authenticated → `250 2.1.5 Ok`, relay `auth` (never reached here: AUTH is out of scope);
   4. else `relayPolicy = defer` → `454 4.7.1 <addr>: Relay access denied` (UL ch20 transcript), relay `defer`;
      `relayPolicy = reject` → `554 5.7.1 <addr>: Relay access denied`, relay `reject`. RFC 5321 §3.6.2 recommends
      550 for a policy refusal; 554 5.7.1 is what a server with the "reject" rule commonly answers.
   A refused recipient is not added to `rcpts`; an accepted one is added once (a repeated address gets 250 again,
   the list keeps one copy).
8. **4xx vs 5xx:** the reply's first digit is its class: 2 done, 3 send more, 4 temporary (the sending server keeps
   the message and retries, for days), 5 permanent (it gives up and reports to the sender) (RFC 5321 §4.2.1,
   §4.5.4.1; UL ch20). The enhanced code `class.subject.detail` (RFC 3463): class 2/4/5 as the first digit, subject
   0 other, 1 addressing, 5 mail protocol, 7 security or policy; details used: 2.0.0 other, 2.1.0 other address
   status, 2.1.5 destination valid, 4.7.1/5.7.1 delivery not authorized, 5.5.1 invalid command, 5.5.2 syntax error.
9. **QUIT → `221 2.0.0 Bye`** and the server closes the connection (RFC 5321 §4.1.1.10). A command after it gets no
   reply (event `closed`, the arrow ends in ✕ at the server).

Edge cases the page's buttons do not offer but the model answers (robustness):
- inside DATA, any token but `dot` is a line of the letter (`data-line`, no reply) (RFC 5321 §4.1.1.4: everything up
  to the lone dot is data);
- `dot` outside DATA is a command line `.` → `500 5.5.2 Error: command not recognized` (RFC 5321 §4.2.4:
  500 for a command not recognized, 502 for one recognized but not implemented).

## Presets (task "Presets", step counts)

| id | script | params | steps | replies |
|---|---|---|---|---|
| `book-envelope-only` | ehlo mail rcpt quit | sender own | 5 | 220, 250×11, 250 2.1.0, 250 2.1.5, 221 2.0.0 |
| `book-relay-denied` | ehlo mail rcpt-x quit | sender foreign | 5 | 220, 250×11, 250 2.1.0, **454 4.7.1**, 221 |
| `full-message` | ehlo mail rcpt data dot quit | sender own | 7 | …, 354, 250 2.0.0 queued as 3C1F25A0D4, 221 |
| `out-of-order` | ehlo rcpt | sender own | 3 | 220, 250×11, **503 5.5.1** |
| `reject-not-defer` | ehlo mail rcpt-x quit | sender foreign, reject | 5 | …, **554 5.7.1**, 221 |

Defaults (no preset): `book-envelope-only`'s values, so `sim.json` `steps` = 5. `clientTrusted` default off,
`relayPolicy` default `defer`.

Expected numbers, checked by `sim.test.js`: transcript lines (client and server) after the last step: envelope-only
220 (1) + EHLO (1) + 11 + MAIL (1) + 250 (1) + RCPT (1) + 250 (1) + QUIT (1) + 221 (1) = **19**; relay-denied **19**; full-message 19 + DATA (1) + 354 (1) + block (6) + 250 (1) = **28**;
out-of-order 1 + 1 + 11 + 1 + 1 = **15**; reject-not-defer **19**. With `clientTrusted` on, `book-relay-denied`'s
RCPT gets `250 2.1.5 Ok` (relay `trusted`).
