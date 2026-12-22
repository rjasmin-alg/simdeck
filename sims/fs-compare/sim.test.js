// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for fs-compare. Run: node --test sims/fs-compare/
// SPEC.md's rules: tie-breaks first, then data integrity (every field from its allowed set, lineage, limits), the
// caption parts and the timeline layout, the presets, and the generic block every sim keeps.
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
const at = (over) => kit.stateAt(logic, P(over), 0);
const preset = (id) => logic.presets.find((x) => x.id === id);
const R = (id) => logic.byId(id);
const cols = (a, b, c, d) => [a, b, c, d].map((x) => x || null);

// ── tie-breaks first ──

test('tie-break: chips of one lane and year stack by name, case-insensitive, then id (SPEC §5)', () => {
  const a = { id: 'z', name: 'abc', year: 2001 }, b = { id: 'a', name: 'ABC', year: 2001 }, c = { id: 'm', name: 'Bcd', year: 2001 };
  assert.deepEqual([c, a, b].sort(logic.chipOrder).map((x) => x.id), ['a', 'z', 'm']);
  assert.ok(logic.chipOrder({ id: 'x', name: 'zz', year: 2000 }, { id: 'y', name: 'aa', year: 2001 }) < 0, 'year first');
  // in the real data: ext3 and ReiserFS are both 2001 in the Linux lane; ext3 sorts first and takes the lower row
  const linux = logic.timelineLayout().lanes.find((l) => l.origin === 'linux');
  const ext3 = linux.chips.find((c2) => c2.id === 'ext3'), reiser = linux.chips.find((c2) => c2.id === 'reiserfs');
  assert.ok(ext3.row < reiser.row);
  assert.ok(linux.chips.indexOf(ext3) < linux.chips.indexOf(reiser));
});

test('tie-break: with wide chips every chip of a lane gets its own row, in chip order', () => {
  const lay = logic.timelineLayout(() => 100, 0);
  for (const lane of lay.lanes) assert.deepEqual(lane.chips.map((c) => c.row), lane.chips.map((c, i) => i), lane.origin);
});

test('tie-break: the caption lists columns left to right and skips "—" (SPEC §4)', () => {
  const parts = logic.captionParts(cols(null, 'ntfs', null, 'fat32'), 'all');
  assert.deepEqual(parts[0].groups.map((g) => g.fs), [['ntfs'], ['fat32']]);
  const ids = logic.captionParts(cols('zfs', null, 'fat32', 'ext4'), 'os')[0].items.map((x) => x.fs);
  assert.deepEqual(ids, ['zfs', 'fat32', 'ext4']);
});

test('tie-break: the same filesystem twice is shown twice and named once in the caption', () => {
  const s = at({ fs1: 'ntfs', fs2: 'ntfs', fs3: logic.NONE, fs4: 'fat32' });
  assert.deepEqual(s.cols, ['ntfs', 'ntfs', null, 'fat32']);
  assert.deepEqual(s.parts[0].groups, [{ v: 'journal-meta', fs: ['ntfs'] }, { v: 'scan', fs: ['fat32'] }]);
  assert.deepEqual(logic.distinct(s.cols), ['ntfs', 'fat32']);
});

test('tie-break: all four columns empty: the caption part is "empty", in every focus', () => {
  for (const focus of logic.FOCUS) {
    const s = at({ fs1: logic.NONE, fs2: logic.NONE, fs3: logic.NONE, fs4: logic.NONE, focus });
    assert.deepEqual(s.cols, [null, null, null, null]);
    assert.deepEqual(s.parts, [{ k: 'empty' }], focus);
  }
  assert.deepEqual(at({ fs1: 'nonsense', fs2: logic.NONE, fs3: logic.NONE, fs4: logic.NONE }).parts, [{ k: 'empty' }], 'an unknown id counts as empty');
});

test('tie-break: groups follow the first column of each value; limits ties take the leftmost', () => {
  const g = logic.captionParts(cols('ext4', 'zfs', 'ext3', 'btrfs'), 'updates')[0].groups;
  assert.deepEqual(g, [{ v: 'journal-modes', fs: ['ext4', 'ext3'] }, { v: 'cow', fs: ['zfs', 'btrfs'] }]);
  const lim = logic.captionParts(cols('ext2', 'ext3'), 'limits')[0];
  assert.equal(lim.file.min, 'ext2');
  assert.equal(lim.file.max, 'ext2');
  assert.equal(lim.file.ratioLog2, 0);
});

