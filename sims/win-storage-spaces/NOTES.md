<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-storage-spaces: notes

New explorer (task `docs/tasks/w3/win-storage-spaces.md`, catalogue §4.5.7, wave 3). Kit view **K3**
(`Simdeck.blockGrid`) draws the pool: one column per disk, one row per slab. Rules and expected numbers: `SPEC.md`.

## Decisions

- **One grid, disks as columns, slabs as rows** (the task's scene). A disk that holds no piece of a slab shows an
  empty (free) cell there, so the grid keeps its shape; on a failed disk those cells are `dead` too, so the failed
  column reads as one crossed column.
- **Cell kinds:** data `fill` (colour = mirror/simple column, one colour for parity data), mirror copy `soft`
  (same colour, hatched), parity `ghost` (dashed outline, `P` / `Q`), a piece on a failed disk `dead`, and `bad`
  (red ✕) when its slab is lost. A lost slab also gets a K3 span over the whole row with `c: 'lost'`, which the page
  CSS draws as a red frame, plus the aside "✕ izgubljen" and a red label: colour, frame, ✕ and words.
- **Parity rotation** (rule 5): the task fixes which disks a slab uses but not which piece is parity. The page rotates
  parity one place left per slab (RAID 5/6-like). It changes no count (loss is by number of failed pieces); it only
  keeps the picture honest that parity is spread over all disks.
- **Parity column floor** (rule 3): single parity ≥ 3 columns, dual ≥ 7, the same as the minimum disks; otherwise
  `(c − 1)/c` would allow a 2-piece "parity stripe" at 50 %. Checked: https://learn.microsoft.com/en-us/archive/technet-wiki/11382.storage-spaces-frequently-asked-questions-faq
- **"Survives losing"** shows two numbers: the guarantee (`copies − 1` or the parity count) and, in grey, the most
  some lucky choice survives ("at most 2 (depends which)"). Both by brute force over all ≤ 2⁸ failure sets; a test
  checks the guarantee equals the formula for every pool in range. This is rule 7 and answers the first and third
  misconceptions (two-way on four disks survives *some* two failures, never *any* two; more columns raise nothing).
- **Disabled resiliency options** (rule 2): the kit's `choice` control has no per-option disable, so the page marks
  the buttons `aria-disabled` (they keep focus, COMMON §11), gives each a title with its minimum, writes "Too few disks
  for: 3-way mirror (5), dual parity (7)" into the control's hint after the kit's sync, and refuses the click in a
  capture listener; the caption then says why. Shrinking the pool under the chosen resiliency (the disks slider, a
  URL) keeps the choice and shows a "does not fit" panel instead of the grid (`vdState: 'blocked'`), so growing the
  pool again brings it back; the columns control is disabled meanwhile.
- **Click state** is a hidden range param `failed` (bit mask, Disk d = bit d), as in `ec-vs-replication`: it lives in
  the URL and presets set it. Disk heads are buttons (`aria-pressed`, keyboard); any cell of a column also toggles it.
- **Changed marks** only after a click on a disk (rule 8): the disk's head and the labels of slabs whose status
  changed (kit `sd-changed`). Presets, sliders and reset mark nothing.
- **Usable capacity** = raw × efficiency, no slab rounding or reserve *(check)*: 2000 GB of 4000 for the task's preset.
- **Presets open on their point:** `mirror-one` Disk 0 down; `which-two` Disk 0 and 1 down (the hint says to restore
  Disk 1 and fail Disk 2); `parity3` Disk 0 down; `dual-parity7` Disk 2 and 5 down; `simple` Disk 1 down;
  `three-way` Disk 0 and 1 down.
- **Concepts, not tools:** Storage Spaces is the Windows Server feature the WIN2 course teaches (COMMON §1), so it is
  named in the title; no cmdlets or other products appear. Documentation titles are only here and in SPEC.

## Deviations from the task

- **State shape:** the task lists `slabs: [{disks, role, lost}]`; each slab also carries `col`, `num`, `hit`,
  `lostCols` and `status`, and the state adds `copies`, `parity`, `width`, `guaranteed`, `best`, `bestSet`,
  `blocked`, `lostCount`, `firstLost`. `failed` (param) is a mask; `state.failed` is the list of ids.
- **Lost-row label:** "izgubljen" (agrees with *odsječak*) instead of the task's "izgubljeno".
- **Captions:** the task's two captions are produced with the state's numbers: "Otkazali su Disk 0 i Disk 1 — obje
  kopije stupca 0: izgubljeno je 8 odsječaka od 8, virtualni disk je izgubljen." and "Dvostruka parnost na 7
  diskova: 71,4 % prostora (5000 GB od 7000 GB), preživljava dva bilo koja kvara." (the latter with nothing failed;
  the preset opens with Disk 2 and 5 down, so its caption is the degraded one).
- **Legend:** "changed" is on slab labels and the disk head, not on every cell of a changed slab (eight rows of yellow
  cells hid the pieces).

## Sources

- UL ch12, „Redundantno polje diskova": zrcaljenje, parnost (definition), RAID 5 parity spread over all devices,
  RAID 6 any two, the array "oslabi" (degraded); Primjer 3.
