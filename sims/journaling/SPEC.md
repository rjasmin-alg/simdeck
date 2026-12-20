<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# journaling: spec

One concept: **an update is several block writes; a crash between them leaves the disk inconsistent. A journal (or
copy-on-write) makes the update all or nothing, and recovery replays instead of scanning.** Task
`docs/tasks/w3/journaling.md`, catalogue `sto-journaling` (§4.6). Stepper on kit view K3 (block grid). Level `core`.

## Scene

The canonical one, OSTEP ch. 42 "Crash Consistency: FSCK and Journaling", §42.1 (a workload appending one data block
to an existing file). A tiny disk drawn left to right as regions:

| Region | Cells | Start |
|---|---|---|
| superblock (`S`); copy-on-write: the root pointer (`R`, naming the old or the new tree) | 1 | |
| journal (only in journal modes): the journal superblock `JS`, then the record slots `TxB`, `I`, `B`, (`Db`), `TxE` | 5 or 6 | empty |
| free-space bitmap, one bit per data block; copy-on-write adds a row for the new copy `B′` | 8 | `1 0 0 0 1 0 0 0` |
| inode table | 4 | inode 0 `/` → block 0; inode 1 `f` → block 4; 2, 3 free |
| data blocks | 8 | 0 `/` (the directory), 4 `Da` (f's block), 5 `X` (old contents of a deleted file, free), the rest free and empty |

The update: the file's inode gets size 2 and a second pointer, to block 5 (`I`); bitmap bit 5 is set (`B`); block 5 gets
the new contents `Db`. Block 5 holding `X` makes stale-data exposure visible.

Under the disk: the mode's writes in order, as a strip ("in memory, not yet on disk"): written ones solid, the next
ones dashed, all of them struck at the crash (lost). A barrier is a vertical bar between two groups. A crash marker
stands where the power will fail.

## Modes and their write sequences

One step = one block write. `‖` = a barrier: everything before it is on the platter before anything after it starts.
Source for the journal sequences: OSTEP §42.3 ("Data journaling", "Metadata journaling", the timeline figures);
for copy-on-write: OSTEP §42.4 ("Other approaches", copy-on-write as in ZFS) and the task file.

| `mode` | Sequence | Writes | Data block written |
|---|---|---|---|
| `none`, `order` = `data-first` | Db, B, I (one group, no barrier) | 3 | 1× |
| `none`, `order` = `metadata-first` | I, B, Db (one group) | 3 | 1× |
| `writeback` | J:TxB, J:I, J:B ‖ J:TxE ‖ I, B ‖ Db ‖ free | 8 | 1× |
| `ordered` | Db ‖ J:TxB, J:I, J:B ‖ J:TxE ‖ I, B ‖ free | 8 | 1× |
| `data` | J:TxB, J:I, J:B, J:Db ‖ J:TxE ‖ I, B, Db ‖ free | 9 | 2× (journal, then home) |
| `cow` | Db, I′, B′ ‖ root ‖ release | 5 | 1× |

- `J:x` writes record x into the journal's slot x. `I`, `B`, `Db` after `J:TxE` are the **checkpoint** (the blocks
  written to their home locations). `free` is a write to the journal superblock that marks the transaction finished
  (OSTEP §42.3: "mark the transaction free in the journal by updating the journal superblock").
- Writeback writes Db last: its data is not ordered with the journal, and last is the case that shows what that
  allows (ext4(5): "data may be written into the main file system after its metadata has been committed").
