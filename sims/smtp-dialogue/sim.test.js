// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for smtp-dialogue's model (SPEC.md). Run: node --test sims/smtp-dialogue/
// Tie-breaks first, then rules 1–9, the presets' numbers, then the template's generic block.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const last = (over) => { const p = P(over); return kit.stateAt(logic, p, logic.steps(p)); };
const at = (over, n) => kit.stateAt(logic, P(over), n);
const codes = (s) => s.log.map((r) => r.code);
const reply = (s, i) => s.log[i].reply;
const SRV = { ownDomains: ['lab.example'], trustedNets: ['127.0.0.1/32', '192.168.180.1/32'], clientIp: '192.168.180.100', authenticated: false };

// The page's presets, read from index.html so a renamed param or script fails here.
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const PRESETS = {
  'book-envelope-only': { script: 'ehlo mail rcpt quit', sender: 'own', clientTrusted: false, relayPolicy: 'defer' },
  'book-relay-denied': { script: 'ehlo mail rcpt-x quit', sender: 'foreign', clientTrusted: false, relayPolicy: 'defer' },
  'full-message': { script: 'ehlo mail rcpt data dot quit', sender: 'own', clientTrusted: false, relayPolicy: 'defer' },
  'out-of-order': { script: 'ehlo rcpt', sender: 'own', clientTrusted: false, relayPolicy: 'defer' },
  'reject-not-defer': { script: 'ehlo mail rcpt-x quit', sender: 'foreign', clientTrusted: false, relayPolicy: 'reject' }
};

// ── tie-breaks ──

test('tie-break: relay order is own domain, then trusted network, then authenticated, then policy', () => {
  // a local recipient is accepted even from an untrusted client and under reject
  assert.equal(logic.relayDecision('student@lab.example', SRV, 'reject'), 'local');
  // own domain wins over trusted
  assert.equal(logic.relayDecision('a@lab.example', Object.assign({}, SRV, { trustedNets: ['192.168.180.0/24'] }), 'defer'), 'local');
  // trusted wins over authenticated
  assert.equal(logic.relayDecision('meta@vani.example', Object.assign({}, SRV, { trustedNets: ['192.168.180.0/24'], authenticated: true }), 'defer'), 'trusted');
  assert.equal(logic.relayDecision('meta@vani.example', Object.assign({}, SRV, { authenticated: true }), 'reject'), 'auth');
  assert.equal(logic.relayDecision('meta@vani.example', SRV, 'defer'), 'defer');
  assert.equal(logic.relayDecision('meta@vani.example', SRV, 'reject'), 'reject');
});

test('tie-break: domains compare case-insensitively and exactly (a subdomain is not the domain)', () => {
  assert.equal(logic.relayDecision('X@LAB.Example', SRV, 'defer'), 'local');
  assert.equal(logic.relayDecision('x@sub.lab.example', SRV, 'defer'), 'defer');
  assert.equal(logic.relayDecision('x@notlab.example', SRV, 'defer'), 'defer');
});

test('tie-break: the trusted list in force holds the server alone; the lab segment only with the toggle', () => {
  assert.equal(logic.inNet('192.168.180.100', '192.168.180.1/32'), false);
  assert.equal(logic.inNet('192.168.180.1', '192.168.180.1/32'), true);
  assert.equal(logic.inNet('192.168.180.100', '192.168.180.0/24'), true);
  assert.equal(logic.inNet('192.168.181.100', '192.168.180.0/24'), false);
  assert.deepEqual(at({}, 0).server.trustedNets, ['127.0.0.1/32', '192.168.180.1/32']);
  assert.ok(at({ clientTrusted: true }, 0).server.trustedNets.includes('192.168.180.0/24'));
});

test('tie-break: the first failing sequence check answers (not greeted before need MAIL; need MAIL before need RCPT)', () => {
  assert.equal(reply(last({ script: 'rcpt' }), 1)[0], '503 5.5.1 Error: send HELO/EHLO first');
  assert.equal(reply(last({ script: 'data' }), 1)[0], '503 5.5.1 Error: send HELO/EHLO first');
  assert.equal(reply(last({ script: 'ehlo data' }), 2)[0], '503 5.5.1 Error: need MAIL command');
  assert.equal(reply(last({ script: 'ehlo mail data' }), 3)[0], '503 5.5.1 Error: need RCPT command');
  // a refused RCPT does not count as a recipient
  assert.equal(reply(last({ script: 'ehlo mail rcpt-x data', sender: 'foreign' }), 4)[0], '503 5.5.1 Error: need RCPT command');
});

