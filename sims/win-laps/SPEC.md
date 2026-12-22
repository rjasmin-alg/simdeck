<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-laps: specification

One concept: **unique rotated local admin passwords stop lateral movement.** The student breaches one machine
(an abstract event) once with every machine sharing one local Administrator password, and once with LAPS, and
compares how many machines that one breach reaches.

Task: `docs/tasks/w3/win-laps.md`. Catalogue: `win-laps` (`docs/catalogue.md` §4.5.7), seed `sec-lateral-movement`.
Class: stepper. Model: `sim.js` (pure). Tests: `sim.test.js`. Words: `strings.js`.

**Defensive framing.** The page shows *why* unique, rotated local administrator passwords contain a breach and
*who may read* a stored password. The breach is one event, "this machine is breached"; no technique, tool or step
is shown. A password is never a literal in the state, only an opaque secret id (`image`, `WS1-1`, `WS1-2`, …); the
page shows a short illustrative fingerprint of the id so that "the same" and "different" are visible.

## Sources

- **[OV]** Microsoft Learn, *Windows LAPS overview* ("Windows LAPS Overview: Manage Admin Passwords"): a unique,
  randomly generated password for the local administrator account of each managed device, backed up to the
  directory (Active Directory or Microsoft Entra ID); the problem it solves is the same local administrator password
  on many machines.
- **[ARCH]** Microsoft Learn, *Windows LAPS architecture* (laps-concepts-overview): the device stores the new password
  and its expiration time in the directory, then rotates when the expiration time is reached; with AD the device
  polls the directory for the expiration time; read access is by ACL on the computer object
  (`Set-LapsADReadPasswordPermission`), recommended for a small group; post-authentication actions rotate the
  password after a grace period once the account was used.
- **[POL]** Microsoft Learn, *Configure policy settings for Windows LAPS*: `PasswordAgeDays` default **30**, minimum
  1 (7 with Entra ID), maximum 365; `PostAuthenticationResetDelay` default 24 hours; `PostAuthenticationActions`
  default "reset the password and sign out".
- **[AUD]** Microsoft Learn, *Set-LapsADAuditing* (<https://learn.microsoft.com/en-us/powershell/module/laps/set-lapsadauditing>):
  auditing of reads is switched on per OU, for Success, Failure or both.
- **[CONF]** MS-ADTS 3.1.1.4.3 (<https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-adts/8271b44d-a755-4872-a762-1ac57152099d>):
  a confidential value the reader may not see "is treated as 'does not exist' in the returned attributes".
- **[SCN]** Microsoft Learn, *Windows LAPS with Windows Server Active Directory*
  (<https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-scenarios-windows-server-active-directory>):
  "Members of the Domain Admins group already have password query permission by default."
- **[LM]** `sims/lateral-movement/` (its `SPEC.md` rules 2–4): `works` (who is admin where), `logonAllowed`
  (tiering), the reachable set. Copied, not linked (models/ holds no shared model yet; NOTES.md).
- **[T]** The task file's "Model and presets".

The three Microsoft pages were read for this task (2026-12-21). The param range follows the task (1…90), inside
the policy's 1…365.

## Scene

- **Directory card** (top): `DC1 · directory (AD)`. One row per stored password once LAPS is on: the machine, the
  password chip, `expires: day N`, `may read: it-admin`. Beside it, the read request of the `read` step: the
  principal, a key (allowed) or a crossed key (denied), and the audit line. Before LAPS: "no local passwords stored".
- **Row of machines**: WS1, WS2, WS3, WS4 (workstations) and LT1 (a laptop, off the network on the rotation day).
  Each card shows the local Administrator's password chip: without LAPS the same chip on every machine (grey, ▲,
  one fingerprint); with LAPS a different chip per machine (its own colour, ●, its own fingerprint) and an expiry
  badge. Badges: breached (filled), reachable (thick outline and a badge), overdue, off the network.
- **Attacker panel** (right): what the attacker knows (credential chips: the local Administrator of one machine, a
  Domain Admin), and the **containment meter**: one cell per machine plus the DC, filled when reachable, and the
  count "reaches n of 5 machines", and after a rotation a note that the breached machine is still breached. Under it, each finished run's result: "without LAPS: 5 · with LAPS: 1" (and "with LAPS + Domain Admin: 5 + DC").

## State

```
{ machines: [{ id, role, tier, away, shown, localAdminSecretId, laps: { managed, expiry, gen }, overdue }],
  laps: { enabled, rotationDays }, directory: { stored: [{ machine, secretId, expiry, readableBy: [principal] }],
  audit: [{ principal, machine, allowed, day }] }, breach: { machine | null },
  known: [{ kind: 'local', secretId, from } | { kind: 'domain', who, tier, from }], refused: [{ who, tier, machine }],
  reachable: [ids], results: [{ phase, reach }], reader: { principal, machine, allowed } | null, clock (day),
  phase: 'shared' | 'laps', done, last, log }
```

## Rules

1. **Shared password, every machine** [OV; LM rule 3]: without LAPS every machine's local Administrator has the
   secret `image`. A breach makes that credential known (`known`), and it is valid on every machine whose local
   Administrator has the same secret: reachable = all 5. The DC has no local accounts, so it is never reached this
   way.
2. **LAPS: unique per machine, stored in the directory** [OV, ARCH]: switching LAPS on gives machine `m` the secret
   `m-1` (unique) and stores `{ machine, secretId, expiry = clock + rotationDays, readableBy: ['it-admin'] }` in the
   directory.
3. **Containment** (derived from 1–2): a unique password is valid on its own machine only, so the same breach
   reaches exactly 1 machine. `works(local c, m) ⇔ m.localAdminSecretId = c.secretId`.
