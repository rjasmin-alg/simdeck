// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-storage-spaces (SPEC.md). Run: node --test sims/win-storage-spaces/
// Tie-breaks first, then one test per rule, then the presets' numbers, then the template's generic block.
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
const S = (over) => logic.compute(P(over));
const preset = (id) => logic.presets.filter((x) => x.id === id)[0];
const fromPreset = (id, over) => S(Object.assign({}, preset(id).params, over));
const mask = (...d) => d.reduce((a, x) => a | (1 << x), 0);
const lost = (s) => s.slabs.filter((x) => x.lost).length;
const pools = () => {
  const out = [];
  for (const res of logic.RESILIENCY) for (let n = 1; n <= 8; n++) {
    if (!logic.allowed(res, n)) continue;
    const [lo, hi] = logic.colRange(res, n);
    for (let c = lo; c <= hi; c++) out.push({ res, n, c });
  }
  return out;
};

// ── tie-breaks ──

test('rule 6 tie-break: copies − 1 failed in one column is not lost; all copies is', () => {
  const two = S({ resiliency: 'mirror2', disks: 4, columns: 2, failed: mask(0) });
  assert.equal(lost(two), 0);
  assert.ok(two.slabs.every((x) => x.status === 'degraded'));
  const three = S({ resiliency: 'mirror3', disks: 6, columns: 2, failed: mask(0, 1) });   // column 0 on 0,1,2
  assert.equal(three.slabs[0].lost, false);
  assert.equal(S({ resiliency: 'mirror3', disks: 6, columns: 2, failed: mask(0, 1, 2) }).slabs[0].lost, true);
});

test('rule 6 tie-break: failed pieces = parity count is degraded; one more is lost', () => {
  const s = S({ resiliency: 'parity1', disks: 4, columns: 4, failed: mask(3) });
  assert.ok(s.slabs.every((x) => x.hit === 1 && !x.lost));
  assert.equal(lost(S({ resiliency: 'parity1', disks: 4, columns: 4, failed: mask(0, 3) })), 8);
  const d = S({ resiliency: 'parity2', disks: 8, columns: 7, failed: mask(0, 1) });
  assert.ok(d.slabs.every((x) => !x.lost));
});

test('rule 6 tie-break: failures spread over two columns lose nothing; one column losing all copies loses the slab', () => {
  const s = S({ resiliency: 'mirror2', disks: 4, columns: 2, failed: mask(1, 2) });
  assert.equal(lost(s), 0);
  const t = S({ resiliency: 'mirror2', disks: 4, columns: 2, failed: mask(2, 3) });
  assert.equal(lost(t), 8);
  assert.deepEqual(t.slabs[0].lostCols, [1]);
});

test('rule 7 tie-break: the example set of each size is the lowest mask', () => {
  const t = logic.tolerance('mirror2', 4, 2);
  assert.equal(t.bestSet, mask(0, 2));
  assert.equal(t.worstSet, mask(0, 1));
  assert.equal(logic.tolerance('mirror3', 5, 1).bestSet, mask(0, 1, 3));      // 11 before 21 (0, 2, 4)
});

test('rule 3 tie-break: columns exactly N / copies fit; one more is clamped', () => {
  assert.equal(S({ resiliency: 'mirror2', disks: 4, columns: 2 }).columns, 2);
  assert.equal(S({ resiliency: 'mirror2', disks: 4, columns: 3 }).columns, 2);
  assert.equal(S({ resiliency: 'mirror2', disks: 5, columns: 3 }).columns, 2);          // ⌊5/2⌋
  assert.equal(S({ resiliency: 'parity1', disks: 5, columns: 5 }).columns, 5);
  assert.equal(S({ resiliency: 'parity1', disks: 5, columns: 2 }).columns, 3);          // parity floor
  assert.equal(S({ resiliency: 'parity2', disks: 8, columns: 1 }).columns, 7);
});

