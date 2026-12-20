// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for the journaling model (rules: SPEC.md). Run: node --test sims/journaling/
// Tie-breaks first, then one test per rule, the presets, and the template's generic block at the bottom.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, logic.steps(P(over)));
const ids = (p) => logic.sequence(P(p)).map((x) => x.w);
/** Every params combination: each mode (and order), each crash point including "no crash". */
function all() {
  const out = [];
  for (const mode of logic.MODES) {
    for (const order of mode === 'none' ? logic.ORDERS : ['data-first']) {
      for (let c = 0; c <= logic.crashMax({ mode, order }); c++) out.push({ mode, order, crashAfter: c });
    }
  }
  return out;
}

// ── tie-breaks (rule 7) ──

test('tie-break: a crash after write k leaves write k fully on disk and write k + 1 not at all', () => {
  const p = { mode: 'data', crashAfter: 4 };
  const crash = at(p, 5);
  assert.equal(crash.phase, 'crash');
  assert.deepEqual(crash.disk, at(p, 4).disk, 'the crash step changes nothing on disk');
  assert.equal(crash.disk.journal.Db, true, 'write 4 (J:Db) is on disk');
  assert.equal(crash.disk.journal.TxE, undefined, 'write 5 (J:TxE) is not');
  assert.deepEqual(crash.lost, ['jTxE', 'I', 'B', 'Db', 'free'], 'everything after write 4 was only in memory');
  // crash after 0: nothing written, everything lost
  const zero = at({ mode: 'ordered', crashAfter: 0 }, 1);
  assert.equal(zero.phase, 'crash');
  assert.deepEqual(zero.disk, logic.initialDisk());
  assert.equal(zero.lost.length, 8);
});

test('tie-break: inside a barrier group the writes land in the listed order; none\'s order param is that choice', () => {
  assert.deepEqual(ids({ mode: 'ordered' }).slice(1, 4), ['jTxB', 'jI', 'jB']);
  assert.deepEqual([1, 2, 3].map((n) => at({ mode: 'ordered' }, n + 1).wrote), ['jTxB', 'jI', 'jB']);
  assert.deepEqual(ids({ mode: 'none', order: 'data-first' }), ['Db', 'B', 'I']);
  assert.deepEqual(ids({ mode: 'none', order: 'metadata-first' }), ['I', 'B', 'Db']);
  assert.deepEqual(logic.SEQ.none['data-first'].length, 1, 'none has no barriers: one group');
});

test('tie-break: journal records are written in slot order and recovery scans until TxE or the first empty slot', () => {
  // data, crash after 2: TxB, I present; it reads S, JS, TxB, I and the empty B slot
  const r = end({ mode: 'data', crashAfter: 2 }).recovery;
  assert.equal(r.kind, 'discard');
  assert.equal(r.slotsRead, 3);
  assert.equal(r.reads, 5);
  // committed: it reads up to TxE, all slots
  assert.equal(end({ mode: 'data', crashAfter: 5 }).recovery.reads, 2 + 5);
  assert.equal(end({ mode: 'ordered', crashAfter: 5 }).recovery.reads, 2 + 4);
});

// ── modes: write sequences and barriers ──

test('each mode is a fixed sequence: 3, 8, 8, 9 and 5 writes', () => {
  assert.equal(logic.writes(P({ mode: 'none' })), 3);
  assert.equal(logic.writes(P({ mode: 'writeback' })), 8);
  assert.equal(logic.writes(P({ mode: 'ordered' })), 8);
  assert.equal(logic.writes(P({ mode: 'data' })), 9);
  assert.equal(logic.writes(P({ mode: 'cow' })), 5);
  assert.deepEqual(ids({ mode: 'writeback' }), ['jTxB', 'jI', 'jB', 'jTxE', 'I', 'B', 'Db', 'free']);
  assert.deepEqual(ids({ mode: 'ordered' }), ['Db', 'jTxB', 'jI', 'jB', 'jTxE', 'I', 'B', 'free']);
  assert.deepEqual(ids({ mode: 'data' }), ['jTxB', 'jI', 'jB', 'jDb', 'jTxE', 'I', 'B', 'Db', 'free']);
  assert.deepEqual(ids({ mode: 'cow' }), ['Db', 'cI', 'cB', 'root', 'release']);
});