- Copy-on-write: Db goes to free block 5; the new copy `I′` of the file's inode goes to free inode slot 2; the new
  copy `B′` of the bitmap goes to a free bitmap block (its own row). Then the root pointer moves to the new tree (one
  sector, written atomically). Then **release**: the old `I` and `B`, which nothing the root names points to any more,
  become free space. *Decision:* release is drawn as one write (the task's count of 5); a real copy-on-write
  filesystem records freed blocks in the next transaction's space accounting. Its crash outcome is the same either way:
  the old copies are unreferenced, so they are free.

## Params

| Key | Type | Values | Default | Resets |
|---|---|---|---|---|
| `mode` | choice (5) | `none`, `writeback`, `ordered`, `data`, `cow` | `ordered` | no |
| `order` | choice, visible only for `none` | `data-first`, `metadata-first` | `data-first` | no |
| `crashAfter` | range 0 … writes(mode) + 1; the max means "no crash" | | 9 (no crash in `ordered`) | yes |
| `diskSize` | choice | `1g`, `100g`, `10t` | `100g` | no |

- `crashAfter` = k ≤ writes: the power fails after write k. k = writes + 1: no crash, the filesystem is unmounted
  cleanly. The model clamps k to 0 … writes + 1.
- When `mode` changes and `crashAfter` was at its maximum ("no crash"), the page moves it to the new mode's maximum
  (so "no crash" stays "no crash"); otherwise the kit clamps it.
- `diskSize` changes only the full check's read count and its rough time.

## Steps

`steps(params)` = k + (crash ? 1 : 0) + 2, k = min(crashAfter, writes):

1. steps 1 … k: one write each (the disk image changes by one block);
2. **crash** (only if the power fails): everything still in memory is lost; the disk is unchanged;
3. **mount and recover** (below);
4. **result**: the four checks on the disk at the crash (or at unmount) and after recovery, the blocks recovery read,
   and the writes the mode issues for one block of data.

Largest: `data`, crash after 9: 9 + 1 + 2 = 12 (≤ 13, the task's bound). Default (`ordered`, no crash): 8 + 2 = **10**
(`sim.json` `steps`).

## Tie-breaks (rule 7)

1. **A crash "after write k"** means write k is fully on disk and write k + 1 not at all. No torn writes (a sector
   half written is out of scope; the explanation says so).
2. **Within a barrier group** the writes reach the disk in the listed order. Real disks may reorder inside a group (the
   explanation says so); no preset depends on it except `none`, where `order` is exactly that choice.
3. **Journal records are written in slot order**, so a crash leaves a prefix of the slots; recovery scans slots in that
   order.

## Recovery rules (mount after the crash)

0. **No crash:** the superblock says the filesystem was unmounted cleanly; recovery reads 1 block and does nothing.
1. **`none`:** the filesystem cannot know an update was in flight, so the check reads **every** inode and bitmap block
   (fsck / chkdsk; OSTEP §42.2). It believes the inodes: a bitmap bit with no inode pointing to its block is cleared
   (leak fixed); a block an inode points to but the bitmap calls free is marked used. It **cannot** tell whether a data
   block holds the right contents: if the inode was written and Db was not, the file ends with `X`, and the check
   calls the disk consistent. Read count: the whole metadata of a disk of `diskSize` (below), not of the drawing.
2. **Journal modes:** recovery reads the superblock, the journal superblock, and then the record slots in order until
   it reads `TxE` or the first slot with no record (inclusive). If the journal superblock says the transaction was
   freed, it reads nothing more (2 blocks). A transaction with `TxB` and `TxE` is **committed**: its blocks (I, B, and Db
   in `data`) are written again to their home locations (replay). Replay is idempotent: a crash during replay just
   replays again. A transaction without `TxE` is **discarded**: the checkpoint only starts after `TxE`, so the home
   locations were never touched and the disk shows the old file. No `TxB`: nothing to do. (OSTEP §42.3 "Recovery".)
3. **`writeback`:** a crash after `TxE` and before Db: replay writes the inode pointing at block 5, which still holds
   `X`. Metadata consistent, the file contains stale data. This is why `ordered` exists (ext4(5): writeback "can allow
   old data to appear in files after a crash and journal recovery").
4. **`ordered`:** Db is on disk before `TxE` can be written (ext4(5): "All data is forced directly out to the main file
   system prior to its metadata being committed to the journal"), so a committed transaction never points at unwritten
   data. A crash before `TxE` leaves Db in a block the bitmap still calls free: free space, harmless.
5. **`data`:** the same guarantee, and the new data itself is in the journal (ext4(5): "All data is committed into the
   journal prior to being written into the main file system"); the data block is written twice.
6. **`cow`:** nothing the current root points to is overwritten. Recovery reads the root pointer (1 block): before it
   moved, the old tree is intact and the new blocks are free space; after it moved, the new tree. No scan, no replay.

### Checks (the result panel; computed on every disk image)

On the tree the filesystem sees (copy-on-write: through the root pointer; other modes: the fixed regions):

| Check | ✓ when |
|---|---|
| metadata consistent | every bitmap bit equals "some inode points to this block" |
| the append survived | the file has 2 blocks and the second holds `Db` |
| no stale data | no block of the file holds `X` |
| no leaked block | no bit is set for a block no inode points to |

Shown with ✓/✗ **and** words, never colour alone. The panel also gives "recovery read N blocks" and "writes for one
block of data: N (data twice in `data` mode)", and the outcome (new file, old file, or the file ends with `X`). The
grid header counts the writes on disk ("on disk: k of N").

### Recovery read counts (`diskSize`, rough)

Full check: ext-style block groups of 32768 blocks of 4 KiB (128 MiB; one 4 KiB bitmap block covers 8 × 4096 blocks)
*(check: mke2fs default blocks per group)*, each with a block bitmap, an inode bitmap and an inode table of
8192 inodes × 256 B = 512 blocks (`/etc/mke2fs.conf` defaults: `blocksize = 4096`, `inode_size = 256`,
`inode_ratio = 16384`, so 128 MiB / 16 KiB = 8192 inodes). Reads = groups × 514:

| `diskSize` | Groups | Reads | Rough time at 100 MB/s, reading only |
|---|---|---|---|
| `1g` (1 GiB) | 8 | 4 112 | 0.2 s |
| `100g` (100 GiB) | 800 | 411 200 | 17 s |
| `10t` (10 TiB) | 81 920 | 42 106 880 | 29 min |

The page rounds to two significant figures and says "rough" (a real check also walks directories and seeks; it takes
longer). Journal recovery: 2 + slots read (3 … 7 blocks) whatever the disk size; copy-on-write: 1.

## Presets (verified with a node script before the page; `sim.test.js` asserts each)

| # | id | Params | Steps | Recovery | Reads (100 GB) | After recovery |
|---|---|---|---|---|---|---|
| 1 | `none-leak` | none, data-first, crash after 2 (Db, B on disk, I not) | 5 | full check: bit 5 set, no owner → cleared | 411 200 | consistent; append lost; no stale; no leak |
| 2 | `none-garbage` | none, metadata-first, crash after 1 (only I) | 4 | full check: inode → 5, bitmap free → bit 5 set | 411 200 | consistent; file ends with `X` (stale); append lost |
| 3 | `data-torn` | data, crash after 4 (TxB, I, B, Db in the journal, no TxE) | 7 | discard | 7 | old file; consistent |
| 4 | `data-committed` | data, crash after 5 (TxE, no checkpoint) | 8 | replay I, B, Db | 7 | new file; consistent |
| 5 | `ordered-committed` | ordered, crash after 5 (Db, TxB, I, B, TxE) | 8 | replay I, B (Db already home) | 6 | new file; consistent |
| 6 | `writeback-stale` | writeback, crash after 4 (TxB, I, B, TxE) | 7 | replay I, B | 6 | consistent; file ends with `X` (stale) |
| 7 | `cow-before-root` | cow, crash after 3 (Db, I′, B′; root not moved) | 6 | root: old tree | 1 | old file, intact; no recovery work |
| 8 | `no-crash` | ordered, no crash | 10 | clean | 1 | new file; 8 writes for one block of data |

At the crash, before recovery: `none-leak` inconsistent with a leak (bit 5); `none-garbage` inconsistent (block 5 used
but free) and stale; the journal presets and `cow-before-root` consistent with the old file.

## Which filesystem does what (explanation only)

- No journal, repair by a full scan: ext2, FAT, exFAT *(check: FAT and exFAT have no journal)*. fsck / chkdsk.
- ext3 and ext4: all three journal modes, `data=journal`, `data=ordered` (the default), `data=writeback` (ext4(5),
  read on this machine; kernel `Documentation/admin-guide/ext4.rst` has the same text *(check)*).
- Metadata journal only: NTFS (`$LogFile`) *(check)*, XFS (its log, "read only during mount … to complete operations
  that were in progress at the time of the crash", xfs(5); hence `fsck.xfs` "simply exits with a zero exit status",
  fsck.xfs(8) and UL ch11), JFS *(check)*. How each keeps stale data out of files is its own and out of scope.
- Copy-on-write instead of a journal: ZFS, Btrfs, APFS *(check)*; ReFS for its metadata *(check)*.
- Soft updates (UFS): one sentence in the explanation (OSTEP §42.4).

## Out of scope

Torn sector writes, the ZFS intent log and fsync latency, soft updates beyond one sentence, log-structured filesystems,
journal checksums, more than one transaction in the journal.

## Sources

- R. H. Arpaci-Dusseau, A. C. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*, ch. 42 "Crash Consistency: FSCK
  and Journaling" (§42.1 the example, §42.2 fsck, §42.3 journaling, data and metadata journaling, recovery, §42.4 other
  approaches: soft updates, copy-on-write). The sequences and the scene come from there via the task file.
- ext4(5), section "Mount options for ext4", `data={journal|ordered|writeback}` (man-pages on this machine).
- xfs(5) (the log section) and fsck.xfs(8); `/home/rjasmin/projects/uvod-u-linux/book/chapters/11-diskovi-i-datotecni-sustavi.md`
  (Uvod u Linux, ch. 11: XFS recovers its log at mount, `fsck.xfs` exits 0; terms "dnevnički datotečni sustav",
  "dnevnički odjeljak", "priključivanje").
- mke2fs.conf(5) and `/etc/mke2fs.conf` (`blocksize`, `inode_size`, `inode_ratio`).
- The task file `docs/tasks/w3/journaling.md` (model, presets, misconceptions, terms).