test('tie-break: the badge order is done > data > rcpt > mail > greeted > connected', () => {
  const base = { connected: true, greeted: true, mailFrom: 'a@b', rcpts: ['c@d'], inData: true, closed: true };
  assert.equal(logic.phaseOf(base), 'done');
  assert.equal(logic.phaseOf(Object.assign({}, base, { closed: false })), 'data');
  assert.equal(logic.phaseOf(Object.assign({}, base, { closed: false, inData: false })), 'rcpt');
  assert.equal(logic.phaseOf(Object.assign({}, base, { closed: false, inData: false, rcpts: [] })), 'mail');
  assert.equal(logic.phaseOf(Object.assign({}, base, { closed: false, inData: false, rcpts: [], mailFrom: null })), 'greeted');
  assert.equal(logic.phaseOf({ connected: true, greeted: false, mailFrom: null, rcpts: [], inData: false, closed: false }), 'connected');
  assert.equal(logic.phaseOf({ connected: false, greeted: false, mailFrom: null, rcpts: [], inData: false, closed: false }), null);
});

test('tie-break: a repeated recipient gets 250 again and is kept once', () => {
  const s = at({ script: 'ehlo mail rcpt rcpt' }, 5);
  assert.deepEqual(codes(s).slice(3), ['250', '250']);
  assert.deepEqual(s.session.rcpts, ['student@lab.example']);
});

// ── rules ──

test('rule 1: the server speaks first, 220 with no enhanced code; nothing before step 1', () => {
  const s0 = at({}, 0);
  assert.equal(s0.transcript.length, 0);
  assert.equal(s0.phase, null);
  const s = at({}, 1);
  assert.deepEqual(s.transcript, [{ who: 'S', line: '220 demosrv1.lab.local ESMTP', n: 1 }]);
  assert.equal(s.lastReply.code, '220');
  assert.equal(s.lastReply.enhanced, null);
  assert.equal(s.phase, 'connected');
});

test('rule 2: EHLO gets 11 lines, hyphen on all but the last; HELO gets one line', () => {
  const e = reply(at({ script: 'ehlo' }, 2), 1);
  assert.equal(e.length, 11);
  assert.equal(e[0], '250-demosrv1.lab.local');
  assert.equal(e[6], '250-ENHANCEDSTATUSCODES');
  assert.equal(e[10], '250 CHUNKING');
  e.slice(0, -1).forEach((l) => assert.equal(l.charAt(3), '-'));
  assert.equal(e[10].charAt(3), ' ');
  assert.ok(e.includes('250-STARTTLS'));
  const hlo = at({ script: 'helo' }, 2);
  assert.deepEqual(reply(hlo, 1), ['250 demosrv1.lab.local']);
  assert.equal(hlo.phase, 'greeted');
});

test('rule 2: a second EHLO clears the transaction, as RSET does', () => {
  const s = at({ script: 'ehlo mail rcpt ehlo rcpt' }, 6);
  assert.equal(s.log[4].event, 'ehlo');
  assert.equal(s.session.mailFrom, null);
  assert.equal(s.log[5].reply[0], '503 5.5.1 Error: need MAIL command');
  // HELO resets it too
  assert.equal(last({ script: 'ehlo mail helo rcpt' }).log[4].reply[0], '503 5.5.1 Error: need MAIL command');
});

test('rule 3: MAIL, RCPT…, DATA; the dot confirms and the session is ready for another MAIL', () => {
  const p = { script: 'ehlo mail rcpt data dot mail' };
  assert.equal(at(p, 3).phase, 'mail');
  assert.equal(at(p, 4).phase, 'rcpt');
  assert.equal(at(p, 5).phase, 'data');
  const s6 = at(p, 6);
  assert.equal(s6.phase, 'greeted');
  assert.equal(s6.session.mailFrom, null);
  assert.deepEqual(s6.session.rcpts, []);
  assert.equal(s6.session.queuedId, '3C1F25A0D4');
  assert.equal(at(p, 7).log[6].code, '250'); // a second MAIL is not nested
});

test('rule 4: DATA → 354, the letter and its dot → 250 2.0.0 queued; the letter is one step', () => {
  const s = at({ script: 'ehlo mail rcpt data dot' }, 6);
  assert.equal(s.log[4].reply[0], '354 End data with <CR><LF>.<CR><LF>');
  assert.equal(s.log[4].enhanced, null);
  const block = s.log[5].client;
  assert.equal(block[0], 'From: <student@lab.example>');
  assert.equal(block[1], 'To: <student@lab.example>');
  assert.equal(block[block.length - 1], '.');
  assert.equal(block[3], '');
  assert.equal(s.log[5].reply[0], '250 2.0.0 Ok: queued as 3C1F25A0D4');
  // From: is the envelope sender, To: the first accepted recipient
  const x = at({ script: 'ehlo mail rcpt-x data dot', sender: 'foreign', clientTrusted: true }, 6);
  assert.deepEqual(x.log[5].client.slice(0, 2), ['From: <netko@drugdje.example>', 'To: <meta@vani.example>']);
  assert.deepEqual(x.session.letter, { from: 'netko@drugdje.example', to: ['meta@vani.example'], queuedId: '3C1F25A0D4' });
  // two messages in one session get two queue ids
  const two = last({ script: 'ehlo mail rcpt data dot mail rcpt data dot' });
  assert.equal(two.log[9].reply[0], '250 2.0.0 Ok: queued as ' + logic.queueId(1));
  assert.notEqual(logic.queueId(0), logic.queueId(1));
});

