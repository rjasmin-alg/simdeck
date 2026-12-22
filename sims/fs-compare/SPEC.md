<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# fs-compare: spec

One concept: **every filesystem answers the same questions (how updates reach the disk, how a file's blocks are
found, how a directory is searched, what is checksummed, which features, how large, who reads it), and the answers
changed by generation: check all the metadata → journal → copy-on-write.** Task `docs/tasks/w3/fs-compare.md`, catalogue
`sto-fs-compare`. Explorer (no steps), level `intro`. Owner's ask: one visual grammar for NTFS vs ReFS vs FAT and for
ext2/3/4, XFS, Btrfs, ZFS, ReiserFS "and the lot".

## 1. Views

- **compare** (default): up to four columns (`fs1`…`fs4`, each a filesystem or `-` = empty) × eight rows (§3). A
  `focus` row selector frames one row and dims the others to 35 % opacity; the caption then talks about that row.
- **timeline**: 1980–2026, one lane per family (§2 `origin`), one chip per filesystem (17 records + 5 predecessor
  chips drawn dashed). Chip = update-generation pattern swatch + name + year. Lineage arrows: solid = new version of the
  same format, dotted = successor with a new format. Era lines mark where each generation starts. The four columns
  picked in compare are outlined.

## 2. Data

Every value below has its source. *(check)* = not confirmed in a primary source; the value shown is the best
secondary or derived one. Limits are stored as `{n, unit, log2}` (log2 = exact base-2 logarithm of the size in bytes,
2 decimals; units B…YiB, TB/PB decimal, `pow2` = 2ⁿ B, `pow2blocks4k` = 2ⁿ blocks of 4 KiB). A limit that depends on
cluster/block size or OS version carries `cond` (shown in brackets) and sometimes an `alt` (a second, more common
value, drawn as a yellow notch on the bar and written after "▮").

### 2.1 Field values

| Field | Values (id → meaning) |
|---|---|
| `origin` | `dos-windows`, `linux`, `unix` (BSD, Solaris, IRIX), `apple`, `ibm` |
| `update` | `scan` no journal, all the metadata checked after a crash · `journal-meta` metadata journal · `journal-modes` journal with data modes (journal / ordered / writeback) · `soft-updates` ordered writes + background check · `cow` copy-on-write · `log` log-structured |
| `blocks` | `chain` FAT chain · `pointers` direct + indirect pointer tree · `extents` start + length · `btree` extents in a B-tree |
| `dirs` | `list` linear list · `hash` hash table/hashed tree · `btree` B-tree |
| `checksums` | `none` · `meta` metadata only · `meta-data-opt` metadata always, data optional · `meta-data` metadata and data |
| `perms` | `none` · `posix` owner/group/mode (+ POSIX ACL) · `nt-acl` NT ACLs · `posix-nfs4` POSIX + NFSv4 ACLs |
| `features.snapshots` | `built-in` · `volume` (only via the volume layer under it, with a freeze) · `none` |
| `features.compression/encryption/volumes/shrink/inline` | `yes` · `some` (with a condition, see note) · `no` |
| `features.case` | `insensitive` · `sensitive` · `option` |
| `support.<os>` (windows, linux, macos, freebsd) | `native` read-write · `read-only` · `third-party` driver/module · `removed` · `none` |

### 2.2 Records

