/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-wsus-delivery: a branch with N clients behind a WAN link to WSUS-HQ. How many megabytes an update
   puts on the link and how long that takes, with full or express files, a peer cache at the branch, a downstream
   WSUS-BR, and a BITS bandwidth cap. An explorer (no steps): initial(params) computes the whole scene.
   Rules, tie-breaks and numbers: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers; the state is plain JSON. No strings: words are in strings.js.
   The page loads this as a classic script (window.SimLogic); node tests require() it.
   Nothing is copied from sims/win-wsus-flow/sim.js: its model is an event timeline; this one reuses only its names
   (WSUS-HQ, WSUS-BR) and the HQ/branch picture. */
(function (root) {
  'use strict';

  /** Rule 1: the express set is this many times the full file on the server; a client's delta is 1/6 of it. */
  var EXPRESS_STORE_FACTOR = 4;
  var EXPRESS_DIVISOR = 6;

  var WAN_CHOICES = [2, 10, 100];
  /** Rule 5: the BITS cap the throttle switch sets, Mbit/s. */
  var THROTTLE_MBPS = 2;
  var CLIENTS_MIN = 5, CLIENTS_MAX = 200;
  var SIZE_MIN = 100, SIZE_MAX = 1500, SIZE_STEP = 100;

  /** A whole number within lo…hi (snapped to step from lo); anything not a number falls back to the default. */
  function clamp(v, lo, hi, dflt, step) {
    if (v === null || v === '' || typeof v === 'boolean') return dflt;
    v = Number(v);
    if (!Number.isFinite(v)) return dflt;
    step = step || 1;
    v = lo + Math.round((v - lo) / step) * step;
    return Math.min(hi, Math.max(lo, v));
  }
  function oneOf(v, list, dflt) {
    for (var i = 0; i < list.length; i++) if (String(list[i]) === String(v)) return list[i];
    return dflt;
  }
  function bool(v) { return v === true || v === 'true' || v === 1 || v === '1'; }

  /** Normalised params: out-of-range or unknown values fall back to the bounds or the defaults. */
  function norm(p) {
    p = p || {};
    var d = logic.defaults;
    return {
      clients: clamp(p.clients, CLIENTS_MIN, CLIENTS_MAX, d.clients),
      wanMbps: oneOf(p.wanMbps, WAN_CHOICES, d.wanMbps),
      throttle: bool(p.throttle),
      express: bool(p.express),
      peerCache: bool(p.peerCache),
      branchServer: bool(p.branchServer),
      updateFullMB: clamp(p.updateFullMB, SIZE_MIN, SIZE_MAX, d.updateFullMB, SIZE_STEP)
    };
  }

  /** The task's names for the three switches: files, peering, throttleMbps (0 = no cap). */
  function expand(p) {
    return {
      clients: p.clients,
      wanMbps: p.wanMbps,
      throttleMbps: p.throttle ? THROTTLE_MBPS : 0,
      files: p.express ? 'express' : 'full',
      peering: p.peerCache ? 'peerCache' : 'none',
      branchServer: p.branchServer,
      updateFullMB: p.updateFullMB
    };
  }

  // ── the rules, as pure functions ──

  /** Rule 1: what one client downloads. */
  function perClientMB(files, fullMB) { return files === 'express' ? fullMB / EXPRESS_DIVISOR : fullMB; }

  /** Rule 1: what a server holding the update stores. */
  function storeMB(files, fullMB) { return files === 'express' ? EXPRESS_STORE_FACTOR * fullMB : fullMB; }

  /** Where the clients' bytes come from: 'server' (rule 3, T1), 'peer' (rule 4) or 'wan' (rule 2). */
  function mode(p) { return p.branchServer ? 'server' : p.peering === 'peerCache' ? 'peer' : 'wan'; }

  /** Rules 2–4: megabytes over the WAN. */
  function wanMB(p) {
    var m = mode(p);
    if (m === 'server') return storeMB(p.files, p.updateFullMB);
    var each = perClientMB(p.files, p.updateFullMB);
    return m === 'peer' ? each : p.clients * each;
  }

  /** Rule 5: how many computers pull over the WAN at once: every client (rule 2), or one (WSUS-BR, the first peer). */
  function wanTransfers(p) { return mode(p) === 'wan' ? p.clients : 1; }

  /** Rule 5, T2: the rate the WAN transfers get together, Mbit/s. The cap is per computer: n transfers get n × cap. */
  function rateMbps(link, cap, n) { return cap > 0 ? Math.min(link, cap * (n || 1)) : link; }

  /** Rule 5: seconds to move this many megabytes at this rate (1 MB = 8 Mbit). */
  function seconds(mb, mbps) { return mb * 8 / mbps; }

  /** Time format (SPEC.md): whole seconds under a minute, else whole minutes as hours and minutes. */
  function timeParts(sec) {
    if (sec < 59.5) return { s: Math.round(sec) };
    var min = Math.round(sec / 60);
    return { h: Math.floor(min / 60), min: min % 60 };
  }

  /** Rules 2–4, T3: one entry per client, exactly one source non-zero. */
  function perClient(p) {
    var m = mode(p), each = perClientMB(p.files, p.updateFullMB), out = [];
    for (var i = 0; i < p.clients; i++) {
      var src = m === 'peer' ? (i === 0 ? 'wan' : 'peer') : m;
      out.push({ fromWan: src === 'wan' ? each : 0, fromServer: src === 'server' ? each : 0, fromPeer: src === 'peer' ? each : 0 });
    }
    return out;
  }

  function sourceOf(c) { return c.fromServer ? 'server' : c.fromPeer ? 'peer' : 'wan'; }

  /** Which totals and bars differ between two states (the page's "changed" marks). */
  function changed(prev, cur) {
    var out = { totals: [], bars: [] };
    if (!prev || !cur) return out;
    ['wanMB', 'seconds', 'perClientMB', 'storeHqMB', 'storeBrMB', 'rateMbps', 'throttleActive'].forEach(function (k) {
      if (prev[k] !== cur[k]) out.totals.push(k);
    });
    cur.perClient.forEach(function (c, i) {
      var q = prev.perClient[i];
      if (!q || sourceOf(q) !== sourceOf(c) || q.fromWan + q.fromServer + q.fromPeer !== c.fromWan + c.fromServer + c.fromPeer) out.bars.push(i);
    });
    return out;
  }

  var logic = {
    /** Parameter defaults (SPEC.md, "Params"). */
    defaults: { clients: 50, wanMbps: 10, throttle: false, express: false, peerCache: false, branchServer: false, updateFullMB: 600 },

    /** Explorer: no steps. */
    steps: 0,

    EXPRESS_STORE_FACTOR: EXPRESS_STORE_FACTOR,
    EXPRESS_DIVISOR: EXPRESS_DIVISOR,
    WAN_CHOICES: WAN_CHOICES,
    THROTTLE_MBPS: THROTTLE_MBPS,
    CLIENTS_MIN: CLIENTS_MIN,
    CLIENTS_MAX: CLIENTS_MAX,
    SIZE_MIN: SIZE_MIN,
    SIZE_MAX: SIZE_MAX,
    SIZE_STEP: SIZE_STEP,

    /** The presets (SPEC.md, "Expected numbers"). */
    presets: [
      { id: 'full-from-hq', params: {} },
      { id: 'express-from-hq', params: { express: true } },
      { id: 'peer-cache', params: { peerCache: true } },
      { id: 'branch-server-express', params: { branchServer: true, express: true } },
      { id: 'throttled', params: { branchServer: true, throttle: true } }
    ],

    /** The whole scene for these params. */
    initial: function (params) {
      var p = expand(norm(params));
      var m = mode(p);
      var wan = wanMB(p);
      var n = wanTransfers(p);
      var rate = rateMbps(p.wanMbps, p.throttleMbps, n);
      var sec = seconds(wan, rate);
      return {
        clients: p.clients,
        wanMbps: p.wanMbps,
        throttleMbps: p.throttleMbps,
        files: p.files,
        peering: p.peering,
        branchServer: p.branchServer,
        updateFullMB: p.updateFullMB,
        expressDeltaMB: p.updateFullMB / EXPRESS_DIVISOR,
        perClientMB: perClientMB(p.files, p.updateFullMB),
        mode: m,
        storeHqMB: storeMB(p.files, p.updateFullMB),
        storeBrMB: p.branchServer ? storeMB(p.files, p.updateFullMB) : 0,
        wanMB: wan,
        baselineMB: p.clients * p.updateFullMB,
        wanSharePerClientMB: wan / p.clients,
        rateMbps: rate,
        wanTransfers: n,
        throttleActive: p.throttleMbps > 0 && p.throttleMbps * n < p.wanMbps,
        throttleBelowLink: p.throttleMbps > 0 && p.throttleMbps < p.wanMbps,
        peerIdle: p.branchServer && p.peering === 'peerCache',
        seconds: sec,
        secondsUncapped: seconds(wan, p.wanMbps),
        perClient: perClient(p)
      };
    },

    // exported for the page and the tests
    norm: norm,
    expand: expand,
    perClientMB: perClientMB,
    storeMB: storeMB,
    mode: mode,
    wanMB: wanMB,
    rateMbps: rateMbps,
    wanTransfers: wanTransfers,
    seconds: seconds,
    timeParts: timeParts,
    sourceOf: sourceOf,
    changed: changed
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
