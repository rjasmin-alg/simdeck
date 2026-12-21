<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# dnssec-chain: specification

One concept: **DS → DNSKEY → RRSIG from the root down.** A validating resolver holds one trust anchor (the root
KSK) and checks the chain of trust to the answer `www.grafo.hr A`, one check per step, top-down. The first check
that fails ends validation. Task: `docs/tasks/w3/dnssec-chain.md`; catalogue `inet-dnssec-chain` (§4.2).

## Scene

- Three zones stacked: `.` → `hr.` → `grafo.hr.` Each holds its DNSKEY RRset (a KSK and a ZSK, shown with key
  tags) and the RRSIG over that set (made by the zone's KSK). A parent also holds the DS RRset for its child and
  the RRSIG over the DS set (made by the parent's ZSK).
- The answer `www.grafo.hr. A 203.0.113.80` with its RRSIG (made by `grafo.hr.`'s ZSK).
- The validating resolver with its trust anchor (root KSK, tag 38696).
- A check list beside each zone and the answer; a link between each parent's DS and the child's KSK.

Key tags *(illustrative)*: root KSK 38696 (the root KSK-2024's tag, *(check)*), root ZSK 46441, `hr.` KSK 12804 /
ZSK 55021, `grafo.hr.` KSK 31406 (the task's caption) / ZSK 7392; after the rollover `grafo.hr.`'s KSK is 48213.
Algorithm 13 everywhere except the root's 8 (data only; algorithms are out of scope). The resolver's clock is
fixed at `20261221100000` (RFC 4034 §3.2 presentation format, UTC); the model never reads a real clock.
Every RRSIG has inception `20261214100000` and expiration `20270111100000`; with `expireSig` the answer's RRSIG
expired yesterday, `20261220100000`.

## Checks (one per step)

| # | id | where | passes when | can end as |
|---|---|---|---|---|
| 1 | `anchor` | `.` | the root's DNSKEY set contains a KSK whose tag (and key) equals the trust anchor | pass / fail |
| 2 | `dnskey` | `.` | the root's DNSKEY set is signed by that KSK; the RRSIG verifies and is within its times | pass / fail |
| 3 | `ds` | `.` → `hr.` | the root publishes a DS set for `hr.`, signed by the root's ZSK (verifies, within times) | pass / fail / insecure |
| 4 | `dnskey` | `hr.` | `hr.`'s DNSKEY set has a KSK whose digest matches the DS, and that KSK signed the set | pass / fail |
| 5 | `ds` | `hr.` → `grafo.hr.` | as 3, for `grafo.hr.` in `hr.` | pass / fail / insecure |
| 6 | `dnskey` | `grafo.hr.` | as 4, for `grafo.hr.` | pass / fail |
| 7 | `answer` | `grafo.hr.` | the RRSIG over `www.grafo.hr. A` is made by a key in `grafo.hr.`'s DNSKEY set (its ZSK), verifies over the data, and the resolver's clock is within its times | pass / fail |

The task's check (3), "the parent's DS matches the child's KSK and the DS RRset is signed by the parent's ZSK", is
split in two: the DS set's existence and signature are checked in the parent (3, 5), the digest match with the
child's DNSKEY set (4, 6). Only this order gives the task's step counts (`ksk-rollover-mismatch` 6,
`unsigned-child` 5), and it is the order of RFC 4035 §5.2: the DS set authenticates the child's KSK, which then has
to have signed the child's DNSKEY set (rule 2).

## Rules

1. Validation starts at the configured trust anchor (the root KSK) and walks down; nothing above the anchor is
   checked (RFC 4035 §5: a resolver is configured with at least one trust anchor; terms RFC 4033 §2, §3.1 *(check)*). Check 1 compares the anchor with the root's KSK; there is no DS for the root.
2. A zone's DNSKEY RRset must be signed by a key whose digest is in the parent's DS RRset (RFC 4035 §5.2; DS format
   RFC 4034 §5: key tag, algorithm, digest type, digest). The model matches a DS to a KSK by key tag and digest
   (`digestOk`); a DS whose tag names no key in the child's set fails check 4 or 6 (`no-matching-key`).
3. Every other RRset (the DS set, the answer) is signed by a key in its zone's DNSKEY RRset, in practice the ZSK
   (RFC 4035 §5.3). An RRSIG whose key tag is in no DNSKEY of the zone fails (`unknown-key`).
4. A signature is valid only from its inception to its expiration, by the resolver's clock:
   `inception ≤ now ≤ expiration` (RFC 4034 §3.1.5; RFC 4035 §5.3.1). **Tie-break:** at `now = expiration` the
   signature is still valid; one second later it is not (`expired`); before inception it is `not-yet-valid`.
   **Tie-break (model choice):** within one check the times are checked before the signature is verified, so an
   expired *and* changed answer is reported as `expired`. RFC 4035 lists the conditions (§5.3.1 the RRSIG fields,
   §5.3.3 the verification) without fixing an order; this is the order they are listed in.
5. Verdicts (RFC 4035 §3.2.3, §4.3, §5.2–5.5):
   - every check passes → **secure**: the resolver answers NOERROR with the data and sets AD;
   - a check fails → **bogus**: the resolver answers SERVFAIL and returns no data;
   - a delegation whose DS is absent *and* whose absence is proven by a signed denial (NSEC/NSEC3) → **insecure**:
     validation stops there, the data is returned without AD. The answer below is not checked (with `tamper` on,
     the changed address is delivered: an unsigned zone cannot be protected).
   - **Tie-break:** an absent DS without a valid denial proof is bogus, not insecure (RFC 4035 §5.2, *(check)*):
     an attacker who strips the DS must not be able to turn a signed zone into an unsigned one.
   - **Tie-break:** the first check that does not pass ends validation; no later check is evaluated (they stay
     "not checked").
6. Changing any byte of a signed RRset breaks its RRSIG (rule 3), but the DS chain above it stays intact: with
   `tamper` checks 1–6 pass and only check 7 fails. The break is located at exactly one link.

**Param tie-break:** `removeDs` wins over `dsMismatch` (with no DS there is nothing to mismatch, and the rollover is
not applied either); `dsMismatch` is disabled while `removeDs` is on, and `dsProof` only matters while `removeDs` is on.

## Params

All take effect from the next validation (`resets: true`).

| key | type | default | effect |
|---|---|---|---|
| `tamper` | toggle, key T | off | a byte of `www.grafo.hr A` changed in transit (`203.0.113.80` → `203.0.113.66`) |
| `expireSig` | toggle | off | the answer's RRSIG expired yesterday (`20261220100000`) |
| `removeDs` | toggle | off | `hr.` publishes no DS for `grafo.hr.` |
| `dsProof` | toggle | on | the absence of that DS is proven by a signed denial (only with `removeDs`) |
| `dsMismatch` | choice `none` / `after-ksk-rollover` | `none` | `grafo.hr.` rolled its KSK to 48213; `hr.`'s DS still names 31406 |

## Presets and expected numbers

Checked by an independent hand model (`NOTES.md`, "Checks") before the model was written.

| # | preset | params | steps | checks | verdict | to the client |
|---|---|---|---|---|---|---|
| 1 | `secure` | defaults | 7 | 1–7 pass | secure | NOERROR, AD, `203.0.113.80` |
| 2 | `tampered-answer` | `tamper` | 7 | 1–6 pass, 7 fails (`sig-invalid`) | bogus | SERVFAIL |
| 3 | `expired-signature` | `expireSig` | 7 | 1–6 pass, 7 fails (`expired`) | bogus | SERVFAIL |
| 4 | `unsigned-child` | `removeDs` | 5 | 1–4 pass, 5 insecure | insecure | NOERROR, no AD, `203.0.113.80` |
| 5 | `ksk-rollover-mismatch` | `dsMismatch: after-ksk-rollover` | 6 | 1–5 pass, 6 fails (`no-matching-key`) | bogus | SERVFAIL |

Other combinations: `removeDs` without `dsProof` → 5 steps, bogus (`no-denial-proof`); `removeDs` + `tamper` →
5 steps, insecure, the changed address delivered; `expireSig` + `tamper` → 7 steps, bogus (`expired`);
`dsMismatch` + `tamper` → 6 steps, bogus at 6.

## State

```
{ zones: [{ name, ksk: { tag, alg }, zsk: { tag, alg }, dnskeySig: { by, valid, inception, expires },
            ds: { forChild, present, proof, keyTag, digestOk, sig: { by, valid, inception, expires } } | null }],
  answer: { rrset: { name, type, data, tampered }, sig: { by, valid, inception, expires } },
  now, anchor: { tag, zone },
  checks: [{ id, n, zone, child, kind, result: null | 'pass' | 'fail' | 'insecure', reason }],
  cur,                       // index of the check evaluated in this step, or -1
  verdict: 'secure' | 'bogus' | 'insecure' | null,
  response: null | { rcode: 'NOERROR' | 'SERVFAIL', ad, data } }
```

`sig.valid` means "the signature verifies over the data as it arrived" (false when the data was changed);
the time window is checked separately against `now`.

## Out of scope

NSEC/NSEC3 internals (the denial proof is one flag), algorithms and digest types, key generation, the CDS/CDNSKEY
automation of a rollover, DNS over TLS/HTTPS, resolver configuration beyond `dnssec-validation yes`.
