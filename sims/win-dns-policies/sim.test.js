// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-dns-policies: one per rule of SPEC.md, tie-breaks first, then every preset's expected numbers, then
// the template's generic checks. Run: node --test sims/win-dns-policies/sim.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const L = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, L.defaults, over);
const end = (over) => { const p = P(over); return kit.stateAt(L, p, L.steps(p)); };
const ans = (s, q) => s.runs[q].answer;
const addr = (a) => (a.records[0] || {}).data || null;
const crit = (type, op, ...values) => ({ type, op, values });
const pol = (name, order, over) => Object.assign({ name, order, level: 'zone', zone: 'corp.example', condition: 'AND',
  criteria: [], action: 'ALLOW', scope: 'internal' }, over);
/** DNS1 of the defaults with these policies (and optional extra subnets / scopes). */
const server = (policies, over) => {
  const s = L.serversOf(P({ then: 'none' }))[0];
  s.policies = policies;
  s.scopes.branch = [{ name: 'www', type: 'A', data: '10.20.0.80' }];
  return Object.assign(s, over);
};
const query = (over) => Object.assign({ client: 'x', ip: '10.0.5.20', server: 'DNS1', serverIp: '10.0.0.10', name: 'www.corp.example', type: 'A', ecs: null }, over);
const answerOf = (srv, q) => L.resolve(srv, q)[4];

// ── tie-breaks first ──

