<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ntfs-mft: notes

New explorer (task `docs/tasks/w3/win-ntfs-mft.md`, catalogue `win-ntfs-mft` §4.5.7), drawn on kit view **K3: block
grid** (`kit/blockgrid.js`): the cluster grid with spans and links, and `meter()` for the record's bytes. Rules and
expected numbers: `SPEC.md`.

## Decisions

- **Class `explorer`** (coordinator, overriding the task header's "reference"): the params tell one story in a fixed
  order (create with `size`, add the stream `ads`, append 4 KiB `grows` times) and `compute(params)` replays it; the
  page redraws on every change. No steps.
- **The resident rule is free space, not 700 B.** The model counts bytes in the record (300 B for the header,
  `$STANDARD_INFORMATION`, `$FILE_NAME` and the end marker; 24 B + 2 B a name character + the data for a resident
  stream; 64 B + 2 B a name character + 8 B a run for a non-resident one). That reproduces the task's 700 B for the
  unnamed stream in a 1 KiB record, makes 2 KiB fit a 4 KiB record (3772 B there), and lets a named stream use up
  room. The page says the bytes are approximate (the line under the record meter) and the explanation says "about
  700 B … (model)".
- **Order tie-break:** only the stream being written moves out; one already resident stays (SPEC rule 4). NTFS's own
  choice is not documented.
- **Allocation:** lowest free cluster first, one at a time, consecutive ones joined (SPEC rule 7). Growth after a 5 MiB
  stream therefore lands after the stream: a second run of the unnamed stream, which the page shows.
- **Free space as a param** (`free`: in one piece / scattered) instead of "fragmentation only via the preset" (task rule
  7): a preset is only params, so the fragmented layout has to be one; making it visible lets the student toggle it
  on any file. The `fragmented` preset sets it.
- **Cluster strip:** a volume of 262 144 clusters cannot be drawn, so `strip()` (pure, tested) keeps two clusters either
  side of each run, draws runs of up to 12 clusters whole and folds longer ones and the stretches between runs into one
  "…" cell, coloured by who holds the folded clusters (`mixed` drawn as other files'). When that gives more than 20
  cells, runs past 4 clusters are folded too, and past 24 only one neighbour is kept either side (the page then sets
  the cluster numbers at the small size so four digits fit); the longest combination (1 MiB, 5 MiB stream, 8 appends,
  scattered free space) draws 23 cells and was checked on a screenshot. Each cell shows its cluster
  number; each run is a span labelled `(start, length)` (`:name (start, length)` for a named stream, so grayscale tells
  the streams apart), or its length alone when it spans one or two cells; one arrow from the record cell to the first
  cluster of each run (the legend's "run of clusters").
- **MFT column:** records 0–11 by name, 12–15 "reserved", a "⋮", then the file at record 64 with the line "64 is only an
  example". `$MFT` is labelled "the MFT itself" (the misconception "the MFT is separate from the files").
- **File names** follow the story (data, not words): `setup.exe` with Zone.Identifier, else `bilj.txt` (≤ 2 KiB),
  `slika.png` (10 000 B), `video.mp4` (1 MiB).
- **`selected`** from the task's state sketch is dropped: only the user file's record is opened (the metafiles' own
  attributes are out of scope).
- **What the commands show:** a box for Explorer and `dir` (the unnamed stream's size) and one for `dir /r` /
  `Get-Item -Stream *` (every stream, `file:name:$DATA`), sizes with the language's thousands separator.
- **Shrinking is not modelled** (no control can make a stream smaller), because Microsoft documentation does not say
  whether a non-resident stream returns into the record. The task's rule 5 sentence "does not move back" is not shown.
- **Presets:** the task's six plus `big-record` (2 KiB in a 4 KiB record). `mark-of-web` uses a 1 MiB `setup.exe`;
  `fragmented` gets its 7 clusters as 10 000 B + 4 × 4 KiB. `sim.json` entries: `hidden-size`, `mark-of-web`.
- **Related:** `win-ntfs-inheritance`, `filesystem`. `fs-compare` and `journaling` are not on this branch (another agent
  builds them): left out, for the coordinator to add at merge.

## Deviations from the task file

- Class `explorer` (task header: reference); tag `filesystems` only; K3 block grid (coordinator's decisions).
- Rule 4: the model threshold is derived from the record's free space; 700 B is its result in a 1 KiB record.
- Rule 5's "does not move back when it shrinks": not modelled, not claimed (could not be confirmed).
- Rule 7: fragmentation is a param (`free`), not only a preset.
- User records: shown at 64 as an example number; the task's "user files from record 64 (check)" is not stated as fact.
- Preset `big-record` added; `mark-of-web` and `fragmented` sizes chosen (see SPEC).
- Term: *alternate data stream* is "alternativni tok podataka", not the task's "zamjenski tok podataka" ("zamjenski"
  means "replacement").

## Sources (all checked 2026-12-20)

- Microsoft Learn, *Master File Table (Local File Systems)*,
  https://learn.microsoft.com/en-us/windows/win32/fileio/master-file-table — "at least one entry in the MFT for every
  file …, including the MFT itself" (rule 1). It does not list the metafiles or the record size.
- Microsoft, *Windows 2000 Resource Kit: File Systems*, Table 17.7,
  https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-2000-server/cc938949(v=technet.10) —
  records 0–11 and "12–15 Reserved for future use"; "NTFS reserves the first 16 records" (rule 2). Its "small files
  … typically 1,500 bytes or smaller" is not used (it cannot hold in a 1 KiB record).
- Microsoft AskCore blog (archived on Learn), *NTFS MetaFiles*,
  https://learn.microsoft.com/en-us/archive/blogs/askcore/ntfs-metafiles — files 0–11 by name, root directory "." (5).
- Microsoft AskCore blog, *The Four Stages of NTFS File Growth*,
  https://learn.microsoft.com/en-us/archive/blogs/askcore/the-four-stages-of-ntfs-file-growth — 1 KB record, resident
  while it fits, nonresident data as mapping pairs, runs lengthened or added (rules 3–5); the author's replies: 4 KB
  records on native-4K disks and with `format /L`.
- Microsoft Learn, *format*, https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/format —
  `/L` "large size file records" (rule 3).
- Microsoft Learn, *NTFS overview*, https://learn.microsoft.com/en-us/windows-server/storage/file-server/ntfs-overview
  — "4 KB (default size)" cluster; `-UseLargeFRS` (rule 3).
- Microsoft KB 140365, *Default cluster size for NTFS, FAT, and exFAT* (mirror https://mskb.pkisolutions.com/kb/140365;
  the Learn URL returned 404) — 4 KB for 2 TB–16 TB, Windows 7 and later (rule 3).
- Microsoft Learn, *File Streams (Local File Systems)*, https://learn.microsoft.com/en-us/windows/win32/fileio/file-streams
  — `file:stream:$DATA`, the default stream is unnamed, each stream has its own allocation (rule 6).
- Microsoft Learn, *dir*, https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dir — "/r
  Display alternate data streams of the file" (rule 6).
- Microsoft Learn, *Get-Item*, https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-item
  — `-Stream`, "To get all streams, use an asterisk (*)" (rule 6).
- *[MS-FSCC] Zone.Identifier Stream Name*,
  https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-fscc/6e3f7352-d11c-4d76-8c39-2516a9df36e8 —
  `[ZoneTransfer]` / `ZoneId=3` (rule 6).
- *About URL Security Zones*,
  https://learn.microsoft.com/en-us/previous-versions/windows/internet-explorer/ie-developer/platform-apis/ms537183(v=vs.85)
  — zones 0–4: Local Machine, Local intranet, Trusted sites, Internet, Restricted sites (3 = Internet).
- IEInternals blog (archived on Learn), *Understanding Local Machine Zone Lockdown* — the Mark of the Web as an
  alternate data stream.
- Course book for the inode/block contrast: `uvod-u-linux`, ch. 11 (not quoted on the page).

## Unchecked *(check)*

- The first user-file record number on a real volume (the model's 64 is labelled an example; the AskCore post says 17).
- 4 KiB records on 4Kn disks: stated by Microsoft staff in blog replies, not on a reference page.
- Whether a non-resident stream returns to resident when it shrinks: not in Microsoft documentation (not modelled).
- Which attribute NTFS moves out when a record overflows (model: the one being written).
- The model's byte counts (300 / 24 / 64 / 8 B): approximations, labelled on the page.
- Current browsers write more lines into Zone.Identifier (e.g. the source URL); MS-FSCC shows only the two lines the
  model uses (26 B with CR LF).

## Term pairs (missing from `kit/glossary.js`; written out in both tables)

| English | Croatian |
|---|---|
| Master File Table (MFT) | glavna tablica datoteka |
| MFT record | zapis (MFT-a) |
| resident / non-resident | rezidentan / nerezidentan |
| cluster | klaster |
| data run | niz klastera |
| alternate data stream | alternativni tok podataka |
| named stream / unnamed stream | imenovani tok / neimenovani tok |
| metafile | metadatoteka |

## Shared requests

- None blocking. A K3 wish: spans whose label is wider than the span (a one-cluster run "(340, 1)") could let the label
  overflow when the neighbours have no label; the page falls back to the length alone.

## Gate and review

- `env -u DISPLAY npm run gate -- win-ntfs-mft --base 01004e1`: manifest, tests, build, browser (48/48), tokens pass.
  Scope fails only on five files this sim did not touch, staged in the worktree's index by something outside this
  task (`docs/deploy.md`, `docs/tasks/w0/publish.md`, `scripts/deploy.sh`, `scripts/server-setup.sh`,
  `tools/catalogue/w0.py`); they are left alone and not committed. `--base 01004e1` because the worktree was branched
  from 01004e1, which main no longer contains.
- Reviewer step: broke six rules on purpose (fits-exactly tie-break, run merging, Explorer size, record overhead,
  first-free skipping used clusters, only the written stream moving out); each made tests fail; restored.

## Time

2026-12-20, 23:29 to 23:48 by the machine's clock (about 20 minutes). That looks short for the work in it; treat it as approximate.
