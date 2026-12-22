<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dhcp-superscope — notes

Task `docs/tasks/w3/win-dhcp-superscope.md` (thread t-0473, 2026-12-21). Stepper; the step's exchange is kit view
K1 (message sequence chart, `kit/sequence.js`), the scene above it is drawn in the page. Rules and numbers: `SPEC.md`.

## Decisions

- **Order of steps.** The task's step counts (6, 7, 7, 8, 2) do not follow from one rule (`no-secondary` has one action
  less than `superscope` but more steps). The model uses one rule for every combination: clients PC1…PC5 (until scope A
  is full), then one step per administrator action that is on (add scope B, create the superscope, add R1's secondary
  address), then the remaining clients. So the administrator reacts to the full scope, and PC6 shows the result. Steps:
  `scope-full` 6, `second-scope-alone` 7, `superscope` 9, `no-secondary` 8, `better-fix` 6. At most 13.
- **`better-fix`** is a real run, not an explanation only: param `wide` (one `/23` subnet instead) gives R1
  `10.0.30.1/23` and one scope `10.0.30.0/23`, range `10.0.30.10`–`10.0.31.14` with the exclusion `10.0.30.15`–`10.0.31.9`,
  so it has the same 10 toy addresses as A + B. PC6 then gets `10.0.31.10` as in the superscope, but with gateway
  `10.0.30.1` in its own subnet: the contrast the task asks the caption to make. 6 steps instead of 2.
- **Rule 5 (DHCPNAK)** is in the model (`answerRequest`) and tested, and the explanation says it, but no preset shows
  it: a returning client would need a lease history the scene does not have (the server must have a record to ACK,
  RFC 2131 §4.3.2 says to stay silent otherwise), and the step would grow a second exchange. Owner may want a preset.
- **One K1 row per message.** The model records each hop (client → R1, R1 → DHCP1, and back); the page draws each
  message as one arrow through R1 (a tip at R1) with the fields of the R1–DHCP1 hop (`giaddr`, `yiaddr`, option 50,
  option 003), written on the R1–DHCP1 half (the client does not send `giaddr`), plus the client's ARP for its gateway. Eight hop rows plus ARP did not fit under the scene at
  1920×1080 (the relayed DISCOVER with `giaddr` was dropped by `fit`); five rows do. The dhcp-relay sim shows the
  hops one by one.
- **The ARP row** makes rule 4 visible: answered by R1 (✓) or ✕ at R1 with "nobody answers".
- **Superscope toggle** is shown only with scope B; the model ignores it without B. With `wide` the three toggles are
  hidden and ignored.
- **Scope boxes** show the gateway (option 003), "serves / does not serve the segment" (from the model's
  `scopesFor(giaddr)`), and one cell per address with its holder; the range and the use count are the cells.
- **Reachability is recomputed every step,** so adding the secondary later fixes clients already served (tested; in
  the plan the secondary always comes before PC6).
- **Member order** decides among superscope members (A, then B). Windows' order among members is not documented here.
- MACs (`02-5A-30-00-00-0n`), R1's uplink `10.0.0.1/24` and DHCP1 `10.0.0.10` were chosen here.
- **Term rule for *superscope*:** first mention "*superscope* (nadopseg)", then *superscope* alone in italics (COMMON
  §4). For *scope* the captions use the Croatian "opseg" after the first mention, as the task's own Croatian caption
  does and as `win-dhcp-scope-options` does; the panel's preset hints are plain text, so they write "superscope-a".
- Broadcast is said in the caption, not drawn (no dashed arrows), as one arrow covers both hops and K1 has
  one line style per arrow.

## Review

