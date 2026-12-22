<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# smtp-dialogue: notes

New stepper (task `docs/tasks/w3/smtp-dialogue.md`, catalogue `inet-smtp-dialogue`, §4.2, wave 3). Rules, tie-breaks
and expected numbers: `SPEC.md`. Drawn with kit view **K1, message sequence chart** (`kit/sequence.js`); the
transcript, the reply-code reading and the envelope with the letter are page panels beside it.

## Decisions

- **The script is the model's input.** "Type commands" is a list of command tokens in the param `script`
  (`ehlo mail rcpt-x quit`). Step 1 is always the connection and the 220 greeting; step k ≥ 2 sends token k − 2. So
  `steps = 1 + script.length` (at most 20), and the task's step counts come out exactly (5 / 5 / 7 / 3 / 5). Presets set
  the script; the defaults are `book-envelope-only`'s, so `sim.json` `steps` = 5.
- **Command buttons queue, they do not send** (task "each queued for the next step", COMMON.md §11). A button replaces
  the command after the current step and drops the rest of the script; the transcript shows it as a dashed
  "next › …" line and the caption says "press →". A button that makes no sense now keeps focus, is `aria-disabled`,
  and the caption says why: after QUIT (closed), inside DATA (only the letter with its dot), the letter outside DATA
  (only after 354), or at 20 steps. The model still answers those cases (robustness, tested): inside DATA a command
  is a line of the letter, a lone dot outside DATA gets 500 5.5.2.
- **HELO is an eighth button** beside the task's seven-entry menu (EHLO … QUIT): the concept line names HELO, and its
  one-line 250 next to EHLO's eleven lines shows what EHLO adds. Costs one button, no new rule beyond RFC 5321
  §4.1.1.1.
- **Sender as a choice** (`sender`: lab.example / drugdje.example), because the book's relay transcript uses
  `netko@drugdje.example` to make the point that nobody checks the sender. Not in the task's param list; the
  alternative was a second MAIL FROM button.
- **Layout.** Three columns: the chart (two lanes, the server card holds the session badge), the transcript (`>`
  client, `<` server, oldest lines dropped with "↑ n earlier lines" when they do not fit), and the reply code over
  the envelope. The K1 rows are tightened (`--sd-seq-row: 2.3rem`, as `email-path` does). At the last step of
  `full-message` the chart drops its first row (the 220); the transcript keeps all 28 lines.
- **Chart chips stay short**: the command's verb, and for MAIL/RCPT only `@domain` in the fields (the full address is
  in the transcript and the envelope). Replies: the code chip, and the enhanced code or "11 lines" as fields.
- **Reply-code chips are shaped by class** (task legend): 2 round with ●, 3 arrow-ended with ➜, 4 dashed with ◷,
  5 double border with ✕, both in the chart, in the reply card's big chip and in the legend. Colour never carries it
  alone (checked in the grayscale screenshot).
- **"New in this step" inside text** (transcript lines, envelope lines, the queued stamp, the badge pill) is a yellow
  fill with a bar on the left, not the kit's halo, which would cover the neighbouring lines (as `email-path` does).
- **Reply card**: the code, the first-digit table with the current class outlined, the enhanced code read as class ·
  subject · detail (RFC 3463), and what the sending side does next (go on / send data / keep and retry for days / give
  up and tell the sender). Replies without an enhanced code (greeting, HELO/EHLO, 354) say so.
- **Envelope and letter** are drawn as in `email-path` (dashed envelope with a flap, letter with a folded corner). A
  refused RCPT stays on the envelope struck through with its code chip; the letter appears after the dot with
  "queued as …" and the note that `From:`/`To:` are text of the letter. After the dot the envelope keeps showing the
  finished transaction until a new MAIL.
- **The greeting drops the product name**: the book prints `220 demosrv1.lab.local ESMTP` followed by the server
  product's name; the page stops after `ESMTP` (COMMON.md §1, concepts not tools; the task wrote `ESMTP …`).
- **The letter's subject and body are words**, so the model emits `{ line: 'Subject: ', text: 'subject' }` and the
  page appends the string; the model stays language-neutral.
