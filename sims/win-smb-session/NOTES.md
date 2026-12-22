<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-smb-session: notes

New stepper (task `docs/tasks/w3/win-smb-session.md`, catalogue `win-smb-session`, §4.5.7, wave 3). Drawn with kit
view **K1, message sequence chart** (`kit/sequence.js`): two lanes and the "readable on the wire" column. Rules and
expected numbers: `SPEC.md`.

## Decisions

- **Builds on win-kerberos by its names, not its code.** `models/` has no Kerberos model and this sim needs none of
  win-kerberos's functions: the credential exchange is one folded step (AP-REQ in the Session Setup request, AP-REP in
  the response). The scene reuses its people and places (ana, `QUILLMOOR`, PC07, `fs01.quillmoor.example`,
  `\\fs01\projects`) so the two pages read as one story. Nothing was copied, so there is nothing to promote.
- **Panel beside the chart, "Agreed so far":** a 2×6 dialect matrix (PC07 offers, FS01 allows; ✕ where FS01 refuses an
  offered dialect; the chosen column framed, highlighted in the step it is chosen), then chips for dialect,
  pre-authentication integrity, signing, encryption, user, session key and tree, then "what a tamperer on the wire can
  do now", then the outcome (✓ in a single green border, ✕ in a double red border). Chip states: on (thick border),
  off (thin), not available in this dialect (hatched, "nema u 2.1"), pending (dashed), failed (red).
- **The session key is a panel row,** not a word on the arrow: with two lanes of about 300 px the receiver word ran
  into the AP-REP field.
- **"Readable on the wire" column** (K1's eavesdropper column): what someone on the path reads of each message (the
  offer, the dialect, the ticket but not the key, the share name, the file names, nothing when encrypted).
- **Step 6 is two notes**, one per lane: both sides settle signing on their own from the same inputs, no message.
- **The `signing` param is FS01's policy;** PC07 is fixed at "enabled, not required" and its lane card says so.
- **Encryption settles at Tree Connect** (per share), so its chip says "set by the share" from Negotiate (3.x) until
  step 7, and "not in 2.1" / "not in SMB1" for older dialects.
- **3.1.1 always signs two messages:** the final SESSION_SETUP response and the TREE_CONNECT request carry the seal
  even when signing is not required (SPEC rule 5); the captions of steps 5 and 7 say so.
- **The tamperer note follows the offer from step 2** (what this offer and range will negotiate), so it does not flip
  between steps 2 and 3. With SMB1 both offered and allowed it says pre-auth integrity does not stop a downgrade to
  SMB1.
- **The SMB1 TREE_CONNECT_ANDX row has no path field:** the long name leaves no room; the caption and panel show it.
- **Encrypted messages are not also marked signed:** with encryption the message is authenticated by the encryption
  (SPEC rule 6); a signed and encrypted run shows the lock only.
- **Step 8 is QUERY_DIRECTORY** (FIND_FIRST2 in SMB1), a listing of the share: the CREATE that opens its root is
  folded in, since opening files is out of scope.
- **Tamper alters a WRITE** (step 9), after one good request, so the student first sees a normal signed or unsigned
  exchange. Rejected → the note is inverted ("fill", a failed check, as in win-kerberos); accepted → a plain note.
- **Time column = step number,** so a lecturer can point at "step 6".
- **Outcome "rejected" counts as good** in the panel (✓): the check did its job.

## Deviations from the task

- **Preset params:** `modern` uses FS01 minimum SMB3 ("both to 3.1.1"), so it differs from `downgrade-blocked` (minimum
  SMB2, signing enabled = the defaults). The task gives no server minimum for `modern`.
- **Croatian "session":** the glossary has *session* → **sjednica** (`uvod-u-linux`); the task and win-kerberos /
  win-access-token say "sesija". The page follows the glossary (`[[session]]`, "ključ sjednice"). The coordinator may
  want one word across the Windows sims (OPEN item suggested in the report).
