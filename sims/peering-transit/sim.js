/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for peering-transit: a small Internet of six autonomous systems, two tier-1 networks (T1, T2) that peer, two
   regional ISPs (R1, R2) that buy transit from them, and two access ISPs (L1, L2) that buy transit from the regionals;
   R1 and R2 may also peer at an Internet exchange point (IXP). Every AS originates its own prefix. BGP runs with
   business relationships: the receiving AS sets local preference by who sent the route (customer > peer > provider),
   and an AS announces a route learned from a peer or a provider only to its customers (the export rule, "valley-free").
   Traffic between L1 and a destination follows each AS's best route, both ways; each customer pays its provider
   price × Mbit/s for a link that carries it; peering costs nothing per Mbit/s. An explorer: the state is the converged
   result for the params. Rules: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it.
   The BGP decision (ridNum, cmpPath, decidedBy, decide, copyRoute, sameRoute, rerun, sortRib, pathOut, neighbours)
   and the round are from sims/bgp-path-selection/sim.js @ 3843f7e (models/ has no BGP model yet; COMMON.md §6).
   New here: relationships on links, local preference set by relationship, the export rule inside the round (and a
   switch that breaks it at R2, a route leak), one prefix per AS, traffic both ways and the cost of each link. */
(function (root) {
  'use strict';

  var LP = { customer: 200, peer: 150, provider: 100 };   // only the order matters (rule 4); values: SPEC.md
  var MAX_ROUNDS = 30;                                   // guard: every param combination converges in at most 6 (tested)

  // ── scene ──

  /** ASNs from RFC 5398 (64496–64511). Router IDs only matter for a tie no preset reaches (rule 4, tested). */
  var ASES = [
    { id: 'T1', asn: 64496, routerId: '192.0.2.1', tier: 1 },
    { id: 'T2', asn: 64497, routerId: '192.0.2.2', tier: 1 },
    { id: 'R1', asn: 64498, routerId: '192.0.2.3', tier: 2 },
    { id: 'R2', asn: 64499, routerId: '192.0.2.4', tier: 2 },
    { id: 'L1', asn: 64500, routerId: '192.0.2.5', tier: 3 },
    { id: 'L2', asn: 64501, routerId: '192.0.2.6', tier: 3 }
  ];
  /**
   * kind c2p: a is the customer, b its provider (a pays b, rule 1). kind p2p: a and b peer (rule 2). A link is up unless
   * it is the failed one (failLink). The IXP link exists only while R1 and R2 agree to peer (ixpPeering); failLink
   * 'R1-R2' is its IXP port down.
   */
  var LINKS = [
    { id: 'L1-R1', a: 'L1', b: 'R1', kind: 'c2p' },
    { id: 'R1-T1', a: 'R1', b: 'T1', kind: 'c2p' },
    { id: 'L2-R2', a: 'L2', b: 'R2', kind: 'c2p' },
    { id: 'R2-T2', a: 'R2', b: 'T2', kind: 'c2p' },
    { id: 'T1-T2', a: 'T1', b: 'T2', kind: 'p2p' },
    { id: 'R1-R2', a: 'R1', b: 'R2', kind: 'p2p', ixp: true }
  ];
  var SOURCE = 'L1';
  var DESTS = ['L2', 'R2', 'T2', 'T1'];
  /** The prefixes each regional's IXP announcements are shown for: its own, its customer's, then the tier-1s'. */
  var IXP_ORIGINS = { R1: ['R1', 'L1', 'T1', 'T2'], R2: ['R2', 'L2', 'T2', 'T1'] };

  function asOf(id) { for (var i = 0; i < ASES.length; i++) if (ASES[i].id === id) return ASES[i]; return null; }
  function order(id) { for (var i = 0; i < ASES.length; i++) if (ASES[i].id === id) return i; return -1; }
  function linkOf(id) { for (var i = 0; i < LINKS.length; i++) if (LINKS[i].id === id) return LINKS[i]; return null; }
  /** The link between two ASes (either order), or null. */
  function linkBetween(x, y) {
    for (var i = 0; i < LINKS.length; i++) {
      var l = LINKS[i];
      if ((l.a === x && l.b === y) || (l.a === y && l.b === x)) return l;
    }
    return null;
  }

  /**
   * What neighbour n is to AS id: 'customer' (n pays id), 'provider' (id pays n) or 'peer', or null when there is no
   * link between them in the scene.
   */
  function relOf(id, n) {
    var l = linkBetween(id, n);
    if (!l) return null;
    if (l.kind === 'p2p') return 'peer';
    return l.a === n ? 'customer' : 'provider';
  }

  function dest(p) { return DESTS.indexOf(p.dest) >= 0 ? p.dest : 'L2'; }
  function clamp(v, lo, hi, dflt) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt; }

  /** The scene for these params: which links are up (all but failLink), whether R2 leaks, the traffic and the price. */
  function sceneOf(p) {
    return {
      up: LINKS.map(function (l) {
        var on = p.failLink !== l.id;
        if (l.ixp) on = on && p.ixpPeering === true;
        return { id: l.id, up: on };
      }),
      leak: p.r2Leaks === true,
      mbps: Math.round(clamp(p.mbps, 100, 10000, 1000)),
      cents: Math.round(clamp(p.price, 0.1, 2, 0.5) * 100),   // € per Mbit/s per month, in cents: no float sums
      dest: dest(p)
    };
  }

  function linkUp(scene, id) { for (var i = 0; i < scene.up.length; i++) if (scene.up[i].id === id) return scene.up[i].up; return false; }

  // ── the BGP decision, from sims/bgp-path-selection/sim.js @ 3843f7e ──

  /** Neighbours of id over links that are up, in link order: [{ id, link }]. */
  function neighbours(scene, id) {
    var out = [];
    LINKS.forEach(function (l) {
      if (!linkUp(scene, l.id)) return;
      if (l.a === id) out.push({ id: l.b, link: l.id });
      else if (l.b === id) out.push({ id: l.a, link: l.id });
    });
    return out;
  }

  /** Router ID as a number, so 192.0.2.10 sorts after 192.0.2.9. */
  function ridNum(rid) { return rid.split('.').reduce(function (n, x) { return n * 256 + Number(x); }, 0); }

  /**
   * Total order on stored paths, best first: the locally originated route; then the highest LOCAL_PREF (rule 4: set by
   * relationship); then the shortest AS_PATH; then the lowest router ID of the advertising neighbour. The neighbour's
   * scene order is a last guard, never reached with unique router IDs.
   */
  function cmpPath(x, y) {
    if (!!x.local !== !!y.local) return x.local ? -1 : 1;
    return (y.lp - x.lp) || (x.path.length - y.path.length) ||
      (ridNum(asOf(x.from).routerId) - ridNum(asOf(y.from).routerId)) ||
      (order(x.from) - order(y.from));
  }

  /** Which rule put x ahead of y: 'local' | 'lp' | 'len' | 'rid' | 'order'. */
  function decidedBy(x, y) {
    if (!!x.local !== !!y.local) return 'local';
    if (x.lp !== y.lp) return 'lp';
    if (x.path.length !== y.path.length) return 'len';
    if (asOf(x.from).routerId !== asOf(y.from).routerId) return 'rid';
    return 'order';
  }

  /** The best of an AS's stored paths: { best, runner, by }; by is 'only' for a single path, null for none. */
  function decide(rib) {
    if (!rib.length) return { best: null, runner: null, by: null };
    var sorted = rib.slice().sort(cmpPath);
    if (sorted.length === 1) return { best: sorted[0], runner: null, by: sorted[0].local ? 'local' : 'only' };
    return { best: sorted[0], runner: sorted[1], by: decidedBy(sorted[0], sorted[1]) };
  }

  function copyRoute(r) { return r ? { from: r.from, rel: r.rel, path: r.path.slice(), lp: r.lp, local: !!r.local } : null; }
  function sameRoute(x, y) {
    if (!x || !y) return !x && !y;
    return x.from === y.from && x.lp === y.lp && x.path.join(' ') === y.path.join(' ');
  }

  /** Reruns the decision for id; returns whether its best changed. Mutates st. */
  function rerun(st, id) {
    var a = st[id];
    var d = decide(a.rib);
    var was = a.best;
    a.best = copyRoute(d.best);
    a.by = d.by;
    return !sameRoute(was, a.best);
  }

  function sortRib(rib) {
    rib.sort(function (x, y) { return (x.local ? -1 : 0) - (y.local ? -1 : 0) || order(x.from) - order(y.from); });
  }

  /** The path id sends: its own ASN, then its best path (no prepending here). */
  function pathOut(id, best) { return [asOf(id).asn].concat(best.path); }

  // ── new here: the export rule (rule 3) ──

  /**
   * Whether id announces its best route to neighbour n (rule 3, RFC 9234 §3.1): its own prefix and a route learned from
   * a customer go to everyone; a route learned from a peer or a provider goes only to customers. With leak on, R2
   * breaks the rule towards its peer R1 and announces its provider's routes there too (RFC 7908 §3.3, type 3).
   */
  function exports(scene, id, best, n) {
    if (!best) return false;
    if (best.local || best.rel === 'customer') return true;
    if (relOf(id, n) === 'customer') return true;
    return !!(scene.leak && id === 'R2' && n === 'R1');
  }

  /**
   * Why id does or does not announce its best route to n: 'own' | 'customer' (learned from a customer) |
   * 'toCustomer' (n is a customer) | 'leak' | 'blocked' (learned from a peer or provider, n is not a customer) | 'none'.
   */
  function exportReason(scene, id, best, n) {
    if (!best) return 'none';
    if (best.local) return 'own';
    if (best.rel === 'customer') return 'customer';
    if (relOf(id, n) === 'customer') return 'toCustomer';
    return exports(scene, id, best, n) ? 'leak' : 'blocked';
  }

  /**
   * One synchronous round (bgp-path-selection's, with rule 3 added): every AS in senders tells every neighbour over a
   * link that is up its best path, when the export rule lets it, else a withdrawal; all messages are taken before any
   * is received. A receiver drops a path that holds its own ASN (loop prevention); the message still replaces what that
   * neighbour sent before. The receiver stores the path with the local preference of the sender's relationship
   * (rule 4). Every AS that received something reruns the decision. Returns the ids whose best changed.
   */
  function round(scene, st, senders) {
    var msgs = [];
    ASES.forEach(function (a) {
      if (senders.indexOf(a.id) < 0) return;
      var best = st[a.id].best;
      neighbours(scene, a.id).forEach(function (nb) {
        msgs.push(exports(scene, a.id, best, nb.id)
          ? { from: a.id, to: nb.id, kind: 'announce', path: pathOut(a.id, best) }
          : { from: a.id, to: nb.id, kind: 'withdraw', path: null });
      });
    });
    var touched = [];
    msgs.forEach(function (m) {
      var r = st[m.to];
      r.rib = r.rib.filter(function (e) { return e.from !== m.from; });
      if (m.kind === 'announce' && m.path.indexOf(asOf(m.to).asn) < 0) {
        var rel = relOf(m.to, m.from);
        r.rib.push({ from: m.from, rel: rel, path: m.path.slice(), lp: LP[rel] });
        sortRib(r.rib);
      }
      if (touched.indexOf(m.to) < 0) touched.push(m.to);
    });
    return ASES.map(function (a) { return a.id; }).filter(function (id) { return touched.indexOf(id) >= 0 && rerun(st, id); });
  }

  /**
   * The converged tables for the prefix of origin: { tables: { id: { rib, best, by } }, rounds, converged }. The origin
   * holds a local route (empty AS path); everyone else starts empty. Rounds run until no best changes.
   */
  function converge(scene, origin) {
    var st = {};
    ASES.forEach(function (a) { st[a.id] = { rib: [], best: null, by: null }; });
    st[origin].rib.push({ from: null, rel: null, path: [], lp: LP.customer, local: true });
    rerun(st, origin);
    var senders = [origin], rounds = 0;
    while (senders.length && rounds < MAX_ROUNDS) { rounds++; senders = round(scene, st, senders); }
    return { tables: st, rounds: rounds, converged: !senders.length };
  }

  /**
   * Where traffic from id to the origin goes, hop by hop: [id, next, …, origin], following each AS's own best (its
   * from), or null when id has no route. (A converged table has no forwarding loop; tested.)
   */
  function hopsOf(tables, id) {
    var out = [id], cur = id;
    while (tables[cur].best && !tables[cur].best.local) {
      cur = tables[cur].best.from;
      if (out.indexOf(cur) >= 0) return null;
      out.push(cur);
    }
    return tables[cur].best && tables[cur].best.local ? out : null;
  }

  // ── traffic and money (rule 6) ──

  /**
   * Which links carry the traffic and who pays for it. Traffic runs both ways at mbps each: out along the source's best
   * route to the destination, back along the destination's best route to the source (the two may differ). A link is
   * billed on the larger direction, so a link that carries either direction carries mbps. On a c2p link the customer
   * pays the provider cents × mbps / 100 € a month; a peering link costs nothing per Mbit/s (port and IXP fees left out).
   */
  function trafficOf(scene, out, back) {
    var used = {};
    [[out, 'out'], [back, 'back']].forEach(function (x) {
      var hops = x[0];
      if (!hops) return;
      for (var i = 0; i + 1 < hops.length; i++) {
        var l = linkBetween(hops[i], hops[i + 1]);
        used[l.id] = used[l.id] || {};
        used[l.id][x[1]] = hops[i];   // the sending end in that direction
      }
    });
    var links = [], payments = [];
    LINKS.forEach(function (l) {
      var u = used[l.id];
      var mbps = u ? scene.mbps : 0;
      var cost = l.kind === 'c2p' ? scene.cents * mbps / 100 : 0;
      links.push({ id: l.id, a: l.a, b: l.b, kind: l.kind, ixp: !!l.ixp, up: linkUp(scene, l.id),
        out: u && u.out ? u.out : null, back: u && u.back ? u.back : null, mbps: mbps, cost: cost });
      if (mbps && l.kind === 'c2p') payments.push({ link: l.id, payer: l.a, payee: l.b, mbps: mbps, cost: cost });
    });
    return { links: links, payments: payments };
  }

  /**
   * The state the page draws (SPEC.md "State"). rel: the links with their relationship and state. paths: the AS
   * sequence of the traffic out ('L1>dest') and back ('dest>L1'), null when unreachable. payments: who pays whom for
   * that traffic. links: per link whether it carries the traffic, which way, and its cost. rib: R1's stored routes for
   * the destination's prefix. ixp: while the IXP link is up, what R1 and R2 announce to each other there, per prefix. reach: for every
   * AS, the ASes whose prefix it has a route to, and whether any of its best routes came from a provider (rule 5).
   */
  function stateOf(p) {
    var scene = sceneOf(p);
    var d = scene.dest;
    var conv = {}, rounds = 0, converged = true;
    ASES.forEach(function (a) {
      var c = converge(scene, a.id);
      conv[a.id] = c.tables;
      rounds = Math.max(rounds, c.rounds);
      converged = converged && c.converged;
    });
    var out = hopsOf(conv[d], SOURCE), back = hopsOf(conv[SOURCE], d);
    var tr = trafficOf(scene, out, back);
    var paths = {};
    paths[SOURCE + '>' + d] = out;
    paths[d + '>' + SOURCE] = back;
    var reach = {};
    ASES.forEach(function (a) {
      var to = [], viaProvider = false;
      ASES.forEach(function (o) {
        var b = conv[o.id][a.id].best;
        if (o.id !== a.id && b) { to.push(o.id); if (b.rel === 'provider') viaProvider = true; }
      });
      reach[a.id] = { to: to, viaProvider: viaProvider };
    });
    var ixpUp = linkUp(scene, 'R1-R2');
    /** What id announces to its IXP peer, prefix by prefix (rule 3): its own, its customer's, then the tier-1s'. */
    function toPeer(id, peer) {
      if (!ixpUp) return null;
      return IXP_ORIGINS[id].map(function (o) {
        var b = conv[o][id].best;
        return { origin: o, sends: exports(scene, id, b, peer), why: exportReason(scene, id, b, peer) };
      });
    }
    var r1 = conv[d].R1;
    return {
      dest: d, mbps: scene.mbps, price: scene.cents / 100, leak: scene.leak,
      rel: LINKS.map(function (l) { return { id: l.id, a: l.a, b: l.b, kind: l.kind, ixp: !!l.ixp, up: linkUp(scene, l.id) }; }),
      paths: paths, out: out, back: back,
      links: tr.links, payments: tr.payments,
      total: tr.payments.reduce(function (n, x) { return n + x.cost; }, 0),
      rib: { rib: r1.rib.map(copyRoute), best: copyRoute(r1.best), by: r1.by },
      ixp: ixpUp ? { R2toR1: toPeer('R2', 'R1'), R1toR2: toPeer('R1', 'R2') } : null,
      reach: reach,
      rounds: rounds, converged: converged
    };
  }

  /**
   * Links whose traffic or payment differs between two states (SPEC.md "changed"), in link order. Nothing before → [].
   */
  function changedLinks(prev, cur) {
    if (!prev) return [];
    return cur.links.filter(function (l, i) {
      var o = prev.links[i];
      return o.mbps !== l.mbps || o.cost !== l.cost || o.out !== l.out || o.back !== l.back;
    }).map(function (l) { return l.id; });
  }

  /** What each AS pays for the traffic, in AS order: { id: € } (0 for one that pays nothing). */
  function billOf(s) {
    var out = {};
    ASES.forEach(function (a) { out[a.id] = 0; });
    s.payments.forEach(function (x) { out[x.payer] += x.cost; });
    return out;
  }

  var logic = {
    LP: LP, ASES: ASES, LINKS: LINKS, SOURCE: SOURCE, DESTS: DESTS,

    defaults: { ixpPeering: false, dest: 'L2', mbps: 1000, price: 0.5, failLink: 'none', r2Leaks: false },

    /**
     * SPEC.md "Presets". base: the preset the page compares with for the changed marks and the caption (null: the
     * defaults are the preset itself).
     */
    presets: [
      { id: 'transit-only', base: null, params: {} },
      { id: 'ixp-peering', base: 'transit-only', params: { ixpPeering: true } },
      { id: 'no-free-transit', base: 'ixp-peering', params: { ixpPeering: true, dest: 'T2' } },
      { id: 'peering-down', base: 'ixp-peering', params: { ixpPeering: true, failLink: 'R1-R2' } }
    ],

    /** Explorer: the converged state for the params. */
    initial: function (p) { return stateOf(p); },

    asOf: asOf, linkOf: linkOf, linkBetween: linkBetween, relOf: relOf, sceneOf: sceneOf, ridNum: ridNum,
    cmpPath: cmpPath, decidedBy: decidedBy, decide: decide, exports: exports, exportReason: exportReason,
    converge: converge, hopsOf: hopsOf, trafficOf: trafficOf, stateOf: stateOf, changedLinks: changedLinks, billOf: billOf
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
