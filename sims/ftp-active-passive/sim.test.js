// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for ftp-active-passive's model (SPEC.md). Run: node --test sims/ftp-active-passive/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, logic.steps);
const rows = (s, n) => s.log.filter((m) => n === undefined || m.n === n);
const ep = (ip, port) => ({ ip, port });

// ── tie-breaks first ──

test('tie-break: outside ports are the lowest free from 61000, in the order the entries are made', () => {
  assert.deepEqual(at({}, 1).nat.map((r) => r.outside.port), [61000]);
  assert.deepEqual(end({ mode: 'passive' }).nat.map((r) => [r.inside.port, r.outside.port]), [[50001, 61000], [50002, 61001]]);
  assert.deepEqual(end({ natHelper: true }).nat.map((r) => [r.inside.port, r.outside.port]), [[50001, 61000], [50000, 61001]]);
  // freePort fills a hole first
  const t = [{ outside: ep('203.0.113.5', 61000) }, { outside: ep('203.0.113.5', 61002) }];
  assert.equal(logic.freePort(t, '203.0.113.5', 61000), 61001);
  assert.equal(logic.freePort(t, '203.0.113.6', 61000), 61000);
});

test('tie-break: the helper acts only in active mode on a readable control connection', () => {
  assert.equal(logic.helperActs(P({ natHelper: true })), true);
  assert.equal(logic.helperActs(P({ natHelper: true, ftps: true })), false);
  assert.equal(logic.helperActs(P({ natHelper: true, mode: 'passive' })), false);
  assert.equal(logic.helperActs(P({ natHelper: false })), false);
  // in passive mode the helper changes nothing
  assert.deepEqual(end({ mode: 'passive', natHelper: true }).nat, end({ mode: 'passive' }).nat);
  assert.deepEqual(end({ mode: 'passive', natHelper: true }).log, end({ mode: 'passive' }).log);
});

test('tie-break: the server firewall matters only for passive; active with the helper works with the range closed', () => {
  assert.equal(end({ natHelper: true, serverPassiveRangeOpen: false }).result, 'ok');
  assert.equal(end({ serverPassiveRangeOpen: false }).data.why, 'private');
});

test('tie-break: in active mode the private address is the reason given first, the outside lookup is shown too', () => {
  const s = at({}, 4);
  assert.equal(s.data.why, 'private');
  assert.deepEqual(s.inbound, { dst: ep('203.0.113.5', 50000), row: -1, to: null, hypothetical: true });
});

test('tie-break: the control connection stays up after a failed data connection; 425 in active, nothing more in passive', () => {
  const a = end({});
  assert.equal(a.control.up, true);
  assert.equal(a.control.lastReply, '425');
  const p = end({ mode: 'passive', serverPassiveRangeOpen: false });
  assert.equal(p.control.up, true);
  assert.deepEqual(rows(p, 5).map((m) => m.kind + ':' + (m.note || m.text)), ['note:timeout']);
  assert.ok(!p.log.some((m) => m.text === 'LIST'), 'no LIST without a data connection');
});

// ── rules ──

test('rule 1: a control connection to port 21 and a separate data connection', () => {
  const s = end({ mode: 'passive' });
  const syns = s.log.filter((m) => m.kind === 'syn');
  assert.deepEqual(syns.filter((m) => m.conn === 'control').map((m) => m.dst.port), [21, 21]);
  assert.deepEqual(syns.filter((m) => m.conn === 'data').map((m) => m.dst.port), [30000, 30000]);
  assert.equal(s.log.filter((m) => m.kind === 'listing' && m.conn === 'data').length, 1);
  assert.equal(at({}, 1).control.up, true);
  assert.equal(at({}, 0).control.up, false);
});

test('rule 2: active: PORT carries the client address and p1 × 256 + p2; the server opens from port 20', () => {
  assert.equal(logic.encodeHostPort(ep('192.168.1.10', 50000)), '192,168,1,10,195,80');
  assert.deepEqual(logic.decodeHostPort('192,168,1,10,195,80'), ep('192.168.1.10', 50000));
  assert.deepEqual(logic.decodeHostPort('203,0,113,5,238,73'), ep('203.0.113.5', 61001));
  const s = at({}, 4);
  assert.equal(s.portCmd.cmd, 'PORT');
  assert.equal(s.control.lastCmd, 'LIST');
  assert.equal(rows(s, 3)[0].text, 'PORT 192,168,1,10,195,80');
  assert.equal(s.data.opener, 'S');
  assert.deepEqual(s.data.from, ep('198.51.100.20', 20));
  assert.deepEqual(s.data.to, ep('192.168.1.10', 50000));
});