A fresh reviewer read the files against SPEC.md and ran 40 mutants of sim.js: 35 killed. Of the 5 that survived, two
were not equivalent (`canTalk` without its same-subnet case; picking the scope by MAC under a superscope) and now have
tests; three are equivalent (last vs first matching scope, as scopes cannot overlap; either of the two subnet checks in
`reachable`; wide mode's k). Also fixed from it: the explanation said "renew" (a renewing client unicasts, no relay);
"segment whose giaddr is"; Croatian agreement and wording ("bolja je", "omogućuje da … služi", "izaći iz",
"Drugi opseg bez superscope-a"); the *superscope* term rule; rule 5's NAK for an address leased to another client in
SPEC; the ARP wording; the wide caption's test of the gateway's /24.

## Deviations from the task

- Step counts of `superscope` (9, task 7) and `better-fix` (6, task 2); see above.
- Param `wide` added for the `better-fix` preset.
- State: `plan`, `action`, `took` added; `msgs` per step only (the current exchange); scopes carry `id`, `exclusions`.

## Sources

- RFC 2131 §4.1 (relay, `giaddr`), §4.3.1 (address selection by `giaddr`), §4.3.2 (DHCPNAK for the wrong network,
  silence without a record). The text of §4.3.2 used here is from the RFC as recalled; `dhcp-relay` checked §4.1 and §2
  against rfc-editor.org on 2026-10-25.
- `uvod-u-racunalne-mreze` ch14 "DHCP preko granica podmreža: opcije i posrednik", "Primjer 2" (`giaddr`
  `192.168.1.113`; "posrednik"); ch09 for subnets.
- `sims/win-dhcp-scope-options/sim.js` @ 5a1c902 (address helpers, lowest free address, exclusions), copied and
  generalised from one /24 to any address; `sims/dhcp-relay` for the relay's words.
- Microsoft on superscopes (several logical subnets on one physical segment, behind a relay, when the first pool runs
  out): https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2008-r2-and-2008/dd759168(v=ws.11) and
  https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2003/cc757614(v=ws.10)
- Microsoft on the scope picked by `giaddr`; another subnet's scope "does not apply" (rule 2):
  https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn425039(v=ws.11)
- Other Microsoft behaviour: cited from memory (all *(check)* below).

## Unchecked *(check)*

- With a superscope, which member the server offers from first: the model takes member order; the scope of `giaddr`
  first is as plausible (same result in every preset) (rule 3).
- The lowest free address of a scope (shared with `win-dhcp-scope-options`).
- Scopes on one server may not overlap (rule 1 tie-break).
- Windows' answer to a request for an address on the wrong network (NAK) and to one on the right network without a
  record (silence) (rule 5).
- A host ARPs directly only for addresses in its own subnet, for others it ARPs for its gateway (rule 4).
- The Croatian term "nadopseg" for *superscope*.

## Term pairs (missing from `kit/glossary.js`; written out in both tables)

| en | hr |
|---|---|
| superscope | *superscope* (nadopseg) |
| scope | *scope* (opseg adresa) |
| multinet | više logičkih podmreža na jednom segmentu (*multinet*) |
| relay agent | posrednik (URM ch14) |
| secondary address / primary address | sekundarna adresa / primarna adresa |
| gateway | pristupnik (glossary has it) |

## Shared requests

- **kit.css:** `.sd-ctl { display: flex }` beats the `hidden` attribute that a param's `visible()` sets; worked around
  in the page CSS (`.sd-ctl[hidden] { display: none; }`) as in `win-dhcp-scope-options`.
- **K1:** none.
- **models/:** the DHCP address helpers are now copied in three sims (`win-dhcp-scope-options`, `win-dhcp-policies`,
  this one). A `models/dhcp-scope.js` with `inSubnet`, `iface`, `poolOf` (range minus exclusions), `lowestFree` would
  serve all three.

## Tags

Topic `windows-admin`, tag `dhcp`, level `advanced` (all in `tags.json`). Suggested leaf in `learn.json`: `windows` →
`dns-dhcp` → `dhcp` ("DHCP opsezi i failover"), beside `win-dhcp-scope-options`.

## Time

Start to done in one session on 2026-12-21, 03:31 to about 03:55 (wall clock): reading 5 min, spec and model with
tests 5 min, page and layout fits 7 min, review and its fixes 7 min.
