<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-registry: the registry (spec)

Task: `docs/tasks/w3/win-registry.md` (catalogue `win-registry`, §4.5.7, WIN1). Class **reference** (an explorer:
no steps). The page is a two-pane registry browser of one machine: the root keys on the left, the selected key's
values on the right, a strip of hive files below, and a policy panel (params) that writes one setting.

One concept: **hives, HKLM vs HKCU, where policy writes.**

Sources (Microsoft Learn, read 2026-12-21: `windows/win32/sysinfo/registry-hives`, `predefined-keys`,
`merged-view-of-hkey-classes-root`, `hkey-classes-root-key`, `registry-value-types`, and
`windows/client-management/mdm/policy-csp-autoplay`). What those pages do not state is marked *(check)* and listed in
`NOTES.md`:

- MS-STRUCT: *Structure of the Registry*: keys, subkeys, values; a value has a name, a type and data.
- MS-HIVES: *Registry Hives*: the table of hives and their supporting files (HKLM\SAM → Sam, HKLM\Security →
  Security, HKLM\Software → Software, HKLM\System → System, HKEY_USERS\.DEFAULT → Default, HKCU → Ntuser.dat); the
  machine files live in `%SystemRoot%\System32\Config`; the user file in the user's profile folder.
- MS-PREDEF: *Predefined Keys*: HKEY_CURRENT_USER is mapped to the current user's key under HKEY_USERS;
  HKEY_LOCAL_MACHINE holds the machine's configuration; HKEY_USERS holds the loaded user profiles and `.DEFAULT`.
- MS-HKCR: *Merged View of HKEY_CLASSES_ROOT*: HKCR merges HKLM\Software\Classes (defaults) and
  HKCU\Software\Classes (per user); where both hold a key, the user's wins.
- MS-TYPES: *Registry Value Types*: REG_SZ, REG_EXPAND_SZ, REG_MULTI_SZ, REG_DWORD, REG_QWORD, REG_BINARY.
- MS-GP: Group Policy, Administrative Templates: registry-based policy writes under `Software\Policies` or
  `Software\Microsoft\Windows\CurrentVersion\Policies`, in HKLM (Computer Configuration) or HKCU (User
  Configuration); an application reads the policy value before its ordinary preference.
- MS-AUTOPLAY: the *Turn off Autoplay* policy (Policy CSP AutoPlay, TurnOffAutoPlay): "This policy setting appears
  in both the Computer Configuration and User Configuration folders. If the policy settings conflict, the policy
  setting in Computer Configuration takes precedence over the policy setting in User Configuration." Key
  `Software\Microsoft\Windows\CurrentVersion\Policies\Explorer`. The value name `NoDriveTypeAutoRun` and its data, all
  drives = 255 (0xFF), CD-ROM and removable media drives = 181 (0xB5), are not on that page *(check)*.

## 1. The machine (data)

Two people sign in: **Ana** (`S-1-5-21-…-1001`, profile `C:\Users\Ana`) and **Admin** (`S-1-5-21-…-1002`,
`C:\Users\Admin`). The SID's domain part is elided; it is the same for both. Only the acting user's hives are loaded
under HKEY_USERS (MS-PREDEF: HKEY_USERS holds the loaded profiles).

The store holds canonical keys only: `HKLM\…` and `HKU\…`. HKCU and HKCR are views (§2 rules 2 and 6).

| Hive | Mounted at | File | Scope |
|---|---|---|---|
| HARDWARE | HKLM\HARDWARE | none: built in memory at boot *(check)* | machine |
| SAM | HKLM\SAM | `C:\Windows\System32\config\SAM` | machine |
| SECURITY | HKLM\SECURITY | `…\config\SECURITY` | machine |
| SOFTWARE | HKLM\SOFTWARE | `…\config\SOFTWARE` | machine |
| SYSTEM | HKLM\SYSTEM | `…\config\SYSTEM` | machine |
| DEFAULT | HKU\.DEFAULT | `…\config\DEFAULT` | machine (the system account's profile, not a person's) |
| NTUSER | HKU\\<SID> | `<profile>\NTUSER.DAT` | user |
| USRCLASS | HKU\\<SID>_Classes | `<profile>\AppData\Local\Microsoft\Windows\UsrClass.dat` *(check)* | user |

