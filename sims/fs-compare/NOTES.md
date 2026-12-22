<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# fs-compare: notes

Task `docs/tasks/w3/fs-compare.md` (catalogue `sto-fs-compare`, owner request 2026-12-20). Explorer, level `intro`.
Built 2026-12-20 in one session. Data, sources and rules: SPEC.md.

## Decisions

- **One grammar.** Every filesystem is a column with the same eight rows; the only thing that changes between columns
  is the answer. Rows 2–4 are a pictogram (inline SVG, drawn at 1:1, no SVG text) plus words; row 5 two letter
  squares; row 6 chips; row 7 bars on one log₂ axis; row 8 four letter marks. Nothing is carried by colour alone:
  the family chip has its name, the generation pattern has its words, OS marks have letters and shapes, checksum
  squares have letters.
- **Generation pattern** (scan empty, metadata journal one rule, journal with data modes double rule, soft updates
  dots, copy-on-write cross-hatch, log-structured slant) is the same in the column header band, the timeline chip
  swatch and the timeline legend. The grayscale screenshot keeps it legible.
- **Limits:** one log₂ axis 2³⁰…2⁷⁰ (GiB, TiB, PiB, EiB, ZiB ticks), file = solid bar, volume = outlined bar, under the
  same axis per column so the column's two bars are directly comparable; values past 2⁷⁰ (ZFS 2¹²⁸ B, UFS2 2⁸⁰ B) end
  in ▶ and say "theoretical". Where a limit depends on cluster/block size or Windows version, the exact string carries
  the condition in brackets; a second common value (`alt`) is a yellow notch on the bar and written after "▮"
  (NTFS 8 PiB at 2 MiB clusters ▮ 16 TiB at the default 4 KiB; FAT32 2 TiB ▮ 32 GiB that Windows formats).
- **NTFS alt = 16 TiB (default 4 KiB clusters)** rather than the task's 256 TiB (64 KiB clusters): the default
  cluster size is what a student's disk has. 256 TiB stays in SPEC.md's sources (MS Learn NTFS overview table).
- **Snapshots `volume`** for filesystems without their own snapshots that support a freeze (NTFS via the shadow copy
  service; ext2/ext3/ext4/XFS/JFS/ReiserFS/F2FS via the volume layer). Chip "snapshots (volume layer)", dashed. FAT and
  exFAT get `none` (no freeze). My classification; ext2 has a freeze as well (`ext2_freeze`,
  https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/tree/fs/ext2/super.c?h=v6.12).
- **Timeline:** greedy row packing per lane with measured chip widths (two passes: measure, then lay out), so chips
  never overlap at 1920×1080; links route around chips in between (a link that would cross a chip runs along the
  gap under the row). Predecessor chips (FAT12, UFS1, HFS, JFS1, ext) are dashed and cannot be picked as columns.
  HPFS (optional in the task) is left out: it has no lineage arrow to anything on the page.
- **Focus** frames the row (ink outline + ▶ on its label) and dims the rest to 35 %; with focus the caption explains
  that row from the data (SPEC §4). Focus is hidden in the timeline view.
- **Empty columns:** "—" in a select leaves that column empty (a "—" in its header). All four empty → the stage says
  to pick one (`pickOne`) and so does the caption (`capEmpty`).
- **Panel:** the four column selects sit two by two so the panel fits 1080 px without its own scroll.
- **Phone (375×812):** the compare grid keeps a 58rem minimum width and scrolls sideways inside the stage (the page
  itself does not); rows size to their content. The timeline is 34rem high and scrolls the same way. A projector
  page first; the phone layout is usable, not designed.
- **Legibility at 1920×1080:** 4 columns × 8 rows fit at the kit's 20 px body text with no shrinking: compact cells
  (pictogram beside the words in rows 2–4; features as 0.85rem chips, the smallest text on the page, ≥ 16 px; limit
  strings 1rem). Every preset was screenshotted in both languages and fits with no stage scroll.

## Deviations from the task

- **APFS ← HFS+ is drawn dotted ("successor, new format")**, not a solid format lineage: APFS is not a version of
  HFS+ (new on-disk format), same as NTFS ⇢ ReFS.
- **JFS record year 1999** (the OS/2 JFS that Linux ported, the one in the columns) with a predecessor chip **JFS1
  1990** (AIX 3.1). So the journal era starts in 1990 with JFS1, not with NTFS 1993.
- **Extra fields:** `parentKind` ('format' | 'successor'), limit `cond`/`alt`/`approx`/`minus1`, a `pow2blocks4k`
  unit for APFS, feature values `yes | some | no` (`some` = with a condition named in a note, e.g. ReFS encryption,
  ZFS shrink, ext4 inline data).
- **FAT32 "16 TiB with 4 KiB sectors"** (task) is not shown; the page shows 2 TiB at 512 B sectors and Windows'
  32 GiB formatting limit. I found no primary source for 16 TiB.

## Starting values that were wrong (old → new, source)

