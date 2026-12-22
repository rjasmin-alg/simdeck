/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for fs-compare: one record per filesystem, every record answering the same questions (how updates reach the
   disk, how a file's blocks are found, directories, checksums, features, limits, which OS reads it), plus the pure
   functions the page draws with: the log2 scale of the limits row, the caption as structured parts (the page turns
   them into words through strings.js) and the timeline layout with its tie-breaks. Values and sources: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers, no strings meant for people (names, years and numbers are data).
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  // ── allowed values (strings.js has a word for each, keyed '<field>_<value>') ──
  var ORIGINS = ['dos-windows', 'linux', 'unix', 'apple', 'ibm'];
  var UPDATES = ['scan', 'journal-meta', 'journal-modes', 'soft-updates', 'cow', 'log'];
  var BLOCKS = ['chain', 'pointers', 'extents', 'btree'];
  var DIRS = ['list', 'hash', 'btree'];
  var CHECKSUMS = ['none', 'meta', 'meta-data-opt', 'meta-data'];
  var PERMS = ['none', 'posix', 'nt-acl', 'posix-nfs4'];
  var SNAPSHOTS = ['built-in', 'volume', 'none'];
  var YESNO = ['yes', 'some', 'no'];
  var CASES = ['insensitive', 'sensitive', 'option'];
  var SUPPORT = ['native', 'read-only', 'third-party', 'removed', 'none'];
  var OSES = ['windows', 'linux', 'macos', 'freebsd'];
  var NAME_UNITS = ['bytes', 'utf16'];
  /** Feature chips of row 6, in their fixed order (perms and nameMax live outside `features` in a record). */
  var FEATURES = ['perms', 'snapshots', 'compression', 'encryption', 'volumes', 'shrink', 'inline', 'case', 'nameMax'];
  var ROWS = ['origin', 'updates', 'blocks', 'dirs', 'checksums', 'features', 'limits', 'os'];
  var FOCUS = ['all'].concat(ROWS);
  var VIEWS = ['compare', 'timeline'];
  /** Which generation an update value belongs to (the three eras of the timeline caption; log and soft updates are
      side roads shown with their own pattern but no era). */
  var ERA_OF = { scan: 'scan', 'journal-meta': 'journal', 'journal-modes': 'journal', cow: 'cow' };
  var ERAS = ['scan', 'journal', 'cow'];

  // ── sizes: a limit is { n, unit, log2, minus1?, approx?, cond?, alt? } ──
  // unit: binary (KiB … YiB), decimal (TB, PB) as the vendor writes it, 'pow2' (2^n bytes) or 'pow2blocks4k'
  // (2^n allocation blocks of 4 KiB). log2 is stored (two decimals) and the tests recompute it from n and unit.
  var BIN = { B: 0, KiB: 10, MiB: 20, GiB: 30, TiB: 40, PiB: 50, EiB: 60, ZiB: 70, YiB: 80 };
  var DEC = { TB: 12, PB: 15 };
  var UNITS = Object.keys(BIN).concat(Object.keys(DEC), ['pow2', 'pow2blocks4k']);
  var SCALE = { lo: 30, hi: 70, ticks: [30, 40, 50, 60, 70] };   // 1 GiB … 1 ZiB; tick labels GiB TiB PiB EiB ZiB

  /** log2 of the size a limit's n and unit describe (minus1 subtracts one byte: invisible at this scale). */
  function log2Of(lim) {
    if (lim.unit === 'pow2') return lim.n;
    if (lim.unit === 'pow2blocks4k') return lim.n + 12;
    if (lim.unit in BIN) return Math.log2(lim.n) + BIN[lim.unit];
    if (lim.unit in DEC) return Math.log2(lim.n) + DEC[lim.unit] * Math.log2(10);
    return NaN;
  }
  /** Position on the shared log2 scale, 0 … 1, and whether the value runs off the right end (drawn as an arrow). */
  function scaleX(log2) {
    var f = (log2 - SCALE.lo) / (SCALE.hi - SCALE.lo);
    return { x: Math.max(0, Math.min(1, f)), off: log2 > SCALE.hi };
  }
  function L(n, unit, more) {
    var o = { n: n, unit: unit };
    if (more) Object.keys(more).forEach(function (k) { o[k] = more[k]; });
    o.log2 = Math.round(log2Of(o) * 100) / 100;
    return o;
  }

  // ── the 17 filesystems (SPEC.md §2 has the source of every value; *(check)* ones are listed there) ──
  function S(windows, linux, macos, freebsd) { return { windows: windows, linux: linux, macos: macos, freebsd: freebsd }; }
  function F(snapshots, compression, encryption, volumes, shrink, inline, kase) {
    return { snapshots: snapshots, compression: compression, encryption: encryption, volumes: volumes, shrink: shrink, inline: inline, case: kase };
  }

  var FS = [
    { id: 'fat16', name: 'FAT16', year: 1984, origin: 'dos-windows', parent: 'fat12', parentKind: 'format',
      update: 'scan', blocks: 'chain', dirs: 'list', checksums: 'none', perms: 'none',
      features: F('none', 'no', 'no', 'no', 'yes', 'no', 'insensitive'),
      maxFile: L(2, 'GiB', { cond: 'fat16-32k', alt: L(4, 'GiB', { minus1: true, cond: 'fat16-64k' }) }),
      maxVolume: L(2, 'GiB', { cond: 'fat16-32k', alt: L(4, 'GiB', { cond: 'fat16-64k' }) }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('native', 'native', 'native', 'native'),
      notes: { nameMax: 'lfn' } },
    { id: 'fat32', name: 'FAT32', year: 1996, origin: 'dos-windows', parent: 'fat16', parentKind: 'format',
      update: 'scan', blocks: 'chain', dirs: 'list', checksums: 'none', perms: 'none',
      features: F('none', 'no', 'no', 'no', 'yes', 'no', 'insensitive'),
      maxFile: L(4, 'GiB', { minus1: true }),
      maxVolume: L(2, 'TiB', { cond: 'sect512', alt: L(32, 'GiB', { cond: 'win-format' }) }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('native', 'native', 'native', 'native'),
      notes: { nameMax: 'lfn', maxVolume: 'fat32-4k' } },
    { id: 'exfat', name: 'exFAT', year: 2006, origin: 'dos-windows', parent: 'fat32', parentKind: 'format',
      update: 'scan', blocks: 'chain', dirs: 'list', checksums: 'meta', perms: 'none',
      features: F('none', 'no', 'no', 'no', 'no', 'no', 'insensitive'),
      maxFile: L(128, 'PiB', { cond: 'exfat-file' }),
      maxVolume: L(128, 'PiB', { cond: 'exfat-32m' }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('native', 'native', 'native', 'third-party'),
      notes: { blocks: 'exfat-contig', checksums: 'exfat-sets' } },
    { id: 'ntfs', name: 'NTFS', year: 1993, origin: 'dos-windows', parent: null, parentKind: null,
      update: 'journal-meta', blocks: 'extents', dirs: 'btree', checksums: 'none', perms: 'nt-acl',
      features: F('volume', 'yes', 'yes', 'no', 'yes', 'yes', 'option'),
      maxFile: L(8, 'PiB', { cond: 'ntfs-2m', alt: L(16, 'TiB', { cond: 'ntfs-4k' }) }),
      maxVolume: L(8, 'PiB', { cond: 'ntfs-2m', alt: L(16, 'TiB', { cond: 'ntfs-4k' }) }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('native', 'native', 'read-only', 'third-party'),
      notes: { snapshots: 'ntfs-vss', inline: 'ntfs-resident', case: 'ntfs-case' } },
    { id: 'refs', name: 'ReFS', year: 2012, origin: 'dos-windows', parent: 'ntfs', parentKind: 'successor',
      update: 'cow', blocks: 'btree', dirs: 'btree', checksums: 'meta-data-opt', perms: 'nt-acl',
      features: F('built-in', 'yes', 'some', 'no', 'no', 'no', 'insensitive'),
      maxFile: L(35, 'PB'),
      maxVolume: L(35, 'PB'),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('native', 'none', 'none', 'none'),
      notes: { snapshots: 'refs-snap', encryption: 'refs-enc', update: 'refs-aow', support: 'refs-client' } },
    { id: 'ext2', name: 'ext2', year: 1993, origin: 'linux', parent: 'ext', parentKind: 'format',
      update: 'scan', blocks: 'pointers', dirs: 'list', checksums: 'none', perms: 'posix',
      features: F('volume', 'no', 'no', 'no', 'yes', 'no', 'sensitive'),
      maxFile: L(2, 'TiB', { cond: 'block4k' }),
      maxVolume: L(16, 'TiB', { cond: 'block4k' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'native', 'third-party', 'native'),
      notes: { shrink: 'offline', snapshots: 'freeze' } },
    { id: 'ext3', name: 'ext3', year: 2001, origin: 'linux', parent: 'ext2', parentKind: 'format',
      update: 'journal-modes', blocks: 'pointers', dirs: 'hash', checksums: 'none', perms: 'posix',
      features: F('volume', 'no', 'no', 'no', 'yes', 'no', 'sensitive'),
      maxFile: L(2, 'TiB', { cond: 'block4k' }),
      maxVolume: L(16, 'TiB', { cond: 'block4k' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'native', 'third-party', 'native'),
      notes: { shrink: 'offline', snapshots: 'freeze', dirs: 'htree', support: 'bsd-ext' } },
    { id: 'ext4', name: 'ext4', year: 2008, origin: 'linux', parent: 'ext3', parentKind: 'format',
      update: 'journal-modes', blocks: 'extents', dirs: 'hash', checksums: 'meta', perms: 'posix',
      features: F('volume', 'no', 'yes', 'no', 'yes', 'some', 'option'),
      maxFile: L(16, 'TiB', { cond: 'block4k' }),
      maxVolume: L(1, 'EiB', { cond: 'ext4-48' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'native', 'third-party', 'native'),
      notes: { shrink: 'offline', snapshots: 'freeze', inline: 'ext4-inline', case: 'casefold', support: 'bsd-ext' } },
    { id: 'xfs', name: 'XFS', year: 1994, origin: 'unix', parent: null, parentKind: null,
      update: 'journal-meta', blocks: 'extents', dirs: 'btree', checksums: 'meta', perms: 'posix',
      features: F('volume', 'no', 'no', 'no', 'no', 'no', 'sensitive'),
      maxFile: L(8, 'EiB', { minus1: true }),
      maxVolume: L(8, 'EiB', { minus1: true }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('none', 'native', 'none', 'removed'),
      notes: { blocks: 'xfs-ag', checksums: 'xfs-v5', shrink: 'xfs-shrink', snapshots: 'freeze' } },
    { id: 'jfs', name: 'JFS', year: 1999, origin: 'ibm', parent: 'jfs1', parentKind: 'format',
      update: 'journal-meta', blocks: 'extents', dirs: 'btree', checksums: 'none', perms: 'posix',
      features: F('volume', 'no', 'no', 'no', 'no', 'no', 'sensitive'),
      maxFile: L(4, 'PiB', { cond: 'block4k' }),
      maxVolume: L(4, 'PiB', { cond: 'block4k' }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('none', 'native', 'none', 'none'),
      notes: { snapshots: 'freeze', shrink: 'jfs-grow' } },
    { id: 'reiserfs', name: 'ReiserFS', year: 2001, origin: 'linux', parent: null, parentKind: null,
      update: 'journal-modes', blocks: 'btree', dirs: 'btree', checksums: 'none', perms: 'posix',
      features: F('volume', 'no', 'no', 'no', 'yes', 'yes', 'sensitive'),
      maxFile: L(2, 'TiB', { approx: true, cond: 'block4k' }),
      maxVolume: L(16, 'TiB', { cond: 'block4k' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('none', 'removed', 'none', 'removed'),
      notes: { support: 'reiser-613', inline: 'tails', shrink: 'offline', snapshots: 'freeze', update: 'reiser-modes' } },
    { id: 'btrfs', name: 'Btrfs', year: 2009, origin: 'linux', parent: null, parentKind: null,
      update: 'cow', blocks: 'btree', dirs: 'btree', checksums: 'meta-data', perms: 'posix',
      features: F('built-in', 'yes', 'no', 'yes', 'yes', 'yes', 'sensitive'),
      maxFile: L(16, 'EiB', { alt: L(8, 'EiB', { cond: 'vfs' }) }),
      maxVolume: L(16, 'EiB'),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'native', 'none', 'none'),
      notes: { volumes: 'btrfs-raid56', shrink: 'online' } },
    { id: 'zfs', name: 'ZFS', year: 2006, origin: 'unix', parent: null, parentKind: null,
      update: 'cow', blocks: 'pointers', dirs: 'hash', checksums: 'meta-data', perms: 'posix-nfs4',
      features: F('built-in', 'yes', 'yes', 'yes', 'some', 'some', 'option'),
      maxFile: L(16, 'EiB'),
      maxVolume: L(128, 'pow2', { cond: 'arch' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'third-party', 'third-party', 'native'),
      notes: { nameMax: 'zfs-longname', support: 'zfs-module', blocks: 'zfs-bp', shrink: 'zfs-remove', inline: 'zfs-embedded' } },
    { id: 'f2fs', name: 'F2FS', year: 2013, origin: 'linux', parent: null, parentKind: null,
      update: 'log', blocks: 'pointers', dirs: 'hash', checksums: 'meta', perms: 'posix',
      features: F('volume', 'yes', 'yes', 'no', 'yes', 'yes', 'option'),
      maxFile: L(3.94, 'TiB', { approx: true, cond: 'block4k' }),
      maxVolume: L(16, 'TiB', { cond: 'block4k' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('none', 'native', 'none', 'none'),
      notes: { blocks: 'f2fs-nat', update: 'f2fs-cp', case: 'casefold', snapshots: 'freeze', shrink: 'f2fs-shrink' } },
    { id: 'hfsplus', name: 'HFS+', year: 1998, origin: 'apple', parent: 'hfs', parentKind: 'format',
      update: 'journal-meta', blocks: 'extents', dirs: 'btree', checksums: 'none', perms: 'posix',
      features: F('none', 'yes', 'no', 'no', 'yes', 'no', 'option'),
      maxFile: L(63, 'pow2'),
      maxVolume: L(8, 'EiB', { approx: true, cond: 'block2g', alt: L(16, 'TiB', { cond: 'block4k' }) }),
      nameMax: { n: 255, unit: 'utf16' },
      support: S('third-party', 'read-only', 'native', 'third-party'),
      notes: { update: 'hfs-journal', case: 'hfsx', support: 'hfs-linux' } },
    { id: 'apfs', name: 'APFS', year: 2017, origin: 'apple', parent: 'hfsplus', parentKind: 'successor',
      update: 'cow', blocks: 'btree', dirs: 'btree', checksums: 'meta', perms: 'posix',
      features: F('built-in', 'yes', 'yes', 'some', 'yes', 'no', 'option'),
      maxFile: L(63, 'pow2'),
      maxVolume: L(63, 'pow2blocks4k', { cond: 'arch' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('third-party', 'third-party', 'native', 'none'),
      notes: { volumes: 'apfs-space', checksums: 'apfs-meta' } },
    { id: 'ufs2', name: 'UFS2', year: 2003, origin: 'unix', parent: 'ufs1', parentKind: 'format',
      update: 'soft-updates', blocks: 'pointers', dirs: 'list', checksums: 'meta', perms: 'posix-nfs4',
      features: F('built-in', 'no', 'no', 'no', 'no', 'no', 'sensitive'),
      maxFile: L(32, 'PiB', { approx: true, cond: 'ufs-64k' }),
      maxVolume: L(80, 'pow2', { approx: true, cond: 'arch' }),
      nameMax: { n: 255, unit: 'bytes' },
      support: S('none', 'read-only', 'none', 'native'),
      notes: { update: 'suj', checksums: 'ufs-hash', support: 'ufs-linux' } }
  ];

  /** Earlier formats drawn on the timeline as plain chips (name and year), without a record. */
  var PREDECESSORS = [
    { id: 'fat12', name: 'FAT12', year: 1980, origin: 'dos-windows', update: 'scan' },
    { id: 'ufs1', name: 'UFS1', year: 1983, origin: 'unix', update: 'scan' },
    { id: 'hfs', name: 'HFS', year: 1985, origin: 'apple', update: 'scan' },
    { id: 'jfs1', name: 'JFS1', year: 1990, origin: 'ibm', update: 'journal-meta' },
    { id: 'ext', name: 'ext', year: 1992, origin: 'linux', update: 'scan' }
  ];

  var BY_ID = {};
  FS.forEach(function (r) { BY_ID[r.id] = r; });
  PREDECESSORS.forEach(function (r) { BY_ID[r.id] = r; });
  var IDS = FS.map(function (r) { return r.id; });
  function byId(id) { return Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null; }
  function isRecord(id) { return IDS.indexOf(id) >= 0; }

  /** The columns as chosen: fs1 … fs4, each an id or null for "—" (an unknown id counts as empty). */
  function columnsOf(p) {
    return ['fs1', 'fs2', 'fs3', 'fs4'].map(function (k) { return isRecord(p[k]) ? p[k] : null; });
  }
  /** Distinct filesystems in column order (left to right, "—" skipped, a repeat named once). */
  function distinct(cols) {
    var out = [];
    cols.forEach(function (id) { if (id && out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  /** Group ids by a value, groups in order of their first column. */
  function groupBy(ids, valueOf) {
    var groups = [];
    ids.forEach(function (id) {
      var v = valueOf(byId(id));
      var g = groups.filter(function (x) { return x.v === v; })[0];
      if (g) g.fs.push(id); else groups.push({ v: v, fs: [id] });
    });
    return groups;
  }
  function featureValue(r, f) {
    if (f === 'perms') return r.perms;
    if (f === 'nameMax') return r.nameMax.n + ' ' + r.nameMax.unit;
    return r.features[f];
  }
  function limitSpan(ids, key) {
    var lo = null, hi = null;
    ids.forEach(function (id) {
      var v = byId(id)[key].log2;
      if (!lo || v < byId(lo)[key].log2) lo = id;
      if (!hi || v > byId(hi)[key].log2) hi = id;
    });
    return { min: lo, max: hi, ratioLog2: Math.round(byId(hi)[key].log2 - byId(lo)[key].log2) };
  }

  /** The caption as structured parts (SPEC.md §4): [{ k, … }]; the page turns each into a sentence. */
  function captionParts(cols, focus) {
    var ids = distinct(cols);
    if (!ids.length) return [{ k: 'empty' }];
    var parts = [];
    if (focus === 'all') {
      parts.push({ k: 'generations', groups: groupBy(ids, function (r) { return r.update; }) });
    } else if (focus === 'origin') {
      parts.push({ k: 'origin', items: ids.map(function (id) { return { fs: id, year: byId(id).year, origin: byId(id).origin }; }) });
      if (ids.length > 1) {
        var ys = ids.map(function (id) { return byId(id).year; });
        var oldest = ids[ys.indexOf(Math.min.apply(null, ys))], newest = ids[ys.indexOf(Math.max.apply(null, ys))];
        parts.push({ k: 'span', from: oldest, to: newest, years: byId(newest).year - byId(oldest).year });
      }
    } else if (focus === 'updates' || focus === 'blocks' || focus === 'dirs' || focus === 'checksums') {
      var field = focus === 'updates' ? 'update' : focus;
      parts.push({ k: focus, groups: groupBy(ids, function (r) { return r[field]; }) });
    } else if (focus === 'features') {
      var differ = [], same = [];
      FEATURES.forEach(function (f) {
        var vals = ids.map(function (id) { return featureValue(byId(id), f); });
        if (vals.every(function (v) { return v === vals[0]; })) same.push(f); else differ.push(f);
      });
      parts.push({ k: 'features', differ: differ, same: same, n: ids.length });
    } else if (focus === 'limits') {
      parts.push({ k: 'limits', file: limitSpan(ids, 'maxFile'), volume: limitSpan(ids, 'maxVolume'), n: ids.length });
    } else if (focus === 'os') {
      parts.push({ k: 'os', items: ids.map(function (id) {
        var s = byId(id).support, o = { fs: id };
        SUPPORT.forEach(function (v) { o[v] = OSES.filter(function (os) { return s[os] === v; }); });
        return o;
      }) });
    }
    return parts;
  }

  // ── timeline ──
  var YEARS = { from: 1980, to: 2026 };
  function nameKey(a, b) {
    var x = a.name.toLowerCase(), y = b.name.toLowerCase();
    if (x !== y) return x < y ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }
  /** Chip order on a lane: by year, then name (case-insensitive), then id. */
  function chipOrder(a, b) { return a.year - b.year || nameKey(a, b); }
  /** Lanes with chips packed into rows (SPEC.md §5). widthYears(chip) is the chip's width in years (the page measures
      it; the default is a nominal width from the name's length). A chip goes into the first row whose last chip ends,
      with a gap of `gap` years, before its year; chips of one lane and year therefore stack by name. */
  function timelineLayout(widthYears, gap) {
    widthYears = widthYears || function (c) { return (c.name.length + 5) * 0.55 + 1; };
    gap = gap == null ? 0.5 : gap;
    var all = FS.map(function (r) { return { id: r.id, name: r.name, year: r.year, origin: r.origin, update: r.update, pred: false }; })
      .concat(PREDECESSORS.map(function (r) { return { id: r.id, name: r.name, year: r.year, origin: r.origin, update: r.update, pred: true }; }));
    var lanes = ORIGINS.map(function (o) {
      var chips = all.filter(function (c) { return c.origin === o; }).sort(chipOrder);
      var ends = [];
      chips.forEach(function (c) {
        var w = widthYears(c), row = 0;
        while (row < ends.length && ends[row] + gap > c.year) row++;
        ends[row] = c.year + w;
        c.row = row;
        c.x = (c.year - YEARS.from) / (YEARS.to - YEARS.from);
      });
      return { origin: o, rows: Math.max(1, ends.length), chips: chips };
    });
    var links = FS.filter(function (r) { return r.parent; })
      .map(function (r) { return { from: r.parent, to: r.id, kind: r.parentKind }; });
    return { years: YEARS, lanes: lanes, links: links, eras: eras() };
  }
  /** The three eras: the first filesystem (record or predecessor) of each, by year then name. */
  function eras() {
    var all = FS.concat(PREDECESSORS);
    return ERAS.map(function (e) {
      var first = all.filter(function (r) { return ERA_OF[r.update] === e; }).sort(chipOrder)[0];
      return { era: e, from: first.year, fs: first.id };
    });
  }

  // ── the explorer's params, presets and state ──
  var defaults = { view: 'compare', fs1: 'fat32', fs2: 'exfat', fs3: 'ntfs', fs4: 'refs', focus: 'all' };
  var NONE = '-';
  function cols4(a, b, c, d) { return { fs1: a || NONE, fs2: b || NONE, fs3: c || NONE, fs4: d || NONE }; }
  function withP(base, more) { var o = {}; Object.keys(base).forEach(function (k) { o[k] = base[k]; }); Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; }); return o; }
  var presets = [
    { id: 'windows', params: withP(cols4('fat32', 'exfat', 'ntfs', 'refs'), { view: 'compare', focus: 'all' }) },
    { id: 'ext-family', params: withP(cols4('ext2', 'ext3', 'ext4', 'xfs'), { view: 'compare', focus: 'all' }) },
    { id: 'linux-servers', params: withP(cols4('ext4', 'xfs', 'btrfs', 'zfs'), { view: 'compare', focus: 'all' }) },
    { id: 'generations', params: withP(cols4('fat32', 'ext3', 'ntfs', 'zfs'), { view: 'compare', focus: 'updates' }) },
    { id: 'usb-stick', params: withP(cols4('fat32', 'exfat', 'ntfs', 'ext4'), { view: 'compare', focus: 'os' }) },
    { id: 'limits', params: withP(cols4('fat32', 'ext3', 'ntfs', 'zfs'), { view: 'compare', focus: 'limits' }) },
    { id: 'cow', params: withP(cols4('btrfs', 'zfs', 'refs', 'apfs'), { view: 'compare', focus: 'checksums' }) },
    { id: 'old-guard', params: withP(cols4('reiserfs', 'jfs', 'xfs', 'ext3'), { view: 'compare', focus: 'all' }) },
    { id: 'timeline', params: withP(cols4('fat32', 'ntfs', 'ext4', 'zfs'), { view: 'timeline', focus: 'all' }) }
  ];

  function initial(p) {
    var cols = columnsOf(p);
    var focus = FOCUS.indexOf(p.focus) >= 0 ? p.focus : 'all';
    var view = VIEWS.indexOf(p.view) >= 0 ? p.view : 'compare';
    return {
      view: view,
      cols: cols,
      focus: focus,
      parts: view === 'timeline' ? [{ k: 'eras', eras: eras(), picked: distinct(cols) }] : captionParts(cols, focus)
    };
  }

  var logic = {
    defaults: defaults,
    initial: initial,
    presets: presets,
    NONE: NONE,
    FS: FS,
    IDS: IDS,
    PREDECESSORS: PREDECESSORS,
    ORIGINS: ORIGINS, UPDATES: UPDATES, BLOCKS: BLOCKS, DIRS: DIRS, CHECKSUMS: CHECKSUMS, PERMS: PERMS,
    SNAPSHOTS: SNAPSHOTS, YESNO: YESNO, CASES: CASES, SUPPORT: SUPPORT, OSES: OSES, NAME_UNITS: NAME_UNITS,
    FEATURES: FEATURES, ROWS: ROWS, FOCUS: FOCUS, VIEWS: VIEWS, ERAS: ERAS, ERA_OF: ERA_OF,
    UNITS: UNITS, BIN: BIN, DEC: DEC, SCALE: SCALE, YEARS: YEARS,
    byId: byId,
    isRecord: isRecord,
    columnsOf: columnsOf,
    distinct: distinct,
    featureValue: featureValue,
    log2Of: log2Of,
    scaleX: scaleX,
    captionParts: captionParts,
    chipOrder: chipOrder,
    timelineLayout: timelineLayout,
    eras: eras
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
