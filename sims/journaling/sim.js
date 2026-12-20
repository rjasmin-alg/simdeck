/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for journaling: appending one data block to a file needs three blocks on disk to change (the file's inode,
   the free-space bitmap and the data block). Each mode is a fixed sequence of single-block writes in barrier groups;
   the power can fail after any write; mounting then recovers by a full metadata check (no journal), by replaying or
   discarding the one transaction in the journal (writeback, ordered, data), or by reading the root pointer
   (copy-on-write). The canonical scene is OSTEP ch. 42 "Crash Consistency: FSCK and Journaling".
   Rules: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var MODES = ['none', 'writeback', 'ordered', 'data', 'cow'];
  var ORDERS = ['data-first', 'metadata-first'];
  var DISKS = ['1g', '100g', '10t'];

  /** The scene: file f (inode 1) has one block (4) and gets a second one, block 5. Block 5 still holds X, the old
      contents of a deleted file. Inode 0 is the root directory, whose contents are in block 0. */
  var FILE_INODE = 1;
  var COPY_INODE = 2;          // copy-on-write puts the new copy I′ of the file's inode here
  var NEW_BLOCK = 5;
  var BLOCKS = 8;

  /** The write sequence of each mode, in barrier groups (SPEC.md "Modes"; OSTEP §42.3). A barrier stands between two
      groups: everything before it is on the platter before anything after it starts. Write ids:
      jTxB jI jB jDb jTxE  a record into the journal (transaction begin, the inode, the bitmap, the data, transaction end)
      I B Db               the inode, the bitmap, the data block written to their home locations
      free                 the journal superblock marks the transaction finished (the journal is free again)
      cI cB                copy-on-write: a new copy I′ of the inode, B′ of the bitmap, in free places
      root                 copy-on-write: the root pointer moves to the new tree (one atomic sector write)
      release              copy-on-write: the old I and B, which nothing points to any more, become free space */
  var SEQ = {
    none: {
      'data-first': [['Db', 'B', 'I']],
      'metadata-first': [['I', 'B', 'Db']]
    },
    writeback: [['jTxB', 'jI', 'jB'], ['jTxE'], ['I', 'B'], ['Db'], ['free']],
    ordered: [['Db'], ['jTxB', 'jI', 'jB'], ['jTxE'], ['I', 'B'], ['free']],
    data: [['jTxB', 'jI', 'jB', 'jDb'], ['jTxE'], ['I', 'B', 'Db'], ['free']],
    cow: [['Db', 'cI', 'cB'], ['root'], ['release']]
  };
  /** The journal's record slots in each journal mode, in the order they are written. */
  var SLOTS = {
    writeback: ['TxB', 'I', 'B', 'TxE'],
    ordered: ['TxB', 'I', 'B', 'TxE'],
    data: ['TxB', 'I', 'B', 'Db', 'TxE']
  };

  /** A rough full check: ext-style groups of 32768 blocks of 4 KiB (128 MiB), each with a block bitmap, an inode
      bitmap and an inode table of 8192 inodes × 256 B = 512 blocks (mke2fs defaults: inode_ratio 16384,
      inode_size 256). SPEC.md "Recovery read counts". */
  var GROUP_BYTES = 128 * 1024 * 1024;
  var META_PER_GROUP = 1 + 1 + 512;
  var DISK_BYTES = { '1g': Math.pow(2, 30), '100g': 100 * Math.pow(2, 30), '10t': 10 * Math.pow(2, 40) };
  var BLOCK_BYTES = 4096;
  var READ_RATE = 100e6;       // bytes per second: the rough time assumes a plain 100 MB/s read and nothing else

  var defaults = { mode: 'ordered', order: 'data-first', crashAfter: 9, diskSize: '100g' };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function isJournal(mode) { return mode === 'writeback' || mode === 'ordered' || mode === 'data'; }

  /** Params with unknown values replaced by the defaults and crashAfter clamped to 0 … writes + 1. */
  function norm(p) {
    var q = Object.assign({}, defaults, p || {});
    if (MODES.indexOf(q.mode) < 0) q.mode = defaults.mode;
    if (ORDERS.indexOf(q.order) < 0) q.order = defaults.order;
    if (DISKS.indexOf(q.diskSize) < 0) q.diskSize = defaults.diskSize;
    var w = groupsOf(q).reduce(function (n, g) { return n + g.length; }, 0);
    var c = Math.round(Number(q.crashAfter));
    q.crashAfter = Number.isFinite(c) ? Math.max(0, Math.min(w + 1, c)) : w + 1;
    return q;
  }
  function groupsOf(q) { return q.mode === 'none' ? SEQ.none[q.order] || SEQ.none['data-first'] : SEQ[q.mode]; }

  /** The mode's writes in order: [{ w, group, k }] with k counted from 1. */
  function sequence(p) {
    var q = norm(p), out = [], k = 0;
    groupsOf(q).forEach(function (g, gi) { g.forEach(function (w) { out.push({ w: w, group: gi, k: ++k }); }); });
    return out;
  }
  function writes(p) { return sequence(p).length; }
  /** The slider's maximum: writes + 1, which means "no crash". */
  function crashMax(p) { return writes(p) + 1; }
  function crashes(p) { var q = norm(p); return q.crashAfter <= writes(q); }
  /** Writes that reach the disk: all of them, or the ones before the crash. */
  function done(p) { var q = norm(p); return Math.min(q.crashAfter, writes(q)); }
  /** The writes, the crash (only if the power fails), mount and recover, the result. */
  function steps(p) { return done(p) + (crashes(p) ? 1 : 0) + 2; }
  /** How many times the update writes the data block (2 in data mode: journal, then home). */
  function dataWrites(p) { return sequence(p).filter(function (x) { return x.w === 'Db' || x.w === 'jDb'; }).length; }

  function fsckReads(diskSize) { return (DISK_BYTES[diskSize] / GROUP_BYTES) * META_PER_GROUP; }
  function fsckSeconds(diskSize) { return fsckReads(diskSize) * BLOCK_BYTES / READ_RATE; }

  function initialDisk() {
    return {
      root: 'old',             // copy-on-write: which tree the root pointer names
      journal: {},             // record slot → true once written
      jfreed: false,           // the journal superblock says the transaction is finished
      jstate: null,            // what recovery did with the transaction: 'committed' or 'discarded'
      bitmap: [1, 0, 0, 0, 1, 0, 0, 0],
      bitmap2: null,           // copy-on-write: the new copy B′
      inodes: [{ name: '/', ptrs: [0] }, { name: 'f', ptrs: [4] }, null, null],
      data: ['/', '', '', '', 'Da', 'X', '', '']
    };
  }
  function newInode() { return { name: 'f', ptrs: [4, NEW_BLOCK] }; }

  /** One block write onto a copy of the disk. */
  function applyWrite(disk, w) {
    var d = clone(disk);
    if (w.charAt(0) === 'j' && w !== 'jfree') d.journal[w.slice(1)] = true;
    else if (w === 'I') d.inodes[FILE_INODE] = newInode();
    else if (w === 'B') d.bitmap[NEW_BLOCK] = 1;
    else if (w === 'Db') d.data[NEW_BLOCK] = 'Db';
    else if (w === 'free') d.jfreed = true;
    else if (w === 'cI') { var c = newInode(); c.copy = true; d.inodes[COPY_INODE] = c; }
    else if (w === 'cB') { d.bitmap2 = d.bitmap.slice(); d.bitmap2[NEW_BLOCK] = 1; }
    else if (w === 'root') d.root = 'new';
    else if (w === 'release') { d.inodes[FILE_INODE] = null; d.bitmap = null; }
    else throw new Error('unknown write ' + w);
    return d;
  }

  /** What the filesystem sees: the file's inode slot, the bitmap in force and the inodes it reaches. Copy-on-write
      reads both through the root pointer; the other modes have them at fixed places. */
  function view(disk, mode) {
    var cowNew = mode === 'cow' && disk.root === 'new';
    var fileSlot = cowNew ? COPY_INODE : FILE_INODE;
    var live = [0, fileSlot].filter(function (i) { return disk.inodes[i]; });
    return { fileSlot: fileSlot, bitmap: cowNew ? disk.bitmap2 : disk.bitmap, live: live };
  }

  /** The four checks of the result panel, on a disk image: metadata consistent (bitmap and inodes agree), the append
      survived (two blocks, the second holding Db), stale data in the file (a block holding X), a leaked block (a bit
      set that no inode points to). Rule 1 (SPEC.md). */
  function checks(disk, mode) {
    var v = view(disk, mode), owned = [];
    for (var b = 0; b < BLOCKS; b++) owned.push(0);
    v.live.forEach(function (i) { disk.inodes[i].ptrs.forEach(function (x) { owned[x] = 1; }); });
    var bm = v.bitmap, leaked = [], dangling = [];
    for (var i = 0; i < BLOCKS; i++) {
      if (bm[i] && !owned[i]) leaked.push(i);
      if (owned[i] && !bm[i]) dangling.push(i);
    }
    var f = disk.inodes[v.fileSlot];
    var contents = f.ptrs.map(function (x) { return disk.data[x]; });
    return {
      consistent: !leaked.length && !dangling.length,
      appended: f.ptrs.length === 2 && contents[1] === 'Db',
      stale: contents.indexOf('X') >= 0,
      leak: leaked.length > 0,
      leaked: leaked, dangling: dangling,
      blocks: f.ptrs.slice(), contents: contents
    };
  }

  /** Mount and recover (SPEC.md "Recovery rules"). Returns { disk, recovery }. */
  function recover(disk, p, crashed) {
    var q = norm(p), d = clone(disk);
    var r = { kind: 'clean', reads: 1, replayed: [], fixes: [], slotsRead: 0 };
    if (!crashed) return { disk: d, recovery: r };                         // unmounted cleanly: the superblock says so
    if (q.mode === 'none') {
      // rule 1: no journal, so the whole metadata is checked; the inodes are believed, the bitmap is made to agree
      r.kind = 'fsck';
      r.reads = fsckReads(q.diskSize);
      var owned = [];
      for (var b = 0; b < BLOCKS; b++) owned.push(0);
      d.inodes.forEach(function (ino) { if (ino) ino.ptrs.forEach(function (x) { owned[x] = 1; }); });
      for (var i = 0; i < BLOCKS; i++) {
        if (d.bitmap[i] !== owned[i]) { r.fixes.push({ block: i, to: owned[i] }); d.bitmap[i] = owned[i]; }
      }
      return { disk: d, recovery: r };
    }
    if (q.mode === 'cow') {
      // rule 6: the root pointer names the tree; nothing to scan or replay
      r.kind = 'root';
      r.root = d.root;
      return { disk: d, recovery: r };
    }
    // rule 2: read the superblock, the journal superblock, then the records until TxE or the first slot without one
    var slots = SLOTS[q.mode];
    if (d.jfreed) { r.kind = 'freed'; r.reads = 2; return { disk: d, recovery: r }; }
    var present = slots.filter(function (s) { return d.journal[s]; }).length;
    r.slotsRead = d.journal.TxE ? slots.length : Math.min(slots.length, present + 1);
    r.reads = 2 + r.slotsRead;
    if (!d.journal.TxB) { r.kind = 'empty'; return { disk: d, recovery: r }; }
    if (d.journal.TxB && d.journal.TxE) {
      r.kind = 'replay';
      r.replayed = slots.filter(function (s) { return s !== 'TxB' && s !== 'TxE'; });
      r.replayed.forEach(function (s) { d = applyWrite(d, s); });
      d.jstate = 'committed';
    } else {
      r.kind = 'discard';
      d.jstate = 'discarded';
    }
    return { disk: d, recovery: r };
  }

  function initial(p) {
    var q = norm(p), d = initialDisk();
    return {
      phase: 'start', k: 0, wrote: null, group: null, barrier: false, crashed: false, lost: [],
      disk: d, recovery: null, before: null, checks: checks(d, q.mode)
    };
  }

  function step(s, n, p) {
    var q = norm(p), seq = sequence(q), k = done(q), crash = crashes(q);
    var out = clone(s);
    out.wrote = null; out.barrier = false;
    if (n <= k) {
      var x = seq[n - 1];
      out.phase = 'write';
      out.k = n;
      out.wrote = x.w;
      out.group = x.group;
      out.barrier = n > 1 && seq[n - 2].group !== x.group;    // this write had to wait for a barrier
      out.disk = applyWrite(s.disk, x.w);
      out.checks = checks(out.disk, q.mode);
      return out;
    }
    if (crash && n === k + 1) {
      out.phase = 'crash';
      out.crashed = true;
      out.lost = seq.slice(k).map(function (y) { return y.w; });   // everything still only in memory
      return out;
    }
    if (n === k + (crash ? 2 : 1)) {
      var r = recover(s.disk, q, crash);
      out.phase = 'recover';
      out.before = s.checks;
      out.disk = r.disk;
      out.recovery = r.recovery;
      out.checks = checks(out.disk, q.mode);
      return out;
    }
    out.phase = 'result';
    return out;
  }

  var logic = {
    MODES: MODES, ORDERS: ORDERS, DISKS: DISKS, SEQ: SEQ, SLOTS: SLOTS,
    FILE_INODE: FILE_INODE, COPY_INODE: COPY_INODE, NEW_BLOCK: NEW_BLOCK, BLOCKS: BLOCKS,
    defaults: defaults,
    steps: steps,
    initial: initial,
    step: step,
    norm: norm,
    isJournal: isJournal,
    sequence: sequence,
    writes: writes,
    crashMax: crashMax,
    crashes: crashes,
    done: done,
    dataWrites: dataWrites,
    fsckReads: fsckReads,
    fsckSeconds: fsckSeconds,
    initialDisk: initialDisk,
    applyWrite: applyWrite,
    view: view,
    checks: checks,
    recover: recover
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
