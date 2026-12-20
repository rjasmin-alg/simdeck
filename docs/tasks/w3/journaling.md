# journaling: Journaling and the crash

| | |
|---|---|
| Task | `journaling` (wave 3, Storage, backup and disaster recovery) |
| Catalogue entry | `sto-journaling` in `docs/catalogue.md` §4.6 |
| Kind | build a new simulator |
| Folder | `sims/journaling/` |
| Class | stepper |
| Size | M |
| Priority | P2 |
| Courses | UL, NLA, OS, DR |
| Topic / tags / level | `storage` / `filesystems`, `fault-tolerance` / `intro` |
| Languages | Croatian and English (COMMON.md §4) |
| Licence | AGPL-3.0-or-later |
| Depends on | wave 0 (foundation) merged |

## Goal

One concept: **an update is several writes; a crash between them leaves the disk inconsistent. A journal (or copy-on-write) makes the update all or nothing, and recovery replays instead of scanning**.

The student: pick a mode (none, writeback, ordered, data, copy-on-write), crash after any write, mount and recover.

## Read first

1. `docs/tasks/COMMON.md`: rules for every task (layout, kit, languages, tests, ownership, done).
2. `docs/sim-ui.md` (the kit), `docs/site-structure.md` §2 (`sim.json`) and §7 (how page and build fit).
3. `kit/template/` (the proto-simulator every new sim starts from).
4. This entry and its neighbours in `docs/catalogue.md` §4.6.

## Sources

- `/home/rjasmin/projects/uvod-u-linux/book/chapters/11-diskovi-i-datotecni-sustavi.md` (Uvod u Linux) and its diagrams in `/home/rjasmin/projects/uvod-u-linux/assets/diagrams/chapter-11/`
- Catalogue seed: UL ch11 (XFS recovers its log on mount; fsck.xfs exits 0); filesystem (allocation) and write-cache (lost writes) link here

## Model and presets