test('rule 8: overlapping subnets: the lower processing order wins, not the more specific subnet, whatever the list order', () => {
  const internal = (o) => pol('I', o, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')], scope: 'internal' });
  const branch = (o) => pol('B', o, { criteria: [crit('ClientSubnet', 'EQ', 'BranchNet')], scope: 'branch' });
  const q = query({ ip: '10.20.3.4' });
  for (const list of [[internal(1), branch(2)], [branch(2), internal(1)]]) {
    const a = answerOf(server(list), q);
    assert.equal(a.by, 'I');
    assert.equal(addr(a), '10.0.0.80', 'InternalNet /8 is first, though BranchNet /16 is more specific');
  }
  for (const list of [[internal(2), branch(1)], [branch(1), internal(2)]]) assert.equal(answerOf(server(list), q).by, 'B');
});

test('rule 9: equal processing order in one level is rejected; equal orders in different levels are fine', () => {
  const dup = server([pol('A', 1, { criteria: [crit('QType', 'EQ', 'A')] }), pol('B', 1, { criteria: [crit('QType', 'EQ', 'A')] })]);
  assert.match(L.configErrors(dup)[0], /duplicate processing order: zone order 1: A, B/);
  assert.throws(() => L.resolve(dup, query()), /duplicate processing order/);
  const mixed = server([pol('S', 1, { level: 'server', zone: null, action: 'DENY', criteria: [crit('QType', 'EQ', 'MX')] }),
    pol('Z', 1, { criteria: [crit('QType', 'EQ', 'A')] })]);
  assert.deepEqual(L.configErrors(mixed), []);
  assert.doesNotThrow(() => L.resolve(mixed, query()));
  // zone-level orders are numbered per zone: two zones may both have an order 1
  const twoZones = server([pol('Z', 1, { criteria: [crit('QType', 'EQ', 'A')] }), pol('O', 1, { zone: 'other.example', criteria: [crit('QType', 'EQ', 'A')] })]);
  assert.deepEqual(L.configErrors(twoZones), []);
  // every param combination gives distinct orders
  for (const branchPolicy of [false, true]) for (const swapOrder of [false, true]) for (const blockPolicy of ['off', 'IGNORE', 'DENY'])
    for (const policyOnDns2 of [false, true]) for (const s of L.serversOf(P({ branchPolicy, swapOrder, blockPolicy, policyOnDns2 })))
      assert.deepEqual(L.configErrors(s), []);
});

// ── rule 1: first match ──

test('rule 1: the first matching policy by order wins; later ones are not evaluated', () => {
  const a = pol('A', 1, { criteria: [crit('ClientSubnet', 'EQ', 'VpnNet')] });
  const b = pol('B', 2, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')], scope: 'internal' });
  const c = pol('C', 3, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')], scope: 'branch' });
  const t = L.resolve(server([c, a, b]), query());
  assert.deepEqual(t[2].rows.map((r) => [r.name, r.hit]), [['A', false], ['B', true]], 'C is never read');
  assert.equal(t[2].count, 3);
  assert.equal(t[4].by, 'B');
  assert.equal(addr(t[4]), '10.0.0.80');
});

// ── rule 2: criteria ──

test('rule 2: EQ in the list, NE not in it; AND needs all, OR any; no criteria matches nothing', () => {
  const srv = server([]);
  const m = (p, q) => L.matchPolicy(pol('X', 1, p), srv, query(q)).hit;
  assert.equal(m({ criteria: [crit('ClientSubnet', 'EQ', 'VpnNet', 'InternalNet')] }), true, 'EQ: any value of the list');
  assert.equal(m({ criteria: [crit('ClientSubnet', 'NE', 'VpnNet', 'InternalNet')] }), false, 'NE: none of them');
  assert.equal(m({ criteria: [crit('ClientSubnet', 'NE', 'VpnNet')] }), true);
  const two = [crit('ClientSubnet', 'EQ', 'InternalNet'), crit('QType', 'EQ', 'AAAA')];
  assert.equal(m({ criteria: two, condition: 'AND' }), false);
  assert.equal(m({ criteria: two, condition: 'OR' }), true);
  assert.deepEqual(L.matchPolicy(pol('X', 1, { criteria: two }), srv, query()).failed, [1]);
  assert.equal(m({ criteria: [] }), false);
  assert.equal(m({ criteria: [], condition: 'OR' }), false);
});

test('rule 2: the other criterion types', () => {
  const srv = server([]);
  const m = (c, q) => L.matchPolicy(pol('X', 1, { criteria: [c] }), srv, query(q)).hit;
  assert.equal(m(crit('ServerInterfaceIP', 'EQ', '10.0.0.10')), true);
  assert.equal(m(crit('ServerInterfaceIP', 'EQ', '10.0.0.11')), false);
  assert.equal(m(crit('QType', 'EQ', 'A')), true);
  assert.equal(m(crit('QType', 'EQ', 'aaaa'), { type: 'AAAA' }), true);
  assert.equal(m(crit('FQDN', 'EQ', '*.corp.example')), true);
  assert.equal(m(crit('FQDN', 'EQ', '*.corp.example'), { name: 'corp.example' }), false, 'the wildcard needs a label');
  assert.equal(m(crit('FQDN', 'EQ', '*.corp.example'), { name: 'www.notcorp.example' }), false, 'a whole label, not a substring');
  assert.equal(m(crit('FQDN', 'EQ', 'WWW.Corp.Example')), true, 'case ignored');
  assert.equal(m(crit('FQDN', 'EQ', '*.corp.example'), { name: 'WWW.CORP.EXAMPLE' }), true, 'case ignored on the name too');
  assert.equal(m(crit('TimeOfDay', 'EQ', '08:00-17:00'), { time: '08:00' }), true, 'start inclusive');
  assert.equal(m(crit('TimeOfDay', 'EQ', '08:00-17:00'), { time: '17:00' }), false, 'end exclusive');
  assert.equal(m(crit('TimeOfDay', 'EQ', '22:00-06:00'), { time: '01:30' }), true, 'wraps past midnight');
  assert.equal(m(crit('TimeOfDay', 'EQ', '08:00-17:00')), false, 'no time, no range');
  assert.equal(m(crit('TimeOfDay', 'EQ', '08:00-08:00'), { time: '08:00' }), false, 'start = end: an empty range');
  assert.throws(() => m(crit('Colour', 'EQ', 'blue')), /unknown criterion type/);
});

// ── rule 3: levels ──

test('rule 3: server-level policies first; a server-level match skips every zone policy', () => {
  const s = pol('S', 5, { level: 'server', zone: null, action: 'DENY', criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] });
  const z = pol('Z', 1, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] });
  const t = L.resolve(server([z, s]), query());
  assert.deepEqual(t[1].rows.map((r) => r.name), ['S']);
  assert.equal(t[2].skipped, true);
  assert.deepEqual(t[2].rows, []);
  assert.equal(t[4].rcode, 'REFUSED');
  assert.equal(t[4].by, 'S');
  // no server match → the zone level is read
  const t2 = L.resolve(server([z, s]), query({ ip: '172.16.0.9' }));
  assert.equal(t2[1].match, null);
  assert.equal(t2[2].skipped, false);
  assert.equal(t2[4].by, null);
});