test('rule 2 tie-break: exactly the minimum disks is allowed; one fewer is blocked', () => {
  const at = { simple: 1, mirror2: 2, mirror3: 5, parity1: 3, parity2: 7 };
  for (const [res, n] of Object.entries(at)) {
    assert.equal(logic.allowed(res, n), true, res);
    assert.equal(S({ resiliency: res, disks: n }).vdState, 'healthy', res);
    if (n > 1) {
      assert.equal(logic.allowed(res, n - 1), false, res);
      const b = S({ resiliency: res, disks: n - 1 });
      assert.deepEqual(b.blocked, { min: n });
      assert.equal(b.vdState, 'blocked');
      assert.deepEqual(b.slabs, []);
    }
  }
});

// ── rules ──

test('rule 1: copies and parity pieces per resiliency', () => {
  const k = logic.KIND;
  assert.deepEqual([k.simple.copies, k.mirror2.copies, k.mirror3.copies], [1, 2, 3]);
  assert.deepEqual([k.parity1.parity, k.parity2.parity], [1, 2]);
  const m3 = S({ resiliency: 'mirror3', disks: 6, columns: 2 });
  assert.equal(m3.slabs[0].role.filter((r) => r !== 'parity').length, 6);
  assert.deepEqual(m3.slabs[0].col, [0, 0, 0, 1, 1, 1]);
  assert.deepEqual(m3.slabs[0].role, ['data', 'copy', 'copy', 'data', 'copy', 'copy']);
  const p2 = S({ resiliency: 'parity2', disks: 7, columns: 7 });
  for (const x of p2.slabs) assert.equal(x.role.filter((r) => r === 'parity').length, 2);
  const p1 = S({ resiliency: 'parity1', disks: 4, columns: 4 });
  for (const x of p1.slabs) assert.equal(x.role.filter((r) => r === 'parity').length, 1);
});

test('rule 2: minimum disks 1, 2, 5, 3, 7', () => {
  assert.deepEqual(logic.RESILIENCY.map((r) => logic.KIND[r].minDisks), [1, 2, 5, 3, 7]);
  assert.equal(logic.allowed('mirror3', 4), false);
  assert.equal(logic.allowed('parity2', 6), false);
  // the param is kept, so growing the pool again brings the layout back
  assert.equal(S({ resiliency: 'parity2', disks: 4 }).resiliency, 'parity2');
});

test('rule 3: stripe width = columns × copies, or columns for parity; range per resiliency', () => {
  assert.equal(logic.stripeWidth('mirror2', 2), 4);
  assert.equal(logic.stripeWidth('mirror3', 2), 6);
  assert.equal(logic.stripeWidth('parity1', 5), 5);
  assert.equal(logic.stripeWidth('simple', 3), 3);
  assert.deepEqual(logic.colRange('mirror2', 8), [1, 4]);
  assert.deepEqual(logic.colRange('mirror3', 8), [1, 2]);
  assert.deepEqual(logic.colRange('simple', 8), [1, 8]);
  assert.deepEqual(logic.colRange('parity1', 8), [3, 8]);
  assert.deepEqual(logic.colRange('parity2', 7), [7, 7]);
  for (const { res, n, c } of pools()) {
    const s = S({ resiliency: res, disks: n, columns: c });
    assert.ok(s.width <= n, `${res} ${n} ${c}`);
    for (const x of s.slabs) assert.equal(new Set(x.disks).size, x.disks.length, 'distinct disks in a slab');
  }
});