HKLM and HKU themselves are not hives: they are the roots the hives are mounted under; `hiveOf` returns null for
them. HKEY_CURRENT_CONFIG is not shown (out of the task's four roots).

Keys and values (before any policy):

| Key (canonical) | Values |
|---|---|
| HKLM\SOFTWARE\Classes\\.txt | (Default) REG_SZ `txtfile` |
| HKLM\SOFTWARE\Classes\\.log | (Default) REG_SZ `txtfile` |
| HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting | Disabled REG_DWORD 0 *(check)* |
| HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment | ComSpec, Path, TEMP (REG_EXPAND_SZ) |
| HKU\\<SID>\Environment | TEMP REG_EXPAND_SZ `%USERPROFILE%\AppData\Local\Temp` |
| HKU\\<SID>\Control Panel\Desktop | ScreenSaveActive REG_SZ `1`, ScreenSaveTimeOut REG_SZ `900` |
| HKU\\<SID>\Software\Microsoft\Windows\CurrentVersion\Explorer\AutoplayHandlers | DisableAutoplay REG_DWORD 0 *(check)* |
| HKU\\<SID-of-Ana>_Classes\\.txt | (Default) REG_SZ `Editor.Ana` (Ana only) |

Empty keys that always exist: HKLM\HARDWARE, HKLM\SAM, HKLM\SECURITY, HKU\.DEFAULT, both Policies branches in HKLM
(`SOFTWARE\Policies`, `SOFTWARE\Microsoft\Windows\CurrentVersion\Policies`) and the same two in the user's hive.

## 2. Rules

1. **Keys and values** (MS-STRUCT, MS-TYPES). The registry is a tree of keys; each key holds values with a name, a
   type and data. Every ancestor of a key is a key. Children are listed case-insensitively sorted, as the registry
   editor lists them; values with `(Default)` first, then by name. Value names compare case-insensitively (writing
   `B` replaces `b`). A selected key path must be spelled as the tree lists it (no other case, no trailing `\`);
   anything else selects nothing. Marks (written, effective) follow the canonical key, so `HKCU\X` and
   `HKU\<SID>\X` are marked alike.
2. **HKLM vs HKCU** (MS-PREDEF). HKLM is machine-wide; HKCU is a link to the acting user's hive,
   `HKCU\X` = `HKU\<SID>\X`; `HKCU\Software\Classes\X` = `HKU\<SID>_Classes\X` *(check)*. Switching the user
   switches what HKCU shows. The same setting may be stored in both (here TEMP in the machine's and the user's
   Environment); the scope of the key decides whom it affects.
3. **Hive files** (MS-HIVES). Every key at or below a hive root is stored in that hive's file. Roots match by
   whole key names: `HKU\<SID>_Classes` is not under `HKU\<SID>`. No two roots nest. The roots and files are §1's table. The page's disk strip marks the selected key's hive.
4. **Policies branches** (MS-GP). A policy writes under `…\Software\Policies\…` or `…\CurrentVersion\Policies\…`
   (`isPolicyPath`). A machine policy writes into HKLM; a user policy into the hive of the user it targets, here Ana
   only (`USER_POLICY_TARGET`): for Admin it writes nothing. A setting with no version in a scope writes nothing in
   that scope (screen-saver timeout: user only). An application reads a policy value before the plain value.
5. **What wins** (MS-AUTOPLAY for the order; task: *(check)* in general). The ladder is, in order: machine policy,
   user policy, plain value. The first rung holding a value is the effective source; with none, the built-in
   default (`fallback`). So a machine policy beats a user policy for the same setting; with no policy, the plain
   value is read.
6. **HKCR is merged** (MS-HKCR). `HKCR\X` lists the union of HKLM\SOFTWARE\Classes\X's and the user's Classes\X's
   subkeys; a key present on the user's side is read from there, else from HKLM.

Edge case: a REG_DWORD is shown in hex and decimal, each labelled (`dwordOf`: `0x000000ff` and `255`).

## 3. Settings and expected values

| Setting | Plain value | Machine policy | User policy |
|---|---|---|---|
| `autoplay` (default) | HKCU\…\Explorer\AutoplayHandlers `DisableAutoplay` = 0 → AutoPlay on | HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer `NoDriveTypeAutoRun` = 0x000000ff (255) → off on all drives | HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer `NoDriveTypeAutoRun` = 0x000000b5 (181) → off on CD and removable drives |
| `error-reporting` | HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting `Disabled` = 0 → on | HKLM\SOFTWARE\Policies\Microsoft\Windows\Windows Error Reporting `Disabled` = 1 → off *(check)* | HKCU\Software\Policies\Microsoft\Windows\Windows Error Reporting `Disabled` = 0 → on *(check)* |
| `screen-saver` | HKCU\Control Panel\Desktop `ScreenSaveTimeOut` = "900" (REG_SZ) | none (user only) | HKCU\Software\Policies\Microsoft\Windows\Control Panel\Desktop `ScreenSaveTimeOut` = "300" *(check)* |

Effective (Ana), checked by `sim.test.js` and a script before coding:

| policyScope | autoplay | error-reporting | screen-saver |
|---|---|---|---|
| none | plain, on | plain, on | plain, 900 s |
| user | user policy, off CD+removable (181) | user policy, on | user policy, 300 s |
| machine | machine policy, off all (255) | machine policy, off | plain, 900 s (no machine version) |
| both | machine policy, 255 | machine policy, off | user policy, 300 s |

For Admin, `user` writes nothing (not targeted): every user column reads as `none`.

The view jumps to the key a policy wrote: the effective one when several were written (`both` → the HKLM key).
When a user policy targets someone else (Admin), nothing is written and the view goes to the deepest existing key
of the user policy's path, the empty `HKCU\…\CurrentVersion\Policies` of Admin's hive.
A selection that does not exist for the acting user (Admin selecting Ana's `_Classes\.txt`) falls back to the jump,
else to nothing selected.

## 4. Presets

| # | id | params | shows |
|---|---|---|---|
| 1 | `tour` | sel = HKLM\SYSTEM\…\Session Manager\Environment | TEMP in HKLM and in HKCU side by side, each with scope and hive |
| 2 | `machine-policy` | policyScope machine | jump to HKLM\…\CurrentVersion\Policies\Explorer, effective over the plain key |
| 3 | `user-policy` | policyScope user | jump to HKCU\…\CurrentVersion\Policies\Explorer; switch to Admin: nothing written |
| 4 | `both` | policyScope both | machine and user written, the machine one effective |

## 5. Tie-breaks

- Machine policy vs user policy for one setting: machine wins (rule 5).
- HKCR key on both sides: the user's (rule 6); key on one side only: that side.
- Unknown params (`user`, `policyScope`, `setting`, a `sel` that is no key, `constructor`): the defaults, never an
  error.
- Selection vs jump: an existing `sel` wins over the jump; the page clears `sel` when the policy or setting is changed
  by hand, so the view jumps.
