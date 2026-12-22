<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-laps: notes

New stepper (task `docs/tasks/w3/win-laps.md`, catalogue `win-laps`, §4.5.7, wave 3). Rules, tie-break and
expected numbers: `SPEC.md`. Drawn in the page's own HTML (no kit view: a row of cards, a table and a meter; the
task names none).

## Decisions

- **One run, two halves.** The student "compromises one machine with and without LAPS": every run starts with the
  shared-password breach (steps 1–5); with `laps` on, LAPS is switched on and the same machine is breached again
  (6–8). The comparison panel keeps both results (5 and 1), as COMMON.md §11 asks for comparisons. This is how the
  task's step counts come out (shared 5, laps-on 8, rotation 9, who-can-read 10, laps-not-enough 9).
- **Optional steps after step 8** are params: `daCached` (the Domain Admin's cached credential, rule 6), `rotation`
  (the clock jumps to the expiry day, rule 4) and `reader` (the read request, rule 5), in that order. All of them
  only exist with LAPS on; their controls are hidden until LAPS is on, and `tieringOn` until `daCached` is on (hidden
  rather than disabled-with-reason: with every reason shown the panel did not fit 1920×1080).
- **Five machines**: WS1–WS4 and the laptop LT1, plus DC1 holding the directory. LT1 is off the network on the
  rotation day, which makes the task's tie-break (expired but not rotated → still valid, overdue) visible without an
  extra param: it shows in `rotation`, and with `breachMachine` LT1 the reach stays 1 after the rotation.
- **The meter** counts the five machines and shows DC1 as a sixth cell (double border). Without LAPS the shared
  local password reaches all five but never the DC (a DC has no local accounts, lateral-movement rule 3); the Domain
  Admin's credential (rule 6) reaches the DC too.
- **Passwords are opaque ids** in the state (`image`, `WS1-1`, `WS1-2`, …). The page shows a four-hex fingerprint of
  the id (FNV-1a, illustrative) so "the same" and "different" are visible at a glance, as lateral-movement's hash
  fragments do. Distinct for every id the model can produce (checked by a script).
- **Principals**: `it-admin` holds the read right (the directory entry's `readableBy`), `ana` is an ordinary user.
  The read asks for the breached machine's password (an admin needs it to clean up).
- **Reach is computed on the reach steps** (5, 8) and recomputed after `cached` and `rotate`; between, the outlines
  show the last computed set, so step 4 ("now known") and step 5 ("valid everywhere") stay separate events.
- **Breach is abstract.** The caption says "Machine X is breached. How is not the subject of this simulation." No
  technique, tool or product is named; the explanation names LAPS (a Windows Server feature taught in WIN2) and AD.

## Deviations from the task

- **A sixth preset `denied`** (key 6): the task's `who-can-read` shows "an authorized admin reads (allowed); another
  user is denied" in one step 10. One step shows one request here, so `who-can-read` is the allowed read and
  `denied` the same run with `reader` = other user (10 steps). Both are visible with one key press each.
- **Two extra params**, `daCached` (needed for `laps-not-enough`, which the task's param list does not cover) and
  `rotation` (so that `laps-on` ends at 8 and `rotation` at 9). **`reader`** has a third value `none` (the default),
  so that `laps-on` and `rotation` end before the read; the task gives authorized-admin as its default.
- **`who-can-read` includes the rotation step** (steps 1–10 as the task lists them); the read happens on day
  `rotationDays`, after the rotation, and returns the current (rotated) password.
- **Rotation after use** (post-authentication actions) is named in the explanation, not modelled: one rotation
  mechanism per run keeps the step count.
- **`rotationDays`** range 1…90 as the task says (the policy allows 1…365).
- Croatian title "LAPS: jedinstvene lokalne lozinke" (the task gives only the catalogue's English name).

## Sources

Read for this task on 2026-12-21 (Microsoft Learn):
- *Windows LAPS overview* ("Windows LAPS Overview: Manage Admin Passwords"): unique password per managed device,
  backed up to the directory; the problem of one shared local administrator password.
- *Windows LAPS architecture* (laps-concepts-overview): the device stores the new password and its expiration time
  in the directory and rotates when the expiration time is reached; with AD it polls the directory for the
  expiration time; read access by ACL (`Set-LapsADReadPasswordPermission`), recommended for few principals;
  post-authentication actions after a grace period.
- *Configure policy settings for Windows LAPS*: `PasswordAgeDays` default **30** (confirmed), min 1 (7 with Entra
  ID), max 365; `PostAuthenticationResetDelay` default 24 h; `PostAuthenticationActions` default reset and sign out.

Unchecked, marked *(check)* in SPEC.md:
- **Offline device at expiry** (the tie-break): the pages do not say what happens when a device cannot reach the
  directory on the expiry day. The model follows the task: the old password stays valid until the device rotates,
  marked overdue. Consistent with "stores the new password in the directory, then rotates", not confirmed.
- Croatian terms (below).
- From lateral-movement (not re-read): the tier model and pass-the-hash sources in its `SPEC.md`.

Settled in the audit (2026-12-22):
- **Auditing of reads** is not automatic: `Set-LapsADAuditing` switches it on per OU, for Success, Failure or both
  (<https://learn.microsoft.com/en-us/powershell/module/laps/set-lapsadauditing>). The captions say "with auditing on".
- **A denied read** gets no error: the value "is treated as 'does not exist'" (MS-ADTS 3.1.1.4.3,
  <https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-adts/8271b44d-a755-4872-a762-1ac57152099d>).
- **Domain Admins** may read by default
  (<https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-scenarios-windows-server-active-directory>).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| local administrator | lokalni administrator | task |
| password rotation | rotacija lozinke | task |
| unique password | jedinstvena lozinka | task |
| credential reuse | ponovna uporaba vjerodajnice | task |
| directory | imenik (AD) | task |
| least privilege | najmanja ovlast | task |
| containment | ograničavanje štete | task *(check)* |
| expiry | istek | task |
| lateral movement | bočno kretanje | lateral-movement *(check)* |

## Reused from lateral-movement

`models/` holds no shared model yet (no promotion of `lateral-movement`). Copied into `sim.js`, with the comment
`// from sims/lateral-movement/sim.js @ e919c3b`:
- `logonAllowed` (tiering), taking the account's and machine's tiers as arguments instead of looking them up;
- `works` (who is admin where), with the local credential matched by an opaque secret id instead of a hash
  fragment, and the DC as a target of its own.
The reachable set (`reachOf`) is new: every machine where a known credential `works`. When `lateral-movement` is
promoted, `works` and `logonAllowed` can come from the model; the secret id vs hash naming needs an optional
parameter or an alias.

## Shared requests

- **kit: `.sd-ctl[hidden] { display: none; }`.** A param with `visible: () => false` gets `hidden` on its wrapper,
  but `.sd-ctl { display: flex }` in `kit/kit.css` overrides the `hidden` attribute, so the control stays visible.
  The page adds the rule for itself (`[data-sim="win-laps"] .sd-ctl[hidden]`); drop it once the kit has it.
  (amdahl's hidden `profile` select is likely affected too.)

## Checks

- `node --test sims/win-laps/sim.test.js`: 32 tests (tie-break first, one or more per rule, presets, the run order,
  every combination of params, the generic block).
- Fresh review (a separate agent, against SPEC.md): 64 mutations, 37 killed at first. Seven survivors changed what
  the page shows (the breached machine hard-coded in events, credentials, the read and the audit; `shown`;
  `laps.enabled`); tests added, all now killed. The remaining survivors are equivalent in this model (only LT1 is
  away; every machine is managed when the rotation runs; one rotation per run; every entry has the same readers;
  `logonAllowed`'s user clause is implied by USER = 3). It also found wording slips (the baseline said "a password
  of its own" before the reveal, the empty directory said "all the same" at step 0, Croatian "svih 5 jednaki", an
  awkward English rotation label) and a rotation caption that hid the Domain Admin when LT1 was breached; all fixed.
  Unused `e.expiry` dropped.
- `npm run gate -- win-laps`: passes. Screenshots at 1920×1080 light, dark, grayscale and 375×812 in both languages
  reviewed, plus each preset's last step in both languages and the "everything on" state (laps, daCached, rotation,
  reader user, LT1: 11 steps), all checked for panel and stage fit at 1920×1080.

## Time

Start 2026-12-21 00:04 CET; done 00:18 CET (one session).