test('barriers: TxE stands alone after the records, the checkpoint only after TxE; data mode writes Db twice', () => {
  for (const mode of ['writeback', 'ordered', 'data']) {
    const seq = logic.sequence(P({ mode }));
    const txe = seq.find((x) => x.w === 'jTxE');
    assert.equal(seq.filter((x) => x.group === txe.group).length, 1, mode + ': TxE is its own group');
    for (const x of seq) {
      if (x.w.startsWith('j')) assert.ok(x.group <= txe.group, mode + ': records before or at TxE');
      if (x.w === 'I' || x.w === 'B') assert.ok(x.group > txe.group, mode + ': checkpoint after TxE');
    }
  }
  const ord = logic.sequence(P({ mode: 'ordered' }));
  assert.ok(ord.find((x) => x.w === 'Db').group < ord.find((x) => x.w === 'jTxB').group, 'ordered: Db before the journal');
  const wb = logic.sequence(P({ mode: 'writeback' }));
  assert.ok(wb.find((x) => x.w === 'Db').group > wb.find((x) => x.w === 'jTxE').group, 'writeback: Db after the commit');
  assert.equal(logic.dataWrites(P({ mode: 'data' })), 2);
  for (const mode of ['none', 'writeback', 'ordered', 'cow']) assert.equal(logic.dataWrites(P({ mode })), 1);
  const cow = logic.sequence(P({ mode: 'cow' }));
  assert.equal(cow.filter((x) => x.group === cow.find((y) => y.w === 'root').group).length, 1, 'cow: the root moves alone');
});

test('a write step marks whether it waited for a barrier', () => {
  const s = [1, 2, 3, 4, 5].map((n) => at({ mode: 'ordered' }, n).barrier);
  assert.deepEqual(s, [false, true, false, false, true]);
});

// ── steps and the crash param ──

test('steps = writes done + crash + 2, never above 13; the default is 10; crashAfter is clamped', () => {
  assert.equal(logic.steps(P({ mode: 'ordered', crashAfter: 9 })), 10);
  assert.equal(logic.steps(P({ mode: 'ordered', crashAfter: 8 })), 11);
  assert.equal(logic.steps(P({ mode: 'ordered', crashAfter: 0 })), 3);
  assert.equal(logic.steps(logic.defaults), 10);
  let max = 0;
  for (const p of all()) max = Math.max(max, logic.steps(P(p)));
  assert.equal(max, 12);
  assert.equal(logic.norm({ mode: 'cow', crashAfter: 40 }).crashAfter, 6);
  assert.equal(logic.norm({ mode: 'cow', crashAfter: -3 }).crashAfter, 0);
  assert.equal(logic.crashMax(P({ mode: 'data' })), 10);
  assert.equal(logic.crashes(P({ mode: 'data', crashAfter: 10 })), false);
  assert.equal(logic.crashes(P({ mode: 'data', crashAfter: 9 })), true);
});

test('the phases come in order: writes, crash (only if crashing), recover, result', () => {
  const ph = (p) => Array.from({ length: logic.steps(P(p)) + 1 }, (_, n) => at(p, n).phase);
  assert.deepEqual(ph({ mode: 'cow', crashAfter: 2 }), ['start', 'write', 'write', 'crash', 'recover', 'result']);
  assert.deepEqual(ph({ mode: 'none', crashAfter: 4 }), ['start', 'write', 'write', 'write', 'recover', 'result']);
});

// ── recovery rules ──

