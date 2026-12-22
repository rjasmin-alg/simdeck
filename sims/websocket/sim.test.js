// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for websocket's model (SPEC.md). Run: node --test sims/websocket/
// Tie-breaks first, then rules 1–8, the presets' numbers, then the template's generic block.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const last = (over) => { const p = P(over); return kit.stateAt(logic, p, logic.steps(p)); };
const at = (over, n) => kit.stateAt(logic, P(over), n);
const hexs = (bytes) => logic.hex(bytes).replace(/(..)(?!$)/g, '$1 ');
const REQ = (headers, extra) => Object.assign({ dir: 'req', method: 'GET', target: '/chat', version: 'HTTP/1.1', headers, body: '' }, extra);
const GOOD = [['Host', 'chat.example'], ['Upgrade', 'websocket'], ['Connection', 'Upgrade'],
  ['Sec-WebSocket-Key', 'dGhlIHNhbXBsZSBub25jZQ=='], ['Origin', 'http://chat.example'], ['Sec-WebSocket-Version', '13']];
const without = (name) => GOOD.filter((f) => f[0] !== name);
const swap = (name, value) => GOOD.map((f) => (f[0] === name ? [name, value] : f));

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const PRESETS = {
  'rfc-handshake': { version: '13', missingUpgrade: false, key: 'rfc', script: '' },
  'server-push': { version: '13', missingUpgrade: false, key: 'other', script: 'push push push' },
  'ping-pong-close': { version: '13', missingUpgrade: false, key: 'other', script: 'ping close' },
  'wrong-version': { version: '8', missingUpgrade: false, key: 'other', script: '' },
  'not-an-upgrade': { version: '13', missingUpgrade: true, key: 'other', script: '' }
};

// ── tie-breaks ──

test('tie-break T1: checks run in order and the first failing one decides', () => {
  assert.deepEqual(logic.checks(REQ(GOOD)).map((c) => c.id), ['method', 'upgrade', 'connection', 'key', 'version']);
  assert.equal(logic.decide(logic.checks(REQ(GOOD))), 'upgrade');
  // method before everything: a POST without Upgrade is 400, not a page
  assert.equal(logic.decide(logic.checks(REQ(without('Upgrade'), { method: 'POST' }))), 'bad');
  assert.equal(logic.decide(logic.checks(REQ(GOOD, { version: 'HTTP/1.0' }))), 'bad');
  // connection before key before version
  assert.equal(logic.decide(logic.checks(REQ(swap('Connection', 'keep-alive').map((f) => (f[0] === 'Sec-WebSocket-Version' ? [f[0], '8'] : f))))), 'bad');
  assert.equal(logic.decide(logic.checks(REQ(swap('Sec-WebSocket-Key', 'c2hvcnQ=').map((f) => (f[0] === 'Sec-WebSocket-Version' ? [f[0], '8'] : f))))), 'bad');
  assert.equal(logic.decide(logic.checks(REQ(swap('Sec-WebSocket-Version', '8')))), 'version');
});

test('tie-break T3: a missing Upgrade wins over a wrong version, and skips the validation step', () => {
  assert.equal(logic.decisionOf(P({ missingUpgrade: true, version: '8' })), 'plain');
  assert.equal(logic.handshakeSteps(P({ missingUpgrade: true })), 2);
  assert.equal(logic.handshakeSteps(P({ version: '8' })), 3);
  const s = last({ missingUpgrade: true, version: '8' });
  assert.equal(s.response.code, 200);
  assert.equal(s.log.length, 2);
  assert.deepEqual(s.log.map((e) => e.kind), ['request', 'response']);
});

test('tie-break T2: a refused handshake computes no accept value', () => {
  assert.equal(at({ version: '8' }, 2).accept, null);
  assert.equal(last({ missingUpgrade: true }).accept, null);
  assert.ok(at({}, 2).accept);
});

