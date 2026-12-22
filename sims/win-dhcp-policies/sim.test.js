// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-dhcp-policies: one per rule of SPEC.md, tie-breaks first, then every preset's expected numbers, then
// the template's generic checks. Run: node --test sims/win-dhcp-policies/sim.test.js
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
const by = (s, name) => s.result[s.clients.findIndex((c) => c.name === name)];
const opt = (r, code) => r.options.find((o) => o.code === code);
const pol = (name, order, over) => Object.assign({ name, order, level: 'scope', logic: 'OR', conditions: [], range: null, options: {} }, over);
const cond = (field, op, ...values) => ({ field, op, values });
const client = (over) => Object.assign({ name: 'x', mac: '02-00-00-00-00-01', vendorClass: null, userClass: null }, over);
/** A configuration from the defaults with these scope policies (and server policies). */
const cfgWith = (policies, serverPolicies, over) => {
  const c = L.config(P({ phonesPolicy: false }));
  c.scope.policies = policies;
  c.serverPolicies = serverPolicies || [];
  return Object.assign(c, over);
};

// ── tie-breaks first ──

test('rule 8: equal processing order in one level is rejected; equal orders in different levels are fine', () => {
  const dup = cfgWith([pol('A', 1), pol('B', 1)]);
  assert.deepEqual(L.orderErrors(dup), ['scope order 1: A, B']);
  assert.throws(() => L.evaluate(dup, client(), []), /duplicate processing order/);
  assert.throws(() => L.validate(dup), /duplicate processing order/);
  const dupServer = cfgWith([], [pol('S1', 4), pol('S2', 4)]);
  assert.throws(() => L.evaluate(dupServer, client(), []), /duplicate processing order/);
  const mixed = cfgWith([pol('A', 1)], [pol('S', 1)]);
  assert.deepEqual(L.orderErrors(mixed), []);
  assert.doesNotThrow(() => L.evaluate(mixed, client(), []));
  // every param combination, swapOrder included, gives distinct orders
  for (const swapOrder of [false, true]) {
    const c = L.config(P({ phonesPolicy: true, macPolicy: true, guestPolicy: true, swapOrder }));
    assert.deepEqual(L.orderErrors(c), []);
    assert.deepEqual(c.scope.policies.map((x) => x.order), [1, 2, 3], 'listed in processing order');
  }
});

test('rule 5 tie-break: two matching policies set the same option; the lower processing order wins, whatever the list order', () => {
  const a = pol('A', 2, { conditions: [cond('vendorClass', 'EQ', 'V')], options: { '051': 100 } });
  const b = pol('B', 1, { conditions: [cond('vendorClass', 'EQ', 'V')], options: { '051': 200 } });
  for (const list of [[a, b], [b, a]]) {
    const r = L.evaluate(cfgWith(list), client({ vendorClass: 'V' }), []);
    assert.equal(opt(r, '051').value, 200);
    assert.equal(opt(r, '051').policy, 'B');
    assert.deepEqual(opt(r, '051').overridden.map((o) => o.policy || o.level), ['A', 'scope']);
  }
});

test('rule 3 tie-break: two matching policies with ranges; the lower order decides the address', () => {
  const a = pol('A', 2, { conditions: [cond('vendorClass', 'EQ', 'V')], range: ['10.0.10.150', '10.0.10.159'] });
  const b = pol('B', 1, { conditions: [cond('vendorClass', 'EQ', 'V')], range: ['10.0.10.160', '10.0.10.169'] });
  const r = L.evaluate(cfgWith([a, b]), client({ vendorClass: 'V' }), []);
  assert.equal(r.by, 'B');
  assert.equal(r.ip, '10.0.10.160');
  assert.deepEqual(r.matched, ['B', 'A']);
});

// ── rule 1: matching ──

