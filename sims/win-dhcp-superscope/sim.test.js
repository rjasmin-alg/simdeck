// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-dhcp-superscope: one per rule of SPEC.md, tie-breaks first, then every preset's expected numbers, then
// the template's generic checks. Run: node --test sims/win-dhcp-superscope/sim.test.js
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
const pc = (s, n) => s.clients[n - 1];
const scope = (s, id) => s.scopes.find((x) => x.id === id);
const withLeases = (sc, n) => Object.assign(sc, { leases: L.poolOf(sc).slice(0, n).map((ip, i) => ({ name: 'X' + i, mac: 'm' + i, ip })) });
const router = (secondaries) => ({ primary: '10.0.30.1/24', secondaries: secondaries || [], uplink: '10.0.0.1/24' });

// ── tie-breaks first ──

test('rule 3 tie-break: member order decides, not address order', () => {
  const a = L.scopes.A(), b = L.scopes.B();
  assert.equal(L.offerFor({ scopes: [a, b], superscope: ['A', 'B'] }, '10.0.30.1').ip, '10.0.30.10');
  assert.equal(L.offerFor({ scopes: [a, b], superscope: ['B', 'A'] }, '10.0.30.1').ip, '10.0.31.10', 'B first although A has lower free addresses');
  assert.deepEqual(L.scopesFor({ scopes: [a, b], superscope: ['B', 'A'] }, '10.0.30.1').map((x) => x.id), ['B', 'A']);
  // within a scope, the lowest free address
  const part = withLeases(L.scopes.A(), 2);
  part.leases.splice(0, 1);                       // .10 free again, .11 taken
  assert.equal(L.lowestFree(part), '10.0.30.10');
});

test('rule 1 tie-break: overlapping scopes are rejected, so one giaddr never picks two scopes', () => {
  assert.throws(() => L.validate({ scopes: [L.scopes.A(), L.scopes.W()] }), /overlapping scopes/);
  assert.throws(() => L.scopesFor({ scopes: [L.scopes.W(), L.scopes.B()] }, '10.0.30.1'), /overlapping scopes/);
  assert.throws(() => L.validate({ scopes: [L.scopes.A()], superscope: ['A', 'B'] }), /not a scope/);
  assert.doesNotThrow(() => L.validate({ scopes: [L.scopes.A(), L.scopes.B()], superscope: ['A', 'B'] }));
  // every param combination gives a valid configuration at every step
  for (const scopeB of [false, true]) for (const superscope of [false, true]) for (const secondary of [false, true]) for (const wide of [false, true]) {
    const p = P({ scopeB, superscope, secondary, wide, clients: 10 });
    assert.doesNotThrow(() => kit.stateAt(L, p, L.steps(p)));
  }
});

// ── rule 1: giaddr ──

test('rule 1: the relay writes its primary address, also with a secondary; the server picks the scope containing giaddr', () => {
  assert.equal(L.giaddrOf(router()), '10.0.30.1');
  assert.equal(L.giaddrOf(router(['10.0.31.1/24'])), '10.0.30.1');
  const s = end(L.presets[2].params);                      // secondary present
  assert.deepEqual(s.router.secondaries, ['10.0.31.1/24']);
  assert.equal(s.msgs.find((m) => m.from === 'R' && m.to === 'S').giaddr, '10.0.30.1');
  const cfg = { scopes: [L.scopes.A(), L.scopes.B()], superscope: null };
  assert.deepEqual(L.scopesFor(cfg, '10.0.30.1').map((x) => x.id), ['A']);
  assert.deepEqual(L.scopesFor(cfg, '10.0.31.1').map((x) => x.id), ['B'], 'a relay with primary 10.0.31.1 would pick B');
  assert.deepEqual(L.scopesFor(cfg, '10.0.40.1'), [], 'no scope for that giaddr');
  assert.equal(L.offerFor(cfg, '10.0.40.1'), null);
});

test('rule 1: the client\'s MAC plays no part in the choice of scope, with or without a superscope', () => {
  for (const over of [{ scopeB: true }, { scopeB: true, superscope: true, secondary: true }]) {
    const p = P(Object.assign({ clients: 8 }, over));
    const a = end(p);
    const s0 = L.initial(p);
    s0.clients = s0.clients.map((c, i) => Object.assign({}, c, { mac: '02-5A-31-00-00-0' + i }));  // MACs "from B"
    let s = s0;
    for (let n = 1; n <= L.steps(p); n++) s = L.step(s, n, p);
    assert.deepEqual(s.clients.map((c) => c.ip), a.clients.map((c) => c.ip));
  }
});

// ── rules 2 and 6: one scope per giaddr without a superscope ──