test('rule 4: efficiency and usable capacity', () => {
  const pct = (s) => Math.round(s.effPct * 10) / 10;
  assert.equal(pct(S({ resiliency: 'simple', disks: 4, columns: 4 })), 100);
  assert.equal(pct(S({ resiliency: 'mirror2' })), 50);
  assert.equal(pct(S({ resiliency: 'mirror3', disks: 5, columns: 1 })), 33.3);
  assert.equal(pct(S({ resiliency: 'parity1', disks: 3, columns: 3 })), 66.7);
  assert.equal(pct(S({ resiliency: 'parity1', disks: 8, columns: 8 })), 87.5);
  assert.equal(pct(S({ resiliency: 'parity2', disks: 7, columns: 7 })), 71.4);
  assert.deepEqual(logic.efficiency('parity2', 8), { num: 6, den: 8 });
  const big = S({ resiliency: 'mirror2', disks: 4, columns: 2, sizeGB: 4000 });
  assert.equal(big.rawGB, 16000);
  assert.equal(big.usableGB, 8000);
  // efficiency of a mirror does not depend on columns; of parity it does
  assert.equal(S({ resiliency: 'mirror2', disks: 8, columns: 1 }).effPct, S({ resiliency: 'mirror2', disks: 8, columns: 4 }).effPct);
  assert.ok(S({ resiliency: 'parity1', disks: 8, columns: 8 }).effPct > S({ resiliency: 'parity1', disks: 8, columns: 3 }).effPct);
});

test('rule 5: slab s uses disks (s·w + j) mod N; mirror columns are consecutive pieces', () => {
  const s = S({ resiliency: 'mirror3', disks: 5, columns: 1 });
  assert.deepEqual(s.slabs.map((x) => x.disks), [[0, 1, 2], [3, 4, 0], [1, 2, 3], [4, 0, 1], [2, 3, 4], [0, 1, 2], [3, 4, 0], [1, 2, 3]]);
  const m = S({ resiliency: 'mirror2', disks: 5, columns: 2 });
  assert.deepEqual(m.slabs[1].disks, [4, 0, 1, 2]);
  assert.deepEqual(m.slabs[1].col, [0, 0, 1, 1]);
  assert.deepEqual(m.slabs[1].num, [0, 1, 0, 1]);
  for (const { res, n, c } of pools()) {
    const used = new Set(S({ resiliency: res, disks: n, columns: c }).slabs.flatMap((x) => x.disks));
    assert.equal(used.size, n, `every disk holds a piece: ${res} ${n} ${c}`);
  }
});

test('rule 5: parity rotates one place left per slab; data numbered in order', () => {
  const s = S({ resiliency: 'parity1', disks: 4, columns: 4 });
  assert.deepEqual(s.slabs.slice(0, 4).map((x) => x.role.indexOf('parity')), [3, 2, 1, 0]);
  assert.deepEqual(s.slabs[1].num, [0, 1, 0, 2]);
  const d = S({ resiliency: 'parity2', disks: 7, columns: 7 });
  assert.deepEqual(d.slabs[0].role.map((r, j) => r === 'parity' ? j : -1).filter((j) => j >= 0), [5, 6]);
  assert.deepEqual(d.slabs[0].num.slice(5), [0, 1]);       // P, Q
});

test('rule 6: one lost slab fails the virtual disk; failures without a loss degrade it', () => {
  // two-way on 5 disks, 1 column: pairs rotate, so Disk 0 and 1 lose slabs 0 and 5 only
  const s = S({ resiliency: 'mirror2', disks: 5, columns: 1, failed: mask(0, 1) });
  assert.deepEqual(s.slabs.filter((x) => x.lost).map((x) => x.i), [0, 5]);
  assert.equal(s.vdState, 'failed');
  assert.equal(s.firstLost, 0);
  // exactly one lost slab is enough: two-way on 7 disks, 1 column, Disk 2 and 3 hold slab 1 only
  const one = S({ resiliency: 'mirror2', disks: 7, columns: 1, failed: mask(2, 3) });
  assert.deepEqual(one.slabs.filter((x) => x.lost).map((x) => x.i), [1]);
  assert.equal(one.vdState, 'failed');
  assert.equal(S({ failed: 0 }).vdState, 'healthy');
  assert.equal(S({ failed: mask(3) }).vdState, 'degraded');
  const ok = S({ resiliency: 'mirror2', disks: 5, columns: 1, failed: mask(0) });
  assert.deepEqual([...new Set(ok.slabs.map((x) => x.status))].sort(), ['degraded', 'ok']);
});