test('tie-break T4: nothing after a close; an action that does not fit whole is dropped', () => {
  assert.deepEqual(logic.plan(P({ script: 'close push send' })).map((x) => x.kind), ['close', 'close-echo']);
  // 3 handshake steps + 16 pushes = 19; a ping needs two more steps, so it is dropped (no ping without its pong)
  const many = Array(16).fill('push').concat(['ping', 'push']).join(' ');
  const pl = logic.plan(P({ script: many }));
  assert.equal(pl.length, 16);
  assert.ok(pl.every((x) => x.kind === 'push'));
  assert.ok(logic.steps(P({ script: Array(30).fill('push').join(' ') })) <= 20);
  assert.equal(logic.steps(P({ script: Array(30).fill('push').join(' ') })), 20);
});

test('tie-break T5: a message at exactly a poll time is delivered by that poll', () => {
  assert.equal(logic.arrivalOf(5, 5), 5);
  assert.equal(logic.arrivalOf(5.5, 5), 10);
  const polls = logic.pollsFor([5, 10], 5);
  assert.deepEqual(polls.map((x) => x.response), [[1], [2]]);
  assert.deepEqual(logic.pollsFor([1, 2, 7], 1).map((x) => x.t), [1, 2, 3, 4, 5, 6, 7]);
});

test('tie-break T6: queueing keeps started actions whole, drops later ones, and refuses with a reason', () => {
  const p = P({ script: 'ping close' });
  assert.deepEqual(logic.queueAt(p, 4, 'push'), { script: 'ping push' });    // after the ping, before its pong
  assert.deepEqual(logic.queueAt(p, 5, 'push'), { script: 'ping push' });
  assert.deepEqual(logic.queueAt(p, 6, 'push'), { why: 'closed' });
  assert.deepEqual(logic.queueAt(p, 0, 'send'), { script: 'send' });        // before 101: lands after the handshake
  assert.deepEqual(logic.queueAt(P({ version: '8' }), 0, 'push'), { why: 'notUpgraded' });
  assert.deepEqual(logic.queueAt(P({ missingUpgrade: true }), 2, 'push'), { why: 'notUpgraded' });
  const full = P({ script: Array(17).fill('push').join(' ') });
  assert.equal(logic.steps(full), 20);
  assert.deepEqual(logic.queueAt(full, 20, 'push'), { why: 'full' });
  assert.deepEqual(logic.queueAt(full, 19, 'send'), { script: Array(16).fill('push').concat(['send']).join(' ') });
});

// ── rule 1: the opening handshake ──

test('rule 1: GET /chat HTTP/1.1 with Upgrade, Connection, a 16-byte key and version 13, in order', () => {
  const r = at({}, 1).request;
  assert.equal(logic.startLine(r), 'GET /chat HTTP/1.1');
  assert.deepEqual(r.headers, GOOD);
  assert.equal(logic.unbase64(logic.KEYS.rfc).length, 16);
  assert.equal(logic.unbase64(logic.KEYS.other).length, 16);
  assert.deepEqual(at({ missingUpgrade: true }, 1).request.headers.map((f) => f[0]), ['Host', 'Connection', 'Sec-WebSocket-Key', 'Origin', 'Sec-WebSocket-Version']);
  // RFC 6455 §4.1 item 8: a browser always sends the page's Origin
  for (const k of Object.keys(PRESETS)) assert.deepEqual(logic.fieldValues(at(PRESETS[k], 1).request.headers, 'Origin'), ['http://chat.example'], k);
  assert.equal(logic.fieldValues(at({ version: '8' }, 1).request.headers, 'sec-websocket-version')[0], '8');
  assert.equal(at({}, 1).response, null);
  assert.equal(at({}, 1).phase, 'http');
});

test('rule 1: header names and tokens are case-insensitive; Connection may list several tokens', () => {
  const h = [['host', 'chat.example'], ['UPGRADE', 'WebSocket'], ['connection', 'keep-alive, upgrade'],
    ['sec-websocket-key', 'dGhlIHNhbXBsZSBub25jZQ=='], ['SEC-WEBSOCKET-VERSION', '13']];
  assert.equal(logic.decide(logic.checks(REQ(h))), 'upgrade');
  assert.equal(logic.decide(logic.checks(REQ(swap('Upgrade', 'h2c')))), 'plain');
});