test('rule 1: EQ and NE, a trailing wildcard, MAC compared without case or separator', () => {
  const m = (c, cl) => L.matchPolicy(pol('X', 1, { conditions: [c] }), client(cl)).hit;
  assert.equal(m(cond('vendorClass', 'EQ', 'VoIP-Phone'), { vendorClass: 'VoIP-Phone' }), true);
  assert.equal(m(cond('vendorClass', 'EQ', 'VoIP-Phone'), { vendorClass: 'MSFT 5.0' }), false);
  assert.equal(m(cond('vendorClass', 'EQ', 'VoIP-Phone'), { vendorClass: 'voip-phone' }), false, 'classes are case-sensitive');
  assert.equal(m(cond('vendorClass', 'NE', 'VoIP-Phone'), { vendorClass: 'MSFT 5.0' }), true);
  assert.equal(m(cond('vendorClass', 'EQ', 'A', 'B'), { vendorClass: 'B' }), true, 'values of one condition: any');
  assert.equal(m(cond('vendorClass', 'NE', 'A', 'B'), { vendorClass: 'B' }), false, 'NE: none of them');
  assert.equal(m(cond('mac', 'EQ', '02-AB-CD*'), { mac: '02-AB-CD-10-00-01' }), true);
  assert.equal(m(cond('mac', 'EQ', '02-AB-CD*'), { mac: '02:ab:cd:10:00:01' }), true);
  assert.equal(m(cond('mac', 'EQ', '02-AB-CD*'), { mac: '02-AB-CE-10-00-01' }), false);
  assert.equal(m(cond('mac', 'EQ', '02-AB-CD'), { mac: '02-AB-CD-10-00-01' }), false, 'without * the whole value');
  assert.equal(m(cond('mac', 'EQ', 'AB-CD*'), { mac: '02-AB-CD-10-00-01' }), false, 'a prefix, not a substring');
  assert.equal(m(cond('mac', 'EQ', '02-AB-CD-10-00-01'), { mac: '02-ab-cd-10-00-01' }), true);
  assert.equal(m(cond('mac', 'NE', '02-AB-CD*'), { mac: '02-5A-11-20-00-01' }), true);
  assert.equal(m(cond('vendorClass', 'EQ', 'VoIP*'), { vendorClass: 'VoIP-Phone' }), true, 'wildcard on a class too');
  // a client that does not send the field
  assert.equal(m(cond('userClass', 'EQ', 'Guests'), { userClass: null }), false);
  assert.equal(m(cond('userClass', 'NE', 'Guests'), { userClass: null }), true);
  assert.equal(m(cond('userClass', 'EQ', '*'), { userClass: null }), false);
});

test('rule 1: AND needs every condition, OR any; failed conditions are listed; no conditions match nothing', () => {
  const conds = [cond('vendorClass', 'EQ', 'VoIP-Phone'), cond('mac', 'EQ', '02-AB-CD*')];
  const phone = client({ vendorClass: 'VoIP-Phone', mac: '02-AB-CD-10-00-01' });
  const other = client({ vendorClass: 'VoIP-Phone', mac: '02-99-99-00-00-01' });
  assert.deepEqual(L.matchPolicy(pol('X', 1, { logic: 'AND', conditions: conds }), phone), { hit: true, failed: [] });
  assert.deepEqual(L.matchPolicy(pol('X', 1, { logic: 'AND', conditions: conds }), other), { hit: false, failed: [1] });
  assert.deepEqual(L.matchPolicy(pol('X', 1, { logic: 'OR', conditions: conds }), other), { hit: true, failed: [1] });
  assert.deepEqual(L.matchPolicy(pol('X', 1, { logic: 'OR', conditions: conds }), client()), { hit: false, failed: [0, 1] });
  assert.equal(L.matchPolicy(pol('X', 1, { logic: 'AND', conditions: [] }), phone).hit, false);
  assert.equal(L.matchPolicy(pol('X', 1, { logic: 'OR', conditions: [] }), phone).hit, false);
});

// ── rule 2: order of evaluation ──

test('rule 2: scope-level policies in processing order, then server-level ones; every policy is evaluated', () => {
  const v = [cond('vendorClass', 'EQ', 'V')];
  const c = cfgWith([pol('S2', 2, { conditions: v }), pol('S1', 1, { conditions: [cond('vendorClass', 'EQ', 'nope')] }), pol('S3', 3, { conditions: v })],
    [pol('G2', 2, { conditions: v }), pol('G1', 1, { conditions: v })]);
  const r = L.evaluate(c, client({ vendorClass: 'V' }), []);
  assert.deepEqual(r.rows.map((x) => x.level + ':' + x.name), ['scope:S1', 'scope:S2', 'scope:S3', 'server:G1', 'server:G2']);
  assert.deepEqual(r.rows.map((x) => x.hit), [false, true, true, true, true]);
  assert.deepEqual(r.matched, ['S2', 'S3', 'G1', 'G2']);
});