test('rule 3: passive: PASV, 227 with the server address and port, and the client opens', () => {
  assert.equal(logic.encodeHostPort(ep('198.51.100.20', 30000)), '198,51,100,20,117,48');
  const s = at({ mode: 'passive' }, 4);
  assert.deepEqual(rows(s, 3).map((m) => m.text), ['PASV', '227 (198,51,100,20,117,48)']);
  assert.equal(s.data.opener, 'C');
  assert.deepEqual(s.data.to, ep('198.51.100.20', 30000));
});

test('rule 4: NAT: an outbound connection makes an entry, an inbound one needs it', () => {
  const s = at({}, 1);
  assert.deepEqual(s.nat[0].inside, ep('192.168.1.10', 50001));
  assert.deepEqual(s.nat[0].outside, ep('203.0.113.5', 61000));
  assert.deepEqual(s.nat[0].dest, ep('198.51.100.20', 21));
  assert.deepEqual(rows(s, 1)[1].src, ep('203.0.113.5', 61000));
  const back = logic.translateIn(s.nat, { src: ep('198.51.100.20', 21), dst: ep('203.0.113.5', 61000) });
  assert.deepEqual(back.out.dst, ep('192.168.1.10', 50001));
  assert.equal(logic.translateIn(s.nat, { src: ep('198.51.100.20', 20), dst: ep('203.0.113.5', 50000) }).row, -1);
  // the same connection again reuses its entry; the input table is not changed
  const t0 = structuredClone(s.nat);
  const again = logic.translateOut(s.nat, '203.0.113.5', { src: ep('192.168.1.10', 50001), dst: ep('198.51.100.20', 21) });
  assert.equal(again.outcome, 'reuse');
  assert.equal(again.table.length, 1);
  assert.deepEqual(s.nat, t0);
});

test('rule 5: active through NAT fails twice over; passive works', () => {
  assert.equal(logic.isPrivate('192.168.1.10'), true);
  assert.equal(logic.isPrivate('172.16.0.1'), true);
  assert.equal(logic.isPrivate('172.32.0.1'), false);
  assert.equal(logic.isPrivate('10.1.2.3'), true);
  assert.equal(logic.isPrivate('203.0.113.5'), false);
  const a = end({});
  assert.equal(a.result, 'fail');
  assert.equal(a.data.ok, false);
  assert.equal(a.data.why, 'private');
  assert.equal(a.inbound.row, -1);
  assert.equal(rows(a, 4)[1].drop, true);
  const p = end({ mode: 'passive' });
  assert.equal(p.result, 'ok');
  assert.deepEqual(rows(p, 5).map((m) => m.text || m.kind), ['LIST', '150', 'listing', '226']);
});

test('rule 6: the helper rewrites PORT and makes the entry; with FTPS it cannot', () => {
  const h = at({ natHelper: true }, 4);
  assert.equal(h.portCmd.rewritten, true);
  assert.deepEqual(rows(h, 3).map((m) => [m.from, m.to, m.text]),
    [['C', 'R', 'PORT 192,168,1,10,195,80'], ['R', 'S', 'PORT 203,0,113,5,238,73'], ['S', 'C', '200']]);
  assert.deepEqual(h.nat[1], { inside: ep('192.168.1.10', 50000), outside: ep('203.0.113.5', 61001), dest: ep('198.51.100.20', 20), by: 'helper', n: 3 });
  assert.equal(h.data.ok, true);
  assert.deepEqual(h.inbound, { dst: ep('203.0.113.5', 61001), row: 1, to: ep('192.168.1.10', 50000), hypothetical: false });
  assert.deepEqual(rows(h, 4).filter((m) => m.kind === 'syn').map((m) => [m.from, m.to, m.dst.ip + ':' + m.dst.port]),
    [['S', 'R', '203.0.113.5:61001'], ['R', 'C', '192.168.1.10:50000']]);
  assert.equal(end({ natHelper: true }).result, 'ok');

  const f = end({ natHelper: true, ftps: true });
  assert.equal(f.portCmd.rewritten, false);
  assert.equal(f.portCmd.helperBlind, true);
  assert.equal(f.nat.length, 1);
  assert.equal(f.result, 'fail');
  assert.ok(rows(f, 3).some((m) => m.kind === 'note' && m.note === 'blind'));
  assert.equal(end({ natHelper: true, ftps: true, mode: 'passive' }).result, 'ok');
});