| id | year | origin, parent | update / blocks / dirs / checksums / perms | max file | max volume | sources |
|---|---|---|---|---|---|---|
| fat16 | 1984 *(check)* | dos-windows, FAT12 (format) | scan / chain / list / none / none | 2 GiB (32 KiB clusters); ▮ 4 GiB − 1 B (64 KiB, NT) | 2 GiB (32 KiB); ▮ 4 GiB (64 KiB, NT) | MS "FAT, HPFS and NTFS" overview (KB 100108) |
| fat32 | 1996 *(check)* | dos-windows, FAT16 (format) | scan / chain / list / none / none | 4 GiB − 1 B | 2 TiB (512 B sectors); ▮ 32 GiB (Windows formats it) | MS WS2003 cc776720; Raymond Chen, TechNet Magazine cc160978; Win 11 build 27686 raises format limit (note) |
| exfat | 2006 *(check)* | dos-windows, FAT32 (format) | scan / chain (+ contiguous flag) / list / meta / none | 128 PiB (= volume) | 128 PiB (32 MiB clusters) | MS exFAT specification (clusters ≤ 2³²−11, cluster ≤ 32 MiB, DataLength ≤ cluster heap, SetChecksum) |
| ntfs | 1993 *(check)* | dos-windows | journal-meta / extents / btree / none / nt-acl | 8 PiB (2 MiB clusters, Win 10 1709+); ▮ 16 TiB (4 KiB) | same | MS Learn "NTFS overview", "File system functionality comparison" |
| refs | 2012 | dos-windows, NTFS (successor) | cow / btree / btree / meta-data-opt / nt-acl | 35 PB | 35 PB | MS Learn "ReFS overview", "Integrity streams"; WS2012 first release |
| ext2 | 1993 | linux, ext (format) | scan / pointers / list / none / posix | 2 TiB (4 KiB blocks) | 16 TiB (4 KiB) | kernel doc filesystems/ext2 |
| ext3 | 2001 | linux, ext2 (format) | journal-modes / pointers / hash (htree) / none / posix | 2 TiB (4 KiB) | 16 TiB (4 KiB) | kernel doc ext2 (same layout); ext3 in 2.4.15 (2001-11-23) |
| ext4 | 2008 | linux, ext3 (format) | journal-modes / extents / hash / meta / posix | 16 TiB (4 KiB) | 1 EiB (48-bit block numbers × 4 KiB) | kernel doc filesystems/ext4 blocks.html, admin-guide/ext4; stable 2.6.28 |
| xfs | 1994 | unix | journal-meta / extents / btree / meta (V5) / posix | 8 EiB − 1 B | 8 EiB − 1 B *(check, secondary)* | kernel admin-guide/xfs (V5 checksums, B-trees); s_maxbytes = MAX_LFS_FILESIZE; IRIX 5.3 Dec 1994 (USENIX 1996 paper) |
| jfs | 1999 | ibm, JFS1 (format) | journal-meta / extents / btree / none / posix | 4 PiB (4 KiB) | 4 PiB (4 KiB) | kernel fs/jfs super.c (s_maxbytes = blocksize << 40), IBM jfs.pdf "4 petabytes"; JFS FAQ (OS/2 Warp Server April 1999) |
| reiserfs | 2001 | linux | journal-modes / btree / btree / none / posix | ≈ 2 TiB (4 KiB) | 16 TiB (4 KiB, derived from 32-bit block count) *(check)* | kernel fs/reiserfs super.c v6.12 (data= modes, s_maxbytes); merged 2.4.1; removed in Linux 6.13; FreeBSD r300062 |
| btrfs | 2009 | linux | cow / btree / btree / meta-data / posix | 16 EiB; ▮ 8 EiB (Linux VFS) | 16 EiB *(check)* | btrfs(5) man page "Limits", Status page; 2.6.29 |
| zfs | 2006 | unix | cow / pointers (block-pointer tree) / hash (ZAP) *(check)* / meta-data / posix-nfs4 | 16 EiB *(check, secondary)* | 2¹²⁸ B (theoretical) | Oracle ZFS admin guide ("128-bit", checksums, CoW); Solaris 10 6/06; OpenZFS docs (zpool-remove, encryption 0.8.0, casesensitivity, embedded_data, license) |
| f2fs | 2013 | linux | log / pointers / hash / meta / posix | ≈ 3.94 TiB (4 KiB) | 16 TiB (4 KiB, derived from 32-bit block_t) *(check)* | kernel doc filesystems/f2fs; Linux 3.8 |
| hfsplus | 1998 | apple, HFS (format) | journal-meta / extents / btree / none / posix | 2⁶³ B | ≈ 8 EiB (2 GiB blocks); ▮ 16 TiB (4 KiB blocks) | Apple TN1150 and the Volume Format Comparison (2³² allocation blocks; the block size is a 32-bit power of two, so 2³² × 2³¹ B and 2³² × 2¹² B); journaling Mac OS X Server 10.2.2 (Apple support 100866) |
| apfs | 2017 | apple, HFS+ (successor) | cow / btree / btree / meta / posix | 2⁶³ B | 2⁶³ blocks of 4 KiB (theoretical) | Apple File System Guide comparison table (archived), APFS Reference PDF, APFS FAQ (Fletcher checksums, metadata only) |
| ufs2 | 2003 | unix, UFS1 (format) | soft-updates / pointers / list / meta / posix-nfs4 | ≈ 32 PiB (64 KiB blocks) *(check)* | ≈ 2⁸⁰ B (theoretical) *(check)* | FreeBSD 5.0 announcement; McKusick BSDCon 2003; FreeBSD 12.0 / 14.0 release notes (check hashes); tunefs(8) -N |

