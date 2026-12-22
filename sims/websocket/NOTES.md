<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# websocket: notes

New stepper (task `docs/tasks/w3/websocket.md`, catalogue `inet-websocket`, §4.2, wave 3). Rules, tie-breaks and
expected numbers: `SPEC.md`. The messages are drawn with kit view **K1, message sequence chart** (`kit/sequence.js`);
the connection band, the message text, the frame card, the checks, the accept computation and the polling strip are
page panels around it.

## Decisions

- **Layout.** Three columns over a strip. Left: the connection band (TCP connection: a single arrow "HTTP/1.1: a
  request, then a response", then at 101 a double line with tips at both ends "WebSocket: frames both ways, at any
  time", dashed while closing, dotted with ✕ when closed) over the K1 chart, lanes Browser (K) and Server (P,
  `chat.example`). Middle: the last message, as HTTP text in the four bands of `http-exchange` (start line, header
  fields, empty line, body; ↵ for CRLF), or as a frame card (FIN, opcode, MASK, length, masking key, the bytes on the
  wire with the header bold and the key underlined, the payload, "after unmasking" for client frames). Right: the
  server's five checks (· pending, ✓, ✕ outlined, – not checked) and the accept computation (key, + fixed string,
  SHA-1 in hex, base64 outlined, then the browser's own computation ✓ equal). Bottom: the polling strip.
- **The connection line changes style at 101** (task legend): done in the band above the chart, not in K1's arrows,
  which have no "connection" style. K1 arrows keep their meaning; frames are told apart by their chips (opcode word
  and value, a mask icon on browser frames) and pongs are drawn thin.
- **Validation is its own step** (task: "(2) server validates them and computes the accept value"), a note on the
  server lane. A request without Upgrade is not a handshake at all, so it has no validation step: that gives the
  task's step counts (not-an-upgrade 2, wrong-version 3).
- **Check order** (SPEC T1): method/version, Upgrade, Connection, key, version; the first failing one decides
  (200, 400 or 426). The 400 branches are in the model and tested but unreachable from the page's params.
- **Actions, not steps, in the script.** `ping` and `close` plan two steps each (ping + pong, close + echo), so a ping
  is never shown without its pong and nothing follows a close. P and S (button params with keys P and S) queue an
  action after the current step, dropping later ones (like `smtp-dialogue`); refused with the reason in the caption
  and the button `aria-disabled` (dashed) when the handshake failed, after a close, or past 20 steps. The script is
  kept in the URL as `?acts=` (dots for spaces), as `smtp-dialogue` keeps `?cmds=`.
- **Times.** t = seconds after 101; handshake rows are at 0 s. Pushes at 1, 2, 7, 11, 12, … s (the task's first three,
  then made up), other frames one second after the previous one; a pong and a close echo at the time of what they
  answer.
- **Payloads** are data (JSON, not words), so they stay the same in both languages: server `{"from":"ana","n":1}`,
  browser `{"read":k}`; ping and pong empty; close carries 1000 (`03 e8`).
- **Masking keys** come from a fixed list, the first one RFC 6455 §5.7's `37 fa 21 3d` (a real client picks them at
  random; the model must be deterministic).