test('rule 5: out of order gets 503 5.5.1; nested MAIL too', () => {
  assert.equal(reply(last({ script: 'ehlo rcpt' }), 2)[0], '503 5.5.1 Error: need MAIL command');
  assert.equal(reply(last({ script: 'mail' }), 1)[0], '503 5.5.1 Error: send HELO/EHLO first');
  assert.equal(reply(last({ script: 'ehlo mail mail' }), 3)[0], '503 5.5.1 Error: nested MAIL command');
  const s = last({ script: 'ehlo rcpt' });
  assert.equal(s.phase, 'greeted');
  assert.deepEqual(s.session.rcpts, []);
});

test('rule 6: MAIL FROM is not checked: own and foreign senders both get 250 2.1.0', () => {
  for (const sender of ['own', 'foreign']) {
    for (const relayPolicy of ['defer', 'reject']) {
      const s = at({ script: 'ehlo mail', sender, relayPolicy }, 3);
      assert.equal(s.log[2].reply[0], '250 2.1.0 Ok');
    }
  }
  assert.equal(at({ script: 'ehlo mail', sender: 'foreign' }, 3).session.mailFrom, 'netko@drugdje.example');
});

test('rule 7: an external recipient from an untrusted client: 454 4.7.1 (defer) or 554 5.7.1 (reject); trusted: 250', () => {
  const d = at({ script: 'ehlo mail rcpt-x', sender: 'foreign' }, 4);
  assert.equal(d.log[3].reply[0], '454 4.7.1 <meta@vani.example>: Relay access denied');
  assert.deepEqual(d.session.rcpts, []);
  assert.equal(d.phase, 'mail');
  const r = at({ script: 'ehlo mail rcpt-x', sender: 'foreign', relayPolicy: 'reject' }, 4);
  assert.equal(r.log[3].reply[0], '554 5.7.1 <meta@vani.example>: Relay access denied');
  const t = at({ script: 'ehlo mail rcpt-x', sender: 'foreign', clientTrusted: true }, 4);
  assert.equal(t.log[3].reply[0], '250 2.1.5 Ok');
  assert.equal(t.log[3].relay, 'trusted');
  assert.deepEqual(t.session.rcpts, ['meta@vani.example']);
  // the local recipient is accepted whatever the sender, trust or policy
  const l = at({ script: 'ehlo mail rcpt', sender: 'foreign', relayPolicy: 'reject' }, 4);
  assert.equal(l.log[3].reply[0], '250 2.1.5 Ok');
  assert.equal(l.log[3].relay, 'local');
});

test('rule 8: the reading of a reply: class, subject, detail, retry or give up', () => {
  assert.deepEqual(logic.readReply('454', '4.7.1'), { cls: 4, enhanced: '4.7.1', subject: 7, detail: 1, retry: true, final: false });
  assert.deepEqual(logic.readReply('554', '5.7.1'), { cls: 5, enhanced: '5.7.1', subject: 7, detail: 1, retry: false, final: true });
  assert.deepEqual(logic.readReply('354', null), { cls: 3, enhanced: null, subject: null, detail: null, retry: false, final: false });
  assert.equal(logic.readReply('250', '2.1.5').cls, 2);
  assert.equal(logic.readReply('503', '5.5.1').subject, 5);
  // the enhanced class always equals the first digit in this model
  for (const name of Object.keys(PRESETS)) {
    for (const r of last(PRESETS[name]).log) if (r.enhanced) assert.equal(r.enhanced.charAt(0), r.code.charAt(0), r.reply[0]);
  }
});

test('rule 9: QUIT → 221 2.0.0 Bye and the connection closes; a later command gets no reply', () => {
  const s = at({ script: 'ehlo quit mail' }, 4);
  assert.equal(s.log[2].reply[0], '221 2.0.0 Bye');
  assert.equal(s.session.closed, true);
  assert.equal(s.phase, 'done');
  assert.equal(s.log[3].event, 'closed');
  assert.equal(s.log[3].reply, null);
  assert.equal(s.lastReply.code, '221');
});