// ── data integrity (SPEC §2) ──

const SETS = {
  origin: logic.ORIGINS, update: logic.UPDATES, blocks: logic.BLOCKS, dirs: logic.DIRS, checksums: logic.CHECKSUMS, perms: logic.PERMS
};
const FEATURE_SETS = { snapshots: logic.SNAPSHOTS, compression: logic.YESNO, encryption: logic.YESNO, volumes: logic.YESNO,
  shrink: logic.YESNO, inline: logic.YESNO, case: logic.CASES };
const FIELDS = ['id', 'name', 'year', 'origin', 'parent', 'parentKind', 'update', 'blocks', 'dirs', 'checksums', 'perms', 'features',
  'maxFile', 'maxVolume', 'nameMax', 'support', 'notes'];

test('there are 17 filesystems with unique ids and names, the ones the task names', () => {
  assert.equal(logic.FS.length, 17);
  assert.deepEqual(logic.IDS, ['fat16', 'fat32', 'exfat', 'ntfs', 'refs', 'ext2', 'ext3', 'ext4', 'xfs', 'jfs', 'reiserfs', 'btrfs', 'zfs',
    'f2fs', 'hfsplus', 'apfs', 'ufs2']);
  const all = logic.FS.concat(logic.PREDECESSORS);
  assert.equal(new Set(all.map((r) => r.id)).size, all.length);
  assert.equal(new Set(all.map((r) => r.name.toLowerCase())).size, all.length);
});

test('every record has every field, each value from its allowed set', () => {
  for (const r of logic.FS) {
    assert.deepEqual(Object.keys(r).sort(), FIELDS.slice().sort(), r.id);
    for (const [k, set] of Object.entries(SETS)) assert.ok(set.includes(r[k]), `${r.id}.${k} = ${r[k]}`);
    assert.deepEqual(Object.keys(r.features).sort(), Object.keys(FEATURE_SETS).sort(), r.id);
    for (const [k, set] of Object.entries(FEATURE_SETS)) assert.ok(set.includes(r.features[k]), `${r.id}.features.${k} = ${r.features[k]}`);
    assert.deepEqual(Object.keys(r.support), logic.OSES, r.id);
    for (const os of logic.OSES) assert.ok(logic.SUPPORT.includes(r.support[os]), `${r.id}.support.${os}`);
    assert.ok(Number.isInteger(r.year) && r.year >= logic.YEARS.from && r.year <= logic.YEARS.to, `${r.id}.year`);
    assert.ok(Number.isInteger(r.nameMax.n) && r.nameMax.n > 0 && logic.NAME_UNITS.includes(r.nameMax.unit), `${r.id}.nameMax`);
    for (const k of Object.keys(r.notes)) assert.ok(FIELDS.includes(k) || k in FEATURE_SETS || k === 'update', `${r.id}.notes.${k}`);
  }
  for (const r of logic.PREDECESSORS) {
    assert.ok(logic.ORIGINS.includes(r.origin) && logic.UPDATES.includes(r.update), r.id);
    assert.ok(!logic.isRecord(r.id), `${r.id} is a predecessor, not a column`);
  }
});

test('every parent exists and is older; the kind says format or successor', () => {
  for (const r of logic.FS) {
    if (r.parent === null) { assert.equal(r.parentKind, null, r.id); continue; }
    const p = R(r.parent);
    assert.ok(p, `${r.id}: parent ${r.parent} exists`);
    assert.ok(p.year < r.year, `${r.id} (${r.year}) is newer than ${p.id} (${p.year})`);
    assert.ok(['format', 'successor'].includes(r.parentKind), r.id);
  }
  // the two "successor, not the same format" links of SPEC §5
  assert.deepEqual(logic.FS.filter((r) => r.parentKind === 'successor').map((r) => [r.parent, r.id]), [['ntfs', 'refs'], ['hfsplus', 'apfs']]);
});