- Microsoft Learn, *Deploy Storage Spaces on a stand-alone server*: simple 1 disk, two-way mirror 2, three-way
  mirror 5, parity 3 (checked 2026-12-21 through a web search of learn.microsoft.com; page text as quoted in the
  results). Dual parity 7 was not on that page; it, the column minimums 3 and 7 and
  disks = columns × copies are in the FAQ's table (https://learn.microsoft.com/en-us/archive/technet-wiki/11382.storage-spaces-frequently-asked-questions-faq, 2026-12-22).
- Microsoft Learn, *Storage Spaces overview* (resiliency types) and *Fault tolerance and storage efficiency*
  (efficiency arithmetic): not opened; the arithmetic is the usual one *(check)*.
- Slab size (256 MB) and placement by free space: not used in numbers, mentioned only as "the real placement picks
  disks by free space" *(check)*.

### Simplifications the page states (2026-12-22)

- A slab is a 256 MB unit of allocation (Microsoft Research slides,
  https://www.microsoft.com/en-us/research/uploads/prod/2016/11/LRC-Erasure-Coding-in-Windows-Storage-Spaces.pdf), and a
  stripe is one pass of data, 256 KB per column by default (the FAQ), so one slab holds many stripes. The page draws
  one stripe per slab.
- Pool quorum: https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/understand-quorum (majority, "50% + 1") and
  https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/storage-spaces-states (a pool that loses quorum goes read-only). The quorum page is
  written for clusters; what a stand-alone pool does with half its disks lost is not settled, so the page only says
  availability is not guaranteed *(check)*.

### Unchecked (*(check)*)

usable = raw × efficiency (no
reserve, no slab rounding); real placement by free space; Croatian *skup za pohranu*, *otpornost*, *odsječak*.

## Checks

- Script (`python3`, before the model): every preset outcome under rule 5's placement, guaranteed and best by brute
  force: mirror-one 0 lost (g 1, b 2); which-two 0+1 → 8 lost, 0+2 → 0; parity3 1 → 0, 2 → 8; dual-parity7 2+5 → 0,
  +0 → 8; simple 1 → 8; three-way any 2 → 0 (g 2, b 3); 66.7 %, 71.4 %.
- Mutations (own, one at a time on `sim.js`): copies, minimum disks, columns clamp, parity column floor, parity
  efficiency, placement formula, parity rotation, the parity tie (> vs ≥), mirror "all copies" vs "any copy", "one
  lost slab fails the disk", the tolerance tie-break, guaranteed off by one, `changed` by status, the `nLucky`
  condition. All failed a test after one addition (a pool with exactly one lost slab: two-way on 7 disks, 1 column,
  Disk 2 and 3).
- `npm run gate -- win-storage-spaces`: pass. Screenshots reviewed (light, dark, grayscale, 375×812, both
  languages), plus a local Playwright run: dual parity, an 8-disk parity pool, the blocked panel, a refused click on
  a disabled option (params unchanged, caption explains), clicks on Disk 0 and 1 (changed marks).

- **Fresh review** (a separate agent: checked every SPEC rule and preset against the code, ran mutations on a copy,
  read the page and both tables). Fixed from it: `norm` clamped columns in a blocked pool (SPEC says leave them);
  two sentences of the explanation started with the lowercase glossary term (now "Uz [[mirroring]]…" / "With
  [[mirroring]], …"); an awkward English sentence about columns; the data legend said "number = column", wrong for
  parity (now "data piece (numbered)"); "any 1 disk" → "any one disk"; the refused-click note could outlive a preset
  or reset with the same params (now cleared by any other click or key); empty URL values fell to 1 instead of the
  default. Its 11 surviving mutations (rounding, `sizeGB` as a string, the `failed` fallback, the blocked clamp, only
  the first lost column, Disk 0 never marked, `changed` ignoring a layout change, three-way losses captioned as
  simple, `compute`'s example set, the toggle mask, empty input) each fail a test now. The rest it judged
  equivalent (dead tie-break clauses, caps that cannot bind).

## Term pairs

Written out by hand (`<em lang="en">` in the explanation). For the coordinator to add with `"src": "simdeck"`:

| en | hr | source |
|---|---|---|
| storage pool | skup za pohranu | task *(check)* |
| virtual disk | virtualni disk | task |
| slab | odsječak | this sim *(check)* |
| column | stupac | task |
| resiliency | otpornost | task *(check)* |
| degraded | oslabljen | UL ch12 („polje oslabi") |
| parity | parnost | UL ch12 |

The glossary has **parity = paritet** and **degraded mode = degradirani rad** (both `ossimulator`), while UL ch12
and the task use *parnost* and *oslabljeno*. The page follows UL; the coordinator may want to reconcile the glossary.
*mirroring = zrcaljenje* is in the glossary and used as `[[mirroring]]`.

## Shared requests

- **K3 `blockGrid`**: a row-level state (e.g. `row.state: 'lost'` drawing a danger frame), instead of a full-width
  span with a page-styled `c: 'lost'`.
- **K3**: a `data-col` on cells or an `onCell` hook; the page maps clicks from the inline `grid-column` (same request
  as `ec-vs-replication`).
- **Kit `choice` control**: per-option `disabled(params) → reason`, so pages need not patch the buttons after render.

## Time

Started 01:24, done 01:46 (one session, including the fresh review and its fixes).
