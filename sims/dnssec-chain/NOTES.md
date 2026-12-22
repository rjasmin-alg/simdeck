<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# dnssec-chain: notes

New stepper (task `docs/tasks/w3/dnssec-chain.md`, catalogue `inet-dnssec-chain`, wave 3). There is no kit
"decision path" view, so the page draws the zones, links and checks in HTML. Rules and expected numbers: `SPEC.md`.

## Decisions

- **Check order (deviation from the task's wording, not its numbers).** The task's per-zone check (3), "the parent's
  DS matches the child's KSK and the DS RRset is signed by the parent's ZSK", is split: the DS set's existence and
  signature are checked in the parent (checks 3 and 5), the digest match together with the child's DNSKEY set
  (checks 4 and 6). This is the only order that gives the task's step counts (`ksk-rollover-mismatch` 6,
  `unsigned-child` 5, the others 7), and it is the order of RFC 4035 §5.2 and the task's rule 2 ("a zone's DNSKEY
  RRset must be signed by a key whose digest is in the parent's DS RRset"). The task's example caption is used at
  check 6 of `secure`, where both its halves have been checked.
- **`tamper` is a toggle with key T**, not a bare button: the task's "button `tamper-answer` (key T)" would leave
  the student no way to see whether the answer is currently changed. The toggle shows its state, T flips it
  (`def.keys`), and a second T restores the answer.
- **`dsProof` toggle added** (default on, enabled only with `removeDs`), so rule 5's tie-break (an absent DS without
  a denial proof is bogus, not insecure) is reachable on the page and not only in the tests. NSEC/NSEC3 internals
  stay out: the proof is one flag.
- **Param tie-break:** `removeDs` wins over `dsMismatch` (no DS, nothing to mismatch); the page disables
  `dsMismatch` while `removeDs` is on.
- **Inside one check the times come before the signature** (RFC 4035 §5.3.1 before §5.3.3): expired + tampered
  reports `expired`, with its own caption saying so.
- **Insecure + tampered** delivers the changed address without AD, and the caption says so: an unsigned zone is not
  protected. That is the strongest answer to "an unsigned zone is an error" (it is not, but it is unprotected).
- **Fixed clock.** The resolver's clock is `2026-12-21 10:00 UTC` and every RRSIG runs 2026-12-14 → 2027-01-11
  (`expireSig`: expired 2026-12-20). The model never reads a real clock. Dates on the page are ISO (data, the same in
  both languages).