test('limits: stored log2 matches n and unit; units known; minus1/approx only on byte sizes; file <= volume', () => {
  const lims = [];
  for (const r of logic.FS) for (const k of ['maxFile', 'maxVolume']) {
    lims.push([r.id + '.' + k, r[k]]);
    if (r[k].alt) lims.push([r.id + '.' + k + '.alt', r[k].alt]);
  }
  for (const [name, lim] of lims) {
    assert.ok(logic.UNITS.includes(lim.unit), `${name}: unit ${lim.unit}`);
    assert.ok(Math.abs(lim.log2 - logic.log2Of(lim)) <= 0.01, `${name}: log2 ${lim.log2} vs ${logic.log2Of(lim)}`);
    if (lim.minus1) assert.ok(lim.unit in logic.BIN, `${name}: minus1 on a binary unit`);
    assert.ok(!(lim.minus1 && lim.approx), name);
    assert.ok(lim.log2 >= logic.SCALE.lo, `${name} is on the scale (≥ 1 GiB)`);
  }
  for (const r of logic.FS) assert.ok(r.maxFile.log2 <= r.maxVolume.log2 + 1e-9, `${r.id}: file ${r.maxFile.log2} <= volume ${r.maxVolume.log2}`);
  // spot checks against SPEC §2 (sources there)
  assert.equal(logic.log2Of({ n: 4, unit: 'GiB' }), 32);
  assert.ok(Math.abs(logic.log2Of({ n: 35, unit: 'PB' }) - 54.958) < 0.01);
  assert.equal(R('fat32').maxFile.n, 4);
  assert.equal(R('fat32').maxFile.minus1, true);
  assert.equal(R('ntfs').maxVolume.alt.n, 16);
  assert.equal(R('zfs').maxVolume.log2, 128);
  // HFS+ has 2^32 allocation blocks: the volume limit depends on their size, and the page says on which
  assert.deepEqual([R('hfsplus').maxVolume.log2, R('hfsplus').maxVolume.cond], [32 + 31, 'block2g']);
  assert.deepEqual([R('hfsplus').maxVolume.alt.log2, R('hfsplus').maxVolume.alt.cond], [32 + 12, 'block4k']);
});

test('limits: the log2 scale runs 2^30 … 2^70 and marks values off its right end', () => {
  assert.deepEqual(logic.scaleX(30), { x: 0, off: false });
  assert.deepEqual(logic.scaleX(70), { x: 1, off: false });
  assert.deepEqual(logic.scaleX(128), { x: 1, off: true });
  assert.equal(logic.scaleX(32).x, 0.05);
  assert.equal(logic.scaleX(50).x, 0.5);
  assert.deepEqual(logic.SCALE.ticks, [30, 40, 50, 60, 70]);
});

test('ReiserFS is removed from Linux; ZFS is native only on FreeBSD; ReFS only on Windows (SPEC §2)', () => {
  assert.equal(R('reiserfs').support.linux, 'removed');
  assert.deepEqual(logic.OSES.filter((o) => R('zfs').support[o] === 'native'), ['freebsd']);
  assert.deepEqual(logic.OSES.filter((o) => R('refs').support[o] !== 'none'), ['windows']);
  assert.deepEqual(logic.OSES.filter((o) => R('fat32').support[o] === 'native'), logic.OSES);
});

// ── strings for every value (SPEC §3) ──