test('rule 0: no crash: a clean unmount, recovery reads 1 block and changes nothing', () => {
  for (const mode of logic.MODES) {
    const p = { mode, crashAfter: logic.crashMax(P({ mode })) };
    const s = end(p);
    assert.equal(s.recovery.kind, 'clean');
    assert.equal(s.recovery.reads, 1);
    assert.deepEqual(s.disk, at(p, logic.writes(P(p))).disk);
    assert.equal(s.checks.appended, true, mode);
  }
});

test('rule 1: no journal: the full check reads all metadata, scaled by the disk size', () => {
  assert.equal(logic.fsckReads('1g'), 4112);
  assert.equal(logic.fsckReads('100g'), 411200);
  assert.equal(logic.fsckReads('10t'), 42106880);
  assert.ok(Math.abs(logic.fsckSeconds('10t') - 1724.7) < 1);
  for (const d of logic.DISKS) assert.equal(end({ mode: 'none', crashAfter: 3, diskSize: d }).recovery.reads, logic.fsckReads(d));
  // even with every write on disk the check runs: the filesystem cannot know
  assert.equal(end({ mode: 'none', crashAfter: 3 }).recovery.kind, 'fsck');
  assert.deepEqual(end({ mode: 'none', crashAfter: 3 }).recovery.fixes, []);
});

test('rule 1: the check believes the inodes: a leaked bit is cleared, a used-but-free block is marked used', () => {
  const leak = end({ mode: 'none', order: 'data-first', crashAfter: 2 });
  assert.equal(leak.before.leak, true);
  assert.deepEqual(leak.recovery.fixes, [{ block: 5, to: 0 }]);
  assert.equal(leak.disk.bitmap[5], 0);
  const dang = end({ mode: 'none', order: 'metadata-first', crashAfter: 1 });
  assert.deepEqual(dang.before.dangling, [5]);
  assert.deepEqual(dang.recovery.fixes, [{ block: 5, to: 1 }]);
  assert.equal(dang.disk.bitmap[5], 1);
});

test('rule 1: the check cannot tell stale data: consistent, but the file ends with X', () => {
  const s = end({ mode: 'none', order: 'metadata-first', crashAfter: 2 });
  assert.equal(s.checks.consistent, true);
  assert.equal(s.checks.stale, true);
  assert.deepEqual(s.checks.contents, ['Da', 'X']);
});

test('rule 2: a committed transaction is replayed home; a crash during replay just replays again (idempotent)', () => {
  const p = P({ mode: 'ordered', crashAfter: 6 });          // TxE and the home inode written, not the bitmap
  const crash = at(p, 7);
  assert.equal(crash.checks.consistent, false, 'the home inode points at block 5, the bitmap says free');
  const s = end(p);
  assert.equal(s.recovery.kind, 'replay');
  assert.deepEqual(s.recovery.replayed, ['I', 'B']);
  assert.equal(s.checks.consistent, true);
  const twice = logic.recover(s.disk, p, true);
  assert.deepEqual(twice.disk.inodes, s.disk.inodes);
  assert.deepEqual(twice.disk.bitmap, s.disk.bitmap);
  assert.deepEqual(twice.disk.data, s.disk.data);
});

test('rule 2: a transaction without TxE is discarded; the home locations were never touched', () => {
  for (const mode of ['writeback', 'ordered', 'data']) {
    const txe = ids({ mode }).indexOf('jTxE') + 1;
    for (let c = 0; c < txe; c++) {
      const s = end({ mode, crashAfter: c });
      const before = at({ mode, crashAfter: c }, c).disk;
      assert.deepEqual(before.inodes, logic.initialDisk().inodes, mode + ' ' + c);
      assert.deepEqual(before.bitmap, logic.initialDisk().bitmap, mode + ' ' + c);
      assert.ok(['discard', 'empty'].includes(s.recovery.kind), mode + ' ' + c);
      assert.deepEqual(s.checks.contents, ['Da'], 'the old file');
    }
  }
  assert.equal(end({ mode: 'ordered', crashAfter: 0 }).recovery.reads, 3, 'S, JS and the empty TxB slot');
});