- **`?cmds=`**: the script is not a kit control, so the kit does not keep it in the address. The page writes
  `?cmds=ehlo.mail.rcpt` (dots for spaces) while the script differs from the preset's or the default, and reads it at
  load, so a copied link opens the same session. See "Shared requests".
- **Model reuse:** none from `email-path` (its model routes a message between six roles; this one is a single
  session's state machine). The scene (democli1/demosrv1, lab.example, the envelope drawing) is shared by design.
- **Related:** `email-path`, `http-status-codes`.

## Deviations from the task

- HELO button and the `sender` choice added (see Decisions).
- DATA without an accepted recipient gets 503 as the task's rule 5 says; RFC 5321 §3.3 also allows 554 "no valid
  recipients" there (a common server answers 554 when RCPTs were tried and all refused). Noted in SPEC.
- MAIL/RCPT/DATA before HELO/EHLO get `503 5.5.1 Error: send HELO/EHLO first`. RFC 5321 §4.1.4 requires the client
  to greet first; whether a server enforces it is configuration. Enforced here so that the badge order holds.

## Sources

- UL `book/chapters/20-elektronicka-posta.md`: "Tko sve dodirne poruku prije nego što stigne" (the `nc 192.168.180.1
  25` transcript: 220, the eleven 250 lines, `250 2.1.0 Ok`, `250 2.1.5 Ok`, `221 2.0.0 Bye`; the three-step
  transaction; the hyphen means more lines; STARTTLS among the capabilities; only your own server on an isolated
  segment) and "Poslužitelj koji prima, nosi i odlaže" (the relay-denied transcript with `netko@drugdje.example` →
  `meta@vani.example` → `454 4.7.1 <meta@vani.example>: Relay access denied`; mynetworks in force `127.0.0.1/32
  192.168.180.1/32` vs the default list with `192.168.180.0/24`; the relay restrictions permit trusted networks,
  permit authenticated, defer the rest; 4xx retried for days vs 5xx given up; RFC 5321 §3.6.2's 550; RFC 7208 §1 on
  MAIL FROM; definition *otvoreni relej*).
- UL ch18: democli1 is `192.168.180.100` (`ip -br addr` on democli1).
- URM `book/chapters/14-aplikacijski-sloj.md` "E-pošta: slanje naspram dohvata" (MAIL FROM, RCPT TO, DATA, a reply
  after each).
- RFC 5321 §3.1, §3.3, §3.6.2, §4.1.1.1, §4.1.1.4, §4.1.1.10, §4.1.4, §4.2.1, §4.3.2, §4.5.4.1; RFC 3463 (enhanced
  codes X.0.0, X.1.0, X.1.5, X.5.1, X.5.2, X.7.1); RFC 2034 §3, §4 (no enhanced code in the greeting): read at
  https://www.rfc-editor.org/rfc/rfc5321.txt, rfc3463.txt and rfc2034.txt.
- The server's relay documentation and its `postconf(5)` entry, as cited in UL ch20 (not named on the page).

## Checked

- `554 5.7.1 … Relay access denied` for the "reject" policy: what a common server answers with its reject rule (its
  default relay reject code is 554, https://www.postfix.org/postconf.5.html); RFC 5321 recommends 550. The explanation mentions 550.
- The exact error texts of 503 (`Error: need MAIL command`, `need RCPT command`, `nested MAIL command`, `send
  HELO/EHLO first`) and 500 (`Error: command not recognized`) follow one common server's wording
  (https://raw.githubusercontent.com/vdukhovni/postfix/master/postfix/src/smtpd/smtpd.c); the task says
  reply texts vary and the codes are what matters.
- `354 End data with <CR><LF>.<CR><LF>` and `250 2.0.0 Ok: queued as …` likewise; the queue id is invented.

## Term pairs

In `kit/glossary.js` and used as `[[…]]`: `capability` (sposobnost), `transaction` (transakcija), `envelope` (omotnica
poruke), `relay` (prosljeđivanje). **Missing, written out by hand in both tables** (for the coordinator to add with
`"src": "simdeck"`):

- *reply code* — kod odgovora (UL ch20 does not name it; "kod odgovora" is the natural pair; `status code` — statusni
  kod — exists for HTTP)
- *open relay* — otvoreni relej (UL ch20 definition)

## Shared requests

- **Kit: a hidden string param.** The script is page state that should live in the address like any param, but the
  kit's URL handling covers only the control types. The page writes and reads `?cmds=` itself after the kit's own
  write. An official `{ key, type: 'hidden' }` (kept in the URL, no control) would remove that code.
- **Kit: disabled action buttons.** `type: 'button'` params have no `disabled(params)`; the command menu is built by
  the page (with `aria-disabled` and the reason in the caption) because it needs that and also the current step.
- **K1: compact density** (as `email-path` asked): this page also sets `--sd-seq-row` and `--sd-seq-gap`.

## Checks

- Tests: 26, tie-breaks first (relay order local > trusted > auth > policy; case-insensitive exact domain match; the
  trusted list in force vs with the toggle; the first failing sequence check answers; the badge order; a repeated
  recipient), then rules 1–9, the edge cases, the presets' steps, transcript line counts and codes, the book's
  transcript line by line, the script parser, the page's preset list, and the template's generic block over 7 param
  combinations.
- Mutation pass on the model (34 mutations: relay order swapped, case-sensitive or suffix domain match, auth before
  trusted, policy ignored, CIDR ignored, the toggle ignored, the lab segment trusted by default, 450 for 454, 550 for
  554, refused recipients kept, duplicates kept, no greeting check, nested MAIL allowed, RCPT without MAIL, DATA
  without RCPT, the DATA check order, 250 for 354, no reset after the dot or after EHLO, all hyphens, no hyphens,
  multi-line HELO, QUIT not closing, a closed connection answering, data lines answered, both badge orders, an
  enhanced code in the greeting, one queue id for all, `To:` from the sender, the sender param ignored, retry on 5xx, a
  lone dot accepted): all 34 fail a test (the `To:` one after adding a test for it).
- Page driven headlessly: every button queued from several steps (including step 0), every refusal reason, `?cmds=`
  round trip after a reload, re-queuing after stepping back; no console errors.
- Fresh review (a separate agent, playbook §7.4): read the model against SPEC.md, the RFCs and UL ch20, drove every
  preset × step × language, the params, the buttons and `?cmds=` headlessly, and ran its own 20 mutations. Fixed from
  it: the reply card's "what happens next" line after 221 (said "go on"; now "the server closes the connection") and
  after 503/500 (said "gives up"; now "the session stays open, send the right command"); the letter card saying "no
  letter sent yet" after a second MAIL (now the previous letter, dimmed, with its queue id); no test for HELO resetting
  the transaction (added; mutation now killed, 35/35); SPEC rule 5 now says the sequence order and texts are this sim's
  choice (the book's server answers DATA after only refused recipients with 554) and the data-no-rcpt caption mentions
  554; SPEC "State" completed; the EHLO caption and explanation said every line is a capability (the first is the
  server's name); Croatian fixes (term order and agreement in the explanation, the reject preset's name, "Kao „Samo
  omotnica”", a clumsy DATA caption); `lab.example` passed as a placeholder; the server lane's colour changed from
  crimson (every reply chip looked like an error) to teal; the chart field on MAIL FROM dropped (it ran over the
  lifeline; RCPT keeps its domain); on the phone the chart kept only its last row, because the page's tighter row
  height also applied there (now desktop only).
- Gate: pass (manifest, tests, build, 67 browser checks, tokens, scope). Screenshots reviewed: the gate's light, dark,
  grayscale and phone in both languages, plus my own of `full-message` 6 and 7 (light, dark), `book-relay-denied` 4
  (en), `out-of-order` 3 (hr, en), a second transaction after a queued letter, and the phone at `full-message` 6.

## Time

Start 07:45, done (gate, mutation pass, fresh review and its fixes) 08:10: about 25 minutes, one session.
