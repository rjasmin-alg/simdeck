// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for the NTFS MFT model. Run: node --test sims/win-ntfs-mft/
// Rules and expected numbers: SPEC.md. Tie-breaks first, then one test per rule, the presets, the page helpers, then
// the generic block.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const run = (over) => logic.compute(P(over));
const preset = (id) => logic.presets.find((x) => x.id === id);
const fromPreset = (id) => logic.compute(P(preset(id).params));
const data = (s) => s.streams[0];

// ── tie-breaks ──

test('tie-break (rule 4): exactly filling the record stays resident; one byte more goes out', () => {
  assert.equal(data(run({ size: 700 })).resident, true);
  assert.equal(run({ size: 700 }).recordFree, 0);
  assert.equal(data(run({ size: 701 })).resident, false);
  assert.equal(data(run({ size: 3772, recordSize: 4096 })).resident, true);
  assert.equal(data(run({ size: 3773, recordSize: 4096 })).resident, false);
});

test('tie-break (rule 4, order): a stream already resident stays; only the stream being written moves out', () => {
  // 600 B + Zone.Identifier: both fit (300 + 624 + 80 = 1004); growing the unnamed stream moves only it out
  const s = run({ size: 600, ads: 'zone', grows: 1 });
  assert.equal(s.streams[1].resident, true);
  assert.equal(data(s).resident, false);
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 2 }]);
});

test('tie-break (rule 7): lowest free cluster first; a cluster right after the last run lengthens it', () => {
  // the stream took 101–1380, so the grown unnamed stream gets a second run after it, not 103
  const s = run({ size: 10000, ads: 'big', grows: 1 });
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 3 }, { lcn: 1383, len: 1 }]);
  assert.deepEqual(s.streams[1].runs, [{ lcn: 103, len: 1280 }]);
  // with nothing in between, growth extends the same run
  assert.deepEqual(data(run({ size: 10000, grows: 2 })).runs, [{ lcn: 100, len: 5 }]);
});

// ── rules ──

test('rule 1–2: records 0–11 are the metafiles, 12–15 reserved, the MFT is record 0; the file is an example record 64', () => {
  assert.deepEqual(logic.METAFILES.map((m) => m.rec), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(logic.METAFILES.map((m) => m.name),
    ['$MFT', '$MFTMirr', '$LogFile', '$Volume', '$AttrDef', '.', '$Bitmap', '$Boot', '$BadClus', '$Secure', '$UpCase', '$Extend']);
  assert.deepEqual(logic.RESERVED, { from: 12, to: 15 });
  assert.ok(run({}).record > 15);
});

test('rule 3: records of 1 KiB or 4 KiB, clusters of 4 KiB', () => {
  assert.equal(run({}).recordSize, 1024);
  assert.equal(run({ recordSize: 4096 }).recordSize, 4096);
  assert.equal(run({ recordSize: 999 }).recordSize, 1024);
  assert.equal(run({}).clusterSize, 4096);
});

test('rule 4: resident data costs header + name + data in the record and no cluster', () => {
  const s = run({ size: 100 });
  assert.equal(data(s).resident, true);
  assert.equal(data(s).bytesInRecord, 124);
  assert.equal(data(s).clusters, 0);
  assert.equal(s.recordFree, 600);
  assert.equal(s.clustersUsed, 0);
  // the threshold is free space, not a fixed size: 2 KiB fits a 4 KiB record, not a 1 KiB one
  assert.equal(data(run({ size: 2048, recordSize: 4096 })).resident, true);
  assert.equal(data(run({ size: 2048 })).resident, false);
  // a named stream takes room too: 600 B fits alone and beside Zone.Identifier, the stream's own name counts
  assert.equal(logic.residentCost({ name: 'Zone.Identifier', size: 26 }), 80);
});

test('rule 5: non-resident data takes ⌈size / 4096⌉ clusters in runs the record keeps', () => {
  assert.equal(logic.clustersFor(10000), 3);
  assert.equal(logic.clustersFor(4096), 1);
  assert.equal(logic.clustersFor(4097), 2);
  const s = run({ size: 10000 });
  assert.equal(data(s).resident, false);
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 3 }]);
  assert.equal(data(s).bytesInRecord, 72);
  assert.equal(s.clustersUsed, 3);
  assert.equal(data(run({ size: 1048576 })).clusters, 256);
});