test('rule 2: once the journal superblock freed the transaction, recovery reads 2 blocks and does nothing', () => {
  const s = end({ mode: 'data', crashAfter: 9 });
  assert.equal(s.recovery.kind, 'freed');
  assert.equal(s.recovery.reads, 2);
  assert.equal(s.checks.appended, true);
});

test('rule 3: writeback: committed before Db is home, so replay points the file at the stale block', () => {
  for (const c of [4, 5, 6]) {
    const s = end({ mode: 'writeback', crashAfter: c });
    assert.equal(s.recovery.kind, 'replay', String(c));
    assert.equal(s.checks.consistent, true);
    assert.equal(s.checks.stale, true);
    assert.equal(s.checks.appended, false);
  }
  assert.equal(end({ mode: 'writeback', crashAfter: 7 }).checks.appended, true, 'Db home before the crash');
});

test('rules 4 and 5: ordered and data never show stale data and are all or nothing', () => {
  for (const mode of ['ordered', 'data']) {
    for (let c = 0; c <= logic.crashMax(P({ mode })); c++) {
      const s = end({ mode, crashAfter: c });
      assert.equal(s.checks.consistent, true, mode + ' ' + c);
      assert.equal(s.checks.stale, false, mode + ' ' + c);
      assert.equal(s.checks.leak, false, mode + ' ' + c);
      const old = s.checks.contents.join() === 'Da', neu = s.checks.contents.join() === 'Da,Db';
      assert.ok(old || neu, mode + ' ' + c + ': old file or new file');
      assert.equal(neu, c >= ids({ mode }).indexOf('jTxE') + 1, mode + ' ' + c + ': new exactly when TxE was written');
    }
  }
});

test('rule 4: ordered, crash before TxE: Db is home in a block the bitmap calls free, harmless free space', () => {
  const s = end({ mode: 'ordered', crashAfter: 1 });
  assert.equal(s.disk.data[5], 'Db');
  assert.equal(s.disk.bitmap[5], 0);
  assert.equal(s.checks.consistent, true);
  assert.equal(s.checks.leak, false);
});

test('rule 6: copy-on-write: the disk is consistent at every write; the root pointer decides old or new; reads 1', () => {
  for (let c = 0; c <= 6; c++) {
    const p = { mode: 'cow', crashAfter: c };
    for (let n = 0; n <= logic.steps(P(p)); n++) assert.equal(at(p, n).checks.consistent, true, c + '/' + n);
    const s = end(p);
    assert.equal(s.checks.stale, false);
    assert.equal(s.checks.appended, c >= 4, 'new tree once the root moved (write 4)');
    if (c <= 5) assert.equal(s.recovery.kind, 'root');
    if (c <= 5) assert.equal(s.recovery.reads, 1);
    assert.deepEqual(s.recovery.replayed, []);
  }
  const before = at({ mode: 'cow' }, 3).disk;
  assert.deepEqual(before.inodes[1], { name: 'f', ptrs: [4] }, 'the old inode stays until release');
  assert.deepEqual(before.bitmap, logic.initialDisk().bitmap, 'the old bitmap stays');
  const released = at({ mode: 'cow' }, 5).disk;
  assert.equal(released.inodes[1], null);
  assert.equal(released.bitmap, null);
});

test('checks: consistency, append, stale data and leaks are read off the disk image', () => {
  const d = logic.initialDisk();
  assert.deepEqual(logic.checks(d, 'ordered'), { consistent: true, appended: false, stale: false, leak: false,
    leaked: [], dangling: [], blocks: [4], contents: ['Da'] });
  const leaked = logic.applyWrite(d, 'B');
  assert.deepEqual(logic.checks(leaked, 'none').leaked, [5]);
  assert.equal(logic.checks(leaked, 'none').consistent, false);
  const full = ['Db', 'B', 'I'].reduce(logic.applyWrite, d);
  assert.equal(logic.checks(full, 'none').appended, true);
});

