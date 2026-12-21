<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# dns-poisoning: notes

New stepper (task `docs/tasks/w3/dns-poisoning.md`, catalogue `inet-dns-poisoning`, wave 3). Drawn with kit view
**K1, message sequence chart** (`kit/sequence.js`). Rules and expected numbers: `SPEC.md`.

## Decisions

- **One race per run**, five steps (task); the `later` toggle adds a sixth: the client asks again 60 s on and is
  answered from the cache with no query (rule 4), and the caption gives the time scale for both entropies.
  `ttl-limits-races` and `forged-wins` turn it on.
- **Lane order client, resolver, forger, authoritative**, so the genuine answer travels the long arrow and the
  forged bundle the shorter one (task). The query arrow passes the forger's lifeline without a tip; the forger's card
  says "off path: sees no query".
- **The bundle is one row** with a count chip (task). The query card beside the chart compares the open query with the
  bundle field by field (question, server address, port, ID, and the signature with DNSSEC on), ✓/✗ at step 3. When no
  forged answer matches, the forged column shows one drawn guess marked "e.g."; when one matches, the winner's number.
- **The odds card shows both entropies side by side** (ID only / ID + port), the chosen one outlined and marked: the
  space, the entropy in bits, P for this bundle, the expected races (1 / P, the mean), and the time at one race per
  TTL. The task's "counter panel".
- **`lucky` toggle** ("Assume a hit", added): the task's `dnssec-on` preset needs a forged answer "forced to match",
  which no seed gives at 0.15 %. The caption then says the hit is assumed and gives the real probability. A real,
  seeded hit exists too: seed 98 with 100 forged answers (and seeds 1, 6, 52, 66, 98 with 1000); the explanation
  says so.
- **`ttl` choice** (300 / 3600 / 86400 s, added): the task's rule 4 and preset 3 depend on the TTL; 300 s shows RFC
  5452 §4.1's point that a short TTL makes spoofing more viable (655 races ≈ 2.3 days).
- **The forged answer carries TTL 86,400 s** (invented, SPEC rule 4), so `forged-wins` shows the misconception "a long
  TTL makes poisoning easier": it limits races, but a poisoned entry also lives long.
- **Times** (0 ms, forged 1–39 ms, check 39 ms, genuine 40 ms) are illustrative; RFC 5452 §4.6 assumes a window of
  about 100 ms. The reply to the client is drawn at 40 ms, after the genuine answer, in the task's step order, even
  when a forged answer was accepted at 39 ms.
- **Signature badge instead of K1's lock.** The task's legend says "lock = DNSSEC signature", but K1's `lock` draws a
  double line and a lock and means *encrypted* across the kit (`tls-handshake`); DNSSEC signs, it does not encrypt, and
  a lock would teach that misconception. The page draws a "✓ RRSIG" / "✗ RRSIG" badge (struck and dashed when invalid)
  in the arrow's fields and the query card, with its own legend swatch.
- **Fields on short arrows**: the chips of one-lane arrows (client ↔ resolver, forger → resolver) carry no field text,
  which spilled over the resolver's lifeline; the question and the guesses are in the query card. The reply's chip is
  what the client gets: the address or `SERVFAIL`.
- **Numbers**: Croatian groups thousands with a dot and uses a decimal comma (4.227.858.432; 0,153 %), English a comma
  and a point. Durations pick hours, days or years.
- **Nothing of `dns-resolution`'s model is used** (task: "soft: reuse its model"). That model walks the delegation
  tree and caches RRsets; here there is one query to one server and one cache entry. What is reused is the scene: the
  lane cards, addresses (client 192.168.1.5, resolver 192.168.1.99, `ns1.grafo.hr` 203.0.113.53, `www.grafo.hr`
  203.0.113.80), the cache row with a TTL bar, and the `rich()` helper for *English terms*. `models/` is empty, so
  nothing to promote or copy.
- The model takes the seeded generator from the kit (`Simdeck.rng` in the page, `require('../../kit/kit.js').rng` in
  node) instead of inlining mulberry32; a test checks it is the kit's.

## Deviations from the task

- **Port range 1024–65535 (64,512 ports), not 2¹⁶.** The task asked to check the exact range: RFC 5452 §4.5 gives
  64,512 options when ports below 1024 are unavailable (§7.1 "around 64000"). So N = 4,227,858,432 ≈ 4.2 × 10⁹, not
  2³² ≈ 4.3 × 10⁹; the task's caption reads "about 1 in **4.2** billion", and preset 3's random-port time is
  ≈ 4,823 years, not ≈ 4,900 (which is 2³² × 100⁻¹ × 3600 s). The choice label says "≈32 bits" (31.98).
- **Added params** `ttl`, `lucky`, `later` and a fifth preset `forged-wins` (above). Param `entropy` values are `id` /
  `idport`; labels "ID only" / "ID + port" (short, so the panel fits at 1920×1080).
- **State shape**: `entropy` is `{ ids, ports, bits }` instead of `{ txidBits, portBits }` (64,512 ports is not a
  whole number of bits); `races` is 0 before the query and 1 after; `log` holds the chart rows; `query`, `forged`,
  `check`, `open`, `valid`, `rcode`, `again` and `changed` are added.