test('rule 7: guaranteed = copies − 1 or the parity count for every pool in range; best ≥ guaranteed', () => {
  for (const { res, n, c } of pools()) {
    const t = logic.tolerance(res, n, c);
    assert.equal(t.guaranteed, logic.promised(res), `${res} ${n} ${c}`);
    assert.ok(t.best >= t.guaranteed);
  }
});

test('rule 7: more columns do not raise the guarantee', () => {
  const a = S({ resiliency: 'mirror2', disks: 8, columns: 1 }), b = S({ resiliency: 'mirror2', disks: 8, columns: 4 });
  assert.deepEqual([a.guaranteed, a.best], [1, 4]);
  assert.deepEqual([b.guaranteed, b.best], [1, 4]);
  assert.equal(S({ resiliency: 'mirror2', disks: 5, columns: 1 }).best, 2);
});

test('rule 8: a click marks the disk and the slabs whose status changed', () => {
  const a = S({ failed: mask(0) }), b = S({ failed: mask(0, 1) });
  assert.deepEqual(logic.changed(a, b), { disks: [1], slabs: [0, 1, 2, 3, 4, 5, 6, 7] });
  const c = S({ failed: mask(0, 2) });
  assert.deepEqual(logic.changed(a, c), { disks: [2], slabs: [] });                // all still degraded
  assert.deepEqual(logic.changed(S({}), a).slabs.length, 8);
  assert.deepEqual(logic.changed(null, a), { disks: [], slabs: [] });
  assert.deepEqual(logic.changed(S({ disks: 4 }), S({ disks: 5 })), { disks: [], slabs: [] });
  assert.equal(logic.toggleDisk(0, 2), 4);
  assert.equal(logic.toggleDisk(4, 2), 0);
});

test('captions: keys and notes', () => {
  assert.deepEqual(logic.captionKey(S({})), { key: 'cHealthy', notes: ['nBest'] });
  assert.deepEqual(logic.captionKey(S({ resiliency: 'parity2', disks: 7, columns: 7 })), { key: 'cHealthy', notes: ['nParityCost'] });
  assert.deepEqual(logic.captionKey(fromPreset('mirror-one')), { key: 'cDegradedMirror', notes: [] });
  assert.deepEqual(logic.captionKey(fromPreset('which-two', { failed: mask(0, 2) })), { key: 'cDegradedMirror', notes: ['nLucky'] });
  assert.deepEqual(logic.captionKey(fromPreset('which-two')), { key: 'cLostMirror', notes: ['nOther'] });
  assert.deepEqual(logic.captionKey(fromPreset('parity3')), { key: 'cDegradedParity', notes: [] });
  assert.deepEqual(logic.captionKey(fromPreset('parity3', { failed: mask(0, 1) })), { key: 'cLostParity', notes: [] });
  assert.deepEqual(logic.captionKey(fromPreset('simple')), { key: 'cLostSimple', notes: [] });
  assert.deepEqual(logic.captionKey(S({ resiliency: 'parity2', disks: 4 })), { key: 'cBlocked', notes: [] });
});

test('params: defaults, rounding, clamping, failed bits above the pool ignored', () => {
  assert.deepEqual(logic.defaults, { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: 0 });
  assert.deepEqual(logic.norm({ disks: 'x', resiliency: 'raid5', columns: 9.4, sizeGB: 7, failed: -1 }),
    { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: 0 });
  assert.equal(logic.norm({ disks: 99 }).disks, 8);
  assert.equal(logic.norm({ failed: 9999 }).failed, 255);
  const s = S({ disks: 4, failed: mask(0, 6) });
  assert.deepEqual(s.failed, [0]);
  assert.equal(s.vdState, 'degraded');
});

