<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# adsb-frame: spec

One concept: **Mode S frame fields, CPR position.** Task `docs/tasks/w3/adsb-frame.md`, catalogue `ham-adsb-frame`
(§4.10). The student steps through one 112-bit ADS-B frame (or one even/odd pair) field by field.

## Scene

- **Frame strip** (one per frame): 112 columns. Row 1 the 28 hex digits, each over its 4 bits; row 2 the bits;
  row 3 the field bands DF (5) | CA (3) | ICAO address (24) | ME message (56) | PI parity (24), each with its label
  and, once decoded, its value; row 4 the subfields of ME for the frame's type code (below). The bits of the field
  read in this step are outlined; decoded fields are filled with their band colour; a flipped bit has a ✕ over it.
- **Working panel** (left, under the strips): one line per decoded item, the arithmetic written out
  (TC = 00100₂ = 4, 001011 = 11 → K, Q = 1 → 1560 × 25 − 1000 = 38 000 ft, j = ⌊59 · … − 60 · … + ½⌋ = 8, …).
- **Right panel:** for identification frames the 64-character table (4 × 16) with the characters read so far
  marked by their position in the callsign; for position frames a map box (lat 45°…57° N, lon 3° W…13° E,
  equirectangular) with the CPR zone lines (even solid, odd dashed), the zone j band, the two candidate latitudes,
  the longitude zones of the decoded NL, and the decoded point.

Positions of bits are 1-based over the whole frame (bit 1 = first bit on the air), as in the book.

## Rules (with sources)

Sources: J. Sun, *The 1090 Megahertz Riddle*, 2nd ed., TU Delft OPEN (licence CC BY 4.0 *(check)*), chapters
"ADS-B basics", "Aircraft identification", "Airborne position" (cited below as **[Sun]**); ICAO Annex 10 Vol. IV
and RTCA DO-260B for the formats *(check: not read here, cited through [Sun])*.

1. **R1 Frame layout** [Sun, ADS-B basics]. DF = bits 1–5, CA = 6–8, ICAO = 9–32 (24-bit aircraft address,
   written as 6 hex digits), ME = 33–88, PI = 89–112. DF 17 = ADS-B extended squitter. Any other DF: the page says
   "not an extended squitter" and decodes nothing more: later steps reveal nothing but the parity, and the verdict is
   reject (unreachable in the presets; unit-tested at step level with a DF 18 frame).
2. **R2 Type code** [Sun, ADS-B basics]. TC = ME bits 1–5 (frame bits 33–37). 1–4 identification, 9–18 airborne
   position with barometric altitude. Other TCs (velocity 19, GNSS altitude 20–22, …) are out of scope: the model
   reports `other` and stops decoding ME.
3. **R3 Identification** [Sun, Aircraft identification]. ME bits 6–8 (frame 38–40) are the aircraft category
   (not decoded here). ME bits 9–56 (frame 41–88): 8 characters of 6 bits, each an index into
   `#ABCDEFGHIJKLMNOPQRSTUVWXYZ##### ###############0123456789######` (index 0 `#`, 1–26 A–Z, 32 space,
   48–57 0–9, every other index `#` = not used). Trailing spaces are padding: the callsign shown is the 8
   characters with trailing spaces removed.
4. **R4 Altitude** [Sun, Airborne position]. TC 9–18: ME bits 9–20 (frame 41–52), 12 bits. Q bit = 8th of them
   (frame bit 48). Q = 1: remove it, the remaining 11 bits are N, altitude = N × 25 − 1000 ft. Q = 0 (Gillham
   code, 100 ft steps) is out of scope: the model reports `null` with `q: 0` (unit-tested; no preset).
   ME bits 6–7 surveillance status and bit 8 (NIC supplement) are shown as labelled, not decoded.
5. **R5 CPR fields** [Sun, Airborne position]. ME bit 21 (frame 53) T time flag (not used here), ME bit 22
   (frame 54) F: 0 even, 1 odd. ME 23–39 (frame 55–71) lat_cpr, ME 40–56 (frame 72–88) lon_cpr, each 17 bits,
   divided by 2¹⁷ = 131 072 to give a fraction in [0, 1).
6. **R6 Global decoding** [Sun, Airborne position]. Needs one even and one odd frame of the same ICAO address,
   received close together (within 10 s *(check)*). **Tie-break:** two frames with different addresses are no pair:
   no CPR result, reject (unit-tested). With lat_cpr_e, lat_cpr_o as fractions:
   - j = ⌊59 · lat_cpr_e − 60 · lat_cpr_o + ½⌋;
   - lat_e = (360 / 60) · ((j mod 60) + lat_cpr_e), lat_o = (360 / 59) · ((j mod 59) + lat_cpr_o), where
     `mod` is the non-negative remainder (j may be negative in the southern hemisphere);
   - **tie-break:** a latitude **≥ 270** gets 360 subtracted (exactly 270 → −90);
   - NL(lat) = ⌊2π / arccos(1 − (1 − cos(π / (2 · 15))) / cos²(π · lat / 180))⌋, with NL(0) = 59,
     NL(±87) = 2 and NL = 1 for |lat| > 87 [Sun, the NL function; DO-260B *(check)*];
   - **tie-break:** if NL(lat_e) ≠ NL(lat_o) the two frames lie in different longitude-zone bands: no position,
     wait for another pair (the result says so; unit-tested, no preset).