Predecessor chips (timeline only, no column): FAT12 1980 (dos-windows, scan), UFS1 1983 (unix, scan), HFS 1985
(apple, scan), JFS1 1990 (ibm, journal-meta: AIX 3.1), ext 1992 (linux, scan).

### 2.3 Features (yes / some / no) and OS support

| id | snapshots | compression | encryption | volumes (RAID/pool) | shrink | small files inline | case | name max | W / L / M / F |
|---|---|---|---|---|---|---|---|---|---|
| fat16 | none | no | no | no | yes *(check)* | no | insensitive | 255 UTF-16 (LFN) | native ×4 |
| fat32 | none | no | no | no | yes *(check)* | no | insensitive | 255 UTF-16 (LFN) | native ×4 |
| exfat | none | no | no | no | no *(check)* | no | insensitive | 255 UTF-16 | native / native (5.7) / native / third-party |
| ntfs | volume (VSS) | yes | yes | no | yes | yes (resident) | option | 255 UTF-16 | native / native (5.15) / read-only / third-party |
| refs | built-in (file-level, WS2022+) | yes | some (WS2025 only) | no | no | no | insensitive *(check)* | 255 UTF-16 | native / none / none / none |
| ext2 | volume | no | no | no | yes (offline) | no | sensitive | 255 B | third-party / native / third-party / native |
| ext3 | volume | no | no | no | yes (offline) | no | sensitive | 255 B | third-party / native / third-party / native (no journal) |
| ext4 | volume | no | yes (fscrypt) | no | yes (offline) | some (inline_data) | option (casefold) | 255 B | third-party / native / third-party / native (no journal) |
| xfs | volume | no | no | no | no (tail of last AG only, experimental) | no | sensitive | 255 B | none / native / none / removed |
| jfs | volume | no | no | no | no (grows only) | no | sensitive | 255 UTF-16 | none / native / none / none |
| reiserfs | volume | no | no | no | yes (offline) | yes (tails) | sensitive | 255 B | none / removed / none / removed |
| btrfs | built-in | yes | no | yes (RAID5/6 not for production) | yes (online) | yes | sensitive | 255 B | third-party / native / none / none |
| zfs | built-in | yes | yes (0.8.0+) | yes | some (top-level vdev removal, not raidz) | some (embedded ≤ 112 B) | option | 255 B (longname: 1023 B, off by default) | third-party / third-party / third-party / native |
| f2fs | volume | yes | yes | no | yes (5.3+) | yes | option (5.4+) | 255 B | none / native / none / none |
| hfsplus | none | yes *(check: 10.6+)* | no | no | yes | no | option (HFSX) | 255 UTF-16 | third-party / read-only / native / third-party |
| apfs | built-in | yes | yes | some (space sharing) | yes | no | option | 255 B (UTF-8) | third-party / third-party / native / none |
| ufs2 | built-in | no | no | no | no (growfs grows only) | no | sensitive | 255 B | none / read-only / none / native |

