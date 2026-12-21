/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-dhcp-superscope: one segment (a switch with clients), R1 relaying to DHCP1, and DHCP1's scopes,
   optionally grouped in a superscope. One step: one client's DORA through the relay (giaddr = R1's primary address),
   or one administrator action (add scope B, create the superscope, add R1's secondary address). Rules and expected
   numbers: SPEC.md.
   The address helpers (toInt, inSubnet, the lowest free address outside exclusions) are from
   sims/win-dhcp-scope-options/sim.js @ 5a1c902, generalised from one /24 to any address; models/ has no DHCP model
   yet (COMMON.md §6).
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var SIZE_A = 5;                        // scope A's toy range: the administrator acts once it is full (SPEC §2)
  var MAX_CLIENTS = 10;
  var SERVER = '10.0.0.10';
  var UPLINK = '10.0.0.1/24';

  // ── addresses (from sims/win-dhcp-scope-options/sim.js @ 5a1c902) ──
  function toInt(addr) {
    return addr.split('.').reduce(function (acc, x) { return acc * 256 + Number(x); }, 0);
  }
  function fromInt(n) {
    return [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join('.');
  }
  /** Is addr inside subnet "a.b.c.d/len"? */
  function inSubnet(addr, subnet) {
    var parts = subnet.split('/');
    var size = Math.pow(2, 32 - Number(parts[1]));
    return Math.floor(toInt(addr) / size) === Math.floor(toInt(parts[0]) / size);
  }
  /** "10.0.30.1/24" → { ip: "10.0.30.1", prefix: 24, subnet: "10.0.30.0/24" } */
  function iface(cidr) {
    var parts = cidr.split('/');
    var prefix = Number(parts[1]);
    var size = Math.pow(2, 32 - prefix);
    return { ip: parts[0], prefix: prefix, subnet: fromInt(Math.floor(toInt(parts[0]) / size) * size) + '/' + prefix };
  }
  function prefixOf(subnet) { return Number(subnet.split('/')[1]); }
  function inRange(addr, r) { var a = toInt(addr); return a >= toInt(r[0]) && a <= toInt(r[1]); }
  function excluded(scope, addr) { return scope.exclusions.some(function (x) { return inRange(addr, x); }); }
  /** Every address of the scope that can be leased: in the range, not excluded, in order. */
  function poolOf(scope) {
    var out = [];
    for (var a = toInt(scope.range[0]); a <= toInt(scope.range[1]); a++) {
      var addr = fromInt(a);
      if (!excluded(scope, addr)) out.push(addr);
    }
    return out;
  }
  function takenIn(scope) { return scope.leases.map(function (l) { return l.ip; }); }
  /** The lowest free address of the scope, or null when it is full (SPEC rule 3). */
  function lowestFree(scope) {
    var used = takenIn(scope);
    return poolOf(scope).filter(function (a) { return used.indexOf(a) < 0; })[0] || null;
  }
  function freeCount(scope) {
    var used = takenIn(scope);
    return poolOf(scope).filter(function (a) { return used.indexOf(a) < 0; }).length;
  }

  // ── the configuration (SPEC §1) ──
  function scopeA() {
    return { id: 'A', subnet: '10.0.30.0/24', range: ['10.0.30.10', '10.0.30.14'], exclusions: [], gateway: '10.0.30.1', leases: [] };
  }
  function scopeB() {
    return { id: 'B', subnet: '10.0.31.0/24', range: ['10.0.31.10', '10.0.31.14'], exclusions: [], gateway: '10.0.31.1', leases: [] };
  }
  function scopeWide() {
    return { id: 'W', subnet: '10.0.30.0/23', range: ['10.0.30.10', '10.0.31.14'], exclusions: [['10.0.30.15', '10.0.31.9']], gateway: '10.0.30.1', leases: [] };
  }

  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  function clientCount(p) { return Math.max(1, Math.min(MAX_CLIENTS, Math.round(Number(p.clients) || 1))); }
  function clientsOf(p) {
    var out = [];
    for (var i = 1; i <= clientCount(p); i++) {
      out.push({ name: 'PC' + i, mac: '02-5A-30-00-00-' + hex2(i), ip: null, prefix: null, gw: null, scope: null, reachable: false });
    }
    return out;
  }

  /** The administrator's actions, in order (SPEC §2). */
  function actionsOf(p) {
    if (p.wide) return [];
    var out = [];
    if (p.scopeB) out.push('addScope');
    if (p.scopeB && p.superscope) out.push('superscope');
    if (p.secondary) out.push('secondary');
    return out;
  }
  /** The run: clients 1..k (k = min(clients, size of A)), the actions, the other clients. */
  function plan(p) {
    var n = clientCount(p), k = p.wide ? n : Math.min(n, SIZE_A), out = [], i;
    for (i = 0; i < k; i++) out.push({ kind: 'client', i: i });
    actionsOf(p).forEach(function (a) { out.push({ kind: 'admin', action: a }); });
    for (i = k; i < n; i++) out.push({ kind: 'client', i: i });
    return out;
  }

  // ── rules ──
  /** Rule 1 tie-break: scopes on one server must not overlap. */
  function validate(cfg) {
    var s = cfg.scopes;
    for (var i = 0; i < s.length; i++) {
      for (var j = i + 1; j < s.length; j++) {
        if (inSubnet(s[i].subnet.split('/')[0], s[j].subnet) || inSubnet(s[j].subnet.split('/')[0], s[i].subnet)) {
          throw new Error('overlapping scopes: ' + s[i].subnet + ', ' + s[j].subnet);
        }
      }
    }
    (cfg.superscope || []).forEach(function (id) {
      if (!scopeById(cfg, id)) throw new Error('superscope member is not a scope: ' + id);
    });
    return cfg;
  }
  function scopeById(cfg, id) { return cfg.scopes.filter(function (s) { return s.id === id; })[0] || null; }

  /** Rule 1: the relay writes the primary address of its receiving interface. */
  function giaddrOf(router) { return iface(router.primary).ip; }

  /** Rules 1–3: the scopes that serve a request relayed with this giaddr, in the order they are tried. */
  function scopesFor(cfg, giaddr) {
    validate(cfg);
    var home = cfg.scopes.filter(function (s) { return inSubnet(giaddr, s.subnet); })[0];
    if (!home) return [];
    if (cfg.superscope && cfg.superscope.indexOf(home.id) >= 0) {
      return cfg.superscope.map(function (id) { return scopeById(cfg, id); });
    }
    return [home];
  }

  /** Rules 3 and 6: the offer for a new client: the first candidate scope with a free address. */
  function offerFor(cfg, giaddr) {
    var cands = scopesFor(cfg, giaddr);
    for (var i = 0; i < cands.length; i++) {
      var ip = lowestFree(cands[i]);
      if (ip) return { scope: cands[i].id, ip: ip, gateway: cands[i].gateway, prefix: prefixOf(cands[i].subnet) };
    }
    return null;
  }

  /** The router's addresses on the segment, as interfaces. */
  function routerIfaces(router) { return [router.primary].concat(router.secondaries).map(iface); }

  /** Rule 4: a client reaches the server network when its gateway is an address R1 has on the segment, in the
      client's subnet (ARP stays within the subnet). */
  function reachable(router, client) {
    if (!client.ip || !client.gw) return false;
    var own = iface(client.ip + '/' + client.prefix).subnet;
    if (!inSubnet(client.gw, own)) return false;
    return routerIfaces(router).some(function (f) { return f.ip === client.gw && inSubnet(client.ip, f.subnet); });
  }
  /** Rule 4: two clients on the switch talk directly when they share a subnet, else only through R1. */
  function canTalk(router, a, b) {
    if (!a.ip || !b.ip) return false;
    var sa = iface(a.ip + '/' + a.prefix).subnet, sb = iface(b.ip + '/' + b.prefix).subnet;
    if (sa === sb) return true;
    return reachable(router, a) && reachable(router, b);
  }
  function talkPath(router, a, b) {
    if (!canTalk(router, a, b)) return null;
    return iface(a.ip + '/' + a.prefix).subnet === iface(b.ip + '/' + b.prefix).subnet ? 'direct' : 'router';
  }

  /** Rule 5: the answer to a DHCPREQUEST for addr (INIT-REBOOT or REBINDING) relayed with giaddr: 'NAK' when addr is on
      the wrong network, 'ACK' when the server has this client's lease on it, else 'silent' (RFC 2131 §4.3.2). */
  function answerRequest(cfg, giaddr, addr, mac) {
    var cands = scopesFor(cfg, giaddr);
    var scope = cands.filter(function (s) { return inSubnet(addr, s.subnet); })[0];
    if (!scope) return 'NAK';
    var lease = scope.leases.filter(function (l) { return l.ip === addr; })[0];
    if (lease && lease.mac === mac) return 'ACK';
    if (lease) return 'NAK';
    return 'silent';
  }

  function cfgOf(s) { return { scopes: s.scopes, superscope: s.superscope }; }
  function withReach(router, clients) {
    return clients.map(function (c) { return Object.assign({}, c, { reachable: reachable(router, c) }); });
  }

  // ── one step ──
  function serve(s, i) {
    var cfg = cfgOf(s);
    var client = s.clients[i];
    var giaddr = giaddrOf(s.router);
    var offer = offerFor(cfg, giaddr);
    var msgs = [
      { type: 'DISCOVER', from: 'C', to: 'R', cast: 'broadcast' },
      { type: 'DISCOVER', from: 'R', to: 'S', giaddr: giaddr }
    ];
    if (!offer) {
      var cands = scopesFor(cfg, giaddr);
      msgs.push({ type: 'NOOFFER', at: 'S', giaddr: giaddr, scopes: cands.map(function (x) { return x.id; }) });
      return Object.assign({}, s, { msgs: msgs, phase: 'noOffer', cur: i, action: null, took: null });
    }
    msgs.push(
      { type: 'OFFER', from: 'S', to: 'R', giaddr: giaddr, yiaddr: offer.ip },
      { type: 'OFFER', from: 'R', to: 'C', yiaddr: offer.ip },
      { type: 'REQUEST', from: 'C', to: 'R', cast: 'broadcast', ask: offer.ip },
      { type: 'REQUEST', from: 'R', to: 'S', giaddr: giaddr, ask: offer.ip },
      { type: 'ACK', from: 'S', to: 'R', giaddr: giaddr, yiaddr: offer.ip },
      { type: 'ACK', from: 'R', to: 'C', yiaddr: offer.ip }
    );
    var scopes = s.scopes.map(function (sc) {
      return sc.id === offer.scope ? Object.assign({}, sc, { leases: sc.leases.concat([{ name: client.name, mac: client.mac, ip: offer.ip }]) }) : sc;
    });
    var clients = s.clients.slice();
    clients[i] = Object.assign({}, client, { ip: offer.ip, prefix: offer.prefix, gw: offer.gateway, scope: offer.scope });
    clients = withReach(s.router, clients);
    msgs.push({ type: 'ARP', from: 'C', to: 'R', ask: offer.gateway, answered: clients[i].reachable });
    return Object.assign({}, s, { scopes: scopes, clients: clients, msgs: msgs, phase: 'served', cur: i, action: null,
      took: { scope: offer.scope, ip: offer.ip } });
  }

  function admin(s, action) {
    var out = Object.assign({}, s, { msgs: [{ type: 'ADMIN', action: action }], phase: 'admin', cur: null, action: action, took: null });
    if (action === 'addScope') out.scopes = s.scopes.concat([scopeB()]);
    else if (action === 'superscope') out.superscope = s.scopes.map(function (x) { return x.id; });
    else if (action === 'secondary') {
      out.router = Object.assign({}, s.router, { secondaries: s.router.secondaries.concat(['10.0.31.1/24']) });
      out.clients = withReach(out.router, s.clients);
    }
    validate(cfgOf(out));
    return out;
  }

  var logic = {
    defaults: { scopeB: false, superscope: false, secondary: false, clients: 6, wide: false },

    steps: function (p) { return plan(p).length; },

    presets: [
      { id: 'scope-full', params: { scopeB: false, superscope: false, secondary: false, clients: 6, wide: false } },
      { id: 'second-scope-alone', params: { scopeB: true, superscope: false, secondary: false, clients: 6, wide: false } },
      { id: 'superscope', params: { scopeB: true, superscope: true, secondary: true, clients: 6, wide: false } },
      { id: 'no-secondary', params: { scopeB: true, superscope: true, secondary: false, clients: 6, wide: false } },
      { id: 'better-fix', params: { scopeB: false, superscope: false, secondary: false, clients: 6, wide: true } }
    ],

    initial: function (p) {
      var s = {
        wide: !!p.wide,
        router: { primary: p.wide ? '10.0.30.1/23' : '10.0.30.1/24', secondaries: [], uplink: UPLINK },
        server: SERVER,
        scopes: [p.wide ? scopeWide() : scopeA()],
        superscope: null,
        clients: clientsOf(p),
        plan: plan(p),
        msgs: [],
        phase: 'start',
        cur: null,
        action: null,
        took: null
      };
      validate(cfgOf(s));
      return s;
    },

    /** Step n carries out the n-th event of the plan. */
    step: function (s, n) {
      var ev = s.plan[n - 1];
      if (!ev) return s;
      return ev.kind === 'client' ? serve(s, ev.i) : admin(s, ev.action);
    },

    SIZE_A: SIZE_A,
    MAX_CLIENTS: MAX_CLIENTS,
    plan: plan,
    actionsOf: actionsOf,
    validate: validate,
    giaddrOf: giaddrOf,
    scopesFor: scopesFor,
    offerFor: offerFor,
    reachable: reachable,
    canTalk: canTalk,
    talkPath: talkPath,
    answerRequest: answerRequest,
    lowestFree: lowestFree,
    freeCount: freeCount,
    poolOf: poolOf,
    inSubnet: inSubnet,
    iface: iface,
    scopes: { A: scopeA, B: scopeB, W: scopeWide }
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