test('every value id, condition, note, preset and row has a string in both tables', () => {
  const need = new Set(['stage', 'pickOne', 'capEmpty']);
  const add = (prefix, list) => list.forEach((v) => need.add(prefix + v));
  add('origin_', logic.ORIGINS); add('update_', logic.UPDATES); add('short_', logic.UPDATES); add('blocks_', logic.BLOCKS);
  add('dirs_', logic.DIRS); add('checksums_', logic.CHECKSUMS); add('perms_', logic.PERMS); add('snapshots_', logic.SNAPSHOTS);
  add('case_', logic.CASES); add('support_', logic.SUPPORT); add('leg_', logic.SUPPORT); add('os_', logic.OSES);
  add('yesno_', logic.YESNO); add('nameMax_', logic.NAME_UNITS); add('row_', logic.ROWS); add('focus_', logic.FOCUS);
  add('view_', logic.VIEWS); add('era_', logic.ERAS); add('feat_', logic.FEATURES);
  add('cap_update_', logic.UPDATES); add('cap_blocks_', logic.BLOCKS); add('cap_dirs_', logic.DIRS); add('cap_checksums_', logic.CHECKSUMS);
  for (const x of logic.presets) { need.add('preset_' + x.id); need.add('preset_' + x.id + '-hint'); }
  for (const r of logic.FS) {
    Object.values(r.notes).forEach((n) => need.add('note_' + n));
    for (const k of ['maxFile', 'maxVolume']) {
      if (r[k].cond) need.add('cond_' + r[k].cond);
      if (r[k].alt && r[k].alt.cond) need.add('cond_' + r[k].alt.cond);
    }
  }
  for (const lang of ['hr', 'en']) for (const k of need) assert.ok(strings[lang][k], `${lang}: ${k}`);
});

// ── caption parts (SPEC §4) ──

test('caption: focus "all" groups the columns by generation', () => {
  assert.deepEqual(at({}).parts, [{ k: 'generations', groups: [{ v: 'scan', fs: ['fat32', 'exfat'] }, { v: 'journal-meta', fs: ['ntfs'] }, { v: 'cow', fs: ['refs'] }] }]);
});

test('caption: origin names years and families, and the span from the oldest to the newest', () => {
  const parts = logic.captionParts(cols('fat32', 'ntfs', 'refs'), 'origin');
  assert.deepEqual(parts[0].items.map((x) => [x.fs, x.year, x.origin]), [['fat32', 1996, 'dos-windows'], ['ntfs', 1993, 'dos-windows'], ['refs', 2012, 'dos-windows']]);
  assert.deepEqual(parts[1], { k: 'span', from: 'ntfs', to: 'refs', years: 19 });
  assert.equal(logic.captionParts(cols('ntfs'), 'origin').length, 1, 'one column: no span');
});

test('caption: features lists the chips that differ and those that are the same', () => {
  const p = logic.captionParts(cols('ext2', 'ext4'), 'features')[0];
  assert.deepEqual(p.differ.slice().sort(), ['case', 'encryption', 'inline']);
  assert.deepEqual(logic.captionParts(cols('ext2', 'ext3'), 'features')[0].differ, [], 'ext2 can be frozen for a volume snapshot, as ext3');
  assert.deepEqual(p.differ.concat(p.same).sort(), logic.FEATURES.slice().sort());
});

test('caption: limits gives the smallest and largest file and volume and the ratio as a power of two', () => {
  const p = at(preset('limits').params).parts[0];
  assert.deepEqual(p.file, { min: 'fat32', max: 'zfs', ratioLog2: 32 });
  assert.deepEqual(p.volume, { min: 'fat32', max: 'zfs', ratioLog2: 87 });
});

test('caption: OS support per column, split by level', () => {
  const items = at(preset('usb-stick').params).parts[0].items;
  assert.deepEqual(items.map((x) => [x.fs, x.native.length]), [['fat32', 4], ['exfat', 3], ['ntfs', 2], ['ext4', 2]]);
  assert.deepEqual(items[2]['read-only'], ['macos']);
  for (const it of items) assert.equal(logic.SUPPORT.reduce((n, v) => n + it[v].length, 0), 4);
});

test('caption parts are deterministic and JSON-safe for every focus', () => {
  for (const focus of logic.FOCUS) {
    const c = cols('btrfs', 'fat16', null, 'apfs');
    const a = logic.captionParts(c, focus), b = logic.captionParts(c, focus);
    assert.deepEqual(a, b);
    assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
    assert.ok(a.length >= 1 && a.every((x) => typeof x.k === 'string'), focus);
  }
});

// ── timeline (SPEC §5) ──