// ── rules 3 and 4: the address ──

test('rule 3: the first matching policy with a range gives the lowest free address of it; a policy without a range does not', () => {
  const s = end({ macPolicy: true, swapOrder: true, phones: 2, laptops: 0 });
  // PhoneMACs (order 1) matches first but has no range: the address still comes from Phones
  assert.deepEqual(by(s, 'phone1').matched, ['PhoneMACs', 'Phones']);
  assert.equal(by(s, 'phone1').by, 'Phones');
  assert.equal(by(s, 'phone1').ip, '10.0.10.200');
  assert.equal(by(s, 'phone2').ip, '10.0.10.201');
});

test('rule 3: a client matching no policy with a range gets the lowest free address outside every policy range', () => {
  // only the Guests range below .200 is in the way: fill the general range up to .179 and the next is .205
  const c = cfgWith([pol('Guests', 3, { conditions: [cond('userClass', 'EQ', 'Guests')], range: ['10.0.10.180', '10.0.10.199'] }),
    pol('Phones', 1, { conditions: [cond('vendorClass', 'EQ', 'VoIP-Phone')], range: ['10.0.10.200', '10.0.10.204'] })]);
  const leases = [];
  for (let o = 10; o <= 179; o++) leases.push({ ip: '10.0.10.' + o });
  const r = L.evaluate(c, client(), leases);
  assert.equal(r.by, 'general');
  assert.equal(r.ip, '10.0.10.205');
  // a disabled policy's range is part of the general range again
  const d = cfgWith([pol('Phones', 1, { conditions: [cond('vendorClass', 'EQ', 'VoIP-Phone')], range: ['10.0.10.200', '10.0.10.204'] })]);
  assert.equal(L.evaluate(d, client(), leases).ip, '10.0.10.180');
  // a MAC-only match still takes the general range
  const s = end({ macPolicy: true, phonesPolicy: false, phones: 1, laptops: 0 });
  assert.deepEqual(by(s, 'phone1').matched, ['PhoneMACs']);
  assert.equal(by(s, 'phone1').by, 'general');
  assert.equal(by(s, 'phone1').ip, '10.0.10.10');
});

test('rule 3: server-level policies never give an address (they have no range); a reservation does', () => {
  const v = [cond('vendorClass', 'EQ', 'V')];
  const c = cfgWith([], [pol('G', 1, { conditions: v, range: ['10.0.10.150', '10.0.10.159'] })]);
  const r = L.evaluate(c, client({ vendorClass: 'V' }), []);
  assert.deepEqual(r.matched, ['G']);
  assert.equal(r.by, 'general');
  assert.equal(r.ip, '10.0.10.10');
  const res = cfgWith([pol('A', 1, { conditions: v, range: ['10.0.10.150', '10.0.10.159'] })]);
  res.scope.reservations = [{ mac: '02:00:00:00:00:01', ip: '10.0.10.40', options: {} }];
  const rr = L.evaluate(res, client({ vendorClass: 'V' }), []);
  assert.equal(rr.by, 'reservation');
  assert.equal(rr.ip, '10.0.10.40');
  // and the reserved address is never handed to anyone else
  const other = L.evaluate(res, client({ mac: '02-00-00-00-00-02' }), Array.from({ length: 30 }, (_, i) => ({ ip: '10.0.10.' + (10 + i) })));
  assert.equal(other.ip, '10.0.10.41');
});

