<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ntfs-mft: SPEC

One concept: **an NTFS file is a record in the Master File Table (MFT); small data lives inside the record (resident),
larger data lives in runs of clusters the record points to (non-resident); an alternate data stream is another, named
`$DATA` attribute of the same record.**

Class `explorer` (no steps): the params tell one story, always in this order, and the state is a pure function of
them (`sim.js` `compute`):

1. create the file with `size` bytes in its unnamed `$DATA` stream;
2. add the named stream `ads` (none, `Zone.Identifier`, or a 5 MiB stream `blob`);
3. append 4 KiB to the unnamed stream, `grows` times.

Each event decides, for the stream it writes, whether it stays resident (rule 4) or takes clusters (rules 5, 7).

## Params

| key | values | default |
|---|---|---|
| `size` | 100 B, 600 B, 1 KiB, 2 KiB, 10 000 B, 1 MiB | 100 |
| `grows` | 0–8 (× 4 KiB); the button "+4 KiB" (key G) adds one | 0 |
| `ads` | `none` / `zone` (Zone.Identifier) / `big` (5 MiB stream `blob`) | `none` |
| `recordSize` | 1024 / 4096 | 1024 |
| `free` | `contiguous` / `fragmented` (the volume's free space) | `contiguous` |

## Rules

1. **Every file has at least one MFT record, and the MFT is itself a file, record 0.** "There is at least one entry
   in the MFT for every file on an NTFS file system volume, including the MFT itself" (Microsoft Learn, *Master File
   Table (Local File Systems)*). The page draws the MFT as a column of records with record 0 `$MFT`.
2. **Records 0–15 are reserved for metafiles**: `$MFT` 0, `$MFTMirr` 1, `$LogFile` 2, `$Volume` 3, `$AttrDef` 4,
   root directory `.` 5, `$Bitmap` 6, `$Boot` 7, `$BadClus` 8, `$Secure` 9, `$UpCase` 10, `$Extend` 11, 12–15
   reserved for future use (Microsoft, *Windows 2000 Resource Kit, File Systems*, Table 17.7 "Metadata Stored in the
   Master File Table": "NTFS reserves the first 16 records of the MFT for metadata files"; the same names and numbers
   0–11 in the Microsoft AskCore post *NTFS MetaFiles*). **User file records:** the model gives the file record 64 as
   an *example* number, labelled so on the page. Microsoft says the records after the reserved ones hold files and
   folders; at which number the first user file appears on a real volume is not stated in Microsoft documentation
   (the AskCore post says "you won't start seeing normal files until File 17") *(check)*.
3. **Sizes.** A record (file record segment) is **1 KiB** by default ("a small 1KB file record segment", AskCore *The
   Four Stages of NTFS File Growth*). **4 KiB** records ("large file record segments") are used on native-4K-sector
   disks and when forced with `format /L` (`format` reference: "/L … large size file records"; *NTFS overview*:
   `-UseLargeFRS`; the 4 KiB figure and the 4Kn default from the Microsoft engineer's replies under the Four Stages
   post) *(check: the 4 KiB size is stated by Microsoft staff in blog replies, not in the reference pages)*. The
   cluster is **4 KiB** (*NTFS overview*: "4 KB (default size)", up to 16 TB volumes; KB 140365 *Default cluster size
   for NTFS, FAT, and exFAT*: 4 KB for 2 TB–16 TB on Windows 7 and later).