7. **R7 Longitude** [Sun, Airborne position]. The newer frame decides: lat = lat of the newer frame;
   m = ⌊lon_cpr_e · (NL − 1) − lon_cpr_o · NL + ½⌋; n = max(NL − i, 1) with i = 0 if the newer frame is even,
   1 if odd; lon = (360 / n) · ((m mod n) + lon_cpr of the newer frame); **tie-break:** lon **≥ 180** gets 360
   subtracted (exactly 180 → −180).
8. **R8 Parity** [Sun, ADS-B basics, the CRC section]. CRC-24 with generator polynomial 0x1FFF409 (25 bits,
   `1111111111111010000001001`), long division over all 112 bits; remainder 0 = no error detected. In DF 17 the
   PI field is pure parity (no address overlaid), so the remainder of a correct frame is 0. Any nonzero remainder:
   the frame is rejected (no error correction here). Every single-bit error gives a nonzero remainder (unit-tested
   over all 112 positions).
9. **R9 Verdict.** Accept when DF = 17 and remainder = 0, otherwise reject. For a pair, both frames must pass, they
   must be one aircraft's, and NL must match (R6); otherwise reject.

## Presets and expected numbers (checked with a script before coding; `sim.test.js` repeats them)

| # | id | frames | result |
|---|---|---|---|
| 1 | `identification` | `8D4840D6202CC371C32CE0576098` [Sun] | DF 17, CA 5, ICAO 4840D6, TC 4, chars `KLM1023␠` → callsign KLM1023, remainder 0, accepted |
| 2 | `position` | even `8D40621D58C382D690C8AC2863A7`, odd `8D40621D58C386435CC412692AD6` [Sun] | both DF 17, CA 5, ICAO 40621D, TC 11, altitude bits `110000111000`, Q = 1, N = 1560 → 38 000 ft; even F 0, lat_cpr 93 000, lon_cpr 51 372; odd F 1, lat_cpr 74 158, lon_cpr 50 194; remainders 0; j = 8; lat_e = 52.25720°, lat_o = 52.26578°; NL 36 = 36; newer even: m = 0, n = 36, lat 52.25720°, lon 3.91937° |
| 2′ | `position`, newer = odd | same pair | lat 52.26578°, n = 35, lon 3.93891° (derived with the same rules; [Sun] gives the even-newer result *(check)*) |
| 3 | `bit-error` | preset 1 with frame bit 46 flipped: `8D4840D62028C371C32CE0576098` (derived) | first character 001010 = J → "JLM1023", remainder 0x2B705A, rejected |

Bit 46 is the last bit of the first character: the flip turns K into J, a believable callsign, which only the parity
catches.

Receive order: in preset 2 the odd frame is received first and the even one second when `newer = even` (as in
[Sun], where t_even > t_odd); `newer = odd` swaps them. Frames are drawn and decoded in receive order.

## Steps

One step reveals and decodes one field (or one CPR sub-step):

- **identification / bit-error (7):** 1 DF, 2 CA, 3 ICAO, 4 TC, 5 callsign (all 8 characters), 6 PI (remainder),
  7 verdict.
- **position (14):** first frame received: 1 DF + CA + ICAO, 2 TC, 3 altitude, 4 F + lat_cpr + lon_cpr, 5 PI;
  second frame: 6 DF + CA + ICAO (same address), 7 TC + altitude, 8 F + lat_cpr + lon_cpr, 9 PI; then
  10 j, 11 lat_e and lat_o, 12 NL check, 13 longitude (m, n, lon), 14 result on the map.

`sim.json` `steps` = 7 (the default preset).

## Params

- `frame`: select of the three frames (identification, position, bit-error); `resets`.
- `newer`: choice even / odd, shown only for `position`; which frame arrived last. Changing it reorders the strips,
  so it `resets` too.

## Legend

Field bands (shape: labelled band under the bits), decoded field (filled), bit currently read (outlined), flipped bit
(✕), CPR zone lines (even solid, odd dashed), changed in this step (kit highlight).

## Out of scope

The 1090 MHz PPM physical layer, velocity messages, surface position, local CPR decoding (with a reference position),
Gillham altitude (Q = 0), Mode A/C, receiving hardware and software, error correction.