// ── presets (SPEC.md "Presets") ──

const PRESETS = {
  'none-leak': [{ mode: 'none', order: 'data-first', crashAfter: 2 }, 5, 'fsck', 411200, { consistent: true, appended: false, stale: false, leak: false }],
  'none-garbage': [{ mode: 'none', order: 'metadata-first', crashAfter: 1 }, 4, 'fsck', 411200, { consistent: true, appended: false, stale: true, leak: false }],
  'data-torn': [{ mode: 'data', crashAfter: 4 }, 7, 'discard', 7, { consistent: true, appended: false, stale: false, leak: false }],
  'data-committed': [{ mode: 'data', crashAfter: 5 }, 8, 'replay', 7, { consistent: true, appended: true, stale: false, leak: false }],
  'ordered-committed': [{ mode: 'ordered', crashAfter: 5 }, 8, 'replay', 6, { consistent: true, appended: true, stale: false, leak: false }],
  'writeback-stale': [{ mode: 'writeback', crashAfter: 4 }, 7, 'replay', 6, { consistent: true, appended: false, stale: true, leak: false }],
  'cow-before-root': [{ mode: 'cow', crashAfter: 3 }, 6, 'root', 1, { consistent: true, appended: false, stale: false, leak: false }],
  'no-crash': [{ mode: 'ordered', crashAfter: 9 }, 10, 'clean', 1, { consistent: true, appended: true, stale: false, leak: false }]
};

test('presets: steps, recovery, reads and the four checks as SPEC.md says', () => {
  for (const [id, [p, n, kind, reads, want]] of Object.entries(PRESETS)) {
    assert.equal(logic.steps(P(p)), n, id + ' steps');
    const s = end(p);
    assert.equal(s.phase, 'result', id);
    assert.equal(s.recovery.kind, kind, id + ' recovery');
    assert.equal(s.recovery.reads, reads, id + ' reads');
    for (const k of Object.keys(want)) assert.equal(s.checks[k], want[k], id + ' ' + k);
  }
  assert.deepEqual(end(PRESETS['data-committed'][0]).recovery.replayed, ['I', 'B', 'Db']);
  assert.deepEqual(end(PRESETS['ordered-committed'][0]).recovery.replayed, ['I', 'B']);
  assert.equal(end(PRESETS['cow-before-root'][0]).recovery.root, 'old');
});

test('the page lists exactly these presets with these params', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  for (const [id, [p]] of Object.entries(PRESETS)) {
    const m = html.match(new RegExp("id: '" + id + "'[^\\n]*params: \\{([^}]*)\\}"));
    assert.ok(m, 'preset ' + id + ' in the page');
    const got = {};
    for (const kv of m[1].matchAll(/(\w+):\s*'?([\w-]+)'?/g)) got[kv[1]] = /^\d+$/.test(kv[2]) ? Number(kv[2]) : kv[2];
    const want = Object.assign({}, p);
    if (want.mode !== 'none') delete want.order;
    assert.deepEqual(got, want, id);
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const p of all()) {
    for (let n = 0; n <= logic.steps(P(p)); n++) {
      const s = at(p, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const over of all()) {
    const p = P(over);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= logic.steps(p); n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = logic.steps(p); n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  for (const over of [{ mode: 'data', crashAfter: 5 }, { mode: 'cow', crashAfter: 6 }, { mode: 'none', crashAfter: 2 }]) {
    const p = P(over);
    let s = logic.initial(p);
    for (let n = 1; n <= logic.steps(p); n++) {
      const copy = structuredClone(s);
      const next = logic.step(s, n, p);
      assert.deepEqual(s, copy);
      s = next;
    }
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is valid for the model', () => {
  // The page lists its presets in index.html; read them so a renamed param fails here.
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults), 'meta.steps matches the model');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
});