- **"Man in the middle"** comes from the glossary as *aktivni posrednik* (the task says "čovjek u sredini").
- **Extra outcome:** encryption on with a 2.x or SMB1 dialect ends at Tree Connect with `ACCESS_DENIED` (7 steps); the
  task does not name it but its rule 4 implies it.
- **Title:** "SMB sjednica: pregovor, prijava, stablo, potpis / An SMB session: negotiate, log on, connect, sign"
  (the task's is "An SMB session").
- **Legend:** "message (arrow)" is left out (arrows are self-evident and the header was crowded); the encrypted
  message (double line) is added.
- **Param hints dropped:** five presets and five params with hints did not fit the control panel at 1920×1080.

## Sources

- Task file, model and presets.
- [MS-SMB2] §1.7 and §2.2.3 (dialects), §3.2.4.2 (connection, negotiate, session setup, tree connect in order),
  §3.3.5.4 (server picks the dialect), §3.2.5.3 and §3.3.5.5.3 (session key, derived signing keys), §3.1.5.1 and
  §3.3.5.2.4 (signing and verification).
- Microsoft Learn: *SMB security enhancements*; *Overview of Server Message Block signing* (SMB1 enabled/required,
  SMB2+ only required matters; DC defaults); *SMB encryption* (per share or server, 3.x only, `RejectUnencryptedAccess`);
  *SMB 3.1.1 pre-authentication integrity in Windows 10*; *Stop using SMB1*.
- `sims/win-kerberos/` (names; the AP exchange that is folded here).

## Checks

- **Numbers** before coding, with an independent Python hand model (dialect lists, highest common, signing rule,
  encryption needs 3.x, tamper caught when signed or encrypted): modern 8, downgrade-blocked 8, tamper 9,
  no-common-dialect 3, encrypted 8; smb2 vs min smb1 → 2.1 / 8; smb2 vs min smb3 → no dialect / 3; SMB1 both,
  enabled, tamper → rejected / 9; smb3 enabled + tamper → accepted / 9; encryption on 2.1 → tree denied / 7; maximum
  over all 108 combinations 9. The model agrees (`sim.test.js`, "presets and step counts").
- **Rule tests broken on purpose,** 40 mutations one at a time (23 of mine, then 17 the review found surviving) (lowest common dialect, range ignored, SMB1 fallback when
  nothing is common, encryption in 2.x, pre-auth in 3.0, "enabled" signing in SMB2+, SMB1 "enabled" not signing, the
  client's "required" ignored, encryption allowed on 2.1, encrypted or signed tamper not caught, Tree Connect before
  Session Setup, session key at the request, no end without tamper, tamper always on, encryption settled at
  Negotiate, encrypted messages also marked signed, SMB1 command names, SMB1 missing from the 2.1 offer, SMB1 inside
  a minimum of SMB2, one settlement note, a run going on after `ACCESS_DENIED`, a Tree Connect without a session
  key; then the review's: Tree Connect rows unsigned or without `encryptShare`, a denied response without `fail`, the
  path, the 3.x listing marked encrypted by dialect, the NEGOTIATE offer and dialect fields, features on a no-dialect
  run, the notes' `fail` flags, port 139, the client note's `on`, the 3.1.1 session setup response unsigned, a tree on
  a denied run, SMB1 FIND_FIRST2): every one fails a test.
- **Fresh review** (a separate agent read the code against SPEC.md, fetched Microsoft's *Overview of SMB signing*,
  *SMB security enhancements* and *Control SMB signing behavior*, broke rules on its copy and swept the page: all 108
  combinations × every step × hr and en at 1920×1080, 1602 loads, plus phone sizes; no console errors, no
  undefined/NaN/placeholders, panel chips match the model). Confirmed: dialect choice, features by dialect, signing
  semantics (SMB2+ only "required", SMB1 both enabled), per-share encryption and `RejectUnencryptedAccess`, AP-REQ
  contents, the step counts. Fixed from it: the tamperer note flipped between steps 2 and 3; pre-auth integrity was
  over-claimed when SMB1 is allowed (it does not stop a downgrade to SMB1); "the session key never crossed the wire"
  (it travels sealed in the ticket: "never readable on the wire"); an encrypted altered WRITE claimed the tamperer
  reads the data; the SMB1 signing-off caption gave the SMB2 reason; the AP-REQ caption read as three things; 3.1.1's
  always-signed session setup response and tree connect request were missing; the term order of *pre-authentication
  integrity* (zaštita pregovora); Croatian wording ("ne može se dešifrirati", "podaci (i mijenja ih)", "nakon
  prijave", "najniži dijalekt", "odbijanje", "ne može primijetiti"); "SMB 1" vs "SMB1"; the panel now scrolls instead
  of hiding content below 1920×1080; the SMB1 TREE_CONNECT_ANDX path crossed the lifeline; the multi-protocol
  negotiate and client signing defaults are written into SPEC. Left: on a phone the K1 list clips the
  `\\fs01\projects` field at the right edge in step 7 (no page scroll); below 1600 px the matrix headers 3.0.2 and
  3.1.1 touch (below 1920 is not a target).
- **Page:** 1920×1080 light, dark and grayscale and 375×812 in both languages; every preset at its last step, the
  tree-denied and accepted-tamper runs; all 13 rows of the longest run fit at 1920×1080 (row height 2.25rem); on the
  phone K1 keeps every row (a bottom padding on the list makes room for a wrapped note on the last row).

## Unchecked *(check)*

Only the terms marked below. The rest was read in the sources:

- No common dialect: an SMB1-only client is disconnected without a reply (MS-SMB2 §3.3.5.3.2,
  https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-smb2/00a5a917-e5f9-4d31-a0d5-a5ee7209c61f);
  a client that offers SMB2 gets `STATUS_NOT_SUPPORTED` (§3.3.5.4,
  https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-smb2/b39f253e-4963-40df-8dff-2f9040ebbeb1).
- A bad signature: `STATUS_ACCESS_DENIED`, and the server may also disconnect (§3.3.5.2.4,
  https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-smb2/85df1680-2ee7-4d25-a916-a982371ddc75);
  the page says "rejected".
- `RejectUnencryptedAccess` is on by default, and pre-authentication integrity hashes Negotiate and Session Setup into
  the key derivation (https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-security).
- Default signing policy by role: DCs require it, hardened paths for SYSVOL and NETLOGON
  (https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-signing-overview); newer releases require it
  more widely (https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-signing).
- 3.1.1's always-signed final SESSION_SETUP response and TREE_CONNECT request (MS-SMB2 §3.3.5.5.3, §3.2.4.2.4), from
  the review; modelled. Whether the TREE_CONNECT *response* is signed too is not modelled (it follows the setting).

## Term pairs (not in `kit/glossary.js`; written out in both tables)

| English | Croatian | Source |
|---|---|---|
| dialect | dijalekt | task |
| negotiate | pregovaranje | task |
| session setup | uspostava sjednice | simdeck *(check)* |
| tree connect | spajanje na stablo | task *(check)* |
| signing | potpisivanje | task |
| encryption | šifriranje | task |
| pre-authentication integrity | zaštita pregovora | simdeck *(check)* |
| session key | ključ sjednice | simdeck, after the glossary's *session* (win-kerberos writes "ključ sesije") |

Used from the glossary: *session* (sjednica), *share* (dijeljeni resurs), *man in the middle* (aktivni posrednik).

## Shared requests

- **K1: a "signed" mark on a message** (a seal on the chip, like `lock` for encrypted). The page puts its own CSS seal
  inside the chip label.
- **K1: an "altered" mark** (a break on the arrow). The page writes "// altered" in the fields.
- **K1 on a phone:** a note on the last row that wraps grows past the list, and `fit()` then drops every row but two.
  The page pads the list's bottom; K1 could stop fitting on a phone (as its docs say) or measure the wrapped note.
- **Legend swatches** `seal`, `break`, `folder` and the feature chip: defined in the page's CSS.

## Time

Start 2026-12-21 01:53; built and gate passing about 02:05; fresh review about 02:05–02:16; review fixed, gate
passing and status ready 02:25: about 32 min.