test('rule 1: the key must decode to exactly 16 bytes', () => {
  assert.equal(logic.checks(REQ(swap('Sec-WebSocket-Key', 'c2hvcnQ=')))[3].ok, false);              // "short", 5 bytes
  assert.equal(logic.checks(REQ(swap('Sec-WebSocket-Key', 'not base64!!')))[3].ok, false);
  assert.equal(logic.checks(REQ(swap('Sec-WebSocket-Key', 'AAAAAAAAAAAAAAAAAAAAAAAA')))[3].ok, false); // 18 bytes
  assert.equal(logic.checks(REQ(without('Sec-WebSocket-Key')))[3].ok, false);
  assert.equal(logic.checks(REQ(GOOD))[3].ok, true);
});

// ── rule 2: Sec-WebSocket-Accept ──

test('rule 2: accept = base64(SHA-1(key + GUID)); the RFC 6455 §1.3 example', () => {
  const a = logic.acceptOf('dGhlIHNhbXBsZSBub25jZQ==');
  assert.equal(a.concat, 'dGhlIHNhbXBsZSBub25jZQ==258EAFA5-E914-47DA-95CA-C5AB0DC85B11');
  assert.equal(a.sha1, 'b37a4f2cc0624f1690f64606cf385945b2bec4ea');
  assert.equal(a.base64, 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
  const b = logic.acceptOf(logic.KEYS.other);
  assert.equal(b.base64, 'ZbYlKBBN/HD8mP59WAzZhF3csBk=');
  // against node's own SHA-1 and base64, for a few keys
  for (const k of [logic.KEYS.rfc, logic.KEYS.other, 'AQIDBAUGBwgJCgsMDQ4PEA==']) {
    const want = crypto.createHash('sha1').update(k + logic.GUID).digest();
    assert.equal(logic.acceptOf(k).sha1, want.toString('hex'));
    assert.equal(logic.acceptOf(k).base64, want.toString('base64'));
  }
});

test('rule 2: base64 round trip at every padding length', () => {
  for (let n = 0; n < 8; n++) {
    const bytes = Array.from({ length: n }, (_, i) => (i * 73 + 41) & 255);
    assert.equal(logic.base64(bytes), Buffer.from(bytes).toString('base64'));
    assert.deepEqual(logic.unbase64(logic.base64(bytes)), bytes);
  }
});

test('rule 2: the server computes the accept at step 2 and returns 101 with it at step 3; the client checks it', () => {
  const s2 = at({}, 2);
  assert.equal(s2.decision, 'upgrade');
  assert.ok(s2.checks.every((c) => c.ok));
  assert.equal(s2.accept.base64, 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
  assert.equal(s2.response, null);
  const s3 = at({}, 3);
  assert.equal(s3.response.code, 101);
  assert.equal(logic.startLine(s3.response), 'HTTP/1.1 101 Switching Protocols');
  assert.deepEqual(s3.response.headers, [['Upgrade', 'websocket'], ['Connection', 'Upgrade'], ['Sec-WebSocket-Accept', 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=']]);
  assert.equal(s3.response.body, '');
  assert.deepEqual(s3.clientCheck, { expected: 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=', got: 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=', ok: true });
  assert.equal(s3.phase, 'open');
  assert.equal(at({ key: 'other' }, 3).response.headers[2][1], 'ZbYlKBBN/HD8mP59WAzZhF3csBk=');
});

test('rule 2: the browser opens the WebSocket only on a 101 whose accept matches its own', () => {
  const req = at({}, 1).request;
  const good = logic.response('upgrade', logic.acceptOf(logic.KEYS.rfc));
  assert.equal(logic.clientReads(req, good).phase, 'open');
  assert.equal(logic.clientReads(req, good).clientCheck.ok, true);
  const bad = logic.response('upgrade', logic.acceptOf(logic.KEYS.other));
  assert.deepEqual(logic.clientReads(req, bad), { clientCheck: { expected: 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=', got: 'ZbYlKBBN/HD8mP59WAzZhF3csBk=', ok: false }, phase: 'http' });
  assert.deepEqual(logic.clientReads(req, logic.response('version', null)), { clientCheck: null, phase: 'http' });
});

test('rule 1: the method check takes HTTP/1.1 or higher', () => {
  assert.equal(logic.checks(REQ(GOOD, { version: 'HTTP/1.2' }))[0].ok, true);
  assert.equal(logic.checks(REQ(GOOD, { version: 'HTTP/2.0' }))[0].ok, true);
  assert.equal(logic.checks(REQ(GOOD, { version: 'HTTP/1.0' }))[0].ok, false);
  assert.equal(logic.checks(REQ(GOOD, { version: 'HTTP/0.9' }))[0].ok, false);
});

// ── rule 3: errors keep the connection HTTP ──

test('rule 3: version 8 → 426 with Sec-WebSocket-Version: 13 and Upgrade; the connection stays HTTP', () => {
  const s = last({ version: '8' });
  assert.equal(logic.steps(P({ version: '8' })), 3);
  assert.equal(s.checks.find((c) => !c.ok).id, 'version');
  assert.equal(logic.startLine(s.response), 'HTTP/1.1 426 Upgrade Required');
  assert.deepEqual(logic.fieldValues(s.response.headers, 'Sec-WebSocket-Version'), ['13']);
  assert.deepEqual(logic.fieldValues(s.response.headers, 'Upgrade'), ['websocket']);
  assert.equal(s.phase, 'http');
  assert.equal(s.clientCheck, null);
  assert.deepEqual(s.frames, []);
});

test('rule 3: any status other than 101 keeps HTTP, and the script is ignored', () => {
  for (const o of [{ version: '8' }, { missingUpgrade: true }]) {
    const p = P(Object.assign({ script: 'push send ping close' }, o));
    assert.deepEqual(logic.plan(p), []);
    assert.equal(logic.steps(p), logic.handshakeSteps(p));
    assert.equal(last(p).phase, 'http');
  }
  assert.equal(logic.response('bad', null).code, 400);
  assert.equal(logic.startLine(logic.response('bad', null)), 'HTTP/1.1 400 Bad Request');
});

test('rule 3: no Upgrade → an ordinary 200 page with a correct Content-Length', () => {
  const s = last({ missingUpgrade: true });
  assert.equal(logic.startLine(s.response), 'HTTP/1.1 200 OK');
  assert.equal(s.response.body, '<!doctype html><title>Chat</title><h1>Chat</h1>');
  assert.equal(logic.fieldValues(s.response.headers, 'Content-Length')[0], '47');
  assert.equal(Buffer.byteLength(s.response.body), 47);
  assert.equal(s.event, 'response-200');
});

// ── rules 4–7: frames ──

test('rule 4: after 101 the server sends without a request; frames flow both ways on the same connection', () => {
  const s = last({ script: 'push send push' });
  assert.deepEqual(s.frames.map((f) => f.dir), ['s2c', 'c2s', 's2c']);
  assert.equal(s.request.target, '/chat');          // still the one handshake
  assert.equal(s.log.filter((e) => e.kind === 'request').length, 1);
  assert.equal(s.phase, 'open');
});

test('rule 5: client frames are masked with a 4-byte key, server frames are not', () => {
  const s = last({ script: 'push send ping close' });
  for (const f of s.frames) {
    assert.equal(f.masked, f.dir === 'c2s');
    assert.equal((f.bytes[1] & 0x80) !== 0, f.dir === 'c2s');
    assert.equal(f.maskKey ? f.maskKey.length : 0, f.dir === 'c2s' ? 4 : 0);
  }
  // RFC 6455 §5.7: "Hello" masked with 37 fa 21 3d
  assert.equal(hexs(logic.frameBytes(0x1, true, [0x37, 0xfa, 0x21, 0x3d], logic.utf8('Hello'))), '81 85 37 fa 21 3d 7f 9f 4d 51 58');
  assert.equal(hexs(logic.frameBytes(0x1, false, null, logic.utf8('Hello'))), '81 05 48 65 6c 6c 6f');
  // the masking keys follow the list, one per client frame
  const keys = s.frames.filter((f) => f.masked).map((f) => f.maskKey);
  assert.deepEqual(keys, logic.MASKS.slice(0, 3));
  // unmasking gives the payload back
  const send = s.frames[1];
  const body = send.bytes.slice(6).map((x, i) => x ^ send.maskKey[i % 4]);
  assert.equal(Buffer.from(body).toString(), send.payload);
});

test('rule 6: opcodes text 0x1, close 0x8, ping 0x9, pong 0xA; a ping is answered with a pong carrying its payload', () => {
  assert.deepEqual(logic.OP, { text: 1, binary: 2, close: 8, ping: 9, pong: 10 });
  const s = last({ script: 'push ping close' });
  assert.deepEqual(s.frames.map((f) => f.opcode), [1, 9, 10, 8, 8]);
  assert.deepEqual(s.frames.map((f) => f.bytes[0] & 0x0f), [1, 9, 10, 8, 8]);
  assert.ok(s.frames.every((f) => (f.bytes[0] & 0x80) === 0x80));    // FIN
  const ping = s.frames[1], pong = s.frames[2];
  assert.equal(pong.dir, 's2c');
  assert.equal(pong.payload, ping.payload);
  assert.equal(pong.t, ping.t);
  assert.deepEqual(logic.plan(P({ script: 'ping' })).map((x) => x.kind), ['ping', 'pong']);
});

test('rule 7: close 1000 → close echo 1000 → closed; nothing is sent after', () => {
  const p = P({ script: 'ping close' });
  assert.equal(logic.steps(p), 7);
  const s6 = kit.stateAt(logic, p, 6);
  assert.equal(s6.phase, 'closing');
  assert.equal(s6.frames[2].code, 1000);
  assert.equal(hexs(s6.frames[2].bytes), '88 82 5c 0e 92 61 5f e6');
  const s7 = kit.stateAt(logic, p, 7);
  assert.equal(s7.phase, 'closed');
  assert.equal(s7.frames[3].dir, 's2c');
  assert.equal(hexs(s7.frames[3].bytes), '88 02 03 e8');
  assert.equal(s7.frames[3].t, s7.frames[2].t);      // the echo answers at once
});

test('frame bytes: first push and the ping, and times by PUSH_T and prev + 1', () => {
  const s = last({ script: 'push push push send push' });
  assert.equal(hexs(s.frames[0].bytes.slice(0, 2)), '81 14');
  assert.equal(s.frames[0].payload, '{"from":"ana","n":1}');
  assert.equal(s.frames[1].payload, '{"from":"marko","n":2}');
  assert.equal(s.frames[2].payload, '{"from":"iva","n":3}');
  assert.equal(s.frames[3].payload, '{"read":3}');
  assert.deepEqual(s.frames.map((f) => f.t), [1, 2, 7, 8, 11]);
  assert.equal(last({ script: 'send push' }).frames[0].payload, '{"read":0}');
  assert.equal(last({ script: 'push ping send' }).frames[3].payload, '{"read":1}');   // counts server messages, not frames
  assert.deepEqual(last({ script: 'send send push' }).frames.map((f) => f.t), [1, 2, 3]);
  assert.equal(hexs(last({ script: 'ping' }).frames[0].bytes), '89 80 37 fa 21 3d');
});

// ── rule 8: polling ──

test('rule 8: polling every I s delivers each message at ceil(t / I) · I', () => {
  const s = last({ script: 'push push push' });
  assert.deepEqual(s.serverMsgs.map((m) => m.t), [1, 2, 7]);
  assert.deepEqual(s.polling.map((x) => x.t), [5, 10]);
  assert.deepEqual(s.polling.map((x) => x.response), [[1, 2], [3]]);
  assert.deepEqual(s.polling.map((x) => x.request), ['GET /chat/messages?after=0', 'GET /chat/messages?after=2']);
  assert.deepEqual([1, 2, 7].map((t) => logic.arrivalOf(t, 5)), [5, 5, 10]);
  const one = last({ script: 'push push push', pollInterval: 1 }).polling;
  assert.equal(one.length, 7);
  assert.equal(one.filter((x) => !x.response.length).length, 4);
  assert.equal(last({ script: 'push push push', pollInterval: 10 }).polling.length, 1);
  const three = last({ script: 'push push push', pollInterval: 3 }).polling;
  assert.deepEqual(three.map((x) => [x.t, x.response]), [[3, [1, 2]], [6, []], [9, [3]]]);
  // only the server's text messages are compared (no pong, no close)
  assert.deepEqual(last({ script: 'ping close' }).polling, []);
});

// ── presets ──

test('presets: step counts and final states', () => {
  const want = { 'rfc-handshake': 3, 'server-push': 6, 'ping-pong-close': 7, 'wrong-version': 3, 'not-an-upgrade': 2 };
  for (const [id, p] of Object.entries(PRESETS)) assert.equal(logic.steps(P(p)), want[id], id);
  assert.equal(last(PRESETS['rfc-handshake']).response.headers[2][1], 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
  assert.deepEqual(last(PRESETS['server-push']).frames.map((f) => [f.t, f.dir, f.masked]), [[1, 's2c', false], [2, 's2c', false], [7, 's2c', false]]);
  assert.deepEqual(last(PRESETS['ping-pong-close']).frames.map((f) => f.kind), ['ping', 'pong', 'close', 'close-echo']);
  assert.equal(last(PRESETS['wrong-version']).response.code, 426);
  assert.equal(last(PRESETS['not-an-upgrade']).response.code, 200);
});

test('presets in index.html match the ones tested here', () => {
  for (const [id, p] of Object.entries(PRESETS)) {
    const m = html.match(new RegExp("id: '" + id + "'[^\\n]*\\n\\s*params: (\\{[^}]*\\})"));
    assert.ok(m, id);
    assert.deepEqual(Function('return ' + m[1])(), p, id);
  }
});

test('events: one per step, in order', () => {
  const ev = (o) => { const p = P(o); return Array.from({ length: logic.steps(p) }, (_, i) => kit.stateAt(logic, p, i + 1).event); };
  assert.deepEqual(ev({}), ['request', 'validate-upgrade', 'response-101']);
  assert.deepEqual(ev({ version: '8' }), ['request', 'validate-version', 'response-426']);
  assert.deepEqual(ev({ missingUpgrade: true }), ['request', 'response-200']);
  assert.deepEqual(ev({ script: 'ping close' }).slice(3), ['ping', 'pong', 'close', 'close-echo']);
});

// ── generic checks every sim keeps ──

const COMBOS = [
  {}, PRESETS['server-push'], PRESETS['ping-pong-close'], PRESETS['wrong-version'], PRESETS['not-an-upgrade'],
  { script: 'send push ping push send close push', pollInterval: 3 },
  { script: Array(20).fill('push').join(' '), pollInterval: 1, key: 'other' },
  { script: 'zap push ping', missingUpgrade: true, version: '8' }
];

test('state is JSON-safe at every step', () => {
  for (const c of COMBOS) {
    const p = P(c);
    for (let n = 0; n <= logic.steps(p); n++) {
      const s = kit.stateAt(logic, p, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const c of COMBOS) {
    const p = P(c);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= logic.steps(p); n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = logic.steps(p); n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ script: 'push send ping close' });
  let s = logic.initial(p);
  for (let n = 1; n <= logic.steps(p); n++) {
    const copy = structuredClone(s);
    const next = logic.step(s, n, p);
    assert.deepEqual(s, copy);
    s = next;
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('meta steps equal the defaults; every event and check has a caption and a label', () => {
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults));
  const events = new Set(['start']);
  for (const c of COMBOS) {
    const p = P(c);
    for (let n = 1; n <= logic.steps(p); n++) events.add(kit.stateAt(logic, p, n).event);
  }
  for (const e of events) {
    for (const lang of ['hr', 'en']) assert.ok(strings[lang]['cap_' + e], lang + ' cap_' + e);
  }
  for (const id of logic.CHECKS) {
    for (const lang of ['hr', 'en']) assert.ok(strings[lang]['chk_' + id], lang + ' chk_' + id);
  }
});
