/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for systemd dependencies and ordering: requirement edges (Wants=, Requires=) decide which units are in the
   boot transaction, ordering edges (After=, Before=) decide when they start, and a failed unit stops only the units
   that require it AND are ordered after it. An explorer: no steps; the page draws initial(params). Rules: SPEC.md.
   Units and edges are data (a graph), so a preset can bring its own units: win-services (params os: 'win') adds
   Windows services with start types (disabled, delayed), a `depends` relation (requirement and ordering in one) and
   recovery actions over repeated crashes. compute(graph) is pure over that data and holds no strings:
   promotable to models/ unchanged. Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  /** Edge kinds. A requirement pulls `to` into the transaction; an ordering makes one wait for the other.
      `depends` is both a requirement and `after` (a Windows service dependency, for the win-services presets). */
  var PULLS = { wants: true, requires: true, depends: true };
  var STRONG = { requires: true, depends: true };
  var KINDS = ['wants', 'requires', 'after', 'before', 'depends'];

  function byId(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  /** Ordering between a and b in either direction, among edges. */
  function ordered(edges, a, b) {
    return edges.some(function (e) {
      return (e.kind === 'after' || e.kind === 'before' || e.kind === 'depends') &&
        ((e.from === a && e.to === b) || (e.from === b && e.to === a));
    });
  }

  /** Every edge the boot sees: the unit files' own edges ('unit'), a Wants= link from the target named in
      WantedBy= for every enabled unit ('install', rule 1), and a target's automatic After= on each unit it pulls in,
      unless the two are ordered already ('target', rule 9). Order: unit edges, install edges, target edges. */
  function allEdges(g) {
    var out = (g.edges || []).map(function (e) { return { from: e.from, to: e.to, kind: e.kind, via: 'unit' }; });
    g.units.forEach(function (u) {
      if (u.enabled && u.wantedBy) out.push({ from: u.wantedBy, to: u.id, kind: 'wants', via: 'install' });
    });
    var types = {};
    g.units.forEach(function (u) { types[u.id] = u.type; });
    var auto = [];
    out.forEach(function (e) {
      if (!PULLS[e.kind] || types[e.from] !== 'target') return;
      if (ordered(out, e.from, e.to) || ordered(auto, e.from, e.to)) return;
      auto.push({ from: e.from, to: e.to, kind: 'after', via: 'target' });
    });
    return out.concat(auto);
  }

  /** Rule 1: everything reachable from the root through requirement edges. Ids in id order. */
  function transaction(rootId, edges) {
    var seen = {}, queue = [rootId];
    seen[rootId] = true;
    while (queue.length) {
      var u = queue.shift();
      edges.forEach(function (e) {
        if (e.from === u && PULLS[e.kind] && !seen[e.to]) { seen[e.to] = true; queue.push(e.to); }
      });
    }
    return Object.keys(seen).sort(byId);
  }

  /** Rules 4 and 5: for each unit in the transaction, the units it waits for (After= x, or x Before= it), both in
      the transaction. Ids in id order, no duplicates. */
  function waitsFor(txn, edges) {
    var inTxn = {}, w = {};
    txn.forEach(function (id) { inTxn[id] = true; w[id] = []; });
    edges.forEach(function (e) {
      var later = null, earlier = null;
      if (e.kind === 'after' || e.kind === 'depends') { later = e.from; earlier = e.to; }
      else if (e.kind === 'before') { later = e.to; earlier = e.from; }
      else return;
      if (!inTxn[later] || !inTxn[earlier] || later === earlier) return;
      if (w[later].indexOf(earlier) < 0) w[later].push(earlier);
    });
    txn.forEach(function (id) { w[id].sort(byId); });
    return w;
  }

  /** Rule 8: the units on an ordering cycle (empty when there is none). Ids in id order. */
  function cycleUnits(txn, w) {
    var reach = {};
    function from(id) {
      if (reach[id]) return reach[id];
      var seen = {}, stack = w[id].slice();
      while (stack.length) {
        var x = stack.pop();
        if (seen[x]) continue;
        seen[x] = true;
        stack.push.apply(stack, w[x]);
      }
      return (reach[id] = seen);
    }
    return txn.filter(function (id) { return from(id)[id]; });
  }

  /** The state for a graph { root, units: [{ id, type, enabled, wantedBy, fails, disabled, delayed }],
      edges: [{ from, to, kind }] }. `disabled` and `delayed` are the Windows start types (rules W3, W5); a graph
      without them (every lnx graph) gets exactly the results it always had. The root need not be one of the units
      (the Windows scene's service manager is not drawn). */
  function compute(g) {
    var edges = allEdges(g);
    var txn = transaction(g.root, edges);
    var w = waitsFor(txn, edges);
    var loop = cycleUnits(txn, w);
    var slots = {}, result = {};
    var units = g.units.map(function (u) {
      var o = { id: u.id, type: u.type || 'service', enabled: !!u.enabled, fails: !!u.fails };
      if (u.disabled) o.disabled = true;
      if (u.delayed) o.delayed = true;
      return o;
    });
    var fails = {}, disabled = {}, delayed = {};
    units.forEach(function (u) { fails[u.id] = u.fails; disabled[u.id] = !!u.disabled; delayed[u.id] = !!u.delayed; });
    var cycle = loop.length > 0;

    // rule W5: the delayed pass. A unit only the boot's own link to a delayed unit reaches waits for the delayed
    // pass, which starts after every other unit of the boot has started; a delayed unit some other unit depends on
    // is started with that unit, at once.
    var late = {};
    if (units.some(function (u) { return u.delayed; })) {
      var early = transaction(g.root, edges.filter(function (e) { return !(e.via === 'install' && delayed[e.to]); }));
      txn.forEach(function (id) { if (early.indexOf(id) < 0) late[id] = true; });
    }
    var delayedFrom = null;

    if (!cycle) {
      // rule 6: slot = 1 + the latest slot it waits for; rule 7: a failed unit has still finished in its slot
      // (an early unit never waits for a late one: the delayed pass comes after it)
      var slotOf = function (id) {
        if (slots[id] == null) {
          var ws = late[id] ? w[id] : w[id].filter(function (x) { return !late[x]; });
          var n = 1 + ws.reduce(function (m, x) { return Math.max(m, slotOf(x)); }, 0);
          slots[id] = late[id] ? Math.max(n, delayedFrom) : n;
        }
        return slots[id];
      };
      txn.forEach(function (id) { if (!late[id]) slotOf(id); });
      if (Object.keys(late).length) {
        delayedFrom = 1;
        txn.forEach(function (id) { if (!late[id]) delayedFrom = Math.max(delayedFrom, slots[id] + 1); });
        txn.forEach(slotOf);
      }
      // rules 2, 3 and 7, in slot order (a unit's waits are all in earlier slots); W3: a disabled unit is never
      // started, and blocks the units that depend on it like a failed one
      txn.slice().sort(function (a, b) { return slots[a] - slots[b] || byId(a, b); }).forEach(function (id) {
        var blocked = edges.some(function (e) {
          return e.from === id && STRONG[e.kind] && w[id].indexOf(e.to) >= 0 &&
            (result[e.to] === 'failed' || result[e.to] === 'dependency' || result[e.to] === 'disabled');
        });
        result[id] = blocked ? 'dependency' : disabled[id] ? 'disabled' : fails[id] ? 'failed' : 'active';
      });
    }
    units.forEach(function (u) { if (txn.indexOf(u.id) < 0) result[u.id] = 'none'; });

    // rule 6's tie-break: lanes by slot, then by id; units outside the transaction last, by id
    var order = units.map(function (u) { return u.id; }).sort(function (a, b) {
      var sa = slots[a] == null ? Infinity : slots[a], sb = slots[b] == null ? Infinity : slots[b];
      return sa === sb ? byId(a, b) : sa < sb ? -1 : 1;
    });
    var nSlots = 0;
    Object.keys(slots).forEach(function (id) { nSlots = Math.max(nSlots, slots[id]); });

    return {
      units: units, edges: edges, txn: txn, slots: slots, result: result, cycle: cycle, loop: loop,
      order: order, nSlots: nSlots, waits: w, delayedFrom: delayedFrom
    };
  }

  // ── the lnx scene: four units, the student edits app.service ──

  var APP = 'app.service', DB = 'db.service', NET = 'network-online.target', MU = 'multi-user.target';

  /** The graph for the page's params (SPEC.md, Scene). multi-user.target is the default target. */
  function graph(p) {
    var edges = [];
    if (p.appToDb !== 'none') edges.push({ from: APP, to: DB, kind: p.appToDb });
    if (p.appAfterDb) edges.push({ from: APP, to: DB, kind: 'after' });
    if (p.appToNet !== 'none') edges.push({ from: APP, to: NET, kind: p.appToNet });
    if (p.appAfterNet) edges.push({ from: APP, to: NET, kind: 'after' });
    return {
      root: MU,
      units: [
        { id: MU, type: 'target' },
        { id: APP, type: 'service', enabled: true, wantedBy: MU },
        { id: DB, type: 'service', enabled: !!p.dbEnabled, wantedBy: MU, fails: !!p.dbFails },
        { id: NET, type: 'target' }
      ],
      edges: edges
    };
  }

  /** Units whose result or slot differs between two states (the "changed" outline). Ids in id order. */
  function changed(prev, s) {
    if (!prev) return [];
    return s.units.map(function (u) { return u.id; }).filter(function (id) {
      return prev.result[id] !== s.result[id] || prev.slots[id] !== s.slots[id];
    }).sort(byId);
  }

  var DB_KEYS = ['appToDb', 'appAfterDb', 'dbFails', 'dbEnabled'];
  var NET_KEYS = ['appToNet', 'appAfterNet'];
  var NET_PRESETS = { 'network-online': true };

  /** Which relation the caption speaks about: the one whose param changed last; a preset speaks for its own;
      with no history, db. */
  function nextFocus(focus, prevParams, params, preset, prevPreset) {
    if (preset && preset !== prevPreset) return NET_PRESETS[preset] ? 'net' : 'db';
    if (!prevParams) return focus || 'db';
    var diff = function (k) { return prevParams[k] !== params[k]; };
    if (NET_KEYS.some(diff)) return 'net';
    if (DB_KEYS.some(diff)) return 'db';
    return focus || 'db';
  }

  /** The caption for a state (SPEC.md, Captions): a key and the numbers it needs. Pure; the page fills the words. */
  function captionKey(s, p, focus) {
    if (s.cycle) return { key: 'cCycle' };
    var app = s.slots[APP];
    if (focus === 'net' && s.result[APP] !== 'dependency') {   // app never started: the db caption says why
      if (s.result[NET] === 'none') return { key: p.appAfterNet ? 'cNetAfterOnly' : 'cNetNone', app: app };
      return { key: p.appAfterNet ? 'cNetOrdered' : 'cNetNoOrder', net: s.slots[NET], app: app };
    }
    var db = s.slots[DB];
    if (s.result[DB] === 'none') return { key: p.appAfterDb ? 'cAfterOnly' : 'cDbOut', app: app };
    if (s.result[APP] === 'dependency') return { key: 'cDepFailed', db: db, app: app };
    var failed = s.result[DB] === 'failed';
    var pulls = p.appToDb !== 'none';
    if (failed && p.appToDb === 'requires' && !p.appAfterDb) return { key: db === app ? 'cReqNoAfter' : 'cReqNoAfterApart', db: db, app: app };
    if (failed && pulls) return { key: p.appAfterDb ? 'cWantsAfterFailed' : 'cWantsFailed', db: db, app: app };
    if (failed) return { key: p.appAfterDb ? 'cAfterFailed' : 'cUnrelatedFailed', db: db, app: app };
    if (p.appAfterDb) return { key: 'cOrdered', db: db, app: app };
    if (pulls) return { key: 'cNoOrder', rel: p.appToDb === 'wants' ? 'Wants=' : 'Requires=', db: db, app: app };
    return { key: 'cIndependent', db: db, app: app };
  }


  // ── the Windows scene (preset task win-services): five services, the student edits AppSvc and DbSvc ──

  var W_ROOT = 'SCM', W_APP = 'AppSvc', W_DB = 'DbSvc', W_SRV = 'LanmanServer', W_WKS = 'LanmanWorkstation', W_SPL = 'Spooler';
  var START_TYPES = ['auto', 'delayed', 'manual', 'disabled'];

  /** Rule W1: a start type as the host's unit fields. Automatic: the service manager's boot pass pulls it in (an
      enabled unit with WantedBy= the root); delayed: the same, in the delayed pass; manual: only a dependent pulls
      it in; disabled: a dependent may pull it in, but it never starts. */
  function startUnit(id, type, extra) {
    var u = { id: id, type: 'service', wantedBy: W_ROOT };
    if (type === 'auto' || type === 'delayed') u.enabled = true;
    if (type === 'delayed') u.delayed = true;
    if (type === 'disabled') u.disabled = true;
    return Object.assign(u, extra || {});
  }

  /** The Windows graph for the page's params (SPEC.md, Windows services). The root is the service manager's boot
      pass, not a unit. LanmanServer, LanmanWorkstation and Spooler are Automatic and depend on nothing shown. */
  function winGraph(p) {
    return {
      root: W_ROOT,
      units: [
        startUnit(W_APP, p.wApp),
        startUnit(W_DB, p.wDb, { fails: p.wFault === 'start' }),
        startUnit(W_SRV, 'auto'),
        startUnit(W_WKS, 'auto'),
        startUnit(W_SPL, 'auto')
      ],
      edges: p.wDep ? [{ from: W_APP, to: W_DB, kind: 'depends' }] : []
    };
  }

  /** Rule W6: recovery actions for the first, second and subsequent failures. */
  var RECOVERY = {
    none: ['none', 'none', 'none'],
    'restart-twice': ['restart', 'restart', 'none'],
    restart: ['restart', 'restart', 'restart']
  };

  /** Rule W6: a running service crashes `crashes` times; each crash takes the action for its failure count (the
      third and later take the "subsequent" one). "Restart the service" starts it again (after 1 minute); "Take no
      action" leaves it stopped, so it cannot crash again. A service that is not running cannot crash. */
  function recover(boot, crashes, policy) {
    var acts = RECOVERY[policy] || RECOVERY.none, events = [];
    if (boot !== 'active') return { events: events, final: boot };
    for (var k = 1; k <= crashes; k++) {
      var a = acts[Math.min(k, 3) - 1];
      events.push({ n: k, action: a });
      if (a !== 'restart') break;
    }
    var last = events[events.length - 1];
    return { events: events, final: last && last.action !== 'restart' ? 'crashed' : 'active' };
  }

  /** The number of crashes the fault param asks for: 'crash1' … 'crash3' → 1 … 3; else 0. */
  function crashesOf(p) { var m = /^crash([1-3])$/.exec(p.wFault || ''); return m ? Number(m[1]) : 0; }

  /** The Windows state: the boot (compute over winGraph), then DbSvc's crashes after it (rule W6). A crash does not
      touch the services that depend on it (rule W7). `recovery.boot` is DbSvc's state after the boot; result holds
      the final one. */

  function winState(p) {
    var s = compute(winGraph(p));
    var r = recover(s.result[W_DB], s.cycle ? 0 : crashesOf(p), p.wRecovery);
    s.recovery = { unit: W_DB, boot: s.result[W_DB], events: r.events, final: r.final };
    s.result[W_DB] = r.final;
    return s;
  }

  /** The Windows caption (SPEC.md, Windows captions): a key and the numbers it needs. */
  function winCaptionKey(s, p) {
    var ev = s.recovery.events;
    if (ev.length) {
      var last = ev[ev.length - 1];
      if (last.action === 'restart') return { key: 'cWinRestarted', n: last.n };
      // "AppSvc keeps running" only when it runs and depends on DbSvc (W7)
      var dependent = p.wDep && s.result[W_APP] === 'active';
      return { key: dependent ? 'cWinGaveUp' : 'cWinGaveUpAlone', n: last.n };
    }
    var k = winBootKey(s, p);
    if (crashesOf(p)) k.noCrash = true;   // crashes asked for, but DbSvc is not running: the page says so
    return k;
  }

  function winBootKey(s, p) {
    var app = s.slots[W_APP], db = s.slots[W_DB], rApp = s.result[W_APP], rDb = s.recovery.boot;
    if (p.wApp === 'disabled') return { key: 'cWinAppDisabled' };
    if (rApp === 'none') return { key: 'cWinAppManual' };
    if (rApp === 'dependency') return { key: rDb === 'disabled' ? 'cWinDisabledDep' : 'cWinDepFailed', db: db, app: app };
    if (!p.wDep) {
      if (rDb === 'none') return { key: 'cWinNoDepDbOff', app: app };
      return { key: rDb === 'failed' ? 'cWinNoDepFailed' : 'cWinNoDep', db: db, app: app };
    }
    if (p.wApp === 'delayed') return { key: p.wDb === 'auto' ? 'cWinDelayedAuto' : 'cWinDelayed', db: db, app: app };
    if (p.wDb === 'manual') return { key: 'cWinManualDep', db: db, app: app };
    if (p.wDb === 'delayed') return { key: 'cWinDelayedPulled', db: db, app: app };
    return { key: 'cWinOrdered', db: db, app: app };
  }

  var logic = {
    /** Parameter defaults (SPEC.md, Params). */
    defaults: {
      appToDb: 'requires', appAfterDb: true, appToNet: 'wants', appAfterNet: true, dbFails: false, dbEnabled: false,
      // the Windows scene (preset task win-services); os 'lnx' keeps every lnx result
      os: 'lnx', wApp: 'auto', wDb: 'manual', wDep: true, wFault: 'none', wRecovery: 'restart-twice'
    },

    /** The page's presets (SPEC.md, Presets): params over the defaults. */
    presets: [
      { id: 'network-online', params: { appToDb: 'none', appAfterDb: false, appToNet: 'wants', appAfterNet: true } },
      { id: 'requires-no-after', params: { appToDb: 'requires', appAfterDb: false, appToNet: 'none', appAfterNet: false, dbFails: true } },
      { id: 'requires-after', params: { appToDb: 'requires', appAfterDb: true, appToNet: 'none', appAfterNet: false, dbFails: true } },
      { id: 'wants-after', params: { appToDb: 'wants', appAfterDb: true, appToNet: 'none', appAfterNet: false, dbFails: true } },
      { id: 'after-only', params: { appToDb: 'none', appAfterDb: true, appToNet: 'none', appAfterNet: false, dbEnabled: false } },
      // win-services (SPEC.md, Windows presets)
      { id: 'win-manual-dep', params: { os: 'win', wApp: 'auto', wDb: 'manual', wDep: true, wFault: 'none' } },
      { id: 'win-disabled-dep', params: { os: 'win', wApp: 'auto', wDb: 'disabled', wDep: true, wFault: 'none' } },
      { id: 'win-delayed', params: { os: 'win', wApp: 'delayed', wDb: 'manual', wDep: true, wFault: 'none' } },
      { id: 'win-recovery', params: { os: 'win', wApp: 'auto', wDb: 'manual', wDep: true, wFault: 'crash3', wRecovery: 'restart-twice' } },
      { id: 'win-contrast', params: { os: 'win', wApp: 'auto', wDb: 'manual', wDep: true, wFault: 'start' } }
    ],

    /** Explorer: the state is computed from the params. */
    initial: function (p) { return p.os === 'win' ? winState(p) : compute(graph(p)); },

    APP: APP, DB: DB, NET: NET, MU: MU, KINDS: KINDS,
    graph: graph, compute: compute, allEdges: allEdges, changed: changed, nextFocus: nextFocus, captionKey: captionKey,

    W_ROOT: W_ROOT, W_APP: W_APP, W_DB: W_DB, W_SRV: W_SRV, W_WKS: W_WKS, W_SPL: W_SPL, START_TYPES: START_TYPES,
    RECOVERY: RECOVERY, winGraph: winGraph, recover: recover, winState: winState, winCaptionKey: winCaptionKey,
    FAULTS: ['none', 'start', 'crash1', 'crash2', 'crash3'], crashesOf: crashesOf
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