test('rule 7: passive with the server range closed: entry made, SYN dropped at the server', () => {
  const s = end({ mode: 'passive', serverPassiveRangeOpen: false });
  assert.equal(s.nat.length, 2);
  assert.equal(s.data.ok, false);
  assert.equal(s.data.why, 'firewall');
  const syn = rows(s, 4).find((m) => m.from === 'R' && m.to === 'S');
  assert.equal(syn.lost, true);
  assert.equal(s.result, 'fail');
});

test('rule 8: USER and PASS are readable in plain FTP and locked with FTPS', () => {
  const plain = rows(at({}, 2), 2);
  assert.deepEqual(plain.map((m) => m.text), ['USER ana', '331', 'PASS tajna', '230']);
  assert.ok(plain.every((m) => m.lock === false));
  assert.equal(plain[2].secret, true);
  const enc = rows(at({ ftps: true }, 2), 2);
  assert.equal(enc[0].kind, 'note');
  assert.ok(enc.filter((m) => m.conn === 'control').every((m) => m.lock === true));
});

test('what the page draws: outside hop, reply codes, who made each entry, note lanes, the dropped SYN', () => {
  // the outside hop of every outbound SYN carries the translated source
  const p = at({ mode: 'passive' }, 4);
  assert.deepEqual(rows(p, 4).map((m) => [m.from, m.to, m.src.ip + ':' + m.src.port]),
    [['C', 'R', '192.168.1.10:50002'], ['R', 'S', '203.0.113.5:61001']]);
  assert.deepEqual(rows(p, 1).filter((m) => m.kind === 'syn').map((m) => m.src.port), [50001, 61000]);
  assert.deepEqual(rows(p, 1).filter((m) => m.kind === 'reply').map((m) => m.text), ['220']);
  assert.deepEqual(rows(end({}), 3).map((m) => m.text), ['PORT 192,168,1,10,195,80', '200']);
  assert.deepEqual(end({}).log.filter((m) => m.kind === 'reply').map((m) => m.text), ['220', '331', '230', '200', '425']);
  assert.deepEqual(end({ mode: 'passive' }).log.filter((m) => m.kind === 'reply').map((m) => m.text),
    ['220', '331', '230', '227 (198,51,100,20,117,48)', '150', '226']);
  assert.deepEqual(end({ mode: 'passive' }).nat.map((r) => r.by), ['control', 'data']);
  assert.deepEqual(end({ natHelper: true }).nat.map((r) => r.by), ['control', 'helper']);
  // notes sit on the lane they concern
  const notes = (s) => s.log.filter((m) => m.kind === 'note').map((m) => m.note + '@' + m.lane);
  assert.deepEqual(notes(end({ natHelper: true, ftps: true })), ['tls@C', 'blind@R', 'timeout@S']);
  assert.deepEqual(notes(end({ mode: 'passive', serverPassiveRangeOpen: false })), ['timeout@C']);
  // the helper is blind only when it is on; FTPS alone has no helper note
  assert.equal(end({ ftps: true }).portCmd.helperBlind, false);
  assert.deepEqual(notes(end({ ftps: true })), ['tls@C', 'timeout@S']);
  // the lost SYN to a private address runs from the server towards the client
  const drop = rows(end({}), 4)[1];
  assert.deepEqual([drop.from, drop.to, drop.drop, drop.conn], ['S', 'C', true, 'data']);
  // only PASS is marked secret
  assert.deepEqual(end({}).log.filter((m) => m.secret).map((m) => m.text), ['PASS tajna']);
  // FTPS: the 220 greeting is in clear, TLS starts at step 2 (RFC 4217 §4)
  assert.equal(rows(end({ ftps: true }), 1).find((m) => m.text === '220').lock, false);
});

