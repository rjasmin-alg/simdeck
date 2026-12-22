<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-storage-spaces: SPEC

One concept: **mirror vs parity, columns, how many disks you can lose.** The student builds a pool (disks,
resiliency, columns, disk size) and fails disks by clicking them. Explorer: the state is a pure function of the
params. Task: `docs/tasks/w3/win-storage-spaces.md`; catalogue `docs/catalogue.md` §4.5.7.

Sources: UL = `~/projects/uvod-u-linux/book/chapters/12-lvm-zauzece-redundancija.md`, „Redundantno polje
diskova" (zrcaljenje, parnost, polje oslabi) and Primjer 3. MS = Microsoft Learn, *Storage Spaces overview*;
*Deploy Storage Spaces on a stand-alone server*; *Fault tolerance and storage efficiency in Storage Spaces Direct*
(arithmetic only). The minimum disks for simple, two-way, three-way and single parity were checked against the
stand-alone deployment page (search result text, 2026-12-21); every other Windows number is marked *(check)*.

## Params

| Param | Values | Default |
|---|---|---|
| `disks` | 1…8 | 4 |
| `resiliency` | `simple`, `mirror2`, `mirror3`, `parity1`, `parity2` | `mirror2` |
| `columns` | 1…8, clamped by rule 3 | 2 |
| `sizeGB` | 1000, 4000 | 1000 |
| `failed` | bit mask, Disk d = bit d (0…255); bits ≥ `disks` ignored | 0 |

A URL may carry anything: numbers are rounded (.5 up) and clamped, empty or unknown values fall back to the default.

## Rules

1. **Copies and parity pieces.** Simple keeps 1 copy; two-way mirror 2, three-way mirror 3; single parity keeps 1
   parity piece per stripe, dual parity 2. (MS overview, resiliency types *(check)*; UL for mirror and parity.)
2. **Minimum disks.** simple 1, two-way 2, three-way 5, single parity 3 (MS *Deploy… stand-alone*, checked), dual
   parity 7 (task file; confirmed in https://learn.microsoft.com/en-us/archive/technet-wiki/11382.storage-spaces-frequently-asked-questions-faq). Below the minimum the option is shown disabled (`aria-disabled`) with the reason; a click on it
   changes nothing and the caption says why. If the pool shrinks below the minimum of the chosen resiliency (the
   disks slider, a URL), the state is `blocked` (`vdState: 'blocked'`, no slabs) and the stage says what is needed.
3. **Columns.** One stripe spans `width` disks: columns × copies (simple, mirror) or columns (parity). So columns ≤
   ⌊N / copies⌋ (simple, mirror) or ≤ N (parity) (same FAQ). Parity also needs columns ≥ its minimum disks (single 3,
   dual 7; same FAQ), else (c − 1)/c would allow a 1- or 2-piece "stripe"; mirror and simple ≥ 1. Columns are
   clamped into that range; when the pool is blocked (rule 2) they are left as given.
4. **Efficiency** = usable / raw: simple 1, two-way 1/2, three-way 1/3, single parity (c − 1)/c, dual parity
   (c − 2)/c (derived; UL). Raw = N × size; usable = raw × efficiency (the model ignores slab rounding and the space
   Windows reserves *(check)*). Kept as a fraction; shown to one decimal: 50 %, 33,3 %, 66,7 %, 71,4 %.
5. **Placement (model simplification, stated on the page).** 8 slabs; slab s uses disks (s·w + j) mod N for
   j = 0…w − 1. Mirror: piece j belongs to column ⌊j / copies⌋; the first piece of each column is the data, the rest
   are copies. Parity: piece j is parity when (j + s) mod c ≥ c − parity (rotates one place left per slab, a display
   choice: which piece is parity does not change any count); data pieces are numbered 0, 1, … in order. Real Storage
   Spaces places slabs by free space *(check)*. Since w ≤ N, a slab never puts two pieces on one disk; since 8·w ≥ N,
   every disk holds a piece of some slab.
6. **Loss.** A mirror (or simple) slab is lost when every copy of at least one column is on a failed disk. A parity
   slab is lost when more of its pieces failed than it has parity pieces. **Tie-breaks:** copies − 1 failed in a
   column → not lost; failed pieces = parity → not lost (degraded). Slab status: `ok` (no failed piece), `degraded`
   (some failed, not lost), `lost`. Virtual disk: `failed` when any slab is lost (one lost slab fails the whole
   virtual disk), else `degraded` when any disk failed, else `healthy` (derived; UL „polje oslabi").
7. **How many disks you can lose.** Over every set of failed disks (≤ 2⁸ sets): `guaranteed` = the most failures
   that never lose a slab whichever disks fail; `best` = the most failures some choice survives. `guaranteed` equals
   copies − 1 (mirror, simple: 0) or the parity count, tested over every pool in range; `best` depends on the layout
   (derived; preset `which-two`). Tie-break for the example set: the lowest mask.
8. **Changed mark.** Only a click on a disk marks what changed: that disk's head, and the slabs whose status
   changed. Presets, sliders and reset mark nothing.

## Captions (keys from `captionKey`)

| Case | Key | Notes |
|---|---|---|
| blocked | `cBlocked` | — |
| no failed disk | `cHealthy` | `nBest` when best > guaranteed; `nParityCost` for parity |
| failed disks, nothing lost | `cDegradedMirror` or `cDegradedParity` (simple is never degraded: rule 5 puts a piece on every disk) | `nLucky` when failures > guaranteed |
| lost, mirror | `cLostMirror` (names the first lost slab's first lost column) | `nOther` when failures ≤ best |
| lost, parity | `cLostParity` | `nOther` |
| lost, simple | `cLostSimple` | `nOther` |

A rejected click on a disabled resiliency adds the one-off note `nRejected` (page only).

## Presets (numbers checked by script: `NOTES.md`, "Checks")

| id | Pool | Failed | Expected |
|---|---|---|---|
| `mirror-one` | 4 × 1000 GB, two-way, 2 columns | Disk 0 | degraded, 0 slabs lost; usable 2000 GB of 4000; guaranteed 1, best 2 |
| `which-two` | same | Disk 0, 1 | all 8 slabs lost (both copies of column 0); with Disk 0, 2 instead: degraded |
| `parity3` | 3 disks, single parity, 3 columns | Disk 0 | 66,7 %; degraded; a second failure → failed (8 lost) |
| `dual-parity7` | 7 disks, dual parity, 7 columns | Disk 2, 5 | 71,4 %; degraded; a third (Disk 0) → failed |
| `simple` | 4 disks, simple, 4 columns | Disk 1 | failed, 8 lost; any one disk fails it; guaranteed 0 |
| `three-way` | 5 disks, three-way, 1 column | Disk 0, 1 | 33,3 %; degraded; every pair of 2 → degraded; guaranteed 2, best 3 (example: Disk 0, 1, 3, the lowest mask; Disk 0, 2, 4 survives too) |

Extra numbers the tests pin: two-way on 8 disks, 4 columns and on 8 disks, 1 column: guaranteed 1, best 4 (more
columns, no more failures guaranteed); two-way on 5 disks, 1 column: best 2.

## Out of scope

Storage Spaces Direct (several servers), tiering and cache, repair and rebuild timing (`lnx-raid-rebuild`), thin
provisioning; RAID levels in general (`ossim-raid-cache`).
