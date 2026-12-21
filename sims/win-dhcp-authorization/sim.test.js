// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-dhcp-authorization's model (rules and tie-breaks: SPEC.md). Run: node --test sims/win-dhcp-authorization/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const steps = (over) => logic.steps(P(over));
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, steps(over));
const rows = (over, n) => logic.rowsOf(at(over, n), n);
const srv = (s, id) => logic.server(s, id);
/** The step whose `last` matches. */
function stepWhere(over, pred) {
  const N = steps(over);
  for (let n = 1; n <= N; n++) { const s = at(over, n); if (pred(s.last, s)) return n; }
  return -1;
}
const PRESETS = {
  'unauthorized-silent': {},
  authorize: { authAt: 4 },
  'workgroup-detects': { wg1: true },
  'rogue-non-windows': { rogue: true },
  unauthorize: { unauthAt: 4 }
};

// ── tie-breaks first ──

test('tie-break (rule 6): ROGUE\'s offer arrives first, DHCP1\'s is late; the client takes ROGUE\'s', () => {
  const r = rows({ rogue: true }, 6);
  assert.deepEqual(r.map((x) => x.from), ['ROGUE', 'DHCP1']);
  assert.equal(r[0].re.C, 'takes');
  assert.equal(r[1].re.C, 'late');
  assert.equal(at({ rogue: true }, 6).client.chosen, 'ROGUE');
});

test('tie-break (rule 6): two serving Windows servers offer in the order DHCP1, DHCP2; both offer 10.0.10.100', () => {
  const r = rows({ dhcp2Authorized: true }, 6);
  assert.deepEqual(r.map((x) => [x.from, x.f.yiaddr]), [['DHCP1', '10.0.10.100'], ['DHCP2', '10.0.10.100']]);
  assert.equal(at({ dhcp2Authorized: true }, 6).client.chosen, 'DHCP1');
  // and WG1, serving because nobody named a domain, comes after them
  const s = at({ wg1: true, unauthAt: 0 }, steps({ wg1: true, unauthAt: 0 }));
  assert.equal(srv(s, 'WG1').serving, true);
});

test('tie-break (one step): checks at the same time go DHCP1, DHCP2, WG1, then the client', () => {
  const p = { wg1: true };
  const order = [];
  for (let n = 1; n <= steps(p); n++) { const l = at(p, n).last; if (l.did === 'ask' || l.did === 'inform' || l.did === 'discover') order.push(l.id || 'C'); }
  assert.deepEqual(order, ['DHCP1', 'DHCP2', 'WG1', 'C']);
});

test('tie-break (one step): a conversation under way finishes before an admin action lands', () => {
  // pressed at step 1 (DHCP1 has asked): AD answers first, then the action, at 0:00 (DHCP2's start is due at 0:00)
  assert.equal(at({ authAt: 1 }, 2).last.did, 'answer');
  assert.equal(at({ authAt: 1 }, 3).last.did, 'action');
  assert.equal(at({ authAt: 1 }, 3).t, 0);
  // pressed during the DORA (step 5, DISCOVER): offers, REQUEST, ACK go first
  assert.equal(at({ unauthAt: 5 }, 8).last.did, 'ack');
  assert.equal(at({ unauthAt: 5 }, 9).last.did, 'action');
});

test('tie-break (one step): an action lands at min(t + 10, the next timed event); both pressed: authorize first', () => {
  assert.equal(at({ authAt: 4 }, 5).t, 10);                 // next timed: the client at 0:30
  assert.equal(at({ authAt: 4, wg1: true }, 5).t, 0);       // next timed: WG1's start at 0:00
  assert.equal(at({ unauthAt: 8 }, 9).t, 40);               // after the ACK at 0:30: 0:40
  const both = { authAt: 4, unauthAt: 4 };
  assert.equal(at(both, 5).last.what, 'auth');
  assert.equal(at(both, 6).last.what, 'unauth');
});

// ── rules ──

test('rule 1: a domain member asks AD at start; listed → serves, not listed → silent with event 1046', () => {
  assert.equal(rows({}, 1)[0].type, 'ASK');
  assert.deepEqual(rows({}, 1)[0].to, ['AD']);
  assert.equal(srv(at({}, 1), 'DHCP1').serving, false, 'not serving before the answer');
  const s2 = at({}, 2), s4 = at({}, 4);
  assert.equal(rows({}, 2)[0].type, 'LISTED');
  assert.deepEqual([srv(s2, 'DHCP1').serving, srv(s2, 'DHCP1').auth, srv(s2, 'DHCP1').event], [true, 'yes', null]);
  assert.equal(rows({}, 4)[0].type, 'NOTLISTED');
  assert.deepEqual([srv(s4, 'DHCP2').serving, srv(s4, 'DHCP2').auth, srv(s4, 'DHCP2').event], [false, 'no', 1046]);
  // a silent server answers no DISCOVER
  assert.equal(rows({}, 5)[0].re.DHCP2, 'silent');
  assert.deepEqual(rows({}, 6).map((x) => x.from), ['DHCP1']);
  // listed from the start: DHCP2 serves
  assert.equal(srv(at({ dhcp2Authorized: true }, 4), 'DHCP2').serving, true);
});