| Value | Task said | Now | Source |
|---|---|---|---|
| exFAT max file | 16 EiB architectural | 128 PiB (= volume) | exFAT spec: DataLength ≤ size of the cluster heap; clusters ≤ 2³²−11 × 32 MiB |
| ReFS encryption | none ("no EFS") | `some`: file system encryption, Windows Server 2025 only (EFS still no) | MS Learn ReFS overview, feature table |
| ReiserFS updates | metadata journal | `journal-modes` (data=ordered default / journal / writeback) | Linux fs/reiserfs/super.c (v6.12) mount options |
| ReiserFS max file | — (my draft 8 TiB) | ≈ 2 TiB at 4 KiB blocks | super.c: s_maxbytes = (512 << 32) − blocksize |
| JFS volume | — (draft 32 PB, unsupported) | 4 PiB (4 KiB blocks, the only block size on Linux) | fs/jfs super.c s_maxbytes = blocksize << 40; IBM jfs.pdf "4 petabytes" |
| ZFS year | (timeline) | 2006, Solaris 10 6/06 | Oracle Solaris 10 6/06 release; the 2005 OpenSolaris code drop not checked |

## Unconfirmed values *(check)*

FAT16 year 1984; FAT32 year 1996 (Windows 95 OSR2, year not stated by MS); exFAT year 2006 (Windows CE 6.0) and
macOS since 10.6.5; NTFS year 1993 (Windows NT 3.1); ReFS case sensitivity (`insensitive`) and inline small files
(`no`); HFS+ compression (`yes`, 10.6+); ZFS max file 16 EiB (secondary) and directories as hash
(ZAP); Btrfs volume 16 EiB; XFS volume 8 EiB − 1 B (secondary: Oracle docs); UFS2 volume ≈ 2⁸⁰ B (mailing lists only, and they
disagree); FAT `shrink: yes`, exFAT `shrink: no`; third-party support
for ZFS/APFS/Btrfs on Windows and macOS (drivers exist; not checked per OS version); macOS permissions classed as
`posix` (it also has its own ACLs); era start years follow from the above.

Verified in the fact check: the HFS+ volume limit is 2³² allocation blocks (Apple, *Volume Format Comparison*,
https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/APFS_Guide/VolumeFormatComparison/VolumeFormatComparison.html),
so ≈ 8 EiB needs 2 GiB blocks and 4 KiB blocks give 16 TiB. ReFS writes file data to a new place only with integrity
streams on (https://learn.microsoft.com/en-us/windows-server/storage/refs/integrity-streams), its metadata always: the
updates caption says so (`capRefsData`). ZFS names up to 1023 B with `longname`
(https://openzfs.github.io/openzfs-docs/man/master/7/zfsprops.7.html). Computed: UFS2 file 8192³ × 64 KiB = 32 PiB; F2FS
and ReiserFS volumes 2³² × 4 KiB = 16 TiB.

## Sources

Microsoft Learn: "File system functionality comparison", "NTFS overview", "ReFS overview", "ReFS integrity streams",
"exFAT file system specification", KB "FAT, HPFS and NTFS file systems", WS2003 FAT32 limits (cc776720); Raymond
Chen, TechNet Magazine (cc160978); Windows Insider build 27686 post (FAT32 format limit). Linux kernel documentation:
filesystems/ext2, ext4 (blocks, admin-guide), xfs (admin-guide), f2fs, jfs; kernel sources fs/jfs/super.c,
fs/reiserfs/super.c (v6.12), fs/hfsplus/super.c; kernelnewbies (5.4, 5.7, 5.15, 6.13); btrfs(5) "Limits" and the
Btrfs status page; OpenZFS documentation (zpool-remove, zfsprops, licence), Oracle ZFS administration guide; Apple
TN1150, APFS Reference, Apple File System Guide (archived comparison table), APFS FAQ, Apple support 101830 (NTFS read
only) and 100866 (HFS+ journaling); FreeBSD handbook, ext2fs(4), 5.0/12.0/14.0 release notes, tunefs(8), growfs(8);
McKusick, "Enhancements to the Fast Filesystem to Support Multi-Terabyte Storage Systems" (BSDCon 2003); USENIX 1996
XFS paper; IBM JFS FAQ and jfs.pdf; course book `uvod-u-linux` ch. 11 for the Croatian terms.

## Term pairs (missing from `kit/glossary.js`; written out in both tables)

| en | hr | note |
|---|---|---|
| copy-on-write | kopiranje pri pisanju | as in `lnx-cow-filesystem`, `journaling` |
| checksum | kontrolni zbroj | |
| B-tree | B-stablo | |
| log-structured | zapisno strukturiran | *(check)* |
| soft updates | meka ažuriranja | *(check)* |
| allocation group | skupina alokacije | course book ch. 11; task suggested "alokacijska grupa" |
| snapshot | snimka | |
| metadata | metapodaci | |
| volume | volumen | course book |
| journal | dnevnik | `journaling` asks for the same pair |
| hash table | raspršena tablica | |

## Shared requests (not done here: outside this folder)

- Glossary: the term pairs above (`journal`, `copy-on-write` are also requested by `journaling`).
- learn.json: place `fs-compare` under `storage/filesystems` (a leaf such as `storage/filesystems/compare`, or next to
  `allocation`), and cross-list under `linux/disks-memory/filesystems`.
- Kit: `t.n(key, n, vars)` stringifies DOM-node placeholders ("[object HTMLSpanElement]") where `t.parts` keeps them;
  I use `t.parts(key, {n, …})`, which picks the plural form. A warning in `t.n` (or node support) would save the next
  sim the same bug.

## Time

Started 2026-12-20T23:28:02+01:00 (task received); gate passed and committed 2026-12-20 (see the commit time). One
context compaction in between.