test('timeline: one lane per family, every filesystem and predecessor once, chips in a row never overlap', () => {
  const w = (c) => (c.name.length + 5) * 0.55 + 1;
  const lay = logic.timelineLayout(w, 0.5);
  assert.deepEqual(lay.lanes.map((l) => l.origin), logic.ORIGINS);
  const ids = lay.lanes.flatMap((l) => l.chips.map((c) => c.id)).sort();
  assert.deepEqual(ids, logic.FS.concat(logic.PREDECESSORS).map((r) => r.id).sort());
  for (const lane of lay.lanes) {
    const rows = {};
    for (const c of lane.chips) (rows[c.row] = rows[c.row] || []).push(c);
    for (const list of Object.values(rows)) for (let i = 1; i < list.length; i++) {
      assert.ok(list[i - 1].year + w(list[i - 1]) + 0.5 <= list[i].year, `${lane.origin}: ${list[i - 1].id} and ${list[i].id}`);
    }
    assert.equal(lane.rows, Math.max(...lane.chips.map((c) => c.row)) + 1);
    for (const c of lane.chips) assert.ok(c.x >= 0 && c.x <= 1);
  }
  for (const lk of lay.links) assert.ok(R(lk.from) && R(lk.to) && R(lk.from).origin === R(lk.to).origin, `${lk.from} → ${lk.to}`);
});

test('timeline: the three eras start with the first filesystem of each generation', () => {
  assert.deepEqual(logic.eras(), [{ era: 'scan', from: 1980, fs: 'fat12' }, { era: 'journal', from: 1990, fs: 'jfs1' }, { era: 'cow', from: 2006, fs: 'zfs' }]);
  const s = at(preset('timeline').params);
  assert.equal(s.view, 'timeline');
  assert.deepEqual(s.parts, [{ k: 'eras', eras: logic.eras(), picked: ['fat32', 'ntfs', 'ext4', 'zfs'] }]);
});

// ── presets (SPEC §6) ──

test('the nine presets, in key order, with their columns and focus', () => {
  const want = {
    windows: ['fat32', 'exfat', 'ntfs', 'refs', 'all'], 'ext-family': ['ext2', 'ext3', 'ext4', 'xfs', 'all'],
    'linux-servers': ['ext4', 'xfs', 'btrfs', 'zfs', 'all'], generations: ['fat32', 'ext3', 'ntfs', 'zfs', 'updates'],
    'usb-stick': ['fat32', 'exfat', 'ntfs', 'ext4', 'os'], limits: ['fat32', 'ext3', 'ntfs', 'zfs', 'limits'],
    cow: ['btrfs', 'zfs', 'refs', 'apfs', 'checksums'], 'old-guard': ['reiserfs', 'jfs', 'xfs', 'ext3', 'all']
  };
  assert.deepEqual(logic.presets.map((x) => x.id), Object.keys(want).concat('timeline'));
  for (const [id, w] of Object.entries(want)) {
    const s = at(preset(id).params);
    assert.deepEqual(s.cols.concat(s.focus), w, id);
    assert.equal(s.view, 'compare', id);
  }
  for (const x of logic.presets) {
    assert.deepEqual(Object.keys(x.params).sort(), Object.keys(logic.defaults).sort(), x.id);
    for (const k of ['fs1', 'fs2', 'fs3', 'fs4']) assert.ok(logic.isRecord(x.params[k]) || x.params[k] === logic.NONE, `${x.id}.${k}`);
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe for every preset and every focus', () => {
  for (const x of logic.presets) { const s = at(x.params); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
  for (const focus of logic.FOCUS) { const s = at({ focus }); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
});

test('the model is deterministic and does not mutate its params or data', () => {
  const p = P({ fs1: 'zfs', focus: 'limits' });
  const copy = structuredClone(p), data = structuredClone(logic.FS);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  logic.timelineLayout(); logic.captionParts(logic.columnsOf(p), 'features');
  assert.deepEqual(p, copy);
  assert.deepEqual(logic.FS, data);
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('the page: an explorer, its meta matches sim.json, it takes the presets and params from the model', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(meta.class, 'explorer');
  assert.equal(meta.steps, undefined);
  assert.equal(json.class, 'explorer');
  assert.ok(!('steps' in logic));
  assert.match(html, /presets:\s*L\.presets\.map/);
  for (const k of Object.keys(logic.defaults)) assert.match(html, new RegExp(`key: '${k}'`), `param ${k} is on the page`);
});