test('rule 3: zone-level policies apply only to names in their zone, the apex included', () => {
  const other = pol('O', 1, { zone: 'other.example', criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] });
  const t = L.resolve(server([other]), query());
  assert.equal(t[2].count, 0);
  assert.equal(t[4].scope, 'default');
  const own = pol('A', 1, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] });
  assert.equal(L.resolve(server([own]), query({ name: 'corp.example' }))[2].match, 'A', 'the zone\'s own name is in the zone');
  // a skipped zone level still counts only this zone's policies
  const block = pol('S', 1, { level: 'server', zone: null, action: 'DENY', criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] });
  assert.equal(L.resolve(server([block, own, other]), query())[2].count, 1);
});

// ── rule 4: actions ──

test('rule 4: ALLOW answers from the policy scope, DENY REFUSED, IGNORE no reply', () => {
  const c = [crit('ClientSubnet', 'EQ', 'InternalNet')];
  const a = answerOf(server([pol('A', 1, { criteria: c, scope: 'branch' })]), query());
  assert.deepEqual([a.rcode, a.scope, addr(a)], ['NOERROR', 'branch', '10.20.0.80']);
  const d = answerOf(server([pol('D', 1, { criteria: c, action: 'DENY', scope: null })]), query());
  assert.deepEqual([d.rcode, d.records], ['REFUSED', []]);
  const i = answerOf(server([pol('I', 1, { criteria: c, action: 'IGNORE', scope: null })]), query());
  assert.deepEqual([i.rcode, i.records, i.by], [null, [], 'I']);
  // a server-level query resolution policy may only DENY or IGNORE
  const sa = server([pol('SA', 1, { level: 'server', zone: null, criteria: c, scope: null })]);
  assert.deepEqual(L.configErrors(sa), ['a server-level policy may only DENY or IGNORE: SA']);
  assert.throws(() => L.resolve(sa, query()), /may only DENY or IGNORE/);
  // a name missing from the scope is NXDOMAIN; the name with another type is NOERROR without records (NODATA)
  const nx = answerOf(server([pol('A', 1, { criteria: c })]), query({ name: 'ftp.corp.example' }));
  assert.equal(nx.rcode, 'NXDOMAIN');
  const nodata = answerOf(server([pol('A', 1, { criteria: c })]), query({ type: 'AAAA' }));
  assert.deepEqual([nodata.rcode, nodata.records], ['NOERROR', []]);
});

// ── rule 5: default ──

test('rule 5: no matching policy, or no policy at all, answers from the default scope', () => {
  const a = answerOf(server([pol('A', 1, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] })]), query({ ip: '198.51.100.7' }));
  assert.deepEqual([a.rcode, a.scope, a.by, addr(a)], ['NOERROR', 'default', null, '203.0.113.80']);
  const none = answerOf(server([]), query());
  assert.deepEqual([none.scope, addr(none)], ['default', '203.0.113.80']);
});

// ── rule 6: client subnet ──