test('rule 6: a full scope and no superscope: no offer, the client has no address', () => {
  const s = end(L.presets[0].params);
  assert.deepEqual(s.clients.slice(0, 5).map((c) => c.ip), ['10.0.30.10', '10.0.30.11', '10.0.30.12', '10.0.30.13', '10.0.30.14']);
  assert.equal(pc(s, 6).ip, null);
  assert.equal(pc(s, 6).reachable, false);
  assert.equal(s.phase, 'noOffer');
  assert.deepEqual(s.msgs.map((m) => m.type), ['DISCOVER', 'DISCOVER', 'NOOFFER']);
  assert.deepEqual(s.msgs[2].scopes, ['A']);
  assert.equal(L.freeCount(scope(s, 'A')), 0);
});

test('rule 2: a second scope without a superscope is never used for this segment, even with the secondary', () => {
  for (const secondary of [false, true]) {
    const s = end(P({ scopeB: true, secondary, clients: 10 }));
    assert.equal(scope(s, 'B').leases.length, 0);
    assert.equal(L.freeCount(scope(s, 'B')), 5);
    assert.ok(s.clients.slice(5).every((c) => c.ip === null), 'PC6–PC10 get nothing');
    assert.deepEqual(s.msgs[2].scopes, ['A']);
  }
});

// ── rule 3: the superscope ──

test('rule 3: with a superscope the next member serves once the first is full; all full means no offer', () => {
  const s = end(P({ scopeB: true, superscope: true, secondary: true, clients: 10 }));
  assert.deepEqual(s.clients.map((c) => c.ip), ['10.0.30.10', '10.0.30.11', '10.0.30.12', '10.0.30.13', '10.0.30.14',
    '10.0.31.10', '10.0.31.11', '10.0.31.12', '10.0.31.13', '10.0.31.14']);
  assert.deepEqual(s.clients.map((c) => c.gw), Array(5).fill('10.0.30.1').concat(Array(5).fill('10.0.31.1')), 'option 003 of the scope leased from');
  assert.deepEqual(s.clients.map((c) => c.scope), Array(5).fill('A').concat(Array(5).fill('B')));
  const full = { scopes: [withLeases(L.scopes.A(), 5), withLeases(L.scopes.B(), 5)], superscope: ['A', 'B'] };
  assert.equal(L.offerFor(full, '10.0.30.1'), null);
  // while A has room, B is not used
  const s4 = end(P({ scopeB: true, superscope: true, clients: 4 }));
  assert.equal(scope(s4, 'B').leases.length, 0);
});

test('rule 3: the superscope is created only together with scope B; actions come when A is full', () => {
  assert.deepEqual(L.actionsOf(P({ superscope: true })), []);
  assert.deepEqual(L.actionsOf(P({ scopeB: true, superscope: true, secondary: true })), ['addScope', 'superscope', 'secondary']);
  assert.deepEqual(L.actionsOf(P({ scopeB: true, superscope: true, secondary: true, wide: true })), []);
  assert.deepEqual(L.plan(P({ scopeB: true, clients: 6 })).map((e) => e.kind === 'client' ? 'PC' + (e.i + 1) : e.action),
    ['PC1', 'PC2', 'PC3', 'PC4', 'PC5', 'addScope', 'PC6']);
  assert.deepEqual(L.plan(P({ secondary: true, clients: 2 })).map((e) => e.kind === 'client' ? 'PC' + (e.i + 1) : e.action),
    ['PC1', 'PC2', 'secondary'], 'fewer clients than A holds: the actions come last');
});

// ── rule 4: the gateway ──

test('rule 4: a client reaches the server network only if R1 has its gateway in its subnet', () => {
  const c = (ip, gw, prefix) => ({ ip, gw, prefix: prefix || 24 });
  assert.equal(L.reachable(router(), c('10.0.30.10', '10.0.30.1')), true);
  assert.equal(L.reachable(router(), c('10.0.31.10', '10.0.31.1')), false, 'nobody has 10.0.31.1');
  assert.equal(L.reachable(router(['10.0.31.1/24']), c('10.0.31.10', '10.0.31.1')), true);
  assert.equal(L.reachable(router(['10.0.31.1/24']), c('10.0.31.10', '10.0.30.1')), false, 'a gateway outside the client\'s subnet');
  assert.equal(L.reachable(router(), c('10.0.30.10', '10.0.30.254')), false, 'an address R1 does not have');
  assert.equal(L.reachable(router(), c(null, null)), false);
  const wide = { primary: '10.0.30.1/23', secondaries: [], uplink: '10.0.0.1/24' };
  assert.equal(L.reachable(wide, c('10.0.31.10', '10.0.30.1', 23)), true);
});