4. **Resident.** A stream's data stays inside the record while the record still has room for it after the other
   attributes ("Any space left over in the 1KB record is unused until one of the attributes needs it … Once the data
   starts to push out toward the end of the 1KB base record segment, the data will be shipped outside", Four Stages).
   That is the real rule: **free space in the record**, not a fixed size. The model counts bytes like this, all
   **model approximations** (stated on the page):
   - record header + `$STANDARD_INFORMATION` + `$FILE_NAME` + end marker: **300 B**;
   - a resident stream: 24 B header + 2 B per character of its name + its data;
   - a non-resident stream: 64 B header + 2 B per character of its name + 8 B per run.
   A stream written resident stays so when `used by the others + its resident cost ≤ record size`, else it goes
   non-resident. So in a 1 KiB record the unnamed stream alone fits up to **700 B** (1024 − 300 − 24), the task's
   number; in a 4 KiB record up to **3772 B** (4096 − 300 − 24). Microsoft's Windows 2000 Resource Kit says "Small
   files and folders (typically 1,500 bytes or smaller) are entirely contained within the file's MFT record", which
   cannot hold for 1 KiB records; it is not used.
   **Tie-break (order):** streams are decided in the story's order; a stream already resident stays resident when a
   later one does not fit: only the stream being written moves out (model decision; NTFS's own choice of which
   attribute to move is not documented) *(check)*.
5. **Non-resident.** The record keeps the stream's runs (mapping pairs: start cluster, length) and the data lives in
   clusters outside the MFT (Four Stages, stage two). Clusters = ⌈size / 4096⌉. A non-resident stream that grows takes
   more clusters; one right after its last run lengthens that run ("we will either increase the length defined by
   the mapping pair, or if we can't store the data contiguously, we create more mapping pairs", Four Stages).
   **Shrinking is not modelled**: whether a non-resident stream returns into the record when it shrinks is not stated
   in Microsoft documentation (a Microsoft reply under the Four Stages post says only that an attribute list, once
   made, never goes away) *(check)*. Stages three and four (attribute list, child records) are out of scope.
6. **Alternate data streams.** A named stream is another `$DATA` attribute of the same file, full name
   `file:stream:$DATA`; the default stream is unnamed (Microsoft Learn, *File Streams (Local File Systems)*). Explorer
   and plain `dir` show the size of the unnamed stream only; `dir /r` "Display[s] alternate data streams of the file"
   (`dir` reference) and `Get-Item -Stream *` gets all streams (`Get-Item` reference). Each stream has its own
   allocation (File Streams: "Each stream … has its own allocation size, actual size, and valid data length"), so a
   named stream decides resident or not by rule 4 like any other. **Zone.Identifier** ("Mark of the Web"): "a simple
   text stream of the form `[ZoneTransfer]` `ZoneId=3`" (*[MS-FSCC] Zone.Identifier Stream Name*); zone 3 is the
   Internet zone (*About URL Security Zones*: zones 0–4 Local Machine, Local intranet, Trusted sites, Internet,
   Restricted sites). The model's content is exactly those two lines with CR LF ends, **26 B**; current browsers may
   write more lines (e.g. the source URL) *(check: not in MS-FSCC)*.
7. **Allocation (model decision).** Clusters are taken one by one, lowest free first; consecutive ones join into one
   run. The volume has 262 144 clusters (1 GiB). `contiguous`: clusters 0–99 hold metafiles and other files, all
   from 100 on are free. `fragmented`: only 100–101, 340 and 512 on are free. NTFS's real allocator (which also keeps
   an MFT zone) is not modelled.

## Derived numbers

- **Explorer / `dir` size** = the unnamed stream's size. **`dir /r`** = every stream with its size.
- **Clusters used by the file** = the sum of every non-resident stream's clusters; resident streams use none.
- **Record free** = record size − 300 − the streams' costs.

## Presets and expected numbers (checked with `node` against `sim.js`, see `sim.test.js`)

| id | params | expected |
|---|---|---|
| `small` | 100 B | `bilj.txt`, resident, 124 B of the record, 600 B free, **0 clusters** (rule 4) |
| `large` | 10 000 B | `slika.png`, non-resident, one run **(100, 3)**: ⌈10000 / 4096⌉ = 3 (rule 5) |
| `grow` | 600 B, grows 1 | resident at 600 B (624 B ≤ 724 B free), then 4696 B: non-resident, run **(100, 2)**: ⌈4696 / 4096⌉ = 2 |
| `mark-of-web` | 1 MiB, `zone` | `setup.exe`: unnamed non-resident run **(100, 256)**; `Zone.Identifier` 26 B **resident** (80 B in the record); Explorer shows 1 MiB |
| `hidden-size` | 1 KiB, `big` | unnamed 1024 B > 700: run (100, 1); `blob` 5 MiB: run **(101, 1280)** (5 242 880 / 4096 = 1280); Explorer shows 1 KiB, the file holds **1281 clusters** |
| `fragmented` | 10 000 B, grows 4, `fragmented` | 26 384 B, 7 clusters: runs **(100, 2), (340, 1), (512, 4)** |
| `big-record` | 2 KiB, record 4096 | resident in a 4 KiB record (2072 B of it), 0 clusters; the same file in a 1 KiB record is non-resident, 1 cluster |

The task's presets are kept with these deviations: `mark-of-web` uses a 1 MiB installer (the task gave no size) so
the small resident stream sits next to non-resident data; `fragmented` reaches its 7 clusters as 10 000 B + 4 × 4 KiB
(the task gave the runs, not the size); `big-record` is added for the `recordSize` param.

## Out of scope

NTFS permissions, `$LogFile` journaling, compression and sparse files, attribute lists and child records, ReFS,
deleted records, directories' index attributes, the MFT zone.