test('"changed this step" names exactly what step n changed', () => {
  const want = { 1: ['table', 'control'], 2: ['control'], 3: ['port'], 4: ['data'], 5: ['result'] };
  for (let n = 1; n <= 5; n++) assert.deepEqual(at({}, n).changed, want[n], 'active step ' + n);
  assert.deepEqual(at({ natHelper: true }, 3).changed, ['table', 'port']);
  assert.deepEqual(at({ mode: 'passive' }, 4).changed, ['table', 'data']);
  assert.deepEqual(at({}, 0).changed, []);
});

test('NAT and host-port edge cases', () => {
  const t = at({}, 1).nat;
  // reuse needs the same inside socket and the same remote end
  assert.equal(logic.translateOut(t, '203.0.113.5', { src: ep('192.168.1.10', 50001), dst: ep('198.51.100.20', 20) }).outcome, 'new');
  assert.equal(logic.translateOut(t, '203.0.113.5', { src: ep('192.168.1.11', 50001), dst: ep('198.51.100.20', 21) }).outcome, 'new');
  assert.equal(logic.translateOut(t, '203.0.113.5', { src: ep('192.168.1.10', 50009), dst: ep('198.51.100.20', 21) }).outcome, 'new');
  // inbound needs the outside address and the port
  assert.equal(logic.translateIn(t, { src: null, dst: ep('203.0.113.6', 61000) }).row, -1);
  assert.equal(logic.translateIn(t, { src: null, dst: ep('203.0.113.5', 61001) }).row, -1);
  assert.equal(logic.isPrivate('172.31.255.1'), true);
  assert.equal(logic.isPrivate('172.15.0.1'), false);
  assert.equal(logic.isPrivate('192.169.0.1'), false);
  assert.equal(logic.encodeHostPort(ep('10.0.0.1', 255)), '10,0,0,1,0,255');
  assert.equal(logic.encodeHostPort(ep('10.0.0.1', 50100)), '10,0,0,1,195,180');
  assert.deepEqual(logic.decodeHostPort('10,0,0,1,195,180'), ep('10.0.0.1', 50100));
  // after the rewrite the server got the rewritten PORT
  assert.equal(at({ natHelper: true }, 3).control.lastCmd, 'PORT 203,0,113,5,238,73');
});

test('presets: every preset takes five steps and ends as SPEC.md says', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const want = {
    'active-through-nat': 'fail', 'passive-through-nat': 'ok', 'active-with-helper': 'ok',
    'helper-vs-ftps': 'fail', 'server-firewall': 'fail'
  };
  for (const id of Object.keys(want)) {
    const m = html.match(new RegExp("id: '" + id + "'[^}]*params: \\{([^}]*)\\}"));
    assert.ok(m, 'preset ' + id + ' in the page');
    const params = Function('return {' + m[1] + '}')();
    assert.equal(end(params).result, want[id], id);
  }
});

// ── generic checks every sim keeps ──

const ALL = [];
for (const mode of ['active', 'passive']) for (const natHelper of [false, true]) for (const ftps of [false, true])
  for (const serverPassiveRangeOpen of [false, true]) ALL.push({ mode, natHelper, ftps, serverPassiveRangeOpen });

test('state is JSON-safe at every step', () => {
  for (const over of ALL) for (let n = 0; n <= logic.steps; n++) {
    const s = at(over, n);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});

test('every step adds rows, and only the rows of that step are new', () => {
  for (const over of ALL) for (let n = 1; n <= logic.steps; n++) {
    const s = at(over, n), prev = at(over, n - 1);
    assert.ok(rows(s, n).length > 0, JSON.stringify(over) + ' step ' + n);
    assert.deepEqual(s.log.slice(0, prev.log.length), prev.log);
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const over of ALL) {
    const p = P(over);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= logic.steps; n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = logic.steps; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ natHelper: true });
  const s0 = kit.stateAt(logic, p, 3);
  const copy = structuredClone(s0);
  logic.step(s0, 4, p);
  assert.deepEqual(s0, copy);
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is valid for the model', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps, 'meta.steps matches the model');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
});