test('params: .5 rounds up, sizes are numbers, empty or odd input falls back to the default', () => {
  assert.equal(logic.norm({ disks: 4.5 }).disks, 5);
  assert.equal(logic.norm({ disks: 6, resiliency: 'parity1', columns: 3.5 }).columns, 4);
  assert.equal(logic.norm({ failed: 2.5 }).failed, 3);
  assert.strictEqual(logic.norm({ sizeGB: '4000' }).sizeGB, 4000);
  assert.equal(logic.norm({ failed: 'x' }).failed, 0);
  assert.equal(logic.norm({ disks: '' }).disks, 4);
  assert.equal(logic.norm({ disks: null }).disks, 4);
});

test('rule 3: a blocked pool leaves columns as given', () => {
  assert.equal(S({ resiliency: 'mirror3', disks: 4, columns: 2 }).columns, 2);
  assert.equal(S({ resiliency: 'parity2', disks: 5, columns: 6 }).columns, 6);
  const b = S({ resiliency: 'mirror3', disks: 4 });
  assert.deepEqual([b.guaranteed, b.best, b.lostCount], [0, 0, 0]);
});

test('rule 6: every column whose copies all failed is listed, in order', () => {
  const s = S({ resiliency: 'mirror2', disks: 4, columns: 2, failed: mask(0, 1, 2, 3) });
  assert.ok(s.slabs.every((x) => x.lostCols.join() === '0,1'));
});

test('rule 8: Disk 0 is marked too; a change of layout marks nothing', () => {
  assert.deepEqual(logic.changed(S({}), S({ failed: mask(0) })).disks, [0]);
  assert.deepEqual(logic.changed(S({ failed: mask(0) }), S({ resiliency: 'simple', failed: mask(0) })), { disks: [], slabs: [] });
  assert.deepEqual(logic.changed(S({ disks: 8, columns: 2, failed: mask(0, 1) }), S({ disks: 8, columns: 3, failed: mask(0, 1) })), { disks: [], slabs: [] });
  assert.equal(logic.toggleDisk(0, 8), 0);                    // beyond the 8 disks: masked out
});

test('captions: a lost three-way mirror is a mirror loss; the page example set comes from compute', () => {
  assert.deepEqual(logic.captionKey(S({ resiliency: 'mirror3', disks: 5, columns: 1, failed: mask(0, 1, 2) })), { key: 'cLostMirror', notes: ['nOther'] });
  assert.equal(S({}).bestSet, mask(0, 2));
  assert.equal(fromPreset('three-way').bestSet, mask(0, 1, 3));
});

// ── presets (SPEC.md table) ──

test('preset params are pinned', () => {
  const pp = (id) => logic.norm(preset(id).params);
  assert.deepEqual(pp('mirror-one'), { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: mask(0) });
  assert.deepEqual(pp('which-two'), { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: mask(0, 1) });
  assert.deepEqual(pp('parity3'), { disks: 3, resiliency: 'parity1', columns: 3, sizeGB: 1000, failed: mask(0) });
  assert.deepEqual(pp('dual-parity7'), { disks: 7, resiliency: 'parity2', columns: 7, sizeGB: 1000, failed: mask(2, 5) });
  assert.deepEqual(pp('simple'), { disks: 4, resiliency: 'simple', columns: 4, sizeGB: 1000, failed: mask(1) });
  assert.deepEqual(pp('three-way'), { disks: 5, resiliency: 'mirror3', columns: 1, sizeGB: 1000, failed: mask(0, 1) });
});

test('preset mirror-one: degraded, nothing lost, 2000 GB of 4000', () => {
  const s = fromPreset('mirror-one');
  assert.equal(s.vdState, 'degraded');
  assert.equal(lost(s), 0);
  assert.equal(s.usableGB, 2000);
  assert.equal(s.rawGB, 4000);
  assert.deepEqual([s.guaranteed, s.best], [1, 2]);
});