4. **Rotation** [ARCH, POL]: on the expiry day (`clock ≥ expiry`) a managed machine that can reach the directory
   rotates: secret `m-(g+1)`, new expiry `clock + rotationDays`, the directory entry updated. The leaked value no
   longer matches anything: reachable = 0. Default period 30 days [POL]. Rotation after use (post-authentication
   actions, 24 h grace by default) is named in the explanation, not modelled.
5. **Access control** [ARCH; AUD]: a principal may read machine `m`'s stored password only if the entry's
   `readableBy` names it (`canRead`). `it-admin` was granted the right; `ana` (an ordinary user) was not. Every
   request, allowed or denied, is added to the directory's audit list: the scene has Success and Failure auditing on
   [AUD]. A denied read returns no password, as if none were stored [CONF]. Domain Admins may read by default [SCN]:
   said in the explanation, not in the table.
6. **LAPS is not enough** [LM rules 2, 4]: with `daCached`, a Domain Admin (Tier 0) logged on to the breached
   machine. Without tiering the credential is known, and a Tier 0 account is admin everywhere: reachable = all 5 +
   DC1 (6). With `tieringOn` the logon is refused (a Tier 0 admin never logs on to a Tier 2 machine), nothing is
   cached, reachable stays 1.

**Tie-break** [T]: a managed password that has expired but not rotated (the machine is off the network on the
expiry day: LT1) **stays valid until it rotates**; the machine is marked `overdue`, and the meter notes it. Rotation
happens at `clock ≥ expiry` exactly (the day itself counts). Whether Windows LAPS keeps the old password on an
offline device until it can update the directory is *(check)*; the model follows the task.

## One step

| # | Kind | When | Effect |
|---|---|---|---|
| 1 | `baseline` | always | every machine's local Administrator credential is shown |
| 2 | `compare` | always | LAPS off: all five identical (`same` = 5) |
| 3 | `breach` | always | `breach.machine` = `breachMachine` |
| 4 | `known` | always | its local Administrator credential is known to the attacker |
| 5 | `reach` | always | reachable = where it works (5); result `{ shared, 5 }` |
| 6 | `lapsOn` | `laps` | unique secrets, directory entries, clock day 0; breach, known and reach cleared |
| 7 | `breachAgain` | `laps` | the same machine breached; its (unique) credential known |
| 8 | `reachAgain` | `laps` | reachable = 1; result `{ laps, 1 }` |
| 9 | `cached` | `laps` and `daCached` | the Domain Admin's credential known (reach 6; result `{ lapsDa, 6 }`), or the logon refused (reach 1, no result) |
| 9/10 | `rotate` | `laps` and `rotation` | clock = `rotationDays`; machines rotate or go overdue; reach recomputed |
| 10/11 | `read` | `laps` and `reader` ≠ none | the reader asks for the breached machine's password: allowed or denied; audited |

`steps(p)` = 5, or 8 + `daCached` + `rotation` + (`reader` ≠ none). At most 11. `sim.json` `steps` = 5 (defaults).

## Params

`laps` toggle (off); `rotationDays` range 1…90 (30); `breachMachine` select WS1…LT1 (WS1); `daCached` toggle (off);
`tieringOn` toggle (off); `rotation` toggle (off); `reader` choice none / authorized admin / other user (none). The
LAPS-phase params are hidden while `laps` is off, and `tieringOn` while `daCached` is off (NOTES.md: with a reason
under each disabled control the panel did not fit one screen).

## Presets and expected numbers

Checked with a script over the model before writing the page, and in `sim.test.js`.

| Preset | Params | Steps | Reach at the end | Notes |
|---|---|---|---|---|
| `shared` (defaults) | — | **5** | 5 (WS1…LT1) | |
| `laps-on` | laps | **8** | 1 (WS1) | results: shared 5, laps 1 |
| `rotation` | laps, rotation | **9** | 0 | LT1 overdue (off the network) |
| `who-can-read` | laps, rotation, reader admin | **10** | 0 | it-admin reads WS1: allowed, audited |
| `denied` | laps, rotation, reader user | **10** | 0 | ana asks for WS1: denied, audited |
| `laps-not-enough` | laps, daCached | **9** | 6 (all + DC1) | with `tieringOn`: refused, reach 1 |

Also checked: `breachMachine` LT1 with rotation: reach stays 1 at step 9 (overdue); everything on: 11 steps, reach 6
after the rotation (the Domain Admin's credential does not rotate).

## Captions (the task's, verbatim)

- hr: "Ista lokalna administratorska lozinka na svima: jedan proboj vrijedi na svakom stroju." / en: "The same local
  administrator password everywhere: one breach is valid on every machine." (step 5)
- hr: "Uz LAPS svaki stroj ima svoju lozinku: isti proboj doseže samo taj jedan stroj." / en: "With LAPS each machine
  has its own password: the same breach reaches only that one machine." (step 8)

## Legend

Shared password (grey ▲ chip), own password (coloured ● chip), Domain Admin credential (◆), expiry badge, directory store, read allowed (key),
read denied (crossed key), reachable machine (thick outline), breached machine (filled badge), changed (the kit's
highlight).

## Misconceptions (in the explanation)

LAPS encrypts the password so no one can read it (authorized principals can, by design); LAPS alone stops all
lateral movement (it removes the shared-local-admin path, not cached-credential reuse); one strong shared password
is fine (shared is the problem, not weak).

## Out of scope

Any attack technique or tooling, LAPS deployment steps, the directory schema, Windows LAPS vs legacy LAPS
migration, backup of the stored passwords, password encryption in the directory.
