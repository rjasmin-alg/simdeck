/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-dhcp-authorization: Windows DHCP servers ask AD whether they are authorized before they serve (domain
   members) or listen for a domain server with DHCPINFORM (a workgroup server); a DHCP server that isn't Windows knows
   nothing of either and answers every DISCOVER. A client switches on at 0:30 and takes the first offer.
   One step = one event: the rest of a conversation under way, else an admin action, else the next timed event
   (SPEC.md "One step"). Periodic checks that change nothing are folded (SPEC.md "Folding"). Rules and numbers: SPEC.md.
   Reused from sims/dhcp-dora (SPEC rules 3 and 4): first-offer selection, the broadcast REQUEST with the chosen
   server's identifier, the losers freeing their offers. The code is new (four messages, no timers), not a copy.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var INTERVAL = 60;          // minutes between a server's checks (SPEC rules 1 and 3, check)
  var CLIENT_AT = 30;         // the client switches on (derived)
  var ACTION_DELAY = 10;      // an admin action lands 10 min after the moment shown (derived)
  var MAX_STEPS = 20;
  var DOMAIN = 'corp.example';
  var WIN_SCOPE = { net: '10.0.10.0/24', first: '10.0.10.100', last: '10.0.10.199', gw: '10.0.10.1' };
  var ROGUE_SCOPE = { net: '192.168.88.0/24', first: '192.168.88.23', last: '192.168.88.254', gw: '192.168.88.1' };
  var SERVERS = [
    { id: 'DHCP1', kind: 'windowsDomain', ip: '10.0.10.2' },
    { id: 'DHCP2', kind: 'windowsDomain', ip: '10.0.10.3' },
    { id: 'WG1', kind: 'windowsWorkgroup', ip: '10.0.10.4' },
    { id: 'ROGUE', kind: 'other', ip: '192.168.88.1' }
  ];
  /** Rule 6: the order offers arrive in. ROGUE is on the client's segment and answers first. */
  var OFFER_ORDER = ['ROGUE', 'DHCP1', 'DHCP2', 'WG1'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function srv(s, id) { return s.servers.filter(function (x) { return x.id === id; })[0] || null; }
  function windows(x) { return x.kind !== 'other'; }
  function listed(s, x) { return s.ad.authorized.indexOf(x.ip) >= 0; }
  function others(s, id) { return s.servers.filter(function (x) { return x.id !== id; }).map(function (x) { return x.id; }); }

  /** Rule 3: does a DHCPINFORM now get an answer naming a domain? Only serving domain members name one. */
  function domainAnswers(s, from) {
    return s.servers.filter(function (x) { return x.id !== from && x.serving && x.kind === 'windowsDomain'; }).length > 0;
  }
  /** Rules 1, 3: what a check by this server finds now: { auth, serving }. */
  function verdict(s, x) {
    if (x.kind === 'windowsDomain') { var ok = listed(s, x); return { auth: ok ? 'yes' : 'no', serving: ok }; }
    var found = domainAnswers(s, x.id);
    return { auth: found ? 'found' : 'none', serving: !found };
  }

  function horizon(s) { return (s.lastAction === null ? 0 : s.lastAction) + INTERVAL; }

  /** Rule 3 of "One step": the timed events still to come, earliest first; at the same time servers in list order
      (DHCP1, DHCP2, WG1), then the client. */
  function timed(s) {
    var out = [], h = horizon(s);
    s.servers.forEach(function (x, i) {
      if (!windows(x)) return;
      if (!x.started) out.push({ at: 0, ord: i, kind: 'start', id: x.id });
      else if (x.lastCheck + INTERVAL <= h) out.push({ at: x.lastCheck + INTERVAL, ord: i, kind: 'check', id: x.id });
    });
    if (!s.done.client) out.push({ at: CLIENT_AT, ord: 99, kind: 'client' });
    out.sort(function (a, b) { return a.at - b.at || a.ord - b.ord; });
    return out;
  }

  function row(s, n, r) { r.n = n; r.t = s.t; s.msgs.push(r); return r; }

  /** A check starts: a domain member asks AD, a workgroup server broadcasts DHCPINFORM. */
  function beginCheck(s, n, x, why) {
    x.started = true;
    if (x.kind === 'windowsDomain') {
      row(s, n, { kind: 'msg', type: 'ASK', from: x.id, to: ['AD'], cast: 'ad', f: { ip: x.ip }, re: {} });
      s.pending = { kind: 'adAnswer', id: x.id };
      s.last = { did: 'ask', id: x.id, why: why };
    } else {
      var to = others(s, x.id), re = {};
      to.forEach(function (id) { var y = srv(s, id); if (!y.serving) re[id] = 'silent'; });
      row(s, n, { kind: 'msg', type: 'INFORM', from: x.id, to: to, cast: 'b', f: {}, re: re });
      s.pending = { kind: 'informReplies', id: x.id };
      s.last = { did: 'inform', id: x.id, why: why };
    }
  }

  function endCheck(s, n, x) {
    var v = verdict(s, x), was = x.serving;
    x.auth = v.auth; x.serving = v.serving; x.lastCheck = s.t;
    x.event = v.serving ? null : x.kind === 'windowsDomain' ? 1046 : 1047;
    return { was: was };
  }

  function adAnswer(s, n, id) {
    var x = srv(s, id), ok = listed(s, x), r = endCheck(s, n, x);
    var re = {}; re[id] = ok ? 'serves' : 'silent1046';
    row(s, n, { kind: 'msg', type: ok ? 'LISTED' : 'NOTLISTED', from: 'AD', to: [id], cast: 'ad', f: {}, re: re });
    s.last = { did: 'answer', id: id, listed: ok, was: r.was };
  }

  function informReplies(s, n, id) {
    var x = srv(s, id), names = [];
    OFFER_ORDER.forEach(function (oid) {
      var y = srv(s, oid);
      if (!y || oid === id || !y.serving) return;
      var dom = y.kind === 'windowsDomain';
      var re = {}; re[id] = dom ? 'domain' : 'noDomain';
      row(s, n, { kind: 'msg', type: 'ACKI', from: oid, to: [id], cast: 'u', f: { domain: dom ? DOMAIN : null }, re: re });
      names.push(oid);
    });
    var r = endCheck(s, n, x);
    // the server's decision, as a note on its lane: it stops (1047) or it serves (nobody named a domain)
    row(s, n, { kind: 'note', lane: id, what: x.serving ? (names.length ? 'servesNoDomain' : 'servesNoAnswer') : 'stops1047' });
    s.last = { did: 'informReplies', id: id, from: names, found: x.auth === 'found', was: r.was };
  }

  function discover(s, n) {
    s.done.client = true;
    s.client.state = 'SELECTING';
    var to = s.servers.map(function (x) { return x.id; }), re = {};
    to.forEach(function (id) { var y = srv(s, id); if (!y.serving) re[id] = y.kind === 'windowsWorkgroup' ? 'stopped' : 'silent'; });
    row(s, n, { kind: 'msg', type: 'DISCOVER', from: 'C', to: to, cast: 'b', f: {}, re: re });
    s.pending = { kind: 'offers' };
    s.last = { did: 'discover', silent: Object.keys(re) };
  }

  function offers(s, n) {
    var by = [];
    OFFER_ORDER.forEach(function (id) {
      var y = srv(s, id);
      if (!y || !y.serving) return;
      var sc = y.kind === 'other' ? ROGUE_SCOPE : WIN_SCOPE;
      y.offer = sc.first;
      var re = {}; re.C = by.length ? 'late' : 'takes';
      row(s, n, { kind: 'msg', type: 'OFFER', from: id, to: ['C'], cast: 'b', f: { yiaddr: sc.first, gw: sc.gw }, re: re });
      by.push(id);
    });
    s.client.offers = by;
    if (!by.length) {
      s.client.state = 'INIT';
      row(s, n, { kind: 'note', lane: 'C', what: 'noOffer' });
      s.last = { did: 'noOffer' };
      return;
    }
    s.client.chosen = by[0];
    s.client.state = 'REQUESTING';
    s.pending = { kind: 'request' };
    s.last = { did: 'offers', by: by };
  }

  function request(s, n) {
    var ch = s.client.chosen, to = s.servers.map(function (x) { return x.id; }), re = {}, freed = [];
    s.client.offers.forEach(function (id) {
      if (id === ch) return;
      srv(s, id).offer = null; re[id] = 'frees'; freed.push(id);
    });
    row(s, n, { kind: 'msg', type: 'REQUEST', from: 'C', to: to, cast: 'b', f: { sid: srv(s, ch).ip, addr: srv(s, ch).offer }, re: re });
    s.pending = { kind: 'ack' };
    s.last = { did: 'request', chosen: ch, freed: freed };
  }

  function ack(s, n) {
    var ch = s.client.chosen, y = srv(s, ch), sc = y.kind === 'other' ? ROGUE_SCOPE : WIN_SCOPE;
    s.client.state = 'BOUND';
    s.client.lease = { addr: y.offer, gw: sc.gw, server: ch, net: sc.net };
    y.offer = null;
    var re = { C: y.kind === 'other' ? 'wrongNet' : 'bound' };
    row(s, n, { kind: 'msg', type: 'ACK', from: ch, to: ['C'], cast: 'b', f: { yiaddr: s.client.lease.addr, gw: sc.gw }, re: re });
    s.last = { did: 'ack', server: ch, rogue: y.kind === 'other' };
  }

  /** Rule 2 of "One step": the admin action due now, if any (authorize DHCP2 first). */
  function actionDue(s, p, n) {
    if (p.authAt >= 0 && p.authAt <= n - 1 && !s.done.auth && !p.dhcp2Authorized) return 'auth';   // already listed: nothing to do
    if (p.unauthAt >= 0 && p.unauthAt <= n - 1 && !s.done.unauth) return 'unauth';
    return null;
  }

  function act(s, n, what) {
    var nx = timed(s)[0];
    s.t = nx ? Math.min(s.t + ACTION_DELAY, Math.max(s.t, nx.at)) : s.t + ACTION_DELAY;
    s.lastAction = s.t;
    var id = what === 'auth' ? 'DHCP2' : 'DHCP1', ip = srv(s, id).ip;
    if (what === 'auth') { s.done.auth = true; if (s.ad.authorized.indexOf(ip) < 0) s.ad.authorized.push(ip); }
    else { s.done.unauth = true; s.ad.authorized = s.ad.authorized.filter(function (a) { return a !== ip; }); }
    row(s, n, { kind: 'note', lane: 'AD', what: what, who: id });
    s.last = { did: 'action', what: what, id: id, serving: srv(s, id).serving };
  }

  /** A periodic check that would leave the server as it is (SPEC "Folding"). */
  function routine(s, x) {
    var v = verdict(s, x);
    return v.serving === x.serving && v.auth === x.auth;
  }

  /** One event; false when nothing is left. s is the caller's copy. */
  function advance(s, p, n) {
    var pd = s.pending;
    if (pd) {
      s.pending = null;
      if (pd.kind === 'adAnswer') adAnswer(s, n, pd.id);
      else if (pd.kind === 'informReplies') informReplies(s, n, pd.id);
      else if (pd.kind === 'offers') offers(s, n);
      else if (pd.kind === 'request') request(s, n);
      else ack(s, n);
      return true;
    }
    var a = actionDue(s, p, n);
    if (a) { act(s, n, a); return true; }
    var list = timed(s);
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      if (ev.kind === 'check' && routine(s, srv(s, ev.id))) {
        // folded: the check happens and finds the same; time moves on to it only if a real event follows
        srv(s, ev.id).lastCheck = ev.at;
        return advance(s, p, n);
      }
      s.t = ev.at;
      if (ev.kind === 'client') discover(s, n);
      else beginCheck(s, n, srv(s, ev.id), ev.kind);
      return true;
    }
    return false;
  }

  var logic = {
    defaults: { dhcp2Authorized: false, wg1: false, rogue: false, authAt: -1, unauthAt: -1 },

    INTERVAL: INTERVAL, CLIENT_AT: CLIENT_AT, ACTION_DELAY: ACTION_DELAY, MAX_STEPS: MAX_STEPS, DOMAIN: DOMAIN,
    WIN_SCOPE: WIN_SCOPE, ROGUE_SCOPE: ROGUE_SCOPE, SERVERS: SERVERS, OFFER_ORDER: OFFER_ORDER,

    /** Steps for these params: until nothing is left to happen, at most MAX_STEPS. */
    steps: function (p) {
      var s = logic.initial(p), n = 0;
      while (n < MAX_STEPS) {
        var nx = logic.step(s, n + 1, p);
        if (nx === s) break;
        s = nx; n++;
      }
      return n;
    },

    /** State at step 0: 0:00, DHCP1 (and DHCP2 if the param says so) in the AD list, no Windows server checked yet. */
    initial: function (p) {
      var auth = [SERVERS[0].ip];
      if (p.dhcp2Authorized) auth.push(SERVERS[1].ip);
      var servers = SERVERS.filter(function (x) {
        return x.id === 'WG1' ? !!p.wg1 : x.id === 'ROGUE' ? !!p.rogue : true;
      }).map(function (x) {
        var other = x.kind === 'other';
        return { id: x.id, kind: x.kind, ip: x.ip, started: other, serving: other, auth: null, lastCheck: null,
          event: null, scope: other ? ROGUE_SCOPE.net : WIN_SCOPE.net, offer: null };
      });
      return {
        t: 0, ad: { authorized: auth }, servers: servers,
        client: { state: 'OFF', lease: null, offers: [], chosen: null },
        msgs: [], pending: null, done: { client: false, auth: false, unauth: false },
        lastAction: null, last: null
      };
    },

    /** State after step n; the same object when nothing is left (steps() stops there). */
    step: function (s0, n, p) {
      var s = clone(s0);
      s.last = null;
      if (!advance(s, p, n)) return s0;
      return s;
    },

    // for the page and the tests
    server: srv, listed: listed, verdict: verdict, horizon: horizon, timed: timed,
    /** The rows added in step n. */
    rowsOf: function (s, n) { return s.msgs.filter(function (r) { return r.n === n; }); }
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
