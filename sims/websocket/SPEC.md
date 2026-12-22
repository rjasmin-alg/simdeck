<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# websocket: spec

Task `docs/tasks/w3/websocket.md`, catalogue `inet-websocket` (§4.2). One concept: **from an HTTP request to a
persistent two-way channel**. The student steps the opening handshake, then pushes messages; a strip compares the
same server messages delivered by polling.

Sources: RFC 6455 (§1.2, §1.3, §4.1, §4.2.1, §4.2.2, §4.4, §5.1–5.5, §5.7, §7.4.1), RFC 9110 (§7.6.1, §7.8,
§15.2.2, §15.5.22). No local course book covers WebSocket; URM ch14 "HTTP i HTTPS" and UL ch21 "Kako web-poslužitelj
dolazi do odgovora" give the request/response form the page reuses from `sims/http-exchange`. The section
numbers below are checked against https://www.rfc-editor.org/rfc/rfc6455.txt and rfc9110.txt.

## Scene

- Browser (lane K) and server `chat.example` (lane P), port 80, `ws://chat.example/chat`. `wss://` (TLS) only
  mentioned in the explanation.
- One TCP connection throughout, the WebSocket's own (WHATWG WebSockets §2.1: "not shareable" with page requests): the chart's connection band reads "HTTP/1.1: one request, one response" until 101,
  then "WebSocket: frames both ways, at any time".
- Time `t` is seconds after the 101 response; every handshake message is at t = 0.

## The handshake (steps 1–3)

1. **Request** (step 1). The client sends, in this order:

   ```
   GET /chat HTTP/1.1
   Host: chat.example
   Upgrade: websocket                         (left out when missingUpgrade)
   Connection: Upgrade
   Sec-WebSocket-Key: <key>
   Origin: http://chat.example
   Sec-WebSocket-Version: <version>
   ```

   The key is the base64 of 16 bytes (RFC 6455 §4.1). Two keys: `rfc` = `dGhlIHNhbXBsZSBub25jZQ==` (RFC 6455 §1.3,
   the bytes of "the sample nonce"), `other` = `nEEH4lvTGGrwLpNMcagNNQ==` (16 bytes made up for the sim).
   `Origin` is the page's own: a browser must send it (RFC 6455 §4.1 item 8). No `Sec-WebSocket-Protocol`
   (subprotocols are out of scope).

