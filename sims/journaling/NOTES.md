<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# journaling: notes

Task `docs/tasks/w3/journaling.md` (catalogue `sto-journaling`, §4.6). Built 2026-12-20 in one session.

## Decisions

- **One grid, one card.** The disk is one kit block grid (K3): superblock (copy-on-write: the root pointer `R`),
  journal (`JS` + record slots, journal modes only), bitmap (copy-on-write adds a row "nova bitmapa" for `B′`), inode
  table (4), data blocks (8). The grid's foot is the write strip: one chip per write, numbered, solid once on disk,
  dashed while only in memory, struck after the crash; a black bar per barrier; a red "✕ pad" marker where the power
  will fail (shown from step 0, filled at the crash). Beside the grid, a "Provjere" card: the four checks on the disk
  now (at the crash, at unmount) and after recovery, with ✓/✗ and words; "Oporavak pročitao", "Zapisa za jedan blok
  podataka", and the outcome.
- **Inconsistency is drawn on the disk too:** a bitmap bit that disagrees with the inodes is the kit's `bad` cell
  (danger frame, ✕), so the leak (`none-leak`) and the used-but-free block (`none-garbage`, writeback after the
  checkpoint inode) show on the bitmap at the step they appear.
- **Arrows:** the file inode's pointers to its blocks (always), the root pointer to the live inode (copy-on-write), and
  at replay a dashed highlighted arrow from each journal record to its home location.
- **Recovery read counts** (SPEC.md): no crash 1 (superblock says clean); full check groups × 514 blocks of the chosen
  disk size; journal 2 + slots read (3–7); copy-on-write 1. The full-check figure is rounded to two significant figures
  with "≈" and a rough time at 100 MB/s, and says "grubo"/"roughly".
- **Copy-on-write release** is one write (the task's count of 5); a real copy-on-write filesystem accounts for the
  freed blocks in the next transaction. The crash outcome is the same either way (SPEC.md "Modes").
- **The journal superblock `JS`** is where the `free` write goes (OSTEP: "updating the journal superblock"); after it
  the records are drawn as empty slots again.
- **"No crash" follows the mode:** `crashAfter`'s maximum depends on the mode, and the kit keeps the number when the
  mode changes, so ordered's "no crash" (9) would become "crash after write 9" in data mode. The page watches
  `sim.on` and, on a hand change of mode or order while `crashAfter` was at its maximum, moves it to the new maximum
  (checked in a browser: ordered → data gives 10 "never", → cow 6; presets are left alone). The slider's `format`
  reads the current params from a variable the page's `render` sets (format gets only the value).
- **Mode labels** are the ext3/ext4 mode names (writeback, ordered, data), "bez dnevnika"/"no journal" and "CoW", as a
  five-option choice. The grid's header line names example filesystems per mode (the task allows filesystem names
  there: they are the topic).
- **Terms in captions:** captions use the Croatian terms; the English term in italics with the Croatian in parentheses
  appears in the start caption (*journal* (dnevnik), *copy-on-write* (kopiranje pri pisanju)) and in the explanation
  (glossary terms `[[journaling]]`, `[[transaction]]`, `[[checkpoint]]`; the rest written out with `<em lang="en">`).
  "mount" is "priključivanje" as in UL ch. 11 (the glossary has "montiranje").

## Deviations from the task

- **`related` has no `fs-compare`:** that sim does not exist yet and the manifest check fails on an unknown id. Add it
  when `fs-compare` lands. `related`: `filesystem`, `write-cache`, `lnx-cow-filesystem`.
- **The scope rule cannot pass in this worktree** for reasons outside the sim: the worktree came with five files
  outside `sims/` already modified and staged (docs/deploy.md, docs/tasks/w0/publish.md, scripts/deploy.sh,
  scripts/server-setup.sh, tools/catalogue/w0.py; timestamps one second before the session started), and the
  branch's base `01004e1` is not on the current `main` (docs/catalogue.md, learn.json differ). The commit contains only
  `sims/journaling/`. Every other gate rule passes.
- The task file says level `intro` in its header table and `core` in "Model and presets"; the brief says `core`.

## Sources

See SPEC.md "Sources": OSTEP ch. 42; ext4(5) `data=` modes (read on this machine); xfs(5), fsck.xfs(8) and UL ch. 11;
`/etc/mke2fs.conf` and mke2fs.conf(5).

## *(check)*

- JFS journals metadata only.
- mke2fs default blocks per group 32768 for 4 KiB blocks (derived from one bitmap block per group).
- The rough fsck time (reads × 4 KiB at 100 MB/s) is an order of magnitude only; a real check also walks directories.

Verified: FAT and exFAT have no journal, NTFS journals metadata only
(https://learn.microsoft.com/en-us/windows/win32/fileio/filesystem-functionality-comparison); APFS is copy-on-write
(Apple's APFS FAQ, archived); ReFS uses allocate-on-write for its metadata, for file data only with integrity streams
(https://learn.microsoft.com/en-us/windows-server/storage/refs/integrity-streams); ext3/ext4 modes and "data … prior to
its metadata being committed" for `ordered` (https://docs.kernel.org/admin-guide/ext4.html). `ordered` needs the data on
disk before the commit, not before the journal: the model's order is one valid choice, and the captions say so.

## Term pairs (missing from `kit/glossary.js`)

| en | hr | note |
|---|---|---|
| journal | dnevnik | UL ch. 11 "dnevnički odjeljak", "dnevnički datotečni sustav" |
| commit (a transaction) | potvrda; potvrditi | *(check)* |
| replay | ponovna primjena | *(check)* |
| write barrier | barijera pisanja | *(check)* |
| crash consistency | konzistentnost nakon pada | *(check)* |
| stale data | zastarjeli podaci | *(check)*; captions say "tuđi stari podaci" |
| copy-on-write | kopiranje pri pisanju | as in `lnx-cow-filesystem` |
| inode | inode | UL uses the English word |
| free-space bitmap | bitmapa (slobodnog prostora) | the glossary's ossimulator pair is "bit table (bitmap)" → "bit tablica" |
| superblock | superblok | UL ch. 11 |
| mount (recovery at mount) | priključivanje | UL ch. 11; the glossary's "mounting" → "montiranje" |
| soft updates | soft updates | no Croatian term used |

## Shared requests

- **kit (range):** a range whose maximum means "none" (here "no crash") could keep that meaning when its
  param-dependent maximum changes, or `format` could receive the params (`format(v, params)`); the page works around
  both (see Decisions).
- **kit (block grid):** a per-row `kind` or a cell pattern for "log record" (ruled) would save page CSS; the page
  styles `.sd-bg-cell.sd-fill[data-c="3"]` with a ruled gradient.

## Suggested `learn.json` leaf

Storage → filesystems (next to `filesystem`, `lnx-cow-filesystem`, `write-cache`); fault tolerance if the tree has a
crash/power-loss leaf.

## Time

Start 23:28, done about 00:55 (≈ 1 h 30 min), reviewer pass included.
