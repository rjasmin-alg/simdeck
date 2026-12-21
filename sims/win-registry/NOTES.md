<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-registry: notes

New reference sim (an explorer, no steps) for task `docs/tasks/w3/win-registry.md` (catalogue `win-registry`,
§4.5.7, wave 3). Rules, tie-breaks and expected values: `SPEC.md`. It is drawn in the page's own HTML. The task
names no kit view, and none fits a two-pane key browser.

## Decisions

- **One machine, two people.** Ana (`S-1-5-21-…-1001`) and Admin (`…-1002`). The SID's domain part is elided. Only
  the acting user's hives are loaded under HKEY_USERS, as on a machine where one person is signed in, so switching
  the user changes HKCU, the HKU entries and the user group of the disk strip together.
- **The store holds canonical keys only** (`HKLM\…`, `HKU\…`); HKCU and HKCR are computed views. The tree shows
  all four roots; HKCU carries "→ link to HKU\<SID>", HKCR "(merged view)". The right pane shows, for a key read
  through a view, the canonical key it stands for ("this is the same key: HKU\…").
- **`HKCU\Software\Classes` is the `HKU\<SID>_Classes` hive** (UsrClass.dat), as on real Windows. It shows the
  merged view of HKCR (rule 6) with a key both sides hold (`.txt`) and one only the machine holds (`.log`).
- **Three sample settings**:
  - `autoplay` (default): in both scopes. The Microsoft page states the precedence ("Computer Configuration takes
    precedence"), so rule 5's tie-break rests on a documented case.
  - `error-reporting`: in both scopes, with a plain value in HKLM. The pair `Software\Microsoft\…` and
    `Software\Policies\Microsoft\…` shows the mirrored Policies branch.
  - `screen-saver`: user only. Its value is a REG_SZ that holds a number ("900"), so not every number is a DWORD.
  The task's example "hide a Control Panel item" is user-only with no plain value, so it could not show rule 4's
  "policy beats the plain value". Screen-saver covers the user-only case.
- **The user policy targets Ana** (`USER_POLICY_TARGET`). For Admin it writes nothing, and the view goes to Admin's
  empty `CurrentVersion\Policies` key, so "affects only that user" is visible, not just told.
- **The jump.** Applying a policy selects the key it wrote: the effective one when two were written. The page
  clears the hidden `sel` param when `policyScope` or `setting` is changed by hand, so the view jumps; loading a
  preset doesn't clear it, because the preset sets `sel` itself. Clicking a key keeps the active preset (as in
  linux-dirs).
- **The ladder** ("What the application reads") lists machine policy, user policy and plain value with the key and
  value of each, marks the effective rung and gives the result in words. It is shown once a policy is applied, or
  when the selected key is one of its rungs. Without that rule, in `tour` it took the room the TEMP comparison
  needs, and it says nothing about TEMP.
- **"The same setting elsewhere"** (twins): TEMP in the machine's and the user's Environment (the `tour`), and
  `.txt` in HKLM Classes, HKCU Classes and HKCR. The box lists each other copy with its scope, data and hive.
  The model claims no precedence between the two TEMP values (that is environment-variable behaviour, out of
  scope); the caption gives only the scopes.
- **Scope patterns.** A machine hive is a solid square (`--c1`). A user hive is striped (`--c2` with panel stripes).
  The merged view is half and half. Policies-branch keys have a dashed `--c4` outline, the key a policy wrote has
  the kit's highlight (`sd-changed`), and the effective value or rung has a solid `--ok` outline with "✓ effective".
  All of these survive grayscale because shape and word carry the meaning.
- **REG_DWORD edge case:** the values table labels both readings, "hex 0x000000ff decimal 255". The ladder uses the
  registry editor's own form, `0x000000ff (255)`.
- **HKLM\HARDWARE** is shown as a hive with no file (dashed chip, "in memory only, built at startup").
  **HKU\.DEFAULT** is grouped with the machine files, because its file `DEFAULT` lives in `System32\config`.
  **HKEY_CURRENT_CONFIG** is not shown: the task names four roots.
- **Layout at 1920×1080:** the tree and the disk strip are on the left, and the key pane and the ladder on the
  right. The worst-case tree is 17 rows (every selection, user, policy and setting checked by a script), which fits.
  A selection lower down is scrolled into view anyway. Paths break after a backslash (`<wbr>`), never inside a name.
  On a phone everything stacks, and the values table turns into one block per value.

## Deviations from the task

- **`policyScope` has a fourth value, `both`.** The task lists none/user/machine, but its `both` preset needs a
  machine and a user policy at once.
- **A hidden param `sel`** (the selected key, as linux-dirs does) keeps the selection in the URL and lets presets
  select a key.
- **State shape:** the task's `{ selected, tree, hives, lastPolicy, effective }` is there as `selected`, `rows` (the
  visible tree) plus `info` (the selected key), `hives`, `lastPolicy` (the write the view jumped to) and
  `effective` (`{ setting, from, key, value, m }`), with `ladder`, `written`, `notTargeted` and `noMachine` added.
- **sim.json entries:** `machine-policy` and `both` (the two the home page chips most need). The task names no
  entries.

## Sources