test('rule 4: a full policy range passes on to the next matching policy, never to the general range', () => {
  const s = end({ phones: 6, laptops: 0 });
  assert.deepEqual(s.clients.slice(0, 5).map((c, i) => s.result[i].ip), ['10.0.10.200', '10.0.10.201', '10.0.10.202', '10.0.10.203', '10.0.10.204']);
  const r6 = by(s, 'phone6');
  assert.equal(r6.ip, null);
  assert.equal(r6.reason, 'rangeFull');
  assert.equal(r6.by, 'Phones');
  assert.equal(r6.lease, null);
  assert.equal(s.leases.length, 5, 'no lease recorded');
  assert.equal(s.free.general, 215);
  assert.equal(s.free.policies.Phones, 0);
  // the next matching policy with a range is tried
  const v = [cond('vendorClass', 'EQ', 'V')];
  const c = cfgWith([pol('A', 1, { conditions: v, range: ['10.0.10.150', '10.0.10.150'] }), pol('B', 2, { conditions: v, range: ['10.0.10.160', '10.0.10.169'] })]);
  const r = L.evaluate(c, client({ vendorClass: 'V' }), [{ ip: '10.0.10.150' }]);
  assert.deepEqual([r.ip, r.by, r.reason], ['10.0.10.160', 'B', null]);
  // all of them full: no address, although the general range has free ones
  const all = [{ ip: '10.0.10.150' }].concat(Array.from({ length: 10 }, (_, i) => ({ ip: '10.0.10.' + (160 + i) })));
  const rf = L.evaluate(c, client({ vendorClass: 'V' }), all);
  assert.deepEqual([rf.ip, rf.by, rf.reason], [null, 'A', 'rangeFull']);
  // the general range can run out too
  const g = cfgWith([], [], {});
  g.scope.range = ['10.0.10.10', '10.0.10.11'];
  const rg = L.evaluate(g, client(), [{ ip: '10.0.10.10' }, { ip: '10.0.10.11' }]);
  assert.deepEqual([rg.ip, rg.reason, rg.by], [null, 'poolFull', 'general']);
});

// ── rules 5 and 6: options ──

test('rule 5: a client gets the options of every policy it matches', () => {
  const r = by(end({ macPolicy: true, phones: 1, laptops: 0 }), 'phone1');
  assert.deepEqual(r.matched, ['Phones', 'PhoneMACs']);
  assert.equal(opt(r, '066').value, '10.0.0.66');
  assert.equal(opt(r, '066').policy, 'Phones');
  assert.equal(opt(r, '051').value, L.DAY);
  assert.equal(opt(r, '051').policy, 'PhoneMACs');
  assert.equal(r.lease, L.DAY);
});

test('rule 6: precedence per option, server < scope < server policy < scope policy < reservation', () => {
  const v = [cond('vendorClass', 'EQ', 'V')];
  const c = cfgWith([pol('SP', 1, { conditions: v, options: { '003': 'sp', '006': 'sp', '015': 'sp' } })],
    [pol('GP', 1, { conditions: v, options: { '003': 'gp', '006': 'gp', '015': 'gp', '066': 'gp' } })]);
  c.serverOptions = { '003': 'server', '006': 'server', '015': 'server', '066': 'server', '051': 1 };
  c.scope.options = { '003': 'scope', '006': 'scope', '066': 'scope', '051': 2 };
  c.scope.reservations = [{ mac: '02-00-00-00-00-01', ip: '10.0.10.40', options: { '003': 'res' } }];
  const r = L.evaluate(c, client({ vendorClass: 'V' }), []);
  assert.deepEqual([opt(r, '003').value, opt(r, '003').level], ['res', 'reservation']);
  assert.deepEqual(opt(r, '003').overridden.map((o) => o.value), ['sp', 'gp', 'scope', 'server']);
  assert.deepEqual([opt(r, '006').value, opt(r, '006').level, opt(r, '006').policy], ['sp', 'scopePolicy', 'SP']);
  assert.deepEqual([opt(r, '015').value, opt(r, '015').level], ['sp', 'scopePolicy'], 'a scope policy beats the server policy');
  assert.deepEqual([opt(r, '066').value, opt(r, '066').level, opt(r, '066').policy], ['gp', 'serverPolicy', 'GP'], 'a server policy beats the scope and the server');
  assert.deepEqual([opt(r, '051').value, opt(r, '051').level], [2, 'scope'], 'scope beats server');
  // an option set nowhere is not sent
  c.serverOptions = {};
  c.scope.options = {};
  assert.equal(opt(L.evaluate(c, client({ vendorClass: 'nope' }), []), '051').value, null);
});

