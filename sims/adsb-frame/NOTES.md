<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# adsb-frame: notes

Task `docs/tasks/w3/adsb-frame.md`, catalogue `ham-adsb-frame` (§4.10). Rules, numbers and presets: `SPEC.md`.
A new native stepper, one field (or one CPR sub-step) per step.

## Decisions

- **Steps per preset come from the model** (`steps(p)` = the length of the step plan): identification 7, position
  14, bit-error 7, as the task lists them. `sim.json` `steps` is 7, the default preset.
- **Position preset, 14 steps.** The task's "both frames' fields" is split as: first frame received DF+CA+ICAO, TC,
  altitude, F+lat+lon, PI (5); second frame DF+CA+ICAO, TC+altitude, F+lat+lon, PI (4); then j, latitudes, NL,
  longitude, result (5). The identification preset shows DF, CA and ICAO as three steps; the position preset reads
  them together, because they were taught there.
- **Receive order.** Frames are drawn and decoded in the order received; the newer frame is received second. With
  `newer = even` (the book's case: t_even > t_odd) the odd frame is on top. `newer` resets the demo because it swaps
  the strips.
- **Bit-error preset flips frame bit 46**, the last bit of the first character: K (001011) becomes J (001010), so the
  callsign reads JLM1023, a believable flight, and only the parity (remainder 0x2B705A) catches it. The ✕ over the
  bit is shown from step 0 (the viewer's knowledge; the caption says the receiver does not know which bit).
- **State shape.** The task's single `decoded` object cannot hold two frames' fields, so each frame keeps its own
  `shown` (the fields revealed so far: df, ca, icao, tc, callsign, alt, f, lat, lon, pi) and `decoded` holds only the
  pair's CPR results (j, latEven, latOdd, nlEven, nlOdd, nlOk, nl, m, n, lat, lon). `crcRemainder` is each frame's
  `shown.pi`. `cursor` is `{ frame, op }`, plus `reads` (the bit ranges outlined), `changed`, `done` and `verdict`.
- **Not decoded, shown as labelled:** ME category (TC 1–4, bits 38–40), surveillance status, NIC supplement and the
  T flag (TC 9–18). They appear as muted subfield bands with `·` or their abbreviation.
- **Q = 0 altitude** (Gillham code) and other type codes are out of scope: the model returns `null` and the page says
  "not decoded here". No preset reaches them; tests do.
- **NL mismatch** ("wait for another pair") is unit-tested with a constructed pair on both sides of the 36/35 boundary
  at ≈ 53.095°; no preset shows it, as the task lists only three presets. Writing the test showed why the pair must
  be close: frames more than ≈ 0.05° of latitude apart give the wrong j, which is what the "within 10 s" rule guards.
- **The working panel** lists one line of arithmetic per decoded item. For the position preset it shows the current
  frame's lines while frames are read, then the CPR lines; the frames' values stay in their bands.
- **Right panel:** the 64-entry character table (identification, bit-error) with the read characters filled and
  numbered by position; the CPR map (position): lat 45–57°, lon −3…13°, equirectangular and not to scale, even zone
  borders solid (c1), odd dashed (c2), the zone-j band, the two latitude marks, the longitude zones once NL is known,
  and the point. No coastline (it would need map data).
- **Colour is never alone:** fields have labels, decoded fields are filled and carry their value, the bits being read
  are outlined, the flipped bit has a ✕ and a wavy underline, odd zone lines are dashed, accept/reject badges carry
  ✓/✕ and a dashed border for reject. Checked in the grayscale screenshot.
- **Numbers:** decimal comma in Croatian; the altitude bits are written with the Q bit in brackets
  (`1100001[1]1000`).
- **A placeholder used twice in one string renders once** (the page passes one DOM node per placeholder; inserting
  it twice moves it). Found in the screenshots (`n = ;`); fixed with `{n2}`.
- **`.sd-ctl[hidden]`** needed a page rule (`display: none`): the kit's `.sd-ctl { display: flex }` wins over the
  `hidden` attribute that `visible:` sets. Other sims carry the same line (`accelerated-charge`, `ari-*`).
- **Preset hints say what the preset shows**, not the answer.
- **Review** (a fresh reviewer, 2026-12-21): every preset number re-derived independently from the formulas and
  matched. Fixed from the review: a non-DF-17 frame now stops after DF (it still revealed CA, ICAO and TC); a pair
  needs one ICAO address; the verdict badges are marked new at the position result; "zones of 10°" not "10.00°";
  a tautological assert replaced. Tests added for every mutation that survived the first round (Q-bit position,
  inner spaces in a callsign, negative m via a round-trip grid, mod of −60, the pair verdict with a bad frame, an NL
  mismatch or two addresses, the step plan's changed and read fields, ICAO zero padding, TC 0 and TC 19). Mutation
  runs: 38 rule-breaking edits, all caught.

## Deviations from the task

- State shape (see Decisions): per-frame `shown` instead of one `decoded`; `crcRemainder` per frame.
- Legend: "changed" uses the kit highlight; the decoded field legend uses one series swatch (c3), not every band
  colour.
- The task's caption is split across two steps: step 4 (type code 4: identification) and step 5 (six bits at a time
  give K, L, M, 1, 0, 2, 3: flight KLM1023), each with one more sentence (the ME layout; the callsign is not the
  address).
- Captions write Croatian terms with the English in parentheses where the task does ("kod vrste (type code)"); the
  explanation follows the term rule (English in italics, Croatian in parentheses).

## Sources

- J. Sun, *The 1090 Megahertz Riddle: A Guide to Decoding Mode S and ADS-B Signals*, 2nd ed., TU Delft OPEN
  (mode-s.org/1090mhz), chapters "ADS-B basics", "Aircraft identification", "Airborne position": the frame layout,
  type codes, the character table, the altitude rule, CPR global decoding with NL, the CRC; the three example frames.
  No local copy: the rules are as the task states them and the numbers were checked with a script
  (`sim.test.js` repeats every one). Credited in `sim.json` `credits` and on the page (explanation).
- URM book ch. 07 (`uvod-u-racunalne-mreze/book/chapters/07-podatkovni-sloj.md`), "Građa Ethernet okvira": "okvir",
  "provjera ispravnosti okvira (FCS)", for the parity analogy in the explanation.
- Catalogue seed `intercept`: not opened; ideas only, nothing copied.

## Unchecked *(check)*

- ICAO Annex 10 Vol. IV and RTCA DO-260B for the formats: not read; every rule is cited through the book.
- The NL closed formula's fixed points (NL(0) = 59, NL(±87) = 2, NL = 1 above 87°) and the table boundary at
  10.4704713°.

Settled (audit 2026-12-22):

- The book's licence is CC BY-NC-SA 4.0, not CC BY 4.0 as the task says (https://mode-s.org/1090mhz/: "under
  CC BY-NC-SA-4.0 license"). Whether the example frames may stay under it is the owner's decision.
- How often messages go out (airborne: position 2 Hz, velocity 2 Hz, identification 0.2 Hz):
  https://mode-s.org/1090mhz/content/ads-b/1-basics.html, table of transmission rates.
- "Two position messages that are received within 10 seconds":
  https://mode-s.org/1090mhz/content/ads-b/3-airborne-position.html.
- The odd-newer result (52.26578°, 3.93891°) and the bit-error remainder 0x2B705A, both derived here, recomputed
  independently.

## Term pairs

Missing from `kit/glossary.js` (written out in both tables for now):

| en | hr | note |
|---|---|---|
| type code | kod vrste | task's term *(check)* |
| aircraft address | adresa zrakoplova | task's term *(check)* |
| compact position reporting (CPR) | kompaktno kodiranje položaja | task's term *(check)* |
| extended squitter | proširena poruka | own; no Croatian source |
| callsign | pozivni znak | radio usage |
| latitude / longitude | geografska širina / dužina | |

Used from the glossary: `frame` (okvir), `parity` (paritet).

## Shared requests

- **kit:** `.sd-ctl[hidden] { display: none; }` in `kit.css`, so a param's `visible:` works without a page rule (this
  page and at least four others carry the workaround).
- **kit (minor):** `t.parts` could clone a node used by two placeholders in one string, or `checkStrings` could warn
  about a repeated placeholder.

## Time

Start 2026-12-21 08:43, done 2026-12-21 09:00 (about 17 min), one session.
