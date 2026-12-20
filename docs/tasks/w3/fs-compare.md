# fs-compare: Filesystems side by side

| | |
|---|---|
| Task | `fs-compare` (wave 3, Storage, backup and disaster recovery) |
| Catalogue entry | `sto-fs-compare` in `docs/catalogue.md` §4.6 |
| Kind | build a new simulator |
| Folder | `sims/fs-compare/` |
| Class | explorer |
| Size | M |
| Priority | P2 |
| Courses | UL, NLA, WIN1, OS |
| Topic / tags / level | `storage` / `filesystems`, `operating-systems` / `intro` |
| Languages | Croatian and English (COMMON.md §4) |
| Licence | AGPL-3.0-or-later |
| Depends on | wave 0 (foundation) merged |

## Goal

One concept: **every filesystem answers the same questions (how blocks are found, directories, what a crash leaves, checksums, limits, which OS reads it); the answers changed by generation: scan, journal, copy-on-write**.

The student: pick up to four filesystems (FAT to ZFS, NTFS to ReFS, ext2 to ext4, XFS, Btrfs, ReiserFS, APFS …), or the family timeline per OS.

## Read first

1. `docs/tasks/COMMON.md`: rules for every task (layout, kit, languages, tests, ownership, done).
2. `docs/sim-ui.md` (the kit), `docs/site-structure.md` §2 (`sim.json`) and §7 (how page and build fit).
3. `kit/template/` (the proto-simulator every new sim starts from).
4. This entry and its neighbours in `docs/catalogue.md` §4.6.

## Sources

- No local course material. Use the vendor's documentation and standard textbooks; mark every number and rule you could not check with *(check)* and list it in `NOTES.md`.
- Catalogue seed: owner request 2026-12-20: one visual for NTFS vs ReFS vs FAT and the Linux family; links filesystem, sto-journaling, lnx-cow-filesystem

## Model and presets

