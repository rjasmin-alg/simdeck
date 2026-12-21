/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-storage-spaces: mirror vs parity, columns, and how many disks a virtual disk can lose.
   An explorer: the state is a pure function of the params (no steps). A pool of N disks holds one virtual disk drawn
   as 8 slabs; each slab is one stripe of `width` pieces on distinct disks (rule 5). Failed disks (a bit mask, Disk 0 =
   bit 0) take their pieces away; a slab is lost when a mirror column has no copy left or a parity stripe lost more
   pieces than it has parity (rule 6); one lost slab fails the virtual disk.
   Rules: SPEC.md. Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it. No words here. */
(function (root) {
  'use strict';

  var SLABS = 8;
  var MAX_DISKS = 8;
  var RESILIENCY = ['simple', 'mirror2', 'mirror3', 'parity1', 'parity2'];
  var SIZES = [1000, 4000];
  /** Rules 1–2 and the parity column floor: copies, parity pieces, minimum disks, minimum columns (SPEC.md). */
  var KIND = {
    simple: { copies: 1, parity: 0, minDisks: 1, minCols: 1 },
    mirror2: { copies: 2, parity: 0, minDisks: 2, minCols: 1 },
    mirror3: { copies: 3, parity: 0, minDisks: 5, minCols: 1 },
    parity1: { copies: 1, parity: 1, minDisks: 3, minCols: 3 },
    parity2: { copies: 1, parity: 2, minDisks: 7, minCols: 7 }
  };
  var MASK = (1 << MAX_DISKS) - 1;

  var defaults = { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: 0 };

  function bits() { var m = 0; for (var i = 0; i < arguments.length; i++) m |= 1 << arguments[i]; return m; }

  var presets = [
    { id: 'mirror-one', params: { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: bits(0) } },
    { id: 'which-two', params: { disks: 4, resiliency: 'mirror2', columns: 2, sizeGB: 1000, failed: bits(0, 1) } },
    { id: 'parity3', params: { disks: 3, resiliency: 'parity1', columns: 3, sizeGB: 1000, failed: bits(0) } },
    { id: 'dual-parity7', params: { disks: 7, resiliency: 'parity2', columns: 7, sizeGB: 1000, failed: bits(2, 5) } },
    { id: 'simple', params: { disks: 4, resiliency: 'simple', columns: 4, sizeGB: 1000, failed: bits(1) } },
    { id: 'three-way', params: { disks: 5, resiliency: 'mirror3', columns: 1, sizeGB: 1000, failed: bits(0, 1) } }
  ];

  function kind(res) { return KIND[res] || KIND[defaults.resiliency]; }

  /** Rule 2: can this resiliency be chosen on N disks? */
  function allowed(res, n) { return n >= kind(res).minDisks; }

  /** Rule 3: the columns range for a resiliency on N disks: [min, max]; max < min when the pool is too small. */
  function colRange(res, n) {
    var k = kind(res);
    var max = k.parity ? n : Math.floor(n / k.copies);
    return [k.minCols, Math.min(MAX_DISKS, max)];
  }

  function int(v, lo, hi, dflt) {
    var x = v === '' || v == null ? NaN : Math.round(Number(v));
    if (!Number.isFinite(x)) x = dflt;
    return Math.min(hi, Math.max(lo, x));
  }

  /** Params → clean values (a URL may carry anything). Columns are clamped to rule 3's range when the pool allows it. */
  function norm(p) {
    p = p || {};
    var q = {
      disks: int(p.disks, 1, MAX_DISKS, defaults.disks),
      resiliency: RESILIENCY.indexOf(p.resiliency) >= 0 ? p.resiliency : defaults.resiliency,
      columns: int(p.columns, 1, MAX_DISKS, defaults.columns),
      sizeGB: SIZES.indexOf(Number(p.sizeGB)) >= 0 ? Number(p.sizeGB) : defaults.sizeGB,
      failed: int(p.failed, 0, MASK, 0)
    };
    var r = colRange(q.resiliency, q.disks);
    if (allowed(q.resiliency, q.disks)) q.columns = Math.min(r[1], Math.max(r[0], q.columns));
    return q;
  }

  /** Rule 4 as a fraction { num, den }. */
  function efficiency(res, cols) {
    var k = kind(res);
    if (k.parity) return { num: cols - k.parity, den: cols };
    return { num: 1, den: k.copies };
  }

  /** Rule 3: how many disks one stripe spans. */
  function stripeWidth(res, cols) { return kind(res).parity ? cols : cols * kind(res).copies; }

  /**
   * Rule 5: slab s uses disks (s·w + j) mod N, j = 0…w − 1. Mirror: piece j belongs to column ⌊j / copies⌋, the first
   * of each column is the data, the rest are copies. Parity: piece j is parity when (j + s) mod c ≥ c − parity (the
   * parity rotates one place left per slab; a display choice, SPEC.md), the others are data numbered in order.
   */
  function layout(res, n, cols) {
    var k = kind(res), w = stripeWidth(res, cols), out = [];
    for (var s = 0; s < SLABS; s++) {
      var pieces = [], d = 0, pi = 0;
      for (var j = 0; j < w; j++) {
        var disk = (s * w + j) % n;
        if (k.parity) {
          if ((j + s) % cols >= cols - k.parity) pieces.push({ disk: disk, role: 'parity', col: null, n: pi++ });
          else pieces.push({ disk: disk, role: 'data', col: d, n: d++ });
        } else {
          var col = Math.floor(j / k.copies), copy = j % k.copies;
          pieces.push({ disk: disk, role: copy === 0 ? 'data' : 'copy', col: col, n: copy });
        }
      }
      out.push(pieces);
    }
    return out;
  }

  function isDown(failed, d) { return (failed >> d & 1) === 1; }

  /** Rule 6 on one slab: { hit, lost, lostCols }. */
  function judge(res, cols, pieces, failed) {
    var k = kind(res);
    var down = pieces.map(function (x) { return isDown(failed, x.disk); });
    var hit = down.filter(Boolean).length;
    var lostCols = [];
    if (k.parity) {
      return { hit: hit, lost: hit > k.parity, lostCols: lostCols };
    }
    for (var c = 0; c < cols; c++) {
      var all = true;
      for (var i = 0; i < k.copies; i++) if (!down[c * k.copies + i]) all = false;
      if (all) lostCols.push(c);
    }
    return { hit: hit, lost: lostCols.length > 0, lostCols: lostCols };
  }

  function anyLost(res, cols, lay, failed) {
    for (var s = 0; s < lay.length; s++) if (judge(res, cols, lay[s], failed).lost) return true;
    return false;
  }

  function popcount(m) { var c = 0; while (m) { c += m & 1; m >>= 1; } return c; }

  /**
   * Rule 7 over every set of failed disks (at most 2^8): `guaranteed` = the most failures that never lose a slab,
   * whichever disks; `best` = the most failures some choice of disks survives. Ties: the lowest mask (in number order)
   * of each size is the example given.
   */
  function tolerance(res, n, cols) {
    var lay = layout(res, n, cols);
    var worstLoss = n + 1, worstSet = null, best = 0, bestSet = 0;
    for (var m = 0; m < (1 << n); m++) {
      var f = popcount(m);
      if (anyLost(res, cols, lay, m)) {
        if (f < worstLoss || (f === worstLoss && m < worstSet)) { worstLoss = f; worstSet = m; }
      } else if (f > best || (f === best && m < bestSet)) { best = f; bestSet = m; }
    }
    return { guaranteed: Math.min(n, worstLoss - 1), best: best, bestSet: bestSet, worstSet: worstSet };
  }

  /** Rules 1–4, 7 from the resiliency alone: the guaranteed count, before any layout. */
  function promised(res) { var k = kind(res); return k.parity ? k.parity : k.copies - 1; }

  /** The whole state, from the params. */
  function compute(params) {
    var p = norm(params);
    var k = kind(p.resiliency), n = p.disks;
    var failed = [];
    for (var d = 0; d < n; d++) if (isDown(p.failed, d)) failed.push(d);
    var mask = p.failed & ((1 << n) - 1);
    var raw = n * p.sizeGB;
    var base = {
      p: p, disks: n, sizeGB: p.sizeGB, resiliency: p.resiliency, columns: p.columns,
      copies: k.copies, parity: k.parity, minDisks: k.minDisks, colRange: colRange(p.resiliency, n),
      failed: failed, rawGB: raw
    };
    if (!allowed(p.resiliency, n)) {
      return Object.assign(base, {
        blocked: { min: k.minDisks }, width: 0, slabs: [], usableGB: 0, efficiency: null, effPct: 0,
        guaranteed: 0, best: 0, vdState: 'blocked', lostCount: 0, firstLost: null
      });
    }
    var cols = p.columns, eff = efficiency(p.resiliency, cols);
    var lay = layout(p.resiliency, n, cols);
    var slabs = lay.map(function (pieces, s) {
      var j = judge(p.resiliency, cols, pieces, mask);
      return {
        i: s,
        disks: pieces.map(function (x) { return x.disk; }),
        role: pieces.map(function (x) { return x.role; }),
        col: pieces.map(function (x) { return x.col; }),
        num: pieces.map(function (x) { return x.n; }),
        hit: j.hit, lost: j.lost, lostCols: j.lostCols,
        status: j.lost ? 'lost' : j.hit ? 'degraded' : 'ok'
      };
    });
    var lostCount = slabs.filter(function (x) { return x.lost; }).length;
    var tol = tolerance(p.resiliency, n, cols);
    var firstLost = slabs.filter(function (x) { return x.lost; })[0] || null;
    return Object.assign(base, {
      blocked: null,
      width: stripeWidth(p.resiliency, cols),
      slabs: slabs,
      usableGB: raw * eff.num / eff.den,
      efficiency: eff,
      effPct: 100 * eff.num / eff.den,
      guaranteed: tol.guaranteed,
      best: tol.best,
      bestSet: tol.bestSet,
      vdState: lostCount ? 'failed' : failed.length ? 'degraded' : 'healthy',
      lostCount: lostCount,
      firstLost: firstLost ? firstLost.i : null
    });
  }

  /** The `failed` mask with disk d flipped (the page's click). */
  function toggleDisk(failed, d) { return (failed ^ (1 << d)) & MASK; }

  /** What a click changed: disks whose state flipped, slabs whose status changed. */
  function changed(a, b) {
    if (!a || !b || a.disks !== b.disks || a.resiliency !== b.resiliency || a.columns !== b.columns) return { disks: [], slabs: [] };
    var disks = [];
    for (var d = 0; d < b.disks; d++) if ((a.failed.indexOf(d) >= 0) !== (b.failed.indexOf(d) >= 0)) disks.push(d);
    var slabs = b.slabs.filter(function (x, i) { return a.slabs[i] && a.slabs[i].status !== x.status; }).map(function (x) { return x.i; });
    return { disks: disks, slabs: slabs };
  }

  /** The caption's main sentence and its notes, as keys the page turns into words. */
  function captionKey(s) {
    if (s.blocked) return { key: 'cBlocked', notes: [] };
    var notes = [];
    var key;
    if (!s.failed.length) key = 'cHealthy';
    else if (s.vdState === 'failed') key = s.parity ? 'cLostParity' : s.copies > 1 ? 'cLostMirror' : 'cLostSimple';
    else key = s.parity ? 'cDegradedParity' : 'cDegradedMirror';
    // more failures than guaranteed and still alive: it depends which disks (rule 7)
    if (s.vdState === 'degraded' && s.failed.length > s.guaranteed) notes.push('nLucky');
    // lost after no more than the guaranteed count cannot happen (tested); lost with a choice that would have survived:
    if (s.vdState === 'failed' && s.failed.length <= s.best) notes.push('nOther');
    if (!s.failed.length && s.best > s.guaranteed) notes.push('nBest');
    if (!s.failed.length && s.parity) notes.push('nParityCost');
    return { key: key, notes: notes };
  }

  var logic = {
    defaults: defaults,
    initial: compute,
    compute: compute,
    presets: presets,
    SLABS: SLABS, MAX_DISKS: MAX_DISKS, RESILIENCY: RESILIENCY, SIZES: SIZES, KIND: KIND,
    norm: norm,
    allowed: allowed,
    colRange: colRange,
    efficiency: efficiency,
    stripeWidth: stripeWidth,
    layout: layout,
    judge: judge,
    tolerance: tolerance,
    promised: promised,
    isDown: isDown,
    toggleDisk: toggleDisk,
    changed: changed,
    captionKey: captionKey
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