test('rule 6: the guest policy beats the server for 006 and the scope for 051', () => {
  const r = by(end({ guestPolicy: true, phones: 0, laptops: 2, extra: 'guest' }), 'guest');
  assert.equal(r.ip, '10.0.10.180');
  assert.deepEqual([opt(r, '006').value, opt(r, '006').policy], ['203.0.113.53', 'Guests']);
  assert.deepEqual(opt(r, '006').overridden, [{ level: 'server', policy: null, value: '10.0.0.10' }]);
  assert.deepEqual([opt(r, '051').value, opt(r, '051').policy], [2 * L.HOUR, 'Guests']);
  assert.deepEqual(opt(r, '051').overridden, [{ level: 'scope', policy: null, value: L.LEASE }]);
  assert.deepEqual([opt(r, '015').value, opt(r, '015').level], ['corp.example', 'server']);
});

// ── rule 7: who sets the classes ──

test('rule 7: classes come from the client; serving it never changes them, and only a client with the class matches', () => {
  const p = P({ guestPolicy: true, phones: 1, laptops: 1, extra: 'guest' });
  const s0 = L.initial(p);
  const s = kit.stateAt(L, p, L.steps(p));
  assert.deepEqual(s.clients, s0.clients);
  assert.deepEqual(s.clients.map((c) => [c.vendorClass, c.userClass]), [['VoIP-Phone', null], ['MSFT 5.0', null], ['MSFT 5.0', 'Guests']]);
  assert.equal(by(s, 'laptop1').by, 'general', 'the same laptop without the user class is not a guest');
  assert.equal(by(s, 'guest').by, 'Guests');
});

// ── presets ──

test('preset phones-by-vendor: phones .200–.202 with 066, laptops .10 and .11 without', () => {
  const s = end(L.presets[0].params);
  assert.equal(L.steps(P(L.presets[0].params)), 5);
  assert.deepEqual(s.result.map((r) => r.ip), ['10.0.10.200', '10.0.10.201', '10.0.10.202', '10.0.10.10', '10.0.10.11']);
  assert.deepEqual(s.result.map((r) => opt(r, '066').value), ['10.0.0.66', '10.0.0.66', '10.0.0.66', null, null]);
  assert.deepEqual(s.leases.map((l) => l.policy), ['Phones', 'Phones', 'Phones', 'general', 'general']);
});

test('preset two-policies-order: options merge; the order does not change the address or the lease', () => {
  for (const swapOrder of [false, true]) {
    const p = Object.assign({}, L.presets[1].params, { swapOrder });
    assert.equal(L.steps(P(p)), 4);
    const s = end(p);
    const r = by(s, 'phone1');
    assert.equal(r.matched.length, 2);
    assert.deepEqual([r.ip, r.by, opt(r, '066').value, r.lease], ['10.0.10.200', 'Phones', '10.0.0.66', L.DAY]);
    assert.deepEqual(s.result.map((x) => x.ip), ['10.0.10.200', '10.0.10.201', '10.0.10.10', '10.0.10.11']);
    assert.deepEqual(s.result.map((x) => x.lease), [L.DAY, L.DAY, L.LEASE, L.LEASE]);
  }
});

test('preset range-full: 6 steps; phone 6 gets no offer while 215 are free elsewhere', () => {
  assert.equal(L.steps(P(L.presets[2].params)), 6);
  const s = end(L.presets[2].params);
  assert.equal(s.result[5].ip, null);
  assert.equal(s.free.general, 215);
});

test('preset guests: 3 steps; the guest gets .180, DNS 203.0.113.53 and 2 h', () => {
  assert.equal(L.steps(P(L.presets[3].params)), 3);
  const s = end(L.presets[3].params);
  assert.deepEqual(s.result.map((r) => r.ip), ['10.0.10.10', '10.0.10.11', '10.0.10.180']);
  assert.equal(s.result[2].lease, 2 * L.HOUR);
});

test('preset no-match: 3 steps; the printer gets .12 and only scope and server options', () => {
  assert.equal(L.steps(P(L.presets[4].params)), 3);
  const s = end(L.presets[4].params);
  const r = by(s, 'printer');
  assert.deepEqual([r.ip, r.by, r.matched.length], ['10.0.10.12', 'general', 0]);
  assert.ok(r.rows.length === 2 && r.rows.every((x) => !x.hit), 'both policies evaluated, neither matched');
  assert.deepEqual(r.options.filter((o) => o.value !== null).map((o) => o.level), ['scope', 'server', 'server', 'scope']);
});