test('rule 4: hosts in different subnets on one switch talk only through R1; adding the secondary fixes served clients', () => {
  const a = { ip: '10.0.30.10', gw: '10.0.30.1', prefix: 24 }, b = { ip: '10.0.31.10', gw: '10.0.31.1', prefix: 24 };
  assert.equal(L.talkPath(router(), a, b), null);
  assert.equal(L.talkPath(router(['10.0.31.1/24']), a, b), 'router');
  assert.equal(L.talkPath(router(), a, { ip: '10.0.30.11', gw: '10.0.30.1', prefix: 24 }), 'direct');
  assert.equal(L.canTalk(router(), a, { ip: null }), false);
  // the plan puts the secondary before PC6; append it after PC7 by hand to see served clients recomputed
  const p = P({ scopeB: true, superscope: true, secondary: false, clients: 7 });
  let s = kit.stateAt(L, p, L.steps(p));
  assert.deepEqual(s.clients.map((x) => x.reachable), [true, true, true, true, true, false, false]);
  s = L.step(Object.assign({}, s, { plan: s.plan.concat([{ kind: 'admin', action: 'secondary' }]) }), L.steps(p) + 1);
  assert.deepEqual(s.clients.map((x) => x.reachable), Array(7).fill(true));
  assert.equal(s.phase, 'admin');
});

// ── rule 5: DHCPNAK ──

test('rule 5: a request for an address on the wrong network gets NAK; on the right one ACK with a record, else silence', () => {
  const alone = { scopes: [L.scopes.A(), L.scopes.B()], superscope: null };
  assert.equal(L.answerRequest(alone, '10.0.30.1', '10.0.31.12', 'm'), 'NAK');
  const sup = { scopes: [L.scopes.A(), L.scopes.B()], superscope: ['A', 'B'] };
  assert.equal(L.answerRequest(sup, '10.0.30.1', '10.0.31.12', 'm'), 'silent');
  sup.scopes[1].leases = [{ name: 'L', mac: 'm', ip: '10.0.31.12' }];
  assert.equal(L.answerRequest(sup, '10.0.30.1', '10.0.31.12', 'm'), 'ACK');
  assert.equal(L.answerRequest(sup, '10.0.30.1', '10.0.31.12', 'other'), 'NAK', 'leased to someone else');
  assert.equal(L.answerRequest(sup, '10.0.30.1', '10.0.40.5', 'm'), 'NAK');
  assert.equal(L.answerRequest({ scopes: [L.scopes.A()] }, '10.0.30.1', '10.0.31.12', 'm'), 'NAK', 'no scope B at all');
  assert.equal(L.answerRequest({ scopes: [L.scopes.W()] }, '10.0.30.1', '10.0.31.12', 'm'), 'silent', 'the /23 contains it');
});

// ── rule 7 and the presets ──

test('preset scope-full: 6 steps; PC6 no offer', () => {
  const p = P(L.presets[0].params);
  assert.equal(L.steps(p), 6);
  assert.equal(pc(end(p), 6).ip, null);
});

test('preset second-scope-alone: 7 steps; PC6 no offer; B unused', () => {
  const p = P(L.presets[1].params);
  assert.equal(L.steps(p), 7);
  const s = end(p);
  assert.equal(pc(s, 6).ip, null);
  assert.equal(scope(s, 'B').leases.length, 0);
  assert.equal(s.superscope, null);
});

test('preset superscope: 9 steps; PC6 10.0.31.10, gateway 10.0.31.1, reaches the server network and PC1 through R1', () => {
  const p = P(L.presets[2].params);
  assert.equal(L.steps(p), 9);
  const s = end(p);
  assert.deepEqual(s.superscope, ['A', 'B']);
  assert.deepEqual([pc(s, 6).ip, pc(s, 6).gw, pc(s, 6).prefix, pc(s, 6).reachable], ['10.0.31.10', '10.0.31.1', 24, true]);
  assert.equal(L.talkPath(s.router, pc(s, 6), pc(s, 1)), 'router');
  assert.deepEqual(s.msgs.map((m) => m.type), ['DISCOVER', 'DISCOVER', 'OFFER', 'OFFER', 'REQUEST', 'REQUEST', 'ACK', 'ACK', 'ARP']);
  assert.deepEqual(s.msgs[8], { type: 'ARP', from: 'C', to: 'R', ask: '10.0.31.1', answered: true });
  assert.deepEqual(s.took, { scope: 'B', ip: '10.0.31.10' });
});