test('rule 6: subnet by source address, or by the EDNS client-subnet option; an address in no subnet matches no EQ', () => {
  const srv = server([pol('A', 1, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')] })]);
  assert.deepEqual(L.subnetsOf(srv, '10.20.3.4'), ['InternalNet', 'BranchNet'], 'every subnet the address is in');
  assert.deepEqual(L.subnetsOf(srv, '198.51.100.7'), []);
  assert.equal(answerOf(srv, query({ ip: '198.51.100.7', ecs: '10.0.9.0/24' })).scope, 'internal', 'ECS address counts');
  assert.equal(answerOf(srv, query({ ip: '10.0.5.20', ecs: '198.51.100.0/24' })).scope, 'default', 'ECS beats the source');
  assert.equal(L.resolve(srv, query({ ecs: '172.16.1.0/24' }))[0].subnets.join(), 'VpnNet');
  const ne = server([pol('N', 1, { criteria: [crit('ClientSubnet', 'NE', 'InternalNet')] })]);
  assert.equal(answerOf(ne, query({ ip: '198.51.100.7' })).by, 'N', 'in no subnet: NE holds');
  assert.equal(L.inCidr('10.255.255.255', '10.0.0.0/8'), true);
  assert.equal(L.inCidr('11.0.0.0', '10.0.0.0/8'), false);
});

// ── rule 7: per server ──

test('rule 7: DNS2 has the zone and its scopes (AD), but not DNS1\'s client subnets or policies until they are set there too', () => {
  const [d1, d2] = L.serversOf(P());
  assert.deepEqual(d2.scopes, d1.scopes, 'AD replicates the zone with its zone scopes');
  assert.deepEqual(L.serversOf(P({ branchPolicy: true }))[1].scopes, L.serversOf(P({ branchPolicy: true }))[0].scopes);
  assert.deepEqual([d2.subnets, d2.policies], [[], []]);
  const [e1, e2] = L.serversOf(P({ policyOnDns2: true, branchPolicy: true, blockPolicy: 'DENY' }));
  assert.deepEqual([e2.subnets, e2.scopes, e2.policies], [e1.subnets, e1.scopes, e1.policies]);
  assert.equal(e2.ip, '10.0.0.11');
  // a policy naming a subnet or scope its server lacks is refused
  const bad = Object.assign({}, d2, { policies: [pol('SplitBrainInternal', 1, { criteria: [crit('ClientSubnet', 'EQ', 'InternalNet')], scope: 'branch' })] });
  assert.deepEqual(L.configErrors(bad), ['unknown client subnet on DNS2: InternalNet', 'unknown zone scope on DNS2: branch']);
  assert.throws(() => L.resolve(bad, query({ server: 'DNS2', serverIp: '10.0.0.11' })), /unknown client subnet/);
});

// ── the world (SPEC §1) ──

test('SPEC §1: servers, clients, subnets, scopes', () => {
  assert.deepEqual(L.SERVERS, { DNS1: '10.0.0.10', DNS2: '10.0.0.11' });
  assert.deepEqual(L.CLIENTS, { office: '10.0.5.20', branch: '10.20.3.4', vpn: '172.16.0.9', internet: '198.51.100.7' });
  const d1 = L.serversOf(P({ branchPolicy: true, blockPolicy: 'DENY' }))[0];
  assert.deepEqual(d1.subnets, [{ name: 'InternalNet', cidr: '10.0.0.0/8' }, { name: 'BranchNet', cidr: '10.20.0.0/16' },
    { name: 'VpnNet', cidr: '172.16.0.0/16' }, { name: 'ExternalNet', cidr: '198.51.100.0/24' }]);
  assert.deepEqual(d1.scopes, { default: [{ name: 'www', type: 'A', data: '203.0.113.80' }],
    internal: [{ name: 'www', type: 'A', data: '10.0.0.80' }], branch: [{ name: 'www', type: 'A', data: '10.20.0.80' }] });
  const q = L.runsOf(P())[0].query;
  assert.deepEqual([q.ip, q.serverIp, q.name, q.type, q.ecs], ['10.0.5.20', '10.0.0.10', 'www.corp.example', 'A', null]);
});

// ── params ──

test('params build the task\'s policies', () => {
  const d1 = (over) => L.serversOf(P(over))[0];
  const names = (s) => s.policies.map((x) => `${x.level}:${x.order}:${x.name}`);
  assert.deepEqual(names(d1({})), ['zone:1:SplitBrainInternal']);
  assert.deepEqual(names(d1({ branchPolicy: true })), ['zone:1:BranchOffice', 'zone:2:SplitBrainInternal']);
  assert.deepEqual(names(d1({ branchPolicy: true, swapOrder: true })), ['zone:1:SplitBrainInternal', 'zone:2:BranchOffice']);
  assert.deepEqual(names(d1({ swapOrder: true })), ['zone:1:SplitBrainInternal'], 'swap without the branch policy changes nothing');
  assert.deepEqual(names(d1({ blockPolicy: 'IGNORE' })), ['server:1:BlockExternal', 'zone:1:SplitBrainInternal']);
  assert.deepEqual(d1({ vpnInInternal: true }).policies[0].criteria[0].values, ['InternalNet', 'VpnNet']);
  assert.equal(d1({}).subnets.some((s) => s.name === 'ExternalNet'), false);
  assert.equal(d1({ blockPolicy: 'DENY' }).subnets.some((s) => s.name === 'ExternalNet'), true);
  assert.equal('branch' in d1({}).scopes, false);
  assert.deepEqual(d1({ branchPolicy: true }).scopes.branch[0].data, '10.20.0.80');
});

test('the second query: another client, or one setting switched', () => {
  assert.equal(L.steps(P({ then: 'none' })), 5);
  for (const then of L.THEN.slice(1)) assert.equal(L.steps(P({ then })), 10);
  assert.equal(L.flipped(P(), 'branch').client, 'branch');
  assert.equal(L.flipped(P({ vpnInInternal: false }), 'vpnInInternal').vpnInInternal, true);
  assert.equal(L.flipped(P({ vpnInInternal: true }), 'vpnInInternal').vpnInInternal, false);
  assert.equal(L.flipped(P({ blockPolicy: 'IGNORE' }), 'blockAction').blockPolicy, 'DENY');
  assert.equal(L.flipped(P({ blockPolicy: 'DENY' }), 'blockAction').blockPolicy, 'IGNORE');
  assert.equal(L.flipped(P({ blockPolicy: 'off' }), 'blockAction').blockPolicy, 'off');
  const runs = L.runsOf(P({ then: 'policyOnDns2', server: 'DNS2' }));
  assert.deepEqual(runs.map((r) => [r.change, r.server, r.servers[1].policies.length]), [[null, 'DNS2', 0], ['policyOnDns2', 'DNS2', 1]]);
});

test('steps: five phases per query, revealed one at a time', () => {
  const p = P();
  const s0 = L.initial(p);
  assert.deepEqual(s0.cur, { q: -1, phase: 0 });
  for (let n = 1; n <= 10; n++) {
    const s = kit.stateAt(L, p, n);
    const q = Math.floor((n - 1) / 5), ph = (n - 1) % 5 + 1;
    assert.deepEqual(s.cur, { q, phase: ph });
    assert.deepEqual(s.runs[q].trace.map((e) => e.phase), L.PHASES.slice(0, ph));
    assert.equal(s.runs[q].answer === null, ph < 5);
    if (q === 1) assert.equal(s.runs[0].trace.length, 5, 'the first query stays complete');
    else assert.deepEqual(s.runs[1].trace, []);
  }
  const last = kit.stateAt(L, p, 10);
  assert.equal(L.step(last, 11, p), last, 'a step past the end changes nothing');
});

// ── presets (SPEC §5) ──

test('preset split-brain: office → internal 10.0.0.80; internet in no subnet → default 203.0.113.80', () => {
  const s = end(L.presets[0].params);
  assert.deepEqual(s.runs[0].trace[0].subnets, ['InternalNet']);
  assert.deepEqual([ans(s, 0).by, ans(s, 0).scope, addr(ans(s, 0))], ['SplitBrainInternal', 'internal', '10.0.0.80']);
  assert.deepEqual(s.runs[1].trace[0].subnets, []);
  assert.deepEqual([ans(s, 1).by, ans(s, 1).scope, addr(ans(s, 1))], [null, 'default', '203.0.113.80']);
  assert.deepEqual(L.presets[0].params, L.defaults, 'the defaults are preset 1');
});

test('preset vpn-missing: VpnNet named by no policy → 203.0.113.80; with VpnNet in the policy → 10.0.0.80', () => {
  const s = end(L.presets[1].params);
  assert.deepEqual(s.runs[0].trace[0].subnets, ['VpnNet']);
  assert.deepEqual([ans(s, 0).scope, addr(ans(s, 0))], ['default', '203.0.113.80']);
  assert.deepEqual([ans(s, 1).by, addr(ans(s, 1))], ['SplitBrainInternal', '10.0.0.80']);
});

test('preset order-wins: branch client gets 10.20.0.80 from BranchOffice (order 1); swapped, 10.0.0.80', () => {
  const s = end(L.presets[2].params);
  assert.deepEqual(s.runs[0].trace[0].subnets, ['InternalNet', 'BranchNet']);
  assert.deepEqual(s.runs[0].trace[2].rows.map((r) => [r.name, r.order, r.hit]), [['BranchOffice', 1, true]]);
  assert.deepEqual([ans(s, 0).scope, addr(ans(s, 0))], ['branch', '10.20.0.80']);
  assert.deepEqual(s.runs[1].trace[2].rows.map((r) => [r.name, r.order, r.hit]), [['SplitBrainInternal', 1, true]]);
  assert.deepEqual([ans(s, 1).scope, addr(ans(s, 1))], ['internal', '10.0.0.80']);
});

test('preset second-server: DNS2 without policies → 203.0.113.80; with them → 10.0.0.80', () => {
  const s = end(L.presets[3].params);
  assert.deepEqual([s.runs[0].server, s.runs[0].trace[2].count, ans(s, 0).scope, addr(ans(s, 0))], ['DNS2', 0, 'default', '203.0.113.80']);
  assert.deepEqual([s.runs[1].server, ans(s, 1).by, addr(ans(s, 1))], ['DNS2', 'SplitBrainInternal', '10.0.0.80']);
  // the same client on DNS1 gets the internal answer at once
  assert.equal(addr(ans(end({ then: 'none' }), 0)), '10.0.0.80');
});

test('preset ignore-vs-deny: BlockExternal matches at server level; IGNORE no reply, DENY REFUSED', () => {
  const s = end(L.presets[4].params);
  for (const q of [0, 1]) {
    assert.deepEqual(s.runs[q].trace[1].rows.map((r) => [r.name, r.hit]), [['BlockExternal', true]]);
    assert.equal(s.runs[q].trace[2].skipped, true);
  }
  assert.deepEqual([s.runs[0].trace[3].action, ans(s, 0).rcode], ['IGNORE', null]);
  assert.deepEqual([s.runs[1].trace[3].action, ans(s, 1).rcode], ['DENY', 'REFUSED']);
  // the office client is not blocked
  assert.equal(addr(ans(end({ blockPolicy: 'DENY', then: 'none' }), 0)), '10.0.0.80');
});

// ── generic checks every sim keeps ──

const VARIANTS = [L.defaults].concat(L.presets.map((x) => P(x.params)),
  [P({ then: 'none' }), P({ client: 'branch', branchPolicy: true, vpnInInternal: true, blockPolicy: 'DENY', policyOnDns2: true, then: 'internet' })]);

test('state is JSON-safe at every step', () => {
  for (const p of VARIANTS) {
    for (let n = 0; n <= L.steps(p); n++) {
      const s = kit.stateAt(L, p, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const p of VARIANTS) {
    const forward = [];
    let s = L.initial(p);
    forward.push(s);
    for (let n = 1; n <= L.steps(p); n++) { s = L.step(s, n, p); forward.push(s); }
    for (let n = L.steps(p); n >= 0; n--) assert.deepEqual(kit.stateAt(L, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ branchPolicy: true, client: 'branch', then: 'swapOrder' });
  let s = L.initial(p);
  for (let n = 1; n <= L.steps(p); n++) {
    const copy = structuredClone(s);
    const next = L.step(s, n, p);
    assert.deepEqual(s, copy);
    s = next;
  }
});

test('every param combination resolves without a configuration error', () => {
  const choices = { client: Object.keys(L.CLIENTS), server: ['DNS1', 'DNS2'], branchPolicy: [false, true], swapOrder: [false, true],
    policyOnDns2: [false, true], vpnInInternal: [false, true], blockPolicy: ['off', 'IGNORE', 'DENY'], then: L.THEN };
  let combos = [{}];
  for (const [k, vs] of Object.entries(choices)) combos = combos.flatMap((c) => vs.map((v) => Object.assign({}, c, { [k]: v })));
  for (const c of combos) {
    const s = end(c);
    for (const r of s.runs) assert.equal(r.trace.length, 5);
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is the model\'s, with valid params, and meta.steps matches the defaults', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, L.steps(L.defaults), 'meta.steps matches the model');
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(json.steps, L.steps(L.defaults), 'sim.json steps matches the model');
  for (const pr of L.presets) for (const k of Object.keys(pr.params)) assert.ok(k in L.defaults, `preset param ${k} is a model param`);
  assert.match(html, /L\.presets/, 'the page takes its presets from the model');
});