test('rule 1: periodic checks every 60 min; a check that changes nothing is folded', () => {
  assert.equal(logic.INTERVAL, 60);
  assert.equal(steps({}), 8, 'the 1:00 checks find the same: no step');
  const s = end({ authAt: 4 });
  assert.equal(srv(s, 'DHCP1').lastCheck, 60, 'DHCP1 checked at 1:00, folded');
  assert.ok(s.msgs.every((r) => !(r.from === 'DHCP1' && r.t === 60)), 'no row for DHCP1\'s routine check');
});

test('rule 3: WG1 broadcasts DHCPINFORM; an answer naming a domain stops it with event 1047', () => {
  const p = { wg1: true };
  assert.equal(rows(p, 5)[0].type, 'INFORM');
  assert.deepEqual(rows(p, 5)[0].to, ['DHCP1', 'DHCP2']);
  const r6 = rows(p, 6);
  assert.deepEqual(r6.map((x) => x.kind === 'msg' ? x.from + ':' + x.f.domain : x.what), ['DHCP1:corp.example', 'stops1047']);
  const w = srv(at(p, 6), 'WG1');
  assert.deepEqual([w.serving, w.auth, w.event], [false, 'found', 1047]);
  assert.equal(rows(p, 7)[0].re.WG1, 'stopped');
});

test('rule 3: a silent domain server does not answer DHCPINFORM; no domain answer → WG1 serves', () => {
  // DHCP1 removed before its start check: both domain servers silent, WG1 hears nothing and serves
  const p = { wg1: true, unauthAt: 0 };
  const n = stepWhere(p, (l) => l.did === 'informReplies');
  const r = rows(p, n);
  assert.deepEqual(r.map((x) => x.kind === 'note' ? x.what : x.type), ['servesNoAnswer']);
  const w = srv(at(p, n), 'WG1');
  assert.deepEqual([w.serving, w.auth, w.event], [true, 'none', null]);
  // and the client then gets WG1's offer
  assert.equal(end(p).client.lease.server, 'WG1');
});

test('rule 3: what counts is a server that serves, not one that is listed (removed but not yet checked still answers)', () => {
  const p = { wg1: true, unauthAt: 1 };      // DHCP1 removed at 0:00, still serving until 1:00
  const n = stepWhere(p, (l) => l.did === 'informReplies');
  assert.equal(at(p, n).t, 0);
  assert.equal(srv(at(p, n), 'WG1').serving, false, 'DHCP1 still answers with its domain');
  assert.equal(srv(at({ rogue: true }, 0), 'ROGUE').scope, '192.168.88.0/24');
});

test('rule 3: WG1 checks again every 60 min and resumes when the domain server has gone silent', () => {
  const p = { wg1: true, unauthAt: 6 };
  const s = end(p);
  const last = s.msgs.filter((r) => r.t === 60);
  assert.deepEqual(last.map((r) => r.kind === 'note' ? r.what : r.from + ' ' + r.type),
    ['DHCP1 ASK', 'AD NOTLISTED', 'WG1 INFORM', 'servesNoAnswer']);
  assert.equal(srv(s, 'WG1').serving, true);
});

test('rule 4: unauthorizing takes effect at the next check, not at once', () => {
  const p = { unauthAt: 4 };
  const s5 = at(p, 5);
  assert.equal(s5.t, 10);
  assert.deepEqual(s5.ad.authorized, []);
  assert.equal(srv(s5, 'DHCP1').serving, true, 'still serving after the action');
  assert.equal(rows(p, 7)[0].from, 'DHCP1', 'DHCP1 still offers at 0:30');
  assert.equal(at(p, 9).client.lease.server, 'DHCP1');
  assert.equal(rows(p, 10)[0].type, 'ASK');
  assert.equal(at(p, 10).t, 60);
  const s = at(p, 11);
  assert.deepEqual([srv(s, 'DHCP1').serving, srv(s, 'DHCP1').event], [false, 1046]);
});

