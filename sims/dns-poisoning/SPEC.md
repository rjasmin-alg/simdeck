<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# dns-poisoning: specification

One concept: **forged answers race the real one; the transaction ID and a random source port decide how often a
forger can win.** Task `docs/tasks/w3/dns-poisoning.md`, catalogue `inet-dns-poisoning`. Stepper, kit view K1
(message sequence chart). Model `sim.js`; tests `sim.test.js`; words `strings.js`.

## Scene

Four lanes, left to right: **client** (C, 192.168.1.5), **caching resolver** (R, 192.168.1.99), **forger** (F,
off path: it never sees the query), **authoritative server** (A, `ns1.grafo.hr` 203.0.113.53). The forger sits between
R and A so the genuine answer travels on the long arrow and the forged bundle on the shorter one (task, "Scene").
Addresses as in `dns-resolution` (URM ch14 Primjer 1 for the client and resolver; the rest documentation ranges).
The forged address 198.51.100.66 is invented.

## Parameters

| key | kind | values | default |
|---|---|---|---|
| `entropy` | choice | `id` (ID only, fixed port 53) / `idport` (ID + random source port) | `id` |
| `forgedPerRace` | range | 1–1000 | 100 |
| `ttl` | choice | 300 / 3600 / 86400 s (TTL of the genuine record) | 3600 |
| `dnssec` | toggle | the resolver validates; the zone `grafo.hr` is signed | off |
| `lucky` | toggle | demo: one forged answer is assumed to match | off |
| `later` | toggle | a sixth step: the client asks again 60 s later | off |
| `seed` | range | 1–99 (`Simdeck.rng`) | 7 |

## Rules

1. **Acceptance.** The resolver accepts an answer only if all four match the outstanding query: the question (name,
   type, class), the transaction ID, the source address (the server it asked), and the destination port (the
   query's source port). One mismatch and the answer is discarded. *RFC 5452 §3 (four conditions), §9.1 (MUST
   match, a mismatch is invalid).* The off-path forger gets the question and the source address right by choice
   (it picks the name it wants to poison and writes the server's address as the sender; RFC 5452 §4.2, §4.4) and
   the destination port right when it is fixed (53, §4.5); it must guess the ID, and the port when that is random.
   Simplified: the class is always IN, and the destination *address* (§3 condition 4, §9.1) is the resolver's own,
   which any answer that reaches it has; so the model compares the four fields the page shows.
2. **First match wins** (tie-break). Of several matching answers the first to arrive is accepted and the query is
   closed; every later answer for it, the genuine one included, is discarded. *RFC 5452 §3 "In general, the first
   response matching these four conditions is accepted", §4.6 "no further responses are generally accepted".*
3. **Odds.** The guessing space is N = IDs × ports: 65,536 with the ID only (one known port), 65,536 × 64,512 =
   4,227,858,432 ≈ 4.2 × 10⁹ with a random port from 1024–65535. k forged answers with k distinct guesses match
   with probability P = min(k, N) / N per race (tie-break: k ≥ N gives P = 1, never more). Expected races to the
   first match 1 / P (the mean of a geometric distribution). *RFC 5452 §4.3 (16-bit ID, 65,536), §4.5 (64,512 ports
   when ports below 1024 are unavailable), §7.2 (P_s = D·F / (N·P·I), here D = 1 and one authoritative server).*
4. **TTL limits races.** While a genuine answer is cached there is no query and so no race; the next race can open
   only when the entry expires (one race per name per TTL; tie-break: an entry with 0 s left is expired, as in
   `dns-resolution`). A forged answer that wins is cached for the TTL it carries (86,400 s here, chosen by the
   forger), and later queries are answered from it for that long. *RFC 5452 §4.1 ("a short TTL makes spoofing far
   more viable"), §7.2 (A = T / TTL attempts).* The TTL protects one cached name only: queries for names not yet
   cached open a new race each, so the effective TTL falls to about 0 and only the random port helps (§7.2 last
   paragraphs, §8.1). The page says so in its explanation, without the mechanics (out of scope).
5. **DNSSEC validation.** With validation on, an answer for the signed zone must carry a valid signature (RRSIG).
   A forged answer that matches rule 1 fails it: the resolver returns SERVFAIL (RCODE 2) to the client and does not
   cache the forged record. The query was closed by that answer, so the genuine answer arriving after it is
   discarded too *(check: implementations may retry on a bogus answer; the task asks for SERVFAIL)*. Without a
   match, the genuine answer validates and is cached. Validation stops acceptance, not the race. *RFC 4035 §5.5
   ("MUST return RCODE 2"), §4.7 (a BAD cache is optional and never answers validating clients).*

## Steps

One race, five steps (six with `later`):

| n | what happens | `changed` |
|---|---|---|
| 0 | the client asks the resolver for `www.grafo.hr A`; the cache is empty | — |
| 1 | the resolver sends the query to A: question, ID (drawn), source port (53 or drawn from 1024–65535) | `id`, `port` |
| 2 | k forged answers arrive from F, one bundle (1–39 ms) | `forged` |
| 3 | the resolver checks the four fields of the bundle: matched or all discarded; with DNSSEC a matching forged answer fails validation | `question`, `from`, `port`, `id` (and `sig`) |
| 4 | the genuine answer arrives at 40 ms: accepted (and validated with DNSSEC) when the query is still open, else discarded | `real` |
| 5 | the resolver answers the client and caches the accepted record with its TTL (genuine `ttl`, forged 86,400 s), or SERVFAIL and nothing cached | `cache` |
| 6 | (`later`) 60 s later the client asks again: a valid cache entry answers with no query and no race; an empty cache would need a new race | `again` |

Outcome draw (seeded): `r = Simdeck.rng(seed)`; ID = `r.int(65536)`; port = 53 or `1024 + r.int(64512)`; `u = r()`;
matched = `lucky || u < P`; the winning forged answer's number = `1 + r.int(k)`; three example forged guesses that
differ from the real ID (and port) are drawn after. The probability is shown next to every outcome.

## Presets and expected numbers

Numbers checked with an independent script (Python `fractions`) before the model was written.

| # | id | params | P per race | expected races | outcome |
|---|---|---|---|---|---|
| 1 | `id-only` | id, k 100, seed 7 | 100 / 65,536 ≈ 0.153 % | ≈ 655 | genuine accepted |
| 2 | `random-port` | idport, k 100, seed 7 | 100 / 4.23 × 10⁹ ≈ 2.37 × 10⁻⁸ | ≈ 4.2 × 10⁷ | genuine accepted |
| 3 | `ttl-limits-races` | id, k 100, TTL 3600, `later` | as 1 | 655 × 3600 s ≈ 27.3 days; with a random port 4.23 × 10⁷ × 3600 s ≈ 4,823 years (365.25-day years) | step 6 from the cache |
| 4 | `dnssec-on` | id, k 100, `dnssec`, `lucky` | as 1 | as 1 | forged matches, fails validation, SERVFAIL, nothing cached |
| 5 | `forged-wins` | id, k 100, `lucky`, `later` | as 1 | as 1 | forged accepted, cached 86,400 s; step 6 answers the forged address from the cache |

Other figures shown: TTL 300 s → 655 races ≈ 2.3 days (ID only); TTL 86,400 s → ≈ 655 days.
The task's 4.3 × 10⁹ and 4,900 years are 2³² (16 port bits); this page uses the RFC's 64,512 ports (NOTES.md).

## Out of scope

On-path attackers, how forged traffic is produced, birthday variants (D > 1), several authoritative servers (N > 1),
0x20 case randomisation, DNS cookies (task).