test('SPEC §1 numbers: lease 8 days, policy leases 1 day and 2 h, range sizes, the general range outside every policy range', () => {
  assert.equal(L.LEASE, 691200);
  assert.equal(L.DAY, 86400);
  assert.equal(2 * L.HOUR, 7200);
  const c = L.config(P({ phonesPolicy: true, macPolicy: true, guestPolicy: true }));
  const by = (n) => c.scope.policies.find((x) => x.name === n);
  assert.deepEqual(by('Phones').range, ['10.0.10.200', '10.0.10.204']);
  assert.equal(L.sizeOf(by('Phones').range), 5);
  assert.deepEqual(by('Guests').range, ['10.0.10.180', '10.0.10.199']);
  assert.equal(L.sizeOf(by('Guests').range), 20);
  assert.equal(by('PhoneMACs').range, null);
  assert.deepEqual(by('PhoneMACs').options, { '051': 86400 });
  assert.deepEqual(by('Guests').options, { '006': '203.0.113.53', '051': 7200 });
  assert.deepEqual(c.scope.range, ['10.0.10.10', '10.0.10.229']);
  assert.equal(L.initial(L.defaults).free.general, 215, '220 minus the Phones range');
  assert.equal(L.initial(P({ guestPolicy: true })).free.general, 195, 'minus the Guests range too');
  assert.equal(L.initial(P({ phonesPolicy: false })).free.general, 220);
});

test('step bookkeeping: cur, result null until served, the lease record', () => {
  const p = L.defaults;
  const s0 = L.initial(p);
  assert.equal(s0.cur, -1);
  assert.ok(s0.result.length === 5 && s0.result.every((x) => x === null));
  let s = s0;
  for (let n = 1; n <= L.steps(p); n++) {
    s = L.step(s, n, p);
    assert.equal(s.cur, n - 1);
    assert.ok(s.result.slice(0, n).every((x) => x !== null) && s.result.slice(n).every((x) => x === null));
  }
  assert.deepEqual(s.leases[0], { name: 'phone1', mac: '02-AB-CD-10-00-01', ip: '10.0.10.200', policy: 'Phones', lease: 691200 });
  assert.deepEqual(s.leases[3], { name: 'laptop1', mac: '02-5A-11-20-00-01', ip: '10.0.10.10', policy: 'general', lease: 691200 });
  const g = end(L.presets[3].params);
  assert.deepEqual(g.leases[2], { name: 'guest', mac: '02-5A-11-30-00-01', ip: '10.0.10.180', policy: 'Guests', lease: 7200 });
});

test('steps: one per client; clients in order phones, laptops, extra', () => {
  assert.equal(L.steps(L.defaults), 5);
  assert.equal(L.steps(P({ phones: 8, laptops: 5, extra: 'guest' })), 14);
  assert.equal(L.steps(P({ phones: 0, laptops: 0 })), 0);
  assert.deepEqual(L.clientsOf(P({ phones: 1, laptops: 1, extra: 'printer' })).map((c) => c.name), ['phone1', 'laptop1', 'printer']);
  assert.equal(L.clientsOf(P({ phones: 8 }))[7].mac, '02-AB-CD-10-00-08');
  assert.ok(L.clientsOf(P({ laptops: 5, extra: 'guest' })).every((c) => !/^02-AB-CD/.test(c.mac) || c.kind === 'phone'), 'only phones carry the phone maker\'s prefix');
  // every address the model hands out is in the scope's subnet and range
  const s = end({ phones: 8, laptops: 5, extra: 'guest', guestPolicy: true, macPolicy: true });
  for (const l of s.leases) { assert.ok(L.inSubnet(l.ip, s.scope.subnet)); assert.ok(L.inRange(l.ip, s.scope.range)); }
  assert.equal(new Set(s.leases.map((l) => l.ip)).size, s.leases.length, 'no address twice');
});

// ── generic checks every sim keeps ──

const VARIANTS = [L.defaults].concat(L.presets.map((x) => P(x.params)), [P({ phones: 8, laptops: 5, extra: 'guest', guestPolicy: true, macPolicy: true, swapOrder: true })]);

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
  const p = P({ guestPolicy: true, extra: 'guest' });
  let s = L.initial(p);
  for (let n = 1; n <= L.steps(p); n++) {
    const copy = structuredClone(s);
    const next = L.step(s, n, p);
    assert.deepEqual(s, copy);
    s = next;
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