test('rule 4: authorizing takes effect at the next check, not at once', () => {
  const p = { authAt: 4 };
  const s5 = at(p, 5);
  assert.deepEqual(s5.ad.authorized, ['10.0.10.2', '10.0.10.3']);
  assert.equal(srv(s5, 'DHCP2').serving, false);
  assert.equal(srv(s5, 'DHCP2').auth, 'no', 'the server keeps what it last found');
  assert.equal(rows(p, 6)[0].re.DHCP2, 'silent', 'still silent at 0:30');
  assert.deepEqual([at(p, 10).t, rows(p, 10)[0].type, rows(p, 11)[0].type], [60, 'ASK', 'LISTED']);
  assert.equal(srv(at(p, 11), 'DHCP2').serving, true);
  // already listed: the button does nothing
  assert.equal(steps({ dhcp2Authorized: true, authAt: 4 }), steps({ dhcp2Authorized: true }));
});

test('rule 5: a server that isn\'t Windows never asks AD and offers whatever the AD list says', () => {
  for (const over of [{ rogue: true }, { rogue: true, unauthAt: 0 }, { rogue: true, dhcp2Authorized: true }]) {
    const s = end(over);
    assert.ok(s.msgs.every((r) => !(r.from === 'ROGUE' && r.type === 'ASK')));
    assert.equal(srv(s, 'ROGUE').serving, true);
    assert.equal(s.client.lease.server, 'ROGUE');
  }
  assert.equal(srv(at({ rogue: true }, 0), 'ROGUE').serving, true, 'serving from step 0');
});

test('rule 5: ROGUE answers DHCPINFORM without a domain; that alone does not stop WG1', () => {
  const p = { wg1: true, rogue: true, unauthAt: 0 };
  const n = stepWhere(p, (l) => l.did === 'informReplies');
  const r = rows(p, n);
  assert.deepEqual(r.map((x) => x.kind === 'note' ? x.what : x.from + ':' + x.f.domain), ['ROGUE:null', 'servesNoDomain']);
  assert.equal(srv(at(p, n), 'WG1').serving, true);
  // with DHCP1 serving, ROGUE's answer comes first and DHCP1's stops WG1
  const r2 = rows({ wg1: true, rogue: true }, 6);
  assert.deepEqual(r2.map((x) => x.kind === 'note' ? x.what : x.re.WG1), ['noDomain', 'domain', 'stops1047']);
});

test('rule 6: REQUEST names the chosen server; the others free their offers; ACK binds the client', () => {
  const p = { rogue: true };
  const req = rows(p, 7)[0];
  assert.equal(req.type, 'REQUEST');
  assert.equal(req.f.sid, '192.168.88.1');
  assert.deepEqual(req.re, { DHCP1: 'frees' });
  assert.equal(srv(at(p, 7), 'DHCP1').offer, null);
  const s = at(p, 8);
  assert.equal(s.client.state, 'BOUND');
  assert.deepEqual(s.client.lease, { addr: '192.168.88.23', gw: '192.168.88.1', server: 'ROGUE', net: '192.168.88.0/24' });
  assert.equal(rows(p, 8)[0].re.C, 'wrongNet');
  assert.deepEqual(at({}, 8).client.lease, { addr: '10.0.10.100', gw: '10.0.10.1', server: 'DHCP1', net: '10.0.10.0/24' });
});

test('rule 6: no serving server → no offer, the client stays without an address, the run ends', () => {
  const p = { unauthAt: 0 };
  const n = steps(p);
  const s = at(p, n);
  assert.equal(s.last.did, 'noOffer');
  assert.equal(s.client.state, 'INIT');
  assert.equal(s.client.lease, null);
});

test('rule 7: authorization does not protect the client: DHCP1 authorized and serving, the client still bound to ROGUE', () => {
  const s = end({ rogue: true });
  assert.equal(srv(s, 'DHCP1').serving, true);
  assert.equal(srv(s, 'DHCP1').auth, 'yes');
  assert.ok(!s.ad.authorized.includes('192.168.88.1'));
  assert.equal(s.client.lease.server, 'ROGUE');
});

test('state details: event cleared and check time kept when a server starts serving; offers freed at ACK', () => {
  const a = at({ authAt: 4 }, 11);
  assert.deepEqual([srv(a, 'DHCP2').event, srv(a, 'DHCP2').lastCheck], [null, 60]);
  const u = at({ unauthAt: 4 }, 11);
  assert.equal(srv(u, 'DHCP1').lastCheck, 60);
  for (const over of [{}, { rogue: true }, { dhcp2Authorized: true }]) {
    const s = end(over);
    assert.ok(s.servers.every((x) => x.offer === null), 'no offer left open: ' + JSON.stringify(over));
  }
  const s0 = at({ rogue: true, wg1: true }, 0);
  assert.deepEqual(s0.servers.map((x) => [x.id, x.started, x.serving, x.lastCheck]),
    [['DHCP1', false, false, null], ['DHCP2', false, false, null], ['WG1', false, false, null], ['ROGUE', true, true, null]]);
});

