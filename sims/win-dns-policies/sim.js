/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-dns-policies: one AD-integrated zone on two Windows DNS servers, each with its own client subnets,
   zone scopes and query resolution policies. A query is resolved in five phases (one per step): send, server-level
   policies, zone-level policies, the decision, the answer. The first matching policy by processing order wins; no
   match answers from the default scope. Two queries per preset: the second changes the client or one setting.
   Rules and expected numbers: SPEC.md.
   The server and zone objects follow sims/win-dns-zone-types (servers by id, the zone corp.example held by DCs);
   models/ has no DNS model yet (COMMON.md §6). New here: client subnets, zone scopes and the policy evaluator.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var ZONE = 'corp.example';
  var NAME = 'www.corp.example';
  var PHASES = ['send', 'server', 'zone', 'decide', 'answer'];
  var CLIENTS = {
    office: '10.0.5.20',
    branch: '10.20.3.4',
    vpn: '172.16.0.9',
    internet: '198.51.100.7'
  };
  var SERVERS = { DNS1: '10.0.0.10', DNS2: '10.0.0.11' };
  var SUBNETS = [
    { name: 'InternalNet', cidr: '10.0.0.0/8' },
    { name: 'BranchNet', cidr: '10.20.0.0/16' },
    { name: 'VpnNet', cidr: '172.16.0.0/16' }
  ];
  var EXTERNAL = { name: 'ExternalNet', cidr: '198.51.100.0/24' };
  var SCOPES = {
    default: [{ name: 'www', type: 'A', data: '203.0.113.80' }],
    internal: [{ name: 'www', type: 'A', data: '10.0.0.80' }],
    branch: [{ name: 'www', type: 'A', data: '10.20.0.80' }]
  };
  /** What the second query may change (SPEC §5): another client, or one setting switched. */
  var THEN = ['none', 'office', 'branch', 'vpn', 'internet', 'vpnInInternal', 'swapOrder', 'policyOnDns2', 'blockAction'];

  // ── addresses ──
  function toInt(addr) {
    return addr.split('.').reduce(function (acc, x) { return acc * 256 + Number(x); }, 0);
  }
  /** Is addr inside "a.b.c.d/len"? */
  function inCidr(addr, cidr) {
    var parts = cidr.split('/');
    var size = Math.pow(2, 32 - Number(parts[1]));
    return Math.floor(toInt(addr) / size) === Math.floor(toInt(parts[0]) / size);
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // ── the servers for a set of params (SPEC §1) ──
  function dns1(p) {
    var subnets = clone(SUBNETS);
    var scopes = { default: clone(SCOPES.default), internal: clone(SCOPES.internal) };
    var policies = [];
    if (p.blockPolicy === 'IGNORE' || p.blockPolicy === 'DENY') {
      subnets.push(clone(EXTERNAL));
      policies.push({ name: 'BlockExternal', order: 1, level: 'server', zone: null, condition: 'AND',
        criteria: [{ type: 'ClientSubnet', op: 'EQ', values: ['ExternalNet'] }], action: p.blockPolicy, scope: null });
    }
    var internal = { name: 'SplitBrainInternal', order: p.branchPolicy && !p.swapOrder ? 2 : 1, level: 'zone', zone: ZONE,
      condition: 'AND', criteria: [{ type: 'ClientSubnet', op: 'EQ', values: p.vpnInInternal ? ['InternalNet', 'VpnNet'] : ['InternalNet'] }],
      action: 'ALLOW', scope: 'internal' };
    policies.push(internal);
    if (p.branchPolicy) {
      scopes.branch = clone(SCOPES.branch);
      policies.push({ name: 'BranchOffice', order: p.swapOrder ? 2 : 1, level: 'zone', zone: ZONE, condition: 'AND',
        criteria: [{ type: 'ClientSubnet', op: 'EQ', values: ['BranchNet'] }], action: 'ALLOW', scope: 'branch' });
    }
    return { id: 'DNS1', ip: SERVERS.DNS1, subnets: subnets, scopes: scopes, policies: sortPolicies(policies) };
  }
  /** DNS2 holds the zone, and AD replicates its zone scopes with it; client subnets and policies only with policyOnDns2. */
  function dns2(p) {
    var d = Object.assign(dns1(p), { id: 'DNS2', ip: SERVERS.DNS2 });
    if (!p.policyOnDns2) { d.subnets = []; d.policies = []; }
    return d;
  }
  function serversOf(p) { return [dns1(p), dns2(p)]; }
  /** Server-level first, then zone-level; each by processing order. */
  function sortPolicies(list) {
    var lv = function (x) { return x.level === 'server' ? 0 : 1; };
    return list.slice().sort(function (a, b) { return lv(a) - lv(b) || a.order - b.order; });
  }

  /** Rules 4, 7 and 9: configuration errors of one server. */
  function configErrors(server) {
    var out = [], seen = {};
    var subnetNames = server.subnets.map(function (s) { return s.name; });
    server.policies.forEach(function (pol) {
      var key = pol.level + ' ' + (pol.zone || '') + ' ' + pol.order;
      if (seen[key]) out.push('duplicate processing order: ' + pol.level + ' order ' + pol.order + ': ' + seen[key] + ', ' + pol.name);
      seen[key] = pol.name;
      pol.criteria.forEach(function (c) {
        if (c.type !== 'ClientSubnet') return;
        c.values.forEach(function (v) { if (subnetNames.indexOf(v) < 0) out.push('unknown client subnet on ' + server.id + ': ' + v); });
      });
      if (pol.level === 'server' && pol.action === 'ALLOW') out.push('a server-level policy may only DENY or IGNORE: ' + pol.name);
      if (pol.action === 'ALLOW' && pol.scope && !server.scopes[pol.scope]) out.push('unknown zone scope on ' + server.id + ': ' + pol.scope);
    });
    return out;
  }
  function validate(server) {
    var e = configErrors(server);
    if (e.length) throw new Error(e.join('; '));
    return server;
  }

  // ── rules 2 and 6: criteria ──
  /** The address a ClientSubnet criterion looks at: the EDNS client-subnet address when present, else the source. */
  function subnetAddress(query) { return query.ecs ? query.ecs.split('/')[0] : query.ip; }
  function subnetsOf(server, addr) {
    return server.subnets.filter(function (s) { return inCidr(addr, s.cidr); }).map(function (s) { return s.name; });
  }
  function minutes(hhmm) { var m = /^(\d\d):(\d\d)$/.exec(hhmm); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; }
  function fqdnMatches(name, pattern) {
    var n = String(name).toLowerCase().replace(/\.$/, ''), pt = String(pattern).toLowerCase().replace(/\.$/, '');
    if (pt.indexOf('*.') === 0) { var suffix = pt.slice(1); return n.length > suffix.length && n.slice(-suffix.length) === suffix; }
    return n === pt;
  }
  function valueMatches(type, server, query, v) {
    switch (type) {
      case 'ClientSubnet': return subnetsOf(server, subnetAddress(query)).indexOf(v) >= 0;
      case 'ServerInterfaceIP': return query.serverIp === v;
      case 'QType': return String(query.type).toUpperCase() === String(v).toUpperCase();
      case 'FQDN': return fqdnMatches(query.name, v);
      case 'TimeOfDay': {
        if (!query.time) return false;
        var r = String(v).split('-'), t = minutes(query.time), a = minutes(r[0]), b = minutes(r[1]);
        return a <= b ? t >= a && t < b : t >= a || t < b;     // a range may wrap past midnight
      }
      default: throw new Error('unknown criterion type: ' + type);
    }
  }
  function criterionHolds(c, server, query) {
    var any = c.values.some(function (v) { return valueMatches(c.type, server, query, v); });
    return c.op === 'NE' ? !any : any;
  }
  /** { hit, failed: [index of each criterion that does not hold] } */
  function matchPolicy(pol, server, query) {
    var held = pol.criteria.map(function (c) { return criterionHolds(c, server, query); });
    var failed = [];
    held.forEach(function (ok, i) { if (!ok) failed.push(i); });
    var hit = held.length > 0 && (pol.condition === 'OR' ? held.some(Boolean) : held.every(Boolean));
    return { hit: hit, failed: failed };
  }

  function inZone(name, zone) { return fqdnMatches(name, zone) || fqdnMatches(name, '*.' + zone); }

  /** Phases 2 and 3 (rules 1, 3): read one level's policies by order up to the first match. */
  function readLevel(server, query, level) {
    var list = server.policies.filter(function (p) { return p.level === level && (level === 'server' || inZone(query.name, p.zone)); });
    list = sortPolicies(list);
    var rows = [], match = null;
    for (var i = 0; i < list.length; i++) {
      var m = matchPolicy(list[i], server, query);
      rows.push({ name: list[i].name, order: list[i].order, hit: m.hit, failed: m.failed });
      if (m.hit) { match = list[i].name; break; }
    }
    return { rows: rows, match: match, count: list.length };
  }

  /** The five phases of one query on one server (SPEC §3). */
  function resolve(server, query) {
    validate(server);
    var send = { phase: 'send', server: server.id, ip: query.ip, ecs: query.ecs || null, subnets: subnetsOf(server, subnetAddress(query)) };
    var srv = readLevel(server, query, 'server');
    var zn = srv.match ? { rows: [], match: null, count: readLevel(server, query, 'zone').count, skipped: true }
      : readLevel(server, query, 'zone');
    var winner = srv.match || zn.match;
    var pol = winner ? server.policies.filter(function (p) { return p.name === winner; })[0] : null;
    var decide = pol
      ? { phase: 'decide', by: pol.name, level: pol.level, action: pol.action, scope: pol.action === 'ALLOW' ? pol.scope : null }
      : { phase: 'decide', by: null, level: null, action: 'ALLOW', scope: 'default' };
    var answer;
    if (decide.action === 'IGNORE') answer = { rcode: null, records: [], scope: null, by: decide.by };
    else if (decide.action === 'DENY') answer = { rcode: 'REFUSED', records: [], scope: null, by: decide.by };
    else {
      var label = query.name.slice(0, -(ZONE.length + 1));
      var named = (server.scopes[decide.scope] || []).filter(function (r) { return r.name === label; });
      var recs = named.filter(function (r) { return r.type === query.type; });
      // the name exists but not this type: NOERROR with no records (NODATA); no such name: NXDOMAIN
      answer = { rcode: named.length ? 'NOERROR' : 'NXDOMAIN', records: clone(recs), scope: decide.scope, by: decide.by };
    }
    return [
      send,
      { phase: 'server', rows: srv.rows, match: srv.match, count: srv.count },
      { phase: 'zone', rows: zn.rows, match: zn.match, count: zn.count, skipped: !!zn.skipped },
      decide,
      Object.assign({ phase: 'answer' }, answer)
    ];
  }

  // ── params → the queries ──
  function flipped(p, change) {
    var q = Object.assign({}, p);
    if (CLIENTS[change]) q.client = change;
    else if (change === 'blockAction') q.blockPolicy = p.blockPolicy === 'IGNORE' ? 'DENY' : p.blockPolicy === 'DENY' ? 'IGNORE' : p.blockPolicy;
    else q[change] = !p[change];
    return q;
  }
  function runOf(p, change) {
    return {
      client: p.client,
      ip: CLIENTS[p.client],
      server: p.server,
      change: change,
      servers: serversOf(p),
      query: { client: p.client, ip: CLIENTS[p.client], server: p.server, serverIp: SERVERS[p.server], name: NAME, type: 'A', ecs: null },
      trace: [],
      answer: null
    };
  }
  function runsOf(p) {
    var runs = [runOf(p, null)];
    if (p.then && p.then !== 'none') runs.push(runOf(flipped(p, p.then), p.then));
    return runs;
  }
  function serverOf(run) { return run.servers.filter(function (s) { return s.id === run.server; })[0]; }

  var logic = {
    defaults: { client: 'office', server: 'DNS1', branchPolicy: false, swapOrder: false, policyOnDns2: false,
      vpnInInternal: false, blockPolicy: 'off', then: 'internet' },

    /** Five phases per query. */
    steps: function (p) { return PHASES.length * runsOf(p).length; },

    presets: [
      { id: 'split-brain', params: { client: 'office', server: 'DNS1', branchPolicy: false, swapOrder: false, policyOnDns2: false, vpnInInternal: false, blockPolicy: 'off', then: 'internet' } },
      { id: 'vpn-missing', params: { client: 'vpn', server: 'DNS1', branchPolicy: false, swapOrder: false, policyOnDns2: false, vpnInInternal: false, blockPolicy: 'off', then: 'vpnInInternal' } },
      { id: 'order-wins', params: { client: 'branch', server: 'DNS1', branchPolicy: true, swapOrder: false, policyOnDns2: false, vpnInInternal: false, blockPolicy: 'off', then: 'swapOrder' } },
      { id: 'second-server', params: { client: 'office', server: 'DNS2', branchPolicy: false, swapOrder: false, policyOnDns2: false, vpnInInternal: false, blockPolicy: 'off', then: 'policyOnDns2' } },
      { id: 'ignore-vs-deny', params: { client: 'internet', server: 'DNS1', branchPolicy: false, swapOrder: false, policyOnDns2: false, vpnInInternal: false, blockPolicy: 'IGNORE', then: 'blockAction' } }
    ],

    initial: function (p) {
      var runs = runsOf(p);
      runs.forEach(function (r) { r.servers.forEach(validate); });
      return { zone: ZONE, runs: runs, cur: { q: -1, phase: 0 } };
    },

    /** Step n: query ⌊(n−1)/5⌋ reaches phase (n−1) mod 5 + 1. */
    step: function (s, n) {
      var q = Math.floor((n - 1) / PHASES.length), ph = (n - 1) % PHASES.length + 1;
      if (n < 1 || q >= s.runs.length) return s;
      var run = s.runs[q];
      var trace = resolve(serverOf(run), run.query);
      var runs = s.runs.slice();
      runs[q] = Object.assign({}, run, { trace: trace.slice(0, ph), answer: ph === PHASES.length ? trace[4] : null });
      return Object.assign({}, s, { runs: runs, cur: { q: q, phase: ph } });
    },

    PHASES: PHASES,
    CLIENTS: CLIENTS,
    SERVERS: SERVERS,
    THEN: THEN,
    ZONE: ZONE,
    NAME: NAME,
    serversOf: serversOf,
    runsOf: runsOf,
    flipped: flipped,
    serverOf: serverOf,
    configErrors: configErrors,
    validate: validate,
    matchPolicy: matchPolicy,
    subnetsOf: subnetsOf,
    inCidr: inCidr,
    resolve: resolve
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