- **Owner request (2026-12-20):** the catalogue had no sim on journaling or crash consistency; the lecturer explains NTFS, ext3/ext4, XFS, ZFS and Btrfs and wants one picture of *why* journals exist and what each mode guarantees. Companion page: `fs-compare` (filesystems side by side) links here from its "after a crash" row.
- **Scene (the canonical one, OSTEP ch. 42 "Crash Consistency: FSCK and Journaling"):** append one data block to an existing file. The update needs three blocks on disk to change: the file's **inode** (size 1 → 2 blocks, a new pointer to data block 5), the **free-space bitmap** (bit 5 set), and the **data block** itself (new contents `Db`). Data block 5 starts holding the leftover contents of a deleted file (label it like `X`, "old data of a deleted file"), so stale data exposure is visible, not abstract.
- **Disk drawing (kit view K3 block grid, `kit/blockgrid.js`):** rows for the regions, left to right as on a real disk: superblock / root pointer, journal (slots for `TxB`, `I`, `B`, `Db`, `TxE`; the journal row is drawn only in journal modes), bitmap (8 bits), inode table (4 inodes, the file's one with its pointers), data blocks (8). Under it a strip "in memory, not yet on disk" with the pending blocks, which empties (lost) at the crash. Barriers (flush / wait for the disk) are drawn as vertical marks between write groups.
- **Modes (`mode`, choice, 5):** each is a fixed sequence of block writes; one step = one block write.
  1. `none`: in place, no journal. `order` choice: `data-first` (Db, B, I) or `metadata-first` (I, B, Db). 3 writes.
  2. `writeback` (metadata journal, data not ordered): J:TxB, J:I, J:B ‖ J:TxE ‖ checkpoint I, B ‖ Db last ‖ free journal. 8 writes.
  3. `ordered` (metadata journal, data first): Db (in place) ‖ J:TxB, J:I, J:B ‖ J:TxE ‖ checkpoint I, B ‖ free journal. 8 writes.
  4. `data` (data and metadata journal): J:TxB, J:I, J:B, J:Db ‖ J:TxE ‖ checkpoint I, B, Db ‖ free journal. 9 writes: Db is written twice (count it: "writes for one block of data").
  5. `cow` (copy-on-write): Db to a free block, a new copy I′ of the inode and B′ of the bitmap to free blocks (the old ones stay) ‖ the root pointer moves to the new tree (one atomic sector write) ‖ the old I and B become free. 5 writes.
  (‖ = a barrier: everything before it is on the platter before anything after it starts. OSTEP §42.3 "Journaling" for the sequences.)
- **Crash (`crashAfter`, range 0 … writes(mode) + 1, default "no crash" = the max; `format` shows "no crash" at the max; param-dependent max, `resets: true`):** the power fails after that many writes. Everything pending in memory is lost.
- **Steps:** the writes up to the crash (or all of them), then **crash** (1 step, only if crashing), then **mount and recover** (1 step), then **result** (1 step). `steps(params)` = k + (crash ? 1 : 0) + 2. Never above 13.
- **Recovery rules, in order:**
  1. `none`: the filesystem cannot know an update was in flight, so recovery is a full check (fsck / chkdsk): it reads **every** inode and bitmap (count shown: all metadata blocks, scaled by the `diskSize` param, versus the journal's handful). It repairs by the inodes: a bitmap bit with no inode pointing to it is cleared (leak fixed); a block an inode points to but the bitmap calls free is marked used. It **cannot** tell whether the data block holds the new data: if the inode was written and Db was not, the file now ends with `X` (garbage or another file's old data), and fsck calls the disk consistent.
  2. Journal modes: recovery reads only the journal. A transaction with both `TxB` and a matching `TxE` is **committed**: its blocks are written (again) to their home locations; this is idempotent, so a crash during replay just replays again. A transaction without `TxE` is **discarded**: the home locations were never touched (the checkpoint only starts after `TxE`), so the disk shows the old file.
  3. `writeback`: crash after `TxE` but before Db → replay writes the new inode pointing at block 5, which still holds `X`: metadata consistent, file contains stale data. This is the reason `ordered` exists.
  4. `ordered`: Db is on disk before `TxE` can be written, so a committed transaction never points at unwritten data. A crash before `TxE` leaves Db in a block the bitmap still calls free: harmless, it is simply free space.
  5. `data`: same guarantee as ordered, and the new data itself is in the journal; costs every data block written twice.
  6. `cow`: nothing is overwritten that the current root points to. Recovery reads the root pointer: before it moved → the old tree, intact, and the new blocks are free space; after it moved → the new tree. No scan and no replay.
  7. **Tie-break:** a crash "after write k" means write k is fully on disk and write k + 1 not at all (no torn writes; say so in the explanation, torn writes are out of scope). Within a barrier group the writes are drawn in the listed order (real disks may reorder inside a group; mention it in the explanation; the presets do not depend on it except `none`, where `order` is exactly that point).
- **Result panel (the last step):** four checks with ✓/✗ and words, never colour alone: metadata consistent (bitmap and inodes agree), the append survived (file has 2 blocks with `Db`), no stale data in the file, no leaked block; plus "recovery read N blocks" and "writes issued for one data block".
- **Params:** `mode` (choice, 5), `order` (choice, visible only for `none`), `crashAfter` (range, param-dependent max, `resets`), `diskSize` (choice 1 GB / 100 GB / 10 TB, only changes the fsck read count and a rough time; say "rough"), all others not `resets`.
- **Presets (expected results; derive and check with a node script before coding):**
  1. `none-leak` — none, data-first, crash after 2 (Db, B on disk, I not): fsck finds bit 5 set with no owner, clears it; the append is lost; consistent; fsck read all metadata.
  2. `none-garbage` — none, metadata-first, crash after 1 (only I): inode points to block 5, bitmap says free; fsck marks 5 used; file ends with `X`: consistent but wrong data.
  3. `data-torn` — data, crash after 4 (TxB, I, B, Db in the journal, no TxE): replay discards; old file; consistent.
  4. `data-committed` — data, crash after 5 (TxE written, no checkpoint): replay writes I, B, Db; new file; consistent.
  5. `ordered-committed` — ordered, crash after 5 (Db, TxB, I, B, TxE): replay writes I, B; new file; Db was already home.
  6. `writeback-stale` — writeback, crash after 4 (TxB, I, B, TxE): replay writes I, B; file ends with `X`: stale data.
  7. `cow-before-root` — cow, crash after 3 (Db, I′, B′ written, root not moved): old file, intact, no recovery work.
  8. `no-crash` — ordered, no crash: the full sequence and the write count.
- **Legend (shape + colour + label):** block written this step (kit "changed": yellow + thick outline), on disk (solid), pending in memory (dashed outline), stale / garbage `X` (hatched), journal record (ruled pattern), committed (TxE present, a check mark), discarded (struck through), barrier (vertical bar).
- **Captions (examples):**
  - HR: „Struja je nestala nakon zapisa `TxE`. Pri priključivanju dnevnik ima potvrđenu transakciju, pa se inode i bitmapa ponovno zapisuju na svoja mjesta. Blok 5 nikad nije dobio nove podatke: datoteka sada završava tuđim starim sadržajem.“
  - EN: "The power failed after `TxE` was written. On mount the journal holds a committed transaction, so the inode and the bitmap are written to their home locations again. Block 5 never got the new data: the file now ends with someone else's old contents."
- **Which filesystem does what (explanation only, every claim with a source in SPEC.md, mark *(check)* what you could not confirm):** no journal: ext2, FAT, exFAT (repair by a full scan: fsck, chkdsk). ext3 and ext4 offer all three journal modes (`data=journal`, `data=ordered` the default, `data=writeback`; kernel `Documentation/admin-guide/ext4.rst`). NTFS, XFS and JFS journal metadata only (NTFS `$LogFile`; XFS log, recovered at mount, which is why `fsck.xfs` just exits 0 — UL ch11). Copy-on-write instead of a journal: ZFS, Btrfs, APFS, and ReFS for metadata. Name filesystems only there and in mode hints, never as tool how-tos (COMMON.md §1: filesystems are the topic here, so naming them is allowed).
- **Terms (glossary has `journaling` → dnevničko vođenje; the UL book says "dnevnički datotečni sustav", "dnevnički odjeljak"):** journal — dnevnik; transaction — transakcija; commit — potvrda (check); checkpoint — kontrolna točka (check); replay — ponovna primjena (check); write barrier — barijera pisanja (check); crash consistency — konzistentnost nakon pada (check); stale data — zastarjeli podaci (check); copy-on-write — kopiranje pri pisanju (as in `lnx-cow-filesystem`). List missing pairs in NOTES.md "Term pairs".
- **Misconceptions to target:** "a journal protects my data" (in the default modes it protects the *metadata*; data is ordered, not journaled); "fsck repairs the file" (it makes the disk consistent, not correct); "journaling makes writes safe without flushes" (the barrier is what makes it work; `write-cache` shows a cache that lies about it); "copy-on-write filesystems have a journal" (they need none for consistency; ZFS's intent log is for fast synchronous writes, out of scope).
- **Out of scope:** torn sector writes, the ZFS intent log and fsync latency, soft updates (UFS; one sentence in the explanation), log-structured filesystems, journal checksums, multiple transactions in the journal at once (one transaction only).
- **Links (`related`):** `filesystem`, `write-cache`, `lnx-cow-filesystem`, `fs-compare`.
- **Level:** `core`. **Class:** stepper.

<!-- model: filled -->

## Steps

1. `kit/new-sim.sh journaling sims/journaling` (copies the template and writes a `wip` `sim.json` stub), or the admin's + Novi simulator.
2. Write `sims/<id>/SPEC.md` from "Model and presets" above: every rule, tie-break and expected number, with its source. Check the numbers with a small script before coding (playbook §2).
3. Model in `sim.js` (pure, deterministic), rule tests in `sim.test.js`: one test per rule, tie-breaks first, and break the code once to see each test fail.
4. Page in `index.html`: stage, caption, presets, params, legend, explanation, both languages.
5. `sim.json` with every required field; `status: "wip"` until done.
6. Checks and screenshots (COMMON.md §7); `NOTES.md` with decisions, sources and timing.

## Done when

- Everything in COMMON.md §8 (definition of done) holds.
- Only files under `sims/journaling/` changed.
- The report lists what you could not check, the shared requests, the tags you used, and the time from start to done.