test('ROGUE hears every broadcast and is never marked silent', () => {
  const p = { rogue: true, wg1: true };
  const inf = at(p, 5).msgs.filter((r) => r.type === 'INFORM')[0];
  assert.deepEqual(inf.to, ['DHCP1', 'DHCP2', 'ROGUE']);
  assert.deepEqual(inf.re, { DHCP2: 'silent' });
  const dis = end(p).msgs.filter((r) => r.type === 'DISCOVER')[0];
  assert.deepEqual(dis.to, ['DHCP1', 'DHCP2', 'WG1', 'ROGUE']);
  assert.ok(!('ROGUE' in dis.re));
});

test('an action at 0:00 after a server started still reaches its 1:00 check; with nothing left an action lands at t + 10', () => {
  // unauthorize pressed at step 1: lands at 0:00 after DHCP1 is already serving; its check at 1:00 silences it
  const p = { unauthAt: 1 };
  assert.equal(at(p, 3).t, 0);
  assert.equal(steps(p), 11);
  assert.equal(srv(end(p), 'DHCP1').serving, false);
  // pressed at the last step of `authorize` (1:00, nothing timed left within the horizon): 1:10, and the 2:00 check follows
  const q = { authAt: 4, unauthAt: 11 };
  assert.equal(at(q, 12).t, 70);
  assert.equal(at(q, 12).lastAction, 70);
  assert.equal(srv(end(q), 'DHCP1').lastCheck, 120);
  assert.equal(srv(end(q), 'DHCP1').serving, false);
});

test('presets: the step counts and expected numbers in SPEC.md', () => {
  assert.deepEqual(Object.keys(PRESETS).map((k) => steps(PRESETS[k])), [8, 11, 10, 8, 11]);
  assert.equal(end({}).client.lease.addr, '10.0.10.100');
  assert.equal(end({ rogue: true }).client.lease.addr, '192.168.88.23');
  const a = end({ authAt: 4 });
  assert.equal(a.t, 60);
  assert.equal(srv(a, 'DHCP2').serving, true);
  const u = end({ unauthAt: 4 });
  assert.equal(srv(u, 'DHCP1').serving, false);
  assert.equal(u.client.lease.server, 'DHCP1', 'the client keeps its lease');
});

test('every combination ends within 20 steps, time never runs backwards, the end is stable', () => {
  for (const d2 of [false, true]) for (const wg1 of [false, true]) for (const rogue of [false, true]) {
    for (let a = -1; a <= 20; a += 3) for (let u = -1; u <= 20; u += 2) {
      const over = { dhcp2Authorized: d2, wg1, rogue, authAt: a, unauthAt: u };
      const n = steps(over);
      assert.ok(n >= 8 && n <= logic.MAX_STEPS, JSON.stringify(over));
      const s = at(over, n);
      let t = 0;
      for (const r of s.msgs) { assert.ok(r.t >= t, JSON.stringify(over)); t = r.t; }
      assert.ok(s.client.state === 'BOUND' || s.client.state === 'INIT' || n === logic.MAX_STEPS, JSON.stringify(over));
    }
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  const p = P({ wg1: true, rogue: true, authAt: 4, unauthAt: 4 });
  for (let n = 0; n <= logic.steps(p); n++) {
    const s = kit.stateAt(logic, p, n);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P({ wg1: true, rogue: true, unauthAt: 4 });
  const N = logic.steps(p);
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= N; n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = N; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P({ wg1: true, authAt: 0 });
  let s = logic.initial(p);
  for (let n = 1; n <= 6; n++) {
    const copy = structuredClone(s);
    const nx = logic.step(s, n, p);
    assert.deepEqual(s, copy);
    s = nx;
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is valid for the model and matches these tests', () => {
  const fs = require('node:fs'), path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults), 'meta.steps matches the model');
  const found = [...html.matchAll(/\{ id: '([\w-]+)', label: [^}]*params: (\{[^}]*\})/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(found.map((x) => x[0]), Object.keys(PRESETS));
  for (const [id, src] of found) {
    const params = Function('return ' + src)();
    for (const k of Object.keys(params)) assert.ok(k in logic.defaults, `preset ${id}: ${k} is a model param`);
    assert.deepEqual(params, PRESETS[id], `preset ${id} as in the tests`);
  }
  const sim = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(sim.steps, logic.steps(logic.defaults), 'sim.json steps matches the model');
});