test('rule 5: a resident stream that grows past the room moves out; growth adds clusters', () => {
  const s = run({ size: 600, grows: 1 });
  assert.equal(data(s).size, 4696);
  assert.equal(data(s).resident, false);
  assert.equal(data(s).clusters, 2);
  assert.deepEqual(s.events.map((e) => e.kind), ['create', 'grow']);
  assert.equal(s.events[0].resident, true);
  assert.equal(s.events[1].movedOut, true);
  assert.equal(data(run({ size: 10000, grows: 3 })).clusters, 6);   // 22 288 B
});

test('rule 6: Explorer and dir show the unnamed stream; dir /r lists every stream', () => {
  const s = run({ size: 1024, ads: 'big' });
  assert.equal(s.explorerSize, 1024);
  assert.deepEqual(s.dirR, [{ name: '', size: 1024 }, { name: 'blob', size: 5242880 }]);
  assert.equal(s.streams[1].clusters, 1280);
  assert.equal(s.clustersUsed, 1281);
});

test('rule 6: Zone.Identifier is [ZoneTransfer] ZoneId=3, 26 bytes, resident', () => {
  const s = run({ ads: 'zone' });
  assert.equal(s.streams[1].name, 'Zone.Identifier');
  assert.equal(s.streams[1].text, '[ZoneTransfer]\r\nZoneId=3\r\n');
  assert.equal(s.streams[1].size, 26);
  assert.equal(s.streams[1].resident, true);
  assert.equal(s.explorerSize, 100);
});

test('rule 7: fragmented free space gives several runs; contiguous gives one', () => {
  assert.deepEqual(data(run({ size: 10000, grows: 4, free: 'fragmented' })).runs,
    [{ lcn: 100, len: 2 }, { lcn: 340, len: 1 }, { lcn: 512, len: 4 }]);
  assert.deepEqual(data(run({ size: 10000, grows: 4 })).runs, [{ lcn: 100, len: 7 }]);
  // more runs, more bytes in the record
  assert.equal(data(run({ size: 10000, grows: 4, free: 'fragmented' })).bytesInRecord, 64 + 3 * 8);
});

// ── presets (SPEC.md table) ──

test('presets give the numbers in SPEC.md', () => {
  let s = fromPreset('small');
  assert.equal(s.name, 'bilj.txt');
  assert.equal(data(s).resident, true);
  assert.equal(s.clustersUsed, 0);

  s = fromPreset('large');
  assert.equal(s.name, 'slika.png');
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 3 }]);

  s = fromPreset('grow');
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 2 }]);
  assert.equal(logic.captionKey(s).main, 'cGrew');

  s = fromPreset('mark-of-web');
  assert.equal(s.name, 'setup.exe');
  assert.deepEqual(data(s).runs, [{ lcn: 100, len: 256 }]);
  assert.equal(s.streams[1].resident, true);
  assert.equal(s.streams[1].bytesInRecord, 80);
  assert.equal(s.explorerSize, 1048576);
  assert.deepEqual(logic.captionKey(s), { main: 'cRun', note: 'nZone' });

  s = fromPreset('hidden-size');
  assert.equal(s.explorerSize, 1024);
  assert.deepEqual(s.streams[1].runs, [{ lcn: 101, len: 1280 }]);
  assert.equal(s.clustersUsed, 1281);
  assert.deepEqual(logic.captionKey(s), { main: 'cRun', note: 'nBig' });

  s = fromPreset('fragmented');
  assert.equal(data(s).size, 26384);
  assert.equal(data(s).runs.length, 3);
  assert.equal(logic.captionKey(s).main, 'cRuns');

  s = fromPreset('big-record');
  assert.equal(data(s).resident, true);
  assert.equal(data(s).bytesInRecord, 2072);
  assert.equal(s.clustersUsed, 0);
});

// ── page helpers ──