- **Rule 5 tie-break** *(check)*: a matching forged answer that fails validation closes the query, and the genuine
  answer arriving after it is discarded, so the client gets SERVFAIL (the task's outcome). Real validators may retry on
  a bogus answer; RFC 4035 §5.5 only says SERVFAIL is returned.
- **Caption at step 0** is the task's caption with "4,2 / 4.2" (above), the source address added as the fourth
  field (the task's wording named three while step 3 compares four), and one sentence on the scene.
- **Rule 1 simplified**: the class is always IN and the destination address is the resolver's own, so the model and
  the page compare four fields (question, ID, server address, port), not the six of RFC 5452 §9.1 (SPEC rule 1).
- `now` and `races` are kept from the task's state shape; the page does not read them (`races` is 1 after step 1).

## Sources

- Task file, "Model and presets".
- RFC 5452 §3 (the four acceptance conditions; "the first response matching … is accepted"), §4.1 (TTL and windows of
  opportunity), §4.3 (16-bit ID), §4.5 (fixed port 53 or a random port; 64,512 ports), §4.6 (no further responses
  accepted), §7.1–7.2 (P_s = D·F / (N·P·I), A = T / TTL), §9.1 (MUST match; a mismatch is invalid). Read from the
  RFC Editor's text.
- RFC 4035 §5.5 ("MUST return RCODE 2", SERVFAIL), §4.7 (BAD cache, optional).
- URM ch18 "Prijetnje i napadi" ("DNS lažiranje (cache poisoning)", Pitanja 7); UL ch19 (TTL).
- `sims/dns-resolution` for the addresses and lane style.

## Checks

- Numbers: an independent Python script (`fractions`) gave 655.36 races, 27.31 days, 42,278,584 races and 4,823.0
  years (365.25-day years) at k = 100, TTL 3600, and 4,899.6 years for 2³² (the task's figure), before the model was
  written; the tests assert the same values.
- Rule tests broken on purpose, 18 mutations one at a time (each of the four match fields dropped, the type left out
  of the question, last match wins, a closed query still accepting, P uncapped, 65,536 ports, the match inverted, the
  demo toggle ignored, a cache entry valid at 0 s left, the forged answer cached with the genuine TTL, no validation, a
  bogus answer leaving the query open, step 6 always from the cache, SERVFAIL cached, example guesses equal to the real
  ID): every one fails a test.
- Page sweep: every step of every combination of entropy × DNSSEC × lucky × later × TTL (300, 86400) × seed/k (7/1,
  98/1000) in both languages, 832 states: no console errors, no empty caption, no `undefined`/`NaN`/placeholder in the
  page, no page scroll at 1920×1080.
- Fresh review (a separate agent read the code against SPEC.md and the RFC texts, broke rules and drove the page):
  model, constants and preset numbers confirmed. Fixed from it: the step-6 caption gave the random-port race count with
  the ID-only time (now both counts, each with its time); the Croatian singular form of step 2 also serves 21, 31, …
  (now neutral); the poisoned-entry caption tied its life to the genuine TTL (now: as long as the forged answer says);
  the forged signature showed ✗ before the check (now `?` until step 3); the step-0 caption named three fields (now
  four); the explanation and SPEC rule 4 now say the TTL protects one cached name only, and queries for uncached names
  open a race each (RFC 5452 §7.2, §8.1), which is why the random port is the defence. Its 14 surviving mutations
  (odds taken from the ID-only space for both entropies, the port range off by one or 0–65535, `ports` wrong in ID-only
  mode, bundle count, reply address, the demo flag, a 0-based winner, `changed` emptied, `valid` set without
  validation, `cacheLeft` negative, the example guard) now fail a test: 34 mutations in all, none survive except two
  equivalent ones (`u <= P`; comparing a class that is always IN).
- `npm run gate -- dns-poisoning`: passes; screenshots at 1920×1080 light, dark, grayscale and 375×812 in both
  languages reviewed, plus every preset at its last step.

## Unchecked *(check)*

- Rule 5's tie-break (above): whether a validator closes the query on a bogus answer or keeps waiting.
- The illustrative timings (40 ms for the genuine answer).
- Croatian "izvan puta" for *off-path* and "lažni pošiljatelj" for the forger's lane (my wording).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| cache poisoning | trovanje predmemorije | task (URM ch18 says "DNS lažiranje (cache poisoning)") |
| transaction ID | oznaka transakcije | task |
| source port randomisation | nasumičan izvorišni port | task |
| forged answer | lažirani odgovor | task |
| entropy | entropija | task |
| validation (DNSSEC) | provjera | task |
| off-path | izvan puta | simdeck (check) |

## Shared requests

- **K1: a signature mark** distinct from `lock` (which means encrypted): e.g. `sig: true | false` on a message row,
  drawing a badge on the chip, for DNSSEC (`dnssec-chain` will need it too). The page draws its own badge in `fields`.
- **Kit legend swatch** for it (`sig`): the page defines it in its CSS.

## Time

Start 2026-12-21 06:05; gate passing 06:22; review fixed, tests and gate passing and status ready about 06:50: about 45 min.