`volume` snapshots = the filesystem has no snapshots of its own but supports a freeze, so the volume layer under it
(LVM, VSS) can snapshot it — my classification; ext2 belongs here too (`.freeze_fs = ext2_freeze`, Linux v6.12 fs/ext2/super.c). Third-party OS support never names the driver (concepts,
not tools).

## 3. Rows (compare view)

| Row (`focus` id) | Drawn as | Caption when focused |
|---|---|---|
| `origin` | name, year, family chip (family colour + text), a band in the update-generation pattern | each column's year and family; the span from the oldest to the newest |
| `updates` | pictogram per `update` + words | groups of columns by value |
| `blocks` | pictogram per `blocks` + words | groups |
| `dirs` | small pictogram per `dirs` + words | groups |
| `checksums` | two squares M / D (P in hr): filled = checksummed, half = optional, dashed = no | groups |
| `features` | chips: solid = yes, dashed = some, dotted + struck + muted = no; permissions and name max as chips | which features differ, which are the same |
| `limits` | log₂ axis GiB…ZiB (2³⁰…2⁷⁰); solid bar = file, outlined bar = volume, ▶ past the right end; `alt` = yellow notch; exact strings under the bars | smallest and largest file and volume, ratio as 2ⁿ |
| `os` | four marks W L M F: filled native, half read-only, thick border third-party, struck removed, dashed none | per column: which OS read-write, read-only, via third party, removed |

Update-generation pattern (headers' band, timeline chip swatch, legend), same in both views, never the only carrier
(always with words): scan = empty, journal-meta = one rule, journal-modes = double rule, soft-updates = dots, cow =
cross-hatch, log = slant.

## 4. Caption parts (`captionParts(cols, focus)`) and tie-breaks

- Columns are read left to right; `-` (and unknown ids) are skipped; the same filesystem in two columns is named once.
- All columns empty → `[{k:'empty'}]` in every focus.
- `all` → `generations`: groups by `update`, in order of first appearance.
- Grouped rows (`updates`, `blocks`, `dirs`, `checksums`) → groups by value in order of first appearance.
- `limits`: min and max by log2; ties go to the leftmost column; ratio = max − min in log2, rounded.
- `features`: `differ` = features whose value is not the same in every column, `same` the rest, in `FEATURES` order.
- `os`: per column, the OSes split by support level.
- Timeline: `eras` (first record or predecessor of each era by chip order) + `picked` (the distinct columns).

## 5. Timeline layout and tie-breaks

- Chip order: year, then name case-insensitively, then id.
- Per lane, greedy row packing: each chip takes the first row whose last chip ends (year + width in years + gap)
  at or before its year; otherwise a new row. Widths come from the page (measured chip widths ÷ px per year).
- Links: parent → child within a lane; `parentKind` `format` = solid, `successor` = dotted (NTFS → ReFS, HFS+ → APFS).
- Eras: scan from 1980 (FAT12), journal from 1990 (JFS1), copy-on-write from 2006 (ZFS).

## 6. Presets (keys 1–9)

| id | view | fs1–fs4 | focus |
|---|---|---|---|
| windows | compare | FAT32, exFAT, NTFS, ReFS | all |
| ext-family | compare | ext2, ext3, ext4, XFS | all |
| linux-servers | compare | ext4, XFS, Btrfs, ZFS | all |
| generations | compare | FAT32, ext3, NTFS, ZFS | updates |
| usb-stick | compare | FAT32, exFAT, NTFS, ext4 | os |
| limits | compare | FAT32, ext3, NTFS, ZFS | limits |
| cow | compare | Btrfs, ZFS, ReFS, APFS | checksums |
| old-guard | compare | ReiserFS, JFS, XFS, ext3 | all |
| timeline | timeline | FAT32, NTFS, ext4, ZFS | all |

Defaults = the `windows` preset.