test('strip: runs drawn whole up to 12 clusters, longer ones folded; neighbours and free space after', () => {
  const st = logic.strip(fromPreset('large'));
  assert.deepEqual(st.map((c) => c.lcn), [98, 99, 100, 101, 102, 103, 104]);
  assert.deepEqual(st.map((c) => c.owner), ['other', 'other', 0, 0, 0, 'free', 'free']);
  const big = logic.strip(fromPreset('hidden-size'));
  const fold = big.find((c) => c.gap);
  assert.deepEqual(fold, { gap: [103, 1379], owner: 1 });
  const frag = logic.strip(fromPreset('fragmented'));
  assert.deepEqual(frag.filter((c) => c.gap).map((c) => c.owner), ['other', 'other']);
  // pad 1: one neighbour either side
  assert.deepEqual(logic.strip(fromPreset('large'), 12, 1).map((c) => c.lcn), [99, 100, 101, 102, 103]);
  // a resident file still shows the free clusters it did not take
  assert.ok(logic.strip(fromPreset('small')).some((c) => c.owner === 'free'));
});

test('strip: a fold over both used and free clusters says mixed; one over one owner says that owner', () => {
  // two runs far apart on fragmented space: the fold 103–597 holds other files' clusters and free ones (340, 512 on)
  const st = { free: 'fragmented', streams: [{ runs: [{ lcn: 100, len: 1 }] }, { runs: [{ lcn: 600, len: 1 }] }] };
  assert.deepEqual(logic.strip(st).filter((c) => c.gap), [{ gap: [103, 597], owner: 'mixed' }]);
  // 1 MiB on fragmented space: 100–101, 340, 512–764; folds of other files' clusters and of the run itself
  const s = run({ size: 1048576, free: 'fragmented' });
  assert.deepEqual(logic.strip(s).filter((c) => c.gap).map((c) => c.owner), ['other', 'other', 0]);
  assert.equal(logic.ownerAt(s, 341), 'other');
  assert.equal(logic.ownerAt(s, 765), 'free');
});

test('changes: new clusters and changed streams between two states', () => {
  const a = run({ size: 600 });
  const b = run({ size: 600, grows: 1 });
  const c = logic.changes(a, b);
  assert.deepEqual(c.streams, [0]);
  assert.deepEqual(c.clusters, [100, 101]);
  assert.equal(c.record, true);
  assert.deepEqual(logic.changes(b, b), { streams: [], clusters: [], record: false });
  assert.deepEqual(logic.changes(null, b), { streams: [], clusters: [], record: false });
});

test('captions: resident, grown out, one run, several runs; notes for the streams', () => {
  assert.deepEqual(logic.captionKey(run({})), { main: 'cRes', note: null });
  assert.equal(logic.captionKey(run({ size: 10000, grows: 1 })).main, 'cRun');   // never resident: not "grew"
  assert.equal(logic.captionKey(run({ ads: 'zone' })).note, 'nZone');
});

// ── generic checks every sim keeps ──

test('state is JSON-safe', () => {
  for (const pr of logic.presets) {
    const s = fromPreset(pr.id);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});

test('compute is deterministic and does not mutate its params', () => {
  const p = P({ size: 10000, ads: 'big', grows: 3, free: 'fragmented' });
  const copy = structuredClone(p);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  assert.deepEqual(p, copy);
  assert.deepEqual(kit.stateAt(logic, p, 0), logic.initial(p));
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every caption key and preset has its strings; the page is an explorer; preset params are known params', () => {
  const keys = ['cRes', 'cGrew', 'cRun', 'cRuns', 'nZone', 'nZoneOut', 'nBig', 'nBigIn'];
  for (const key of keys) assert.ok(key in strings.hr && key in strings.en, key);
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.class, 'explorer');
  assert.equal(meta.steps, undefined);
  for (const pr of logic.presets) {
    for (const k of Object.keys(pr.params)) assert.ok(k in logic.defaults, `${pr.id}: ${k}`);
    assert.ok(logic.SIZES.includes(pr.params.size), `${pr.id}: size is an option`);
  }
  const sim = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  for (const e of sim.entries || []) assert.ok(preset(e.preset), e.preset);
});