Read on 2026-12-21 (Microsoft Learn):
- *Registry Hives*: the table of standard hives and supporting files (HKCC → System; HKCU → Ntuser.dat;
  HKLM\SAM → Sam; HKLM\Security → Security; HKLM\Software → Software; HKLM\System → System; HKU\.DEFAULT →
  Default); "Most of the supporting files for the hives are in the %SystemRoot%\System32\Config directory."
- *Predefined Keys*: HKCU "maps to the current user's branch in HKEY_USERS"; HKEY_USERS holds the default user
  configuration and the current user's.
- *HKEY_CLASSES_ROOT Key* and *Merged View of HKEY_CLASSES_ROOT*: "The user-specific settings have priority over
  the default settings."
- *Registry Value Types*: the types.
- *Policy CSP – AutoPlay*, TurnOffAutoPlay: appears in both Computer and User Configuration; "If the policy
  settings conflict, the policy setting in Computer Configuration takes precedence over the policy setting in User
  Configuration"; key `Software\Microsoft\Windows\CurrentVersion\Policies\Explorer`.

Unchecked, marked *(check)* in SPEC.md:
- **UsrClass.dat** as the file of `HKCU\Software\Classes` / `HKU\<SID>_Classes`, and its path
  `%LOCALAPPDATA%\Microsoft\Windows\UsrClass.dat`. The pages read only say Classes is kept out of the roaming profile.
- **HKLM\HARDWARE has no file** (rebuilt at boot): not on the pages read.
- **NTUSER.DAT path** `C:\Users\<name>\NTUSER.DAT`: the hives page only says "a separate file for the user profile".
- **AutoPlay value name and data:** `NoDriveTypeAutoRun`, 255 (all drives), 181 (CD-ROM and removable media):
  not on the CSP page.
- **Plain AutoPlay value** `HKCU\…\Explorer\AutoplayHandlers\DisableAutoplay` (the Settings switch).
- **Error reporting** keys: plain `HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\Disabled`, policy
  `…\Software\Policies\Microsoft\Windows\Windows Error Reporting\Disabled`, in both scopes; and the user policy
  written with 0 (policy set to Disabled, reporting stays on).
- **Screen-saver timeout** policy key `HKCU\Software\Policies\Microsoft\Windows\Control Panel\Desktop`,
  `ScreenSaveTimeOut` REG_SZ, user only.
- **Rule 5 in general:** machine policy over user policy is documented for AutoPlay. It holds for error reporting
  as the model shows it *(check)*. The page's explanation limits the claim to these two settings.
- **"košnica"** for *hive*, and **"datoteka košnice"** for *backing file* (the task's Croatian terms, marked there).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| registry | registar | task |
| hive | košnica | task *(check)* |
| key | ključ | task |
| value | vrijednost | task |
| machine-wide | na razini stroja | task |
| per-user | po korisniku | task |
| policy / Group Policy | pravilo / grupno pravilo | task; win-gpo-tattooing uses "pravilo" too |
| backing file | datoteka košnice | task *(check)* |
| merged view | spojeni prikaz | this sim |

## Shared requests

- **kit: `.sd-ctl[hidden] { display: none; }`** (already asked for by win-laps and linux-dirs). The page adds the
  rule for its hidden `sel` param; drop it once the kit has it.

## Checks

- `node --test sims/win-registry/sim.test.js`: 34 tests, the three tie-breaks first, then one or more per rule,
  the expected table of SPEC.md §3 (every setting × scope for Ana, and for Admin), the presets' views (≤ 20 rows,
  ancestors open), `allPaths`, and the generic block (JSON-safe for every combination, deterministic, strings).
- Mutations, one per rule and tie-break (17): every one fails at least one test. Two first survived ("(Default)
  first", masked because `(` sorts before letters, and "longest root", which can't matter because no two roots
  nest). The test now uses a name that sorts before `(`, and the rule is restated as "whole names" (mutating it
  fails a test).
- Fresh review (a separate agent, read-only, against SPEC.md and the task). It found and I fixed:
  - the HKCR caption claiming "the user's key wins" for keys read from the machine side (new caption
    `capHKCRMachine`);
  - the ladder showing for screen-saver with nothing selected (a null key matched a null selection);
  - written and effective marks that depended on spelling (HKCU vs HKU), now compared by canonical key;
  - a twin link to Admin's non-existent `HKCU\Software\Classes\.txt`, now listed only when it exists;
  - key paths accepted in another case or with a trailing backslash, now only as the tree spells them;
  - DEFAULT described as "when nobody is signed in", now "the system account's profile";
  - the explanation claiming machine-wins for error reporting as fact, now "Microsoft states this explicitly for
    AutoPlay".
  Five behaviours it showed untested (case-insensitive sorting, Classes under HKCU\Software, HKCR selecting a
  user-only key, meanings tied to data, showDisk) now have tests. The 15 mutations (the reviewer's survivors and
  one per rule) all fail now. 34 tests.
- Layout: a script took 1920×1080 screenshots of every preset, Admin with a user policy, the deepest selection,
  HKCR\.txt and screen-saver with a machine policy, in both languages and in dark mode, and measured the overflow
  of each pane: none. Phone screenshots of `both` and `tour` were checked too.
- `npm run gate -- win-registry`: passes (see the report for the final run).

## Time

Start 2026-12-21 00:38 CET; done 01:01 CET (one session).
