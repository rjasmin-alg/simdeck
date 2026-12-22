/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-dhcp-policies: one DHCP server, one scope with DHCP policies (conditions on vendor class, user class
   or MAC address, AND/OR, an optional IP sub-range, options). One step: one client arrives; every policy is evaluated
   in processing order (scope level, then server level), the matching scope policies with a range are tried
   in that order and the first one with a free address gives it (none free means no address), and every matching policy adds its options, per option by precedence.
   Rules and expected numbers: SPEC.md.
   The address helpers and the per-option precedence ladder are from sims/win-dhcp-scope-options/sim.js @ 5a1c902,
   extended by the two policy levels; models/ has no DHCP model yet (COMMON.md §6).
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var NET = '10.0.10.';
  var SUBNET = '10.0.10.0/24';
  var RANGE = [10, 229];                 // last octets, inclusive (220 addresses)
  var HOUR = 3600, DAY = 86400;
  var LEASE = 8 * DAY;                   // Windows Server default (SPEC §1, check)
  var CODES = ['003', '006', '015', '051', '066'];
  var FIELDS = ['vendorClass', 'userClass', 'mac', 'clientId', 'fqdn', 'relayAgent'];

  /** Option levels, least to most specific (SPEC rule 6). */
  var LEVELS = [
    { id: 'server', rank: 1 },
    { id: 'scope', rank: 2 },
    { id: 'serverPolicy', rank: 3 },
    { id: 'scopePolicy', rank: 4 },
    { id: 'reservation', rank: 5 }
  ];
  function rankOf(level) { return LEVELS.filter(function (l) { return l.id === level; })[0].rank; }

  // ── addresses (from sims/win-dhcp-scope-options/sim.js @ 5a1c902) ──
  function ip(octet) { return NET + octet; }
  function octetOf(addr) {
    var m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(addr);
    return m ? Number(m[4]) : NaN;
  }
  function toInt(addr) {
    return addr.split('.').reduce(function (acc, x) { return acc * 256 + Number(x); }, 0);
  }
  /** Is addr inside subnet "a.b.c.d/len"? */
  function inSubnet(addr, subnet) {
    var parts = subnet.split('/');
    var size = Math.pow(2, 32 - Number(parts[1]));
    return Math.floor(toInt(addr) / size) === Math.floor(toInt(parts[0]) / size);
  }
  function inRange(addr, r) { var o = octetOf(addr); return o >= octetOf(r[0]) && o <= octetOf(r[1]); }
  function sizeOf(r) { return octetOf(r[1]) - octetOf(r[0]) + 1; }

  // ── the clients (SPEC §1) ──
  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  function phone(n) { return { name: 'phone' + n, kind: 'phone', n: n, mac: '02-AB-CD-10-00-' + hex2(n), vendorClass: 'VoIP-Phone', userClass: null }; }
  function laptop(n) { return { name: 'laptop' + n, kind: 'laptop', n: n, mac: '02-5A-11-20-00-' + hex2(n), vendorClass: 'MSFT 5.0', userClass: null }; }
  var EXTRA = {
    guest: { name: 'guest', kind: 'guest', n: 1, mac: '02-5A-11-30-00-01', vendorClass: 'MSFT 5.0', userClass: 'Guests' },
    printer: { name: 'printer', kind: 'printer', n: 1, mac: '02-77-88-40-00-01', vendorClass: null, userClass: null }
  };
  /** The clients in the order they arrive: phones, laptops, then the extra one. */
  function clientsOf(p) {
    var out = [], i;
    for (i = 1; i <= p.phones; i++) out.push(phone(i));
    for (i = 1; i <= p.laptops; i++) out.push(laptop(i));
    if (EXTRA[p.extra]) out.push(Object.assign({}, EXTRA[p.extra]));
    return out;
  }

  // ── the server's configuration for a set of params (SPEC §1) ──
  function config(p) {
    var policies = [];
    if (p.phonesPolicy) policies.push({ name: 'Phones', order: p.swapOrder ? 2 : 1, level: 'scope', logic: 'OR',
      conditions: [{ field: 'vendorClass', op: 'EQ', values: ['VoIP-Phone'] }], range: [ip(200), ip(204)], options: { '066': '10.0.0.66' } });
    if (p.macPolicy) policies.push({ name: 'PhoneMACs', order: p.swapOrder ? 1 : 2, level: 'scope', logic: 'OR',
      conditions: [{ field: 'mac', op: 'EQ', values: ['02-AB-CD*'] }], range: null, options: { '051': DAY } });
    if (p.guestPolicy) policies.push({ name: 'Guests', order: 3, level: 'scope', logic: 'OR',
      conditions: [{ field: 'userClass', op: 'EQ', values: ['Guests'] }], range: [ip(180), ip(199)], options: { '006': '203.0.113.53', '051': 2 * HOUR } });
    return {
      serverOptions: { '006': '10.0.0.10', '015': 'corp.example' },
      serverPolicies: [],
      scope: {
        subnet: SUBNET,
        range: [ip(RANGE[0]), ip(RANGE[1])],
        lease: LEASE,
        options: { '003': ip(1), '051': LEASE },
        policies: sortPolicies(policies),
        reservations: []
      }
    };
  }
  function sortPolicies(list) { return list.slice().sort(function (a, b) { return a.order - b.order; }); }

  /** Rule 8: two policies of one level with the same processing order are a configuration error. */
  function orderErrors(cfg) {
    var out = [];
    [['scope', cfg.scope.policies], ['server', cfg.serverPolicies]].forEach(function (pair) {
      var seen = {};
      pair[1].forEach(function (pol) {
        if (seen[pol.order]) out.push(pair[0] + ' order ' + pol.order + ': ' + seen[pol.order] + ', ' + pol.name);
        seen[pol.order] = pol.name;
      });
    });
    return out;
  }
  function validate(cfg) {
    var e = orderErrors(cfg);
    if (e.length) throw new Error('duplicate processing order: ' + e.join('; '));
    return cfg;
  }

  // ── rule 1: matching ──
  function normMac(s) { return String(s).toUpperCase().replace(/[:-]/g, ''); }
  function valueMatches(field, have, want) {
    if (have == null || have === '') return false;
    var a = field === 'mac' ? normMac(have) : String(have);
    var b = field === 'mac' ? normMac(want) : String(want);
    if (b.charAt(b.length - 1) === '*') return a.indexOf(b.slice(0, -1)) === 0;
    return a === b;
  }
  function conditionHolds(cond, client) {
    var have = client[cond.field];
    var any = cond.values.some(function (v) { return valueMatches(cond.field, have, v); });
    return cond.op === 'NE' ? !any : any;
  }
  /** { hit, failed: [index of each condition that does not hold] } */
  function matchPolicy(pol, client) {
    var held = pol.conditions.map(function (c) { return conditionHolds(c, client); });
    var failed = [];
    held.forEach(function (ok, i) { if (!ok) failed.push(i); });
    var hit = held.length > 0 && (pol.logic === 'AND' ? held.every(Boolean) : held.some(Boolean));
    return { hit: hit, failed: failed };
  }

  // ── rule 3/4: addresses ──
  function taken(leases) { return leases.map(function (l) { return l.ip; }); }
  function reservedIps(cfg) { return cfg.scope.reservations.map(function (r) { return r.ip; }); }
  /** Lowest free address of range r; `outside` lists ranges to skip (the general range skips every policy range). */
  function lowestFree(cfg, r, leases, outside) {
    var used = taken(leases).concat(reservedIps(cfg));
    for (var o = octetOf(r[0]); o <= octetOf(r[1]); o++) {
      var a = ip(o);
      if (used.indexOf(a) >= 0) continue;
      if ((outside || []).some(function (x) { return inRange(a, x); })) continue;
      return a;
    }
    return null;
  }
  function policyRanges(cfg) {
    return cfg.scope.policies.filter(function (pol) { return pol.range; }).map(function (pol) { return pol.range; });
  }
  function countFree(cfg, r, leases, outside) {
    var used = taken(leases).concat(reservedIps(cfg)), n = 0;
    for (var o = octetOf(r[0]); o <= octetOf(r[1]); o++) {
      var a = ip(o);
      if (used.indexOf(a) < 0 && !(outside || []).some(function (x) { return inRange(a, x); })) n++;
    }
    return n;
  }
  function freeOf(cfg, leases) {
    var out = { general: countFree(cfg, cfg.scope.range, leases, policyRanges(cfg)), policies: {} };
    cfg.scope.policies.forEach(function (pol) { if (pol.range) out.policies[pol.name] = countFree(cfg, pol.range, leases); });
    return out;
  }

  // ── rules 5/6: options, per option the highest rank wins; within a policy level the lower order ──
  function own(obj, code) { return obj && Object.prototype.hasOwnProperty.call(obj, code) ? obj[code] : null; }
  /** Every value that applies to this client for one code, most specific first. */
  function ladder(cfg, matched, reservation, code) {
    var rows = [];
    var add = function (level, policy, order, value) { if (value !== null) rows.push({ level: level, policy: policy, order: order, rank: rankOf(level), value: value }); };
    add('server', null, 0, own(cfg.serverOptions, code));
    matched.filter(function (m) { return m.level === 'server'; }).forEach(function (m) { add('serverPolicy', m.name, m.order, own(m.options, code)); });
    add('scope', null, 0, own(cfg.scope.options, code));
    matched.filter(function (m) { return m.level === 'scope'; }).forEach(function (m) { add('scopePolicy', m.name, m.order, own(m.options, code)); });
    if (reservation) add('reservation', null, 0, own(reservation.options, code));
    return rows.sort(function (a, b) { return b.rank - a.rank || a.order - b.order; });
  }
  function optionsOf(cfg, matched, reservation) {
    return CODES.map(function (code) {
      var rows = ladder(cfg, matched, reservation, code);
      if (!rows.length) return { code: code, value: null, level: null, policy: null, overridden: [] };
      var w = rows[0];
      return { code: code, value: w.value, level: w.level, policy: w.policy,
        overridden: rows.slice(1).map(function (r) { return { level: r.level, policy: r.policy, value: r.value }; }) };
    });
  }

  /** One client arrives (SPEC §2): evaluate, pick the address, assemble the options. Does not record the lease. */
  function evaluate(cfg, client, leases) {
    validate(cfg);
    var rows = [], matched = [];
    // (1) scope-level policies in processing order, then server-level ones
    [['scope', cfg.scope.policies], ['server', cfg.serverPolicies]].forEach(function (pair) {
      sortPolicies(pair[1]).forEach(function (pol) {
        var m = matchPolicy(pol, client);
        rows.push({ name: pol.name, level: pair[0], order: pol.order, hit: m.hit, failed: m.failed });
        if (m.hit) matched.push(Object.assign({}, pol, { level: pair[0] }));
      });
    });
    // (2) the address
    var reservation = cfg.scope.reservations.filter(function (r) { return normMac(r.mac) === normMac(client.mac); })[0] || null;
    var by, addr, reason = null;
    if (reservation) { by = 'reservation'; addr = reservation.ip; }
    else {
      // a full range passes the client on to the next matching policy with a range, never to the general range
      var ranged = matched.filter(function (m) { return m.level === 'scope' && m.range; });
      if (ranged.length) {
        addr = null;
        for (var i = 0; i < ranged.length && !addr; i++) { by = ranged[i].name; addr = lowestFree(cfg, ranged[i].range, leases); }
        if (!addr) { by = ranged[0].name; reason = 'rangeFull'; }
      }
      else { by = 'general'; addr = lowestFree(cfg, cfg.scope.range, leases, policyRanges(cfg)); if (!addr) reason = 'poolFull'; }
    }
    // (3) the options
    var options = optionsOf(cfg, matched, reservation);
    var lease = options.filter(function (o) { return o.code === '051'; })[0].value;
    return { rows: rows, matched: matched.map(function (m) { return m.name; }), by: by, ip: addr, reason: reason,
      options: options, lease: addr ? lease : null };
  }

  var logic = {
    defaults: { phonesPolicy: true, macPolicy: false, guestPolicy: false, phones: 3, laptops: 2, extra: 'none', swapOrder: false },

    /** One client per step. */
    steps: function (p) { return clientsOf(p).length; },

    presets: [
      { id: 'phones-by-vendor', params: { phonesPolicy: true, macPolicy: false, guestPolicy: false, phones: 3, laptops: 2, extra: 'none', swapOrder: false } },
      { id: 'two-policies-order', params: { phonesPolicy: true, macPolicy: true, guestPolicy: false, phones: 2, laptops: 2, extra: 'none', swapOrder: false } },
      { id: 'range-full', params: { phonesPolicy: true, macPolicy: false, guestPolicy: false, phones: 6, laptops: 0, extra: 'none', swapOrder: false } },
      { id: 'guests', params: { phonesPolicy: true, macPolicy: false, guestPolicy: true, phones: 0, laptops: 2, extra: 'guest', swapOrder: false } },
      { id: 'no-match', params: { phonesPolicy: true, macPolicy: true, guestPolicy: false, phones: 0, laptops: 2, extra: 'printer', swapOrder: false } }
    ],

    initial: function (p) {
      var cfg = validate(config(p));
      var clients = clientsOf(p);
      return {
        scope: cfg.scope,
        serverOptions: cfg.serverOptions,
        serverPolicies: cfg.serverPolicies,
        clients: clients,
        leases: [],
        result: clients.map(function () { return null; }),
        cur: -1,
        free: freeOf(cfg, [])
      };
    },

    /** Step n: client n − 1 arrives and, if it gets an address, a lease is recorded (phase 4). */
    step: function (s, n) {
      var i = n - 1;
      if (i < 0 || i >= s.clients.length) return s;
      var cfg = { serverOptions: s.serverOptions, serverPolicies: s.serverPolicies, scope: s.scope };
      var client = s.clients[i];
      var r = evaluate(cfg, client, s.leases);
      var leases = r.ip ? s.leases.concat([{ name: client.name, mac: client.mac, ip: r.ip, policy: r.by, lease: r.lease }]) : s.leases.slice();
      var result = s.result.slice();
      result[i] = r;
      return Object.assign({}, s, { leases: leases, result: result, cur: i, free: freeOf(cfg, leases) });
    },

    CODES: CODES,
    LEVELS: LEVELS,
    FIELDS: FIELDS,
    LEASE: LEASE,
    DAY: DAY,
    HOUR: HOUR,
    config: config,
    clientsOf: clientsOf,
    validate: validate,
    orderErrors: orderErrors,
    matchPolicy: matchPolicy,
    evaluate: evaluate,
    optionsOf: optionsOf,
    lowestFree: lowestFree,
    inSubnet: inSubnet,
    inRange: inRange,
    sizeOf: sizeOf
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