test('edge: inside DATA a command is a line of the letter; a dot outside DATA is not a command', () => {
  const s = at({ script: 'ehlo mail rcpt data quit dot' }, 7);
  assert.equal(s.log[5].event, 'data-line');
  assert.equal(s.log[5].reply, null);
  assert.equal(s.session.closed, false);
  assert.equal(s.log[6].event, 'queued');
  assert.equal(reply(last({ script: 'ehlo dot' }), 2)[0], '500 5.5.2 Error: command not recognized');
});

// ── presets and steps ──

test('presets: steps, transcript lines and replies (SPEC "Presets")', () => {
  const want = {
    'book-envelope-only': [5, 19, ['220', '250', '250', '250', '221']],
    'book-relay-denied': [5, 19, ['220', '250', '250', '454', '221']],
    'full-message': [7, 28, ['220', '250', '250', '250', '354', '250', '221']],
    'out-of-order': [3, 15, ['220', '250', '503']],
    'reject-not-defer': [5, 19, ['220', '250', '250', '554', '221']]
  };
  for (const [name, [steps, lines, cs]] of Object.entries(want)) {
    const p = P(PRESETS[name]);
    assert.equal(logic.steps(p), steps, name);
    const s = last(PRESETS[name]);
    assert.equal(s.transcript.length, lines, name);
    assert.deepEqual(codes(s), cs, name);
  }
});

test('the book transcript of book-envelope-only, line by line (UL ch20)', () => {
  const lines = last(PRESETS['book-envelope-only']).transcript.filter((l) => l.who === 'S').map((l) => l.line);
  assert.deepEqual(lines, ['220 demosrv1.lab.local ESMTP', '250-demosrv1.lab.local', '250-PIPELINING', '250-SIZE 10240000',
    '250-VRFY', '250-ETRN', '250-STARTTLS', '250-ENHANCEDSTATUSCODES', '250-8BITMIME', '250-DSN', '250-SMTPUTF8',
    '250 CHUNKING', '250 2.1.0 Ok', '250 2.1.5 Ok', '221 2.0.0 Bye']);
  const cl = last(PRESETS['book-relay-denied']).transcript.filter((l) => l.who === 'C').map((l) => l.line);
  assert.deepEqual(cl, ['EHLO klijent.lab.example', 'MAIL FROM:<netko@drugdje.example>', 'RCPT TO:<meta@vani.example>', 'QUIT']);
});

test('the script: unknown tokens dropped, at most 19 commands (20 steps)', () => {
  assert.deepEqual(logic.parseScript('ehlo  bogus MAIL quit'), ['ehlo', 'quit']);
  assert.equal(logic.steps(P({ script: Array(30).fill('helo').join(' ') })), logic.maxSteps);
  assert.equal(logic.steps(P({ script: '' })), 1);
});

test('the page lists exactly these presets with these params, in this order', () => {
  const ids = [...html.matchAll(/\{ id: '([a-z-]+)', label:/g)].map((m) => m[1]);
  assert.deepEqual(ids, Object.keys(PRESETS));
  for (const [id, p] of Object.entries(PRESETS)) {
    const m = html.match(new RegExp("id: '" + id + "'[^\\n]*\\n\\s*params: (\\{[^}]*\\})"));
    assert.ok(m, id);
    const got = Function('return ' + m[1])();
    assert.deepEqual(got, p, id);
  }
});

// ── generic checks every sim keeps ──

const COMBOS = [
  {}, PRESETS['book-relay-denied'], PRESETS['full-message'], PRESETS['out-of-order'], PRESETS['reject-not-defer'],
  { script: 'ehlo mail rcpt-x rcpt data dot quit mail', clientTrusted: true },
  { script: 'data dot helo mail mail rcpt rcpt-x data rcpt quit dot ehlo', sender: 'foreign', relayPolicy: 'reject' }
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
  const p = P(PRESETS['full-message']);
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

test('meta steps equal the default script; every event and phase has a caption and a label', () => {
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults));
  const events = new Set();
  for (const c of COMBOS) {
    const p = P(c);
    for (let n = 1; n <= logic.steps(p); n++) events.add(kit.stateAt(logic, p, n).event);
  }
  for (const e of events) {
    for (const lang of ['hr', 'en']) assert.ok(strings[lang]['cap_' + e], lang + ' cap_' + e);
  }
  for (const ph of ['connected', 'greeted', 'mail', 'rcpt', 'data', 'done']) {
    for (const lang of ['hr', 'en']) assert.ok(strings[lang]['ph_' + ph], lang + ' ph_' + ph);
  }
});