test('preset which-two: Disk 0 and 1 lose all 8 slabs (column 0); Disk 0 and 2 only degrade', () => {
  const s = fromPreset('which-two');
  assert.equal(lost(s), 8);
  assert.ok(s.slabs.every((x) => x.lostCols.join() === '0'));
  assert.equal(s.vdState, 'failed');
  const t = fromPreset('which-two', { failed: mask(0, 2) });
  assert.equal(lost(t), 0);
  assert.equal(t.vdState, 'degraded');
});

test('preset parity3: 66.7 %, one failure degraded, two failed', () => {
  const s = fromPreset('parity3');
  assert.equal(Math.round(s.effPct * 10) / 10, 66.7);
  assert.equal(s.vdState, 'degraded');
  assert.equal(fromPreset('parity3', { failed: mask(0, 1) }).vdState, 'failed');
  assert.equal(lost(fromPreset('parity3', { failed: mask(0, 1) })), 8);
});

test('preset dual-parity7: 71.4 %, Disk 2 and 5 degraded, a third failed', () => {
  const s = fromPreset('dual-parity7');
  assert.equal(Math.round(s.effPct * 10) / 10, 71.4);
  assert.equal(s.vdState, 'degraded');
  assert.equal(s.guaranteed, 2);
  for (let d = 0; d < 7; d++) {
    if (d === 2 || d === 5) continue;
    assert.equal(fromPreset('dual-parity7', { failed: mask(2, 5, d) }).vdState, 'failed', `third: ${d}`);
  }
});

test('preset simple: any one failure fails the virtual disk', () => {
  for (let d = 0; d < 4; d++) {
    const s = fromPreset('simple', { failed: mask(d) });
    assert.equal(s.vdState, 'failed');
    assert.equal(lost(s), 8);
  }
  assert.equal(fromPreset('simple').guaranteed, 0);
  assert.equal(fromPreset('simple').effPct, 100);
});

test('preset three-way: any two failures degrade; 33.3 %; guaranteed 2, best 3', () => {
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) {
    assert.equal(fromPreset('three-way', { failed: mask(a, b) }).vdState, 'degraded', `${a},${b}`);
  }
  const s = fromPreset('three-way');
  assert.equal(Math.round(s.effPct * 10) / 10, 33.3);
  assert.deepEqual([s.guaranteed, s.best], [2, 3]);
  assert.equal(fromPreset('three-way', { failed: mask(0, 2, 4) }).vdState, 'degraded');
  assert.equal(fromPreset('three-way', { failed: mask(0, 1, 2) }).vdState, 'failed');
});

// ── generic checks every sim keeps ──

test('state is JSON-safe', () => {
  for (const pr of logic.presets) {
    const s = fromPreset(pr.id);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
  const b = S({ resiliency: 'parity2', disks: 3 });
  assert.deepEqual(JSON.parse(JSON.stringify(b)), b);
});

test('compute is deterministic and does not mutate its params', () => {
  const p = P({ resiliency: 'parity1', disks: 6, columns: 5, failed: 5 });
  const copy = structuredClone(p);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  assert.deepEqual(p, copy);
  assert.deepEqual(kit.stateAt(logic, p, 0), logic.initial(p));
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every caption key, resiliency and preset has its strings; the page is an explorer; preset params are known', () => {
  const keys = ['cBlocked', 'cHealthy', 'cDegradedMirror', 'cDegradedParity', 'cLostMirror', 'cLostParity', 'cLostSimple', 'nLucky', 'nOther', 'nBest', 'nParityCost', 'nRejected'];
  for (const key of keys) assert.ok(key in strings.hr && key in strings.en, key);
  for (const r of logic.RESILIENCY) assert.ok(('res_' + r) in strings.hr, r);
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.class, 'explorer');
  assert.equal(meta.steps, undefined);
  for (const pr of logic.presets) for (const k of Object.keys(pr.params)) assert.ok(k in logic.defaults, `${pr.id}: ${k}`);
  const sim = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  for (const e of sim.entries || []) assert.ok(preset(e.preset), e.preset);
  for (const pr of logic.presets) assert.ok(html.includes(`'${pr.id}'`), `page labels preset ${pr.id}`);
});