- **Key tags** are illustrative except the root KSK's: 38696 is the KSK-2024's tag
  (recomputed from https://data.iana.org/root-anchors/root-anchors.xml). It signs the root's DNSKEY set: `. DNSKEY`
  asked of k.root-servers.net on 2026-12-22 gave an RRSIG with key tag 38696. `grafo.hr` KSK 31406 is the
  task's caption; 48213 the rolled key. Algorithms are kept in the state (8 root, 13 others) but not shown.
- **Names:** zone boxes show FQDNs with the final dot (`hr.`, `grafo.hr.`); captions drop it (`hr`, `grafo.hr`) so a
  sentence never ends in `hr..`. The root stays `.`.
- **Legend** has six items (KSK, ZSK, passes, fails, insecure, changed). The two link styles are labelled in words
  on the stage ("karika vrijedi", "karika je pukla"), and with them in the legend the header wrapped to two rows.
- **No configuration line on the page.** The book's `dnssec-validation yes;` is a directive of one product; by
  "concepts, not tools" the page says "validating resolver" only.
- **Reuse from `dns-resolution`:** the zone walk root → TLD → authoritative and the zone names are the same; no model
  code was shared (that sim's model is message and cache logic, which this one does not need). `world()`,
  `plan()` and `runCheck()` are pure functions over plain data, promotable to `models/` if another DNSSEC page comes.

## Deviations from the task

- Check order split, `tamper` as a toggle, `dsProof` added (above).
- State fields: `ds` carries `present`, `proof` and its own `sig`; signatures carry `inception`; checks carry `n`,
  `child`, `reason`; `cur` and `response` added. The task's fields are all there.

## Sources

- Task file, model and presets.
- UL ch19 "Vlastiti poslužitelj imena" → "Šire o temi" (RFC 9364, the `aa` remark: `aa` says who claims to be
  authoritative, not whether the claim is true); UL ch21 "TLS i certifikati" (*lanac povjerenja*, *sidro
  povjerenja*).
- RFC 9364; RFC 4033 §2, §3.1; RFC 4034 §3.1.5, §3.2, §5; RFC 4035 §3.2.3, §4.3, §5.2, §5.3.1, §5.3.3, §5.5.

## Checks

- Numbers: an independent Python hand model of the check order (scratch, not kept) gave secure 7/secure,
  tampered 7/bogus, expired 7/bogus, unsigned 5/insecure, rollover 6/bogus, no proof 5/bogus, tamper + unsigned
  5/insecure before the JS model was written; the model agrees (`sim.test.js`, presets and rule tests).
- Page sweep: every step of five param combinations in both languages, no console errors, no empty caption or
  stray placeholder, no page scroll at 1920×1080; each preset's last step looked at in both languages.
- Fresh review (a separate agent read the code against SPEC.md, checked the DNSSEC facts, ran 41 single mutations of
  `sim.js` and drove the page in both languages): model, numbers and facts confirmed (root KSK-2024 tag 38696, alg 8;
  inclusive validity window; SERVFAIL for bogus; AD only for secure). Fixed from it: "zone .." at the end of the
  Croatian check-4 caption (the parent's ZSK tag now ends the clause); a disabled `dsMismatch` still drew the rolled
  KSK while `removeDs` was on; check labels that stated what the result could contradict are now questions; the term
  order in the Croatian explanation (*validating resolver*, *bogus*, *insecure* first, Croatian in parentheses); the
  time-before-signature tie-break is called a model choice (RFC 4035 lists the conditions without an order); RFC 4033
  §5 replaced by RFC 4035 §5 with RFC 4033 §2/§3.1 for the terms *(check)*; a redundant line in the DNSKEY check.
  New tests for three mutations that survived (DS set signed by the child's key, DS set signed by the parent's KSK is
  accepted, the rollover with `removeDs`); each now fails when broken. Left as equivalent mutants: the root DNSKEY
  vouched by its own KSK instead of the anchor (check 1 already stops a mismatch), a proof flag on a present DS.
- `npm run gate -- dnssec-chain`: passes; screenshots 1920×1080 light, dark, grayscale and 375×812 in both languages
  reviewed.

## Checked

- A missing DS without a denial proof is bogus: RFC 4033 §5 lists under Bogus "data missing that the relevant NSEC RR
  says should be present" (https://www.rfc-editor.org/rfc/rfc4033.txt), and RFC 4035 §5.2 accepts the absence only with
  an authenticated NSEC (https://www.rfc-editor.org/rfc/rfc4035.txt).
- Two keys per zone are usual, not required: validators make no distinction between a KSK and a ZSK (RFC 6781 §3.1,
  https://www.rfc-editor.org/rfc/rfc6781.txt).

## Unchecked *(check)*

- Croatian "neispravno / nezaštićeno" for *bogus / insecure* (the task's proposal).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| chain of trust | lanac povjerenja | UL ch21 (the glossary has it under "certificate chain") |
| signature | potpis | UL ch21 |
| key signing key (KSK) | ključ za potpisivanje ključeva | the task |
| zone signing key (ZSK) | ključ za potpisivanje zone | the task |
| validating resolver | rezolver koji provjerava | the task |
| bogus / insecure | neispravno / nezaštićeno *(check)* | the task |
| denial of existence | dokaz nepostojanja | simdeck |

## Shared requests

- **Kit: a decision path view** (catalogue §7.2). Fourth sim to draw one by hand (after `lnx-selinux-decision`,
  `lnx-netfilter-path`, `email-auth`). Needed here: numbered check boxes with a result (✓ / ✕ / ○ / waiting / not
  checked, by border style and symbol), grouped beside the thing they read, and a vertical "link" between groups
  with a state (holds / broken / none / waiting).

## Time

Start 2026-12-21 06:36, first gate pass 06:46, review fixed and status ready 07:00: about 25 min.