2. **Validation** (step 2, a note on the server's lane, nothing on the wire). The server checks, **in this order,
   and the first failing check decides** (tie-break T1):

   | # | check | fails → |
   |---|---|---|
   | 1 | method `GET` and version HTTP/1.1 or higher | 400 Bad Request (RFC 6455 §4.2.1) |
   | 2 | an `Upgrade` field whose value contains `websocket`, case-insensitive | **not an upgrade**: an ordinary GET, 200 (derived) |
   | 3 | `Connection` lists the token `Upgrade`, case-insensitive | 400 (RFC 6455 §4.2.1) |
   | 4 | `Sec-WebSocket-Key` decodes from base64 to exactly 16 bytes | 400 (RFC 6455 §4.2.1) |
   | 5 | `Sec-WebSocket-Version` is `13` | 426 Upgrade Required (RFC 6455 §4.2.2 says "such as 426"; its §4.4 example is a 400; the sim follows the task: 426) |

   Only when all five pass does the server compute the accept value (tie-break T2: a refused handshake computes
   nothing):

   ```
   concat = key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
   sha1   = SHA-1(concat)                    20 bytes, shown in hex
   accept = base64(sha1)                     28 characters
   ```

   Expected (checked with node's crypto, `/tmp` scratch script):
   - `rfc`: sha1 `b37a4f2cc0624f1690f64606cf385945b2bec4ea` → `s3pPLMBiTxaQ9kYGzzhZRbK+xOo=` (RFC 6455 §1.3 gives
     both).
   - `other`: sha1 `65b62528104dfc70fc98fe7d580cd9845ddcb019` → `ZbYlKBBN/HD8mP59WAzZhF3csBk=`.

   **Not an upgrade (tie-break T3).** When check 2 fails the request is not a WebSocket handshake at all
   (RFC 9110 §7.8: a server switches only when the client asked with Upgrade), so there is **no validation step**:
   step 2 is already the response. This is why `not-an-upgrade` has 2 steps and `wrong-version` has 3. Missing
   Upgrade wins over a wrong version (check 2 comes before check 5). A strict WebSocket endpoint might answer 400
   instead; the task chose a page (derived, NOTES.md).

3. **Response** (step 3, or step 2 for a plain GET):

   - all checks pass → `HTTP/1.1 101 Switching Protocols`, `Upgrade: websocket`, `Connection: Upgrade`,
     `Sec-WebSocket-Accept: <accept>`, no body (RFC 6455 §1.3, §4.2.2; RFC 9110 §15.2.2). The client compares the
     accept with its own computation (RFC 6455 §4.1); equal → phase `open`, different → the browser fails the
     connection (phase stays `http`; unreachable with this server, tested with a doctored response).
   - version → `HTTP/1.1 426 Upgrade Required`, `Sec-WebSocket-Version: 13`, `Upgrade: websocket`,
     `Connection: Upgrade`, `Content-Length: 0` (RFC 6455 §4.2.2 names 426 and the version list; RFC 9110 §15.5.22: a
     426 carries Upgrade). Phase stays `http`.
   - 400 → `HTTP/1.1 400 Bad Request`, `Content-Length: 0`. Phase stays `http`.
   - plain GET → `HTTP/1.1 200 OK`, `Content-Type: text/html; charset=utf-8`, `Content-Length: 47`, body
     `<!doctype html><title>Chat</title><h1>Chat</h1>` (47 bytes, checked by the test). Phase stays `http`.

   Rule 3: any status other than 101 means the connection stays HTTP; no frame is ever sent on it (the script is
   ignored, and the page refuses P and S with the reason).

## Frames (steps 4…)

After 101 the same TCP connection carries frames; either side may send at any time, the server without being asked
(RFC 6455 §1.2, §5). The script is a list of actions; each takes one or two steps:

| action | steps | frames |
|---|---|---|
| `push` | 1 | server → client, text 0x1, payload `{"from":"<who>","n":<k>}` (k = 1, 2, …; who = ana, marko, iva, ana, …) |
| `send` | 1 | client → server, text 0x1, payload `{"read":<k>}` (k = server messages received so far) |
| `ping` | 2 | client → server ping 0x9 (empty payload), then server → client pong 0xA with the same payload (RFC 6455 §5.5.2, §5.5.3) |
| `close` | 2 | client → server close 0x8 with code 1000, then server → client close 0x8 with 1000 (the echo); then TCP closes (RFC 6455 §5.5.1, §7.4.1) |

- **Rule 5, masking**: client → server frames are masked (MASK bit 1, a 4-byte masking key, payload XORed with the
  key byte `i mod 4`), server → client frames are not (RFC 6455 §5.1, §5.3). Masking keys, in order of client frames:
  `37 fa 21 3d` (the RFC 6455 §5.7 example), `5c 0e 92 61`, `a3 47 1b d8`, `08 c6 7f 24`, then again from the first.
  Check: "Hello" masked with `37 fa 21 3d` is `7f 9f 4d 51 58` (RFC 6455 §5.7). Simplification: a real client takes a
  new unpredictable key for every frame (RFC 6455 §5.3); the sim cycles a fixed list to stay deterministic, and the
  `send` caption says so.
- **Frame bytes** (RFC 6455 §5.2): byte 0 = `0x80 | opcode` (FIN = 1, no fragmentation), byte 1 =
  `(MASK << 7) | length` (every payload here is under 126 bytes), then the masking key if masked, then the payload.
  E.g. the first push is `81 14` + 20 payload bytes; in `ping-pong-close` the ping is `89 80 37 fa 21 3d`, the pong
  `8a 00`, the client's close (the second client frame, so the second key) `88 82 5c 0e 92 61 5f e6` (`03 e8` XOR
  `5c 0e`) and the echo `88 02 03 e8`.
- **Rule 6, opcodes**: text 0x1, binary 0x2, close 0x8, ping 0x9, pong 0xA. Binary is in the legend's list only
  (no action sends one). A ping is always followed by its pong: the two steps are planned together.
- **Rule 7, closing**: after the client's close the phase is `closing`; after the server's echo it is `closed` and
  the TCP connection is gone. Nothing is sent after a close: later actions are dropped from the plan (tie-break T4).
- **Times**: the k-th push is at `max(prev + 1, PUSH_T[k])` with `PUSH_T = [1, 2, 7, 11, 12, 16, 19, 20, 24, 27,
  30, 31, 35, 38, 40, 43, 47]` (made up; the first three are the task's 1, 2, 7 s); `send`, `ping` and `close` are at
  `prev + 1`; a pong and a close echo are at the time of the frame they answer.

## Polling comparison (rule 8)

The strip shows the server's text messages so far (t₁, t₂, …) delivered two ways:

- WebSocket: each arrives at its own t (wait 0), with no request.
- Polling every I s (`pollInterval`, 1–10, default 5): the client asks at I, 2I, 3I, … up to the poll that
  delivers the last message; a message at t is delivered by the first poll at time ≥ t, i.e. at `ceil(t / I) · I`
  (tie-break T5: a message at exactly a poll time is in that poll). Each poll is a request
  `GET /chat/messages?after=<last n received>` and a response with the messages it delivers (an empty list when none).
- Shown: per message its wait (`arrival - t`), the number of requests and of empty ones, and the teaching
  simplification that a message waits on average I / 2 (the mean of a uniform wait in [0, I)).
- `server-push`, I = 5: messages at 1, 2, 7 s arrive at 5, 5, 10 s (waits 4, 3, 3 s), 2 requests, 0 empty.
  I = 1: 1, 2, 7 (7 requests, 4 empty). I = 10: 10, 10, 10 (1 request). I = 3: 3, 3, 9 (3 requests, 1 empty).

## Params

| key | control | values | default |
|---|---|---|---|
| `version` | choice | `13`, `8` | `13` |
| `missingUpgrade` | toggle | | off |
| `pollInterval` | range | 1–10 s, step 1 | 5 |
| `key` | choice | `rfc`, `other` | `rfc` (added: shows that the accept follows the key) |
| `script` | none (page state, kept as `?acts=`) | space-separated actions | `''` |
| P | button, key P | queue a server push at the next step | |
| S | button, key S | queue a client text message at the next step (added: frames both ways) | |

**Queueing (tie-break T6).** Pressing P or S at step n keeps the actions whose first step is ≤ n (a ping whose pong
is still to come stays whole), drops the later ones, and appends the new action. The caption says where it lands
(after the handshake, after the pong, or at the next step) and how many later actions were dropped. Before 101 the action lands after the
handshake. It is refused, with the reason in the caption, when the handshake does not end in 101, after a close, or
when the run would pass 20 steps.

## Presets

| id | params | steps | check |
|---|---|---|---|
| `rfc-handshake` | defaults | 3 | key `dGhl…ZQ==` → accept `s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`; 101 |
| `server-push` | script `push push push` | 6 | frames at t = 1, 2, 7 s, all server → client, unmasked; polling (5 s): 5, 5, 10 s |
| `ping-pong-close` | script `ping close` | 7 | ping (masked) → pong → close 1000 (masked) → close 1000 → phase `closed` |
| `wrong-version` | version `8` | 3 | validation fails at Version; 426 with `Sec-WebSocket-Version: 13`; phase `http`; no accept |
| `not-an-upgrade` | missingUpgrade on | 2 | no validation step; 200 page; phase `http` |

Default params give 3 steps (`sim.json` `steps`: 3).

## State

`{ n, t, phase, request, response, checks, decision, accept, clientCheck, frames, serverMsgs, polling, log, event }`
(the task's shape plus `t`, `checks`, `decision`, `clientCheck`, `serverMsgs`, `log`, `event`). `frames[]`:
`{ n, t, dir: 'c2s'|'s2c', opcode, masked, maskKey, payload, bytes }`.

## Legend and marks

HTTP messages as text cards (start line, header fields, empty line, body: the bands of `http-exchange`); frames as
small chips with the opcode name and value, a mask icon on client frames; the connection band changes from HTTP to
WebSocket at 101. "Changed" marks: the new chart row; at step 1 the request's Upgrade, Connection, Key and Version
lines; at step 2 the failing check (or every check) and the accept panel's rows; at step 3 the status line and
`Sec-WebSocket-Accept` or `Sec-WebSocket-Version`; then the frame card.