- **Owner request (2026-12-20):** "I need a visual aid to show NTFS vs ReFS vs FAT, but I also frequently explain ext1/2/3, XFS, Btrfs, ZFS, ReiserFS and the lot, so a single way to visually show them." One page, one visual grammar, every filesystem drawn the same way so the differences are the only thing that changes. Companion: `journaling` (why journals exist; this page's "after a crash" row links to it); `filesystem` (allocation methods in depth); `win-ntfs-mft` (queued; NTFS internals).
- **One concept:** every filesystem answers the same few design questions; the answers changed by generation: **in place + full scan → in place + journal → copy-on-write** (and log-structured for flash). Class `explorer`; nothing steps.
- **Data (`sim.js`, pure, no strings):** one record per filesystem. Words go in `strings.js` keyed by value ids; names, years and numbers are data. Fields:
  `id, name, year (first release), origin ('dos-windows' | 'linux' | 'unix' | 'apple' | 'ibm'), parent (id or null: lineage), update ('scan' | 'journal-meta' | 'journal-modes' | 'cow' | 'log' | 'soft-updates'), blocks ('chain' | 'pointers' | 'extents' | 'btree'), dirs ('list' | 'hash' | 'btree'), checksums ('none' | 'meta' | 'meta-data-opt' | 'meta-data'), perms ('none' | 'posix' | 'nt-acl' | 'posix-nfs4'), features: { snapshots, compression, encryption, volumes (built-in RAID / pooling), shrink, small-files-inline, case: 'insensitive' | 'sensitive' | 'option' }, maxFile and maxVolume (log2 bytes + an exact display string + note), nameMax, support: { windows, linux, macos, freebsd } each 'native' | 'read-only' | 'third-party' | 'removed' | 'none', notes`.
- **Filesystems (17):** FAT16, FAT32, exFAT, NTFS, ReFS, ext2, ext3, ext4, XFS, JFS, ReiserFS (3.6), Btrfs, ZFS, F2FS, HFS+, APFS, UFS2. The timeline may also show predecessors as plain name+year chips without a record (FAT12, ext, HFS, UFS1, HPFS) — optional.
- **Starting values, every one to be verified and sourced in SPEC.md, the rest marked *(check)*** (sources: Microsoft Learn "NTFS overview", "ReFS overview", "exFAT file system specification", "Maximum volume sizes" / FAT32 limits; kernel `Documentation/filesystems/` for ext4, xfs, btrfs, f2fs, jfs; ext4 wiki "Ext4 Disk Layout"; OpenZFS docs; Apple "APFS reference" / File System Programming Guide; FreeBSD handbook and `ufs(5)`/`fs(5)`; the ReiserFS removal in Linux 6.13 (2025) from the kernel changelog). You may use WebSearch / web fetch to check these. Where sources disagree, prefer the vendor's or the kernel's own document and note the other.
  - FAT32: chain in the FAT, list dirs, no checksums, no permissions, no journal (chkdsk / fsck scan); max file 4 GiB − 1 B; max volume 2 TiB with 512 B sectors (16 TiB with 4 KiB sectors), Windows' own formatter stops at 32 GiB; native on all four.
  - exFAT: FAT chain plus an allocation bitmap and a "contiguous" flag (a file stored in one run skips the chain); file 16 EiB architectural; volume 128 PiB; native on Windows, Linux (since 5.4/5.7), macOS; FreeBSD third-party.
  - NTFS: MFT records, extents ("runs") in attributes, B+tree directories, metadata journal (`$LogFile`), NT ACLs, small files resident in the MFT record, compression, EFS encryption, snapshots only through the volume shadow copy service (mark "via the volume layer", not built in), shrink yes; limits depend on cluster size and Windows version: 256 TiB (64 KiB clusters) and 8 PiB (2 MiB clusters, Windows 10 1709 and later) *(check)*; Linux native read-write (in-kernel driver since 5.15), macOS read-only, FreeBSD third-party.
  - ReFS: B+trees everywhere, copy-on-write ("allocate-on-write") for metadata, checksums on metadata always and on data optionally ("integrity streams"), block cloning, no EFS, no boot volume, cannot shrink; 35 PB file and volume (Microsoft Learn ReFS overview); Windows only.
  - ext2: pointer map (12 direct + single, double, triple indirect), list dirs, no journal (fsck); 4 KiB blocks: file 2 TiB, volume 16 TiB *(check)*. ext3: ext2 plus a journal with three modes (journal / ordered / writeback), hashed (htree) dirs; same limits. ext4: extent tree, delayed allocation, hashed dirs, journal with three modes, metadata checksums (metadata_csum), optional inline data for tiny files, fscrypt encryption, offline shrink; 4 KiB: file 16 TiB, volume 1 EiB.
  - XFS: allocation groups (parallel allocation), B+trees for extents, free space and inodes, metadata journal, metadata CRCs (v5 format), reflink; cannot shrink; 8 EiB file and volume.
  - JFS (IBM): extents, B+tree dirs, metadata journal. ReiserFS 3.6: one balanced tree for everything, tail packing of small files, metadata journal; **removed from Linux in 6.13** (support `removed`).
  - Btrfs and ZFS: copy-on-write B-trees / block-pointer tree, checksums on data and metadata, snapshots, compression, built-in RAID and pooling; Btrfs shrinks, ZFS pools cannot shrink (device removal is limited). ZFS: native on FreeBSD and illumos, Linux as a separately built module (licence), others third-party; file 16 EiB, pool 2^128 B architectural.
  - F2FS: log-structured for flash (update `log`), checkpoints; Linux. HFS+: B-tree catalog, journal (since Mac OS X 10.2.2), case-insensitive by default; macOS native, Linux partial (read-write only without journal: `read-only`), Windows third-party. APFS: copy-on-write metadata, snapshots, clones, native encryption, metadata checksums only; macOS only. UFS2: soft updates (and a journal for them, SU+J) as the alternative to a journal; FreeBSD native, Linux read-only.
- **View (`view`, choice):** `compare` (default) and `timeline`.
  - **compare:** up to four columns, `fs1` … `fs4` (selects over the 17, plus "—" for an empty column). Rows, in this fixed order, each drawn the same way in every column:
    1. **Origin:** name, year, origin OS family (icon-free text chip, family colour `--c1…`).
    2. **How updates reach the disk** — the generation, the page's headline row: a pictogram per value (scan: a magnifier over the whole disk; journal: a small log in front of the disk; journal-modes: the log with "data?" switch; cow: a new branch and a moved root arrow; log: blocks appended at the head; soft-updates: ordered arrows). Each value has its own **pattern** used everywhere on the page (column header band, timeline chips): plain, ruled, double-ruled, cross-hatched … so the generation survives grayscale.
    3. **How a file's blocks are found:** a mini drawing of 4–6 cells per value: chain (cell → cell arrows through a table), pointers (an inode with direct and indirect arrows), extents (start + length runs), B-tree (a small tree).
    4. **Directories:** list / hashed / B-tree, a short pictogram + word.
    5. **Checksums:** none / metadata / metadata + data (optional) / metadata + data: two small squares (M, D), filled, half-filled (optional) or empty, with the letters.
    6. **Features:** chips, present (solid) or absent (struck, muted): permissions model, snapshots (built in / volume layer / none), compression, encryption, built-in RAID/pool, shrink, small files inline, case sensitivity, name length.
    7. **Limits:** max file and max volume as horizontal bars on one shared **log2 scale** (2^30 B … 2^70 B, with tick labels GiB, TiB, PiB, EiB; architectural limits above 2^70 shown as an arrow off the end with the exact text), so FAT32's 4 GiB vs NTFS vs ZFS is a length you can see. Exact strings below the bars.
    8. **Which OS reads it:** four marks (Windows, Linux, macOS, FreeBSD): native read-write (filled), read-only (half), third-party driver (outlined), removed (struck), none (empty), each with its letter; never colour alone.
  - **`focus` (select: all rows, or one of the 8):** the chosen row is outlined/highlighted across all columns, the others dimmed; the caption says what that row means and how the shown filesystems differ on it, generated from the data (e.g. "FAT32 has no journal: after a crash it is checked by a full scan. NTFS journals its metadata. ReFS writes metadata to new places instead (copy-on-write)."). With focus "all", the caption summarises the columns' generations.
  - **timeline:** x = year (1980 … 2026), one lane per origin family (DOS/Windows, Linux, Unix/BSD/Solaris, Apple, IBM), a chip per filesystem at its year with the update pattern from row 2, lineage arrows from `parent` (FAT16 → FAT32 → exFAT; ext2 → ext3 → ext4; HFS+ → APFS; UFS → UFS2; NTFS ⇢ ReFS dotted: "successor for servers", not a format lineage). The chips selected in compare are outlined. The caption names the three eras with their years. Every chip label at least 16 px at 1920×1080.
- **Presets (keys 1–9):** `windows` (FAT32, exFAT, NTFS, ReFS), `ext-family` (ext2, ext3, ext4, XFS), `linux-servers` (ext4, XFS, Btrfs, ZFS), `generations` (FAT32, ext3, NTFS, ZFS, focus "updates"), `usb-stick` (FAT32, exFAT, NTFS, ext4, focus "OS"), `limits` (FAT32, ext3, NTFS, ZFS, focus "limits"), `cow` (Btrfs, ZFS, ReFS, APFS, focus "checksums"), `old-guard` (ReiserFS, JFS, XFS, ext3), `timeline` (view timeline).
- **Tie-breaks:** timeline chips in the same lane and year are stacked by name (case-insensitive, then id); the caption lists columns left to right, skipping "—"; the same filesystem chosen twice is shown twice (no dedupe) and the caption mentions it once; with all four columns empty the stage says to pick one (a string), and the caption says so.
- **Tests (model):** every record has every field with a value from its allowed set; every `parent` exists and is older; `maxFile ≤ maxVolume` where both are exact; log2 values match the display strings within rounding; every value id has a string in both tables; caption generation is deterministic and tie-breaks hold; timeline stacking order.
- **Fitting one screen at 1920×1080** with four columns and eight rows at ≥ 20 px body text is the hard part: keep pictograms compact (one line each where possible), put long notes in the explanation, not the cells. If it cannot fit, ask the coordinator (in NOTES.md) before declaring `one-screen`.
- **Terms:** journal — dnevnik; copy-on-write — kopiranje pri pisanju; extent — ekstent / uzastopni niz blokova (check); B-tree — B-stablo; checksum — kontrolni zbroj; log-structured — zapisno strukturiran (check); soft updates — meka ažuriranja (check); allocation group — alokacijska grupa (check). Use the glossary where it has a pair; list new pairs in NOTES.md.
- **Concepts, not tools:** filesystem names are the topic, so they are named; driver and utility products are not ("a third-party driver", "a separately built module").
- **Out of scope:** on-disk byte layouts, performance benchmarks, network filesystems, cluster filesystems, optical (ISO 9660, UDF).
- **Links (`related`):** `journaling`, `filesystem`, `lnx-cow-filesystem`, `disk-partitioning`, `win-ntfs-inheritance`.
- **Level:** `intro`. **Class:** explorer.

<!-- model: filled -->

## Steps

1. `kit/new-sim.sh fs-compare sims/fs-compare` (copies the template and writes a `wip` `sim.json` stub), or the admin's + Novi simulator.
2. Write `sims/<id>/SPEC.md` from "Model and presets" above: every rule, tie-break and expected number, with its source. Check the numbers with a small script before coding (playbook §2).
3. Model in `sim.js` (pure, deterministic), rule tests in `sim.test.js`: one test per rule, tie-breaks first, and break the code once to see each test fail.
4. Page in `index.html`: stage, caption, presets, params, legend, explanation, both languages.
5. `sim.json` with every required field; `status: "wip"` until done.
6. Checks and screenshots (COMMON.md §7); `NOTES.md` with decisions, sources and timing.

## Done when

- Everything in COMMON.md §8 (definition of done) holds.
- Only files under `sims/fs-compare/` changed.
- The report lists what you could not check, the shared requests, the tags you used, and the time from start to done.