test('preset no-secondary: 8 steps; PC6 has 10.0.31.10 and gateway 10.0.31.1, which nobody answers', () => {
  const p = P(L.presets[3].params);
  assert.equal(L.steps(p), 8);
  const s = end(p);
  assert.deepEqual([pc(s, 6).ip, pc(s, 6).gw, pc(s, 6).reachable], ['10.0.31.10', '10.0.31.1', false]);
  assert.equal(pc(s, 1).reachable, true);
  assert.equal(L.talkPath(s.router, pc(s, 6), pc(s, 1)), null, 'not even PC1 on the same switch');
  const s7 = end(Object.assign({}, L.presets[3].params, { clients: 7 }));
  assert.deepEqual([pc(s7, 6).reachable, pc(s7, 7).reachable], [false, false]);
  assert.equal(L.talkPath(s7.router, pc(s7, 6), pc(s7, 7)), 'direct', 'same subnet: directly, without R1');
  assert.equal(s.msgs[8].answered, false);
});

test('rule 7, preset better-fix: one /23 scope, 6 steps; PC6 10.0.31.10/23 with gateway 10.0.30.1, directly to PC1', () => {
  const p = P(L.presets[4].params);
  assert.equal(L.steps(p), 6);
  const s = end(p);
  assert.deepEqual(s.scopes.map((x) => x.subnet), ['10.0.30.0/23']);
  assert.equal(s.router.primary, '10.0.30.1/23');
  assert.deepEqual(s.clients.map((c) => c.ip), ['10.0.30.10', '10.0.30.11', '10.0.30.12', '10.0.30.13', '10.0.30.14', '10.0.31.10']);
  assert.deepEqual([pc(s, 6).gw, pc(s, 6).prefix, pc(s, 6).reachable], ['10.0.30.1', 23, true]);
  assert.equal(L.talkPath(s.router, pc(s, 6), pc(s, 1)), 'direct');
  assert.equal(s.superscope, null);
  // the other toggles are ignored in this mode
  assert.deepEqual(end(P({ wide: true, scopeB: true, superscope: true, secondary: true })).clients.map((c) => c.ip), s.clients.map((c) => c.ip));
  assert.equal(L.poolOf(L.scopes.W()).length, 10);
  assert.equal(pc(end(P({ wide: true, clients: 10 })), 10).ip, '10.0.31.14');
});

test('SPEC §1 numbers and the step counts', () => {
  assert.deepEqual(L.poolOf(L.scopes.A()), ['10.0.30.10', '10.0.30.11', '10.0.30.12', '10.0.30.13', '10.0.30.14']);
  assert.deepEqual(L.poolOf(L.scopes.B()), ['10.0.31.10', '10.0.31.11', '10.0.31.12', '10.0.31.13', '10.0.31.14']);
  assert.equal(L.SIZE_A, L.poolOf(L.scopes.A()).length);
  assert.deepEqual(L.iface('10.0.30.1/23'), { ip: '10.0.30.1', prefix: 23, subnet: '10.0.30.0/23' });
  assert.equal(L.inSubnet('10.0.31.10', '10.0.30.0/23'), true);
  assert.equal(L.inSubnet('10.0.31.10', '10.0.30.0/24'), false);
  assert.equal(L.steps(P({ clients: 1 })), 1);
  assert.equal(L.steps(P({ clients: 10, scopeB: true, superscope: true, secondary: true })), 13);
  assert.equal(L.steps(P({ clients: 99 })), 10, 'clients clamp to 10');
  const s0 = L.initial(L.defaults);
  assert.deepEqual([s0.phase, s0.cur, s0.msgs.length, s0.clients.length], ['start', null, 0, 6]);
  assert.equal(s0.clients[5].mac, '02-5A-30-00-00-06');
  assert.equal(L.initial(P({ clients: 10 })).clients[9].mac, '02-5A-30-00-00-0A');
});

test('admin steps: each adds one thing and serves nobody', () => {
  const p = P(L.presets[2].params);
  const s6 = kit.stateAt(L, p, 6), s7 = kit.stateAt(L, p, 7), s8 = kit.stateAt(L, p, 8);
  assert.deepEqual([s6.action, s6.scopes.length, s6.superscope, s6.cur, s6.took], ['addScope', 2, null, null, null]);
  assert.deepEqual(s6.msgs, [{ type: 'ADMIN', action: 'addScope' }]);
  assert.deepEqual([s7.action, s7.superscope], ['superscope', ['A', 'B']]);
  assert.deepEqual([s8.action, s8.router.secondaries], ['secondary', ['10.0.31.1/24']]);
  assert.deepEqual(s8.clients, s6.clients.map((c) => Object.assign({}, c)));
});

// ── generic checks every sim keeps ──

const VARIANTS = [L.defaults].concat(L.presets.map((x) => P(x.params)), [P({ scopeB: true, superscope: true, secondary: true, clients: 10 }), P({ clients: 1, secondary: true })]);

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
  const p = P(L.presets[2].params);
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