- **Two keys.** The `key` choice (the standard's example / another) is an addition to the task's params: with it the
  student sees the accept value follow the key. The non-RFC presets use `another`.
- **Polling strip.** The same server messages on two rows of one time axis: WebSocket (◆ at each message's t) and
  polling (a box per poll, with the message numbers it delivers or ∅, dashed when empty; a hatched bar for each
  message's wait). Summary per row: requests (empty ones), waits, and the mean with "on average half the interval"
  (rule 8's teaching simplification). Shown only from the first server message; after a non-101 answer it says the
  connection stayed HTTP.
- **"Changed" marks:** the new chart row; at step 1 the four upgrade header lines; at step 2 the checks (all, or the
  failing one) and the accept rows; at the response the status line and Sec-WebSocket-Accept or
  Sec-WebSocket-Version, and the browser's check; for frames the opcode and MASK rows; the new ◆ and the poll that
  delivers it. Marked text gets a yellow fill and a left bar (the kit's halo covers neighbouring lines, as
  `http-exchange` found).
- **Related:** `http-exchange`, `tcp-handshake`, `tls-handshake`.

## Deviations from the task

- Added params: `key` (choice) and the S button (browser sends a text frame), so frames go both ways by hand too.
- Presets other than `rfc-handshake` use the second key; their numbers and step counts are the task's.
- The missing-Upgrade toggle has no hint line (the English panel was 17 px too tall with it).
- `Origin: http://chat.example` is in the request (RFC 6455 §4.1 item 8: a browser MUST send it); the server's cross-origin
  check is out of this concept.

## Sources

- RFC 6455 §1.2, §1.3 (example key and accept, the GUID), §4.1 (client requirements: key of 16 bytes, version 13,
  checking the accept), §4.2.1 and §4.2.2 (server's reading and its answer, 426 with Sec-WebSocket-Version), §4.4,
  §5.1–5.5 (masking, frame layout, opcodes, control frames, close, ping/pong), §5.7 (masked "Hello" example),
  §7.4.1 (1000). RFC 9110 §7.6.1 (Connection), §7.8 (Upgrade), §15.2.2 (101), §15.5.22 (426 carries Upgrade).
- URM `book/chapters/14-aplikacijski-sloj.md` "HTTP i HTTPS" and UL `book/chapters/21-web-posluzitelji.md` "Kako
  web-poslužitelj dolazi do odgovora": the request/response text form, through `sims/http-exchange`.
- Numbers checked with a scratch node script (node's crypto for SHA-1 and base64; masked "Hello"; poll arrivals) before
  the model was written, and again in `sim.test.js` against node's crypto.
- Reused code: `startLine`, `fieldValues` from `sims/http-exchange/sim.js @ eea1718`; `sha1` from
  `sims/wpa-handshake/sim.js @ 1efcb6e`. Neither is in `models/` (see Shared requests).

## Unchecked *(check)*

- Checked: every RFC section number above (https://www.rfc-editor.org/rfc/rfc6455.txt, rfc9110.txt); a WebSocket gets a
  connection of its own (https://websockets.spec.whatwg.org/ §2.1: "carrying different properties, and therefore not
  shareable").
- That a 426 to a WebSocket handshake carries `Upgrade: websocket` and `Connection: Upgrade` (RFC 9110 §15.5.22 says
  a 426 sends Upgrade; RFC 6455's own example in §4.4 is a 400 with `Sec-WebSocket-Version: 13, 8, 7`).
- That a request without `Upgrade` gets the page (200): the task says so ("Derived"); a WebSocket-only endpoint may
  answer 400 or 426 instead. The explanation says "some servers answer 400 here".
- The Croatian terms *upgrade* — nadogradnja protokola and *polling* — prozivanje (the task marks both (check)).

## Term pairs

Missing from `kit/glossary.js`, written out in both tables (rich `*…*` in captions, `<em lang="en">` in the
explanation):

- *upgrade* — nadogradnja protokola
- *persistent connection* — trajna veza

Used from the glossary: `handshake` (rukovanje), `request and response`, `polling` (prozivanje). `frame` (okvir) and
`masking` (maskiranje) exist but are written plainly in Croatian (okvir, maskiran) because the sentences need
inflected forms.

## Shared requests

- **Promote to `models/`:** `sha1` (now in `wpa-handshake` and here), and the HTTP message helpers of
  `http-exchange` (`startLine`, `fieldValues`), which this sim copies.
- **K1: a connection style.** A row-independent way to show what the connection between two lanes carries (the band
  above the chart here); `tcp-handshake` and `tls-handshake` might use it too.
- **Kit: hidden controls** (as `http-exchange`): the page adds `.sd-panel [hidden] { display: none }` (unused here, kept
  for safety) and keeps the script in the URL itself (`?acts=`).
- **Kit: button params with a disabled state.** The page finds its P and S buttons by `aria-keyshortcuts` to set
  `aria-disabled` and the reason; a `disabled: (params, n) => reason` on button params would do it.

## Checks

- Tests: 31 (tie-breaks T1–T6 first, rules 1–8 with the browser's accept check against a doctored response and
  HTTP/1.1-or-higher, frame bytes and times, polling, presets and their step counts, the page's preset params, events,
  then the template's generic block).
- Fresh review (a separate agent, playbook §7.4): read the model against SPEC.md and RFC 6455/9110 (no protocol fact
  found wrong; every byte string and number confirmed) and ran 34 mutations on a copy: 30 killed, 4 survived (send
  payload counting frames instead of server messages, the close echo one second late, the browser's accept check and
  the phase it sets forced); tests added for all four, the check moved into `clientReads`. Fixed from its page review:
  the queue caption (now says "after the pong" when a pong is due and how many later actions were dropped), the server
  lane saying it waits for a response (now "checking the request"), a Croatian sentence starting with the bare English
  term, "HTTP/1.1 *request and response*" phrasing, 426 stated as the only answer to a wrong version (now "e.g. 426
  (or 400)"), the masking-key simplification now said in the `send` caption, the English preset "The server speaks
  first" (the browser spoke first: now "The server sends unasked"), the polling strip after a close, "nobody asked it",
  "dozna novo", the accept-mismatch wording, and the method check now takes HTTP/1.1 or higher.
- Gate: pass (manifest, tests, build, browser 68/68, tokens, scope). Screenshots reviewed: gate's light, dark,
  grayscale, phone, both languages; plus my own of rfc-handshake 2 and 3, server-push 6 (5 s and 1 s polling),
  ping-pong-close 4 and 7, wrong-version 3, not-an-upgrade 2, and server-push with P then S pressed (8 steps).
  Fixed on the way: the title on two lines (now "Nadogradnja na WebSocket" / "Upgrading to WebSocket"), long fields
  beside K1 chips running past the server lifeline (fields now only `Upgrade` and close codes), the highlight bar
  covering the first character of marked cells, values in the accept panel counted as words, the English panel 17 px
  too tall, the key choice wrapping in English, Content-Length of the page (miscounted in SPEC at first; now checked by the test), and the page body's `<script src=…>`
  tag, which the repo's build test refuses inside an inlined script (now an `<h1>`).

## Time

Start 08:11, done (gate, fresh review and its fixes) 08:34: about 23 minutes, one session.
