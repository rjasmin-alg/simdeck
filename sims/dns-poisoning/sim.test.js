// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for dns-poisoning's model (rules: SPEC.md). Run: node --test sims/dns-poisoning/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => { const p = P(over); return kit.stateAt(logic, p, logic.steps(p)); };
const Q = () => logic.query({ id: 0x1234, port: 40000 });
const ans = (over) => Object.assign({ name: 'www.grafo.hr', type: 'A', id: 0x1234, dport: 40000, src: logic.HOSTS.A.ip, sig: true }, over);

// ── tie-breaks first ──

test('rule 2 tie-break: of two matching answers the first to arrive wins; later ones are discarded', () => {
  const q = Q();
  const forged = ans({ sig: false, addr: logic.FORGED_ADDR });
  const real = ans({ addr: logic.REAL_ADDR });
  assert.equal(logic.firstMatch(q, [forged, real]), 0);
  assert.equal(logic.firstMatch(q, [real, forged]), 0);
  // misses before the match do not count
  assert.equal(logic.firstMatch(q, [ans({ id: 1 }), ans({ id: 2 }), real]), 2);
  assert.equal(logic.firstMatch(q, [ans({ id: 1 })]), -1);
  // in the race: a forged match closes the query and the genuine answer is discarded
  const s = end({ lucky: true });
  assert.equal(s.accepted, 'forged');
  const real4 = s.log.find((m) => m.kind === 'answer');
  assert.equal(real4.took, false);
  assert.equal(s.cache.addr, logic.FORGED_ADDR);
});

test('rule 3 tie-break: k at or above the space gives P = 1, never more', () => {
  assert.equal(logic.pRace('id', 65536), 1);
  assert.equal(logic.pRace('id', 70000), 1);
  assert.equal(logic.pRace('id', 65535), 65535 / 65536);
  assert.equal(logic.expectedRaces('id', 70000), 1);
});

test('rule 4 tie-break: a cache entry with 0 s left has expired; 1 s before it still answers', () => {
  const e = { at: 0, ttl: 60 };
  assert.equal(logic.cacheValid(e, 59), true);
  assert.equal(logic.cacheValid(e, 60), false);
  assert.equal(logic.cacheLeft(e, 60), 0);
  assert.equal(logic.cacheValid(null, 0), false);
});

test('rule 5 tie-break: a forged match that fails validation still closes the query; the genuine answer is discarded', () => {
  const s = end({ dnssec: true, lucky: true });
  assert.equal(s.check.matched, true);
  assert.equal(s.valid, false);
  assert.equal(s.accepted, null);
  assert.equal(s.log.find((m) => m.kind === 'answer').took, false);
  assert.equal(s.rcode, 'SERVFAIL');
  assert.equal(s.cache, null);
});

// ── rules ──

test('rule 1: an answer is accepted only when question, ID, source address and port all match', () => {
  const q = Q();
  assert.equal(logic.matchFields(q, ans({})).ok, true);
  const one = {
    question: ans({ name: 'mail.grafo.hr' }),
    id: ans({ id: 0x1235 }),
    from: ans({ src: '198.51.100.66' }),
    port: ans({ dport: 53 })
  };
  for (const [field, a] of Object.entries(one)) {
    const f = logic.matchFields(q, a);
    assert.equal(f.ok, false, field);
    assert.equal(f[field], false, field);
    for (const other of ['question', 'id', 'from', 'port']) if (other !== field) assert.equal(f[other], true, `${field}: ${other}`);
  }
  assert.equal(logic.matchFields(q, ans({ type: 'AAAA' })).question, false, 'the type is part of the question');
});

test('rule 1: the off-path forger gets question, address and a fixed port right; only the ID (and a random port) are guesses', () => {
  const id = at({ entropy: 'id' }, 3);
  assert.deepEqual(id.check.fields, { question: true, id: false, from: true, port: true, ok: false });
  assert.equal(id.query.sport, logic.FIXED_PORT);
  const rp = at({ entropy: 'idport' }, 3);
  assert.equal(rp.check.fields.question, true);
  assert.equal(rp.check.fields.from, true);
  assert.equal(rp.check.fields.id, false);
  assert.ok(rp.query.sport >= 1024 && rp.query.sport <= 65535, 'random port from 1024–65535');
  // no example guess equals the real (ID, port)
  for (let seed = 1; seed <= 99; seed++) {
    for (const entropy of ['id', 'idport']) {
      const d = logic.draw(P({ seed, entropy }));
      d.examples.forEach((g) => assert.ok(!(g.id === d.id && g.port === d.port)));
    }
  }
});

test('rule 2: without a forged match the genuine answer is accepted and cached with its own TTL', () => {
  const s = end({ ttl: 300 });
  assert.equal(s.check.matched, false);
  assert.equal(s.accepted, 'real');
  assert.equal(s.log.find((m) => m.kind === 'answer').took, true);
  assert.deepEqual(s.cache, { name: 'www.grafo.hr', addr: logic.REAL_ADDR, ttl: 300, at: 0, poisoned: false });
  assert.equal(s.rcode, 'NOERROR');
});

test('rule 3: P = k / (IDs × ports); 16 bits alone and with a random port from 1024–65535', () => {
  assert.equal(logic.space('id'), 65536);
  assert.equal(logic.space('idport'), 65536 * 64512);
  assert.equal(logic.space('idport'), 4227858432);
  assert.equal(logic.pRace('id', 100), 100 / 65536);
  assert.equal(logic.pRace('idport', 100), 100 / 4227858432);
  assert.equal(Math.round(logic.expectedRaces('id', 100)), 655);
  assert.equal(Math.round(logic.expectedRaces('idport', 100) / 1e5) / 10, 42.3); // ≈ 4.23 × 10⁷
  assert.equal(at({}, 0).p, 100 / 65536);
  assert.equal(logic.bits('id'), 16);
  assert.ok(Math.abs(logic.bits('idport') - 31.977) < 0.001);
});

test('rule 3: the outcome is the seeded draw: matched exactly when u < P (or the demo toggle)', () => {
  for (let seed = 1; seed <= 99; seed++) {
    for (const k of [1, 100, 1000]) {
      const p = P({ seed, forgedPerRace: k });
      const d = logic.draw(p);
      assert.equal(d.matched, d.u < logic.pRace('id', k));
      assert.equal(end(p).check.matched, d.matched);
      assert.equal(logic.draw(P({ seed, forgedPerRace: k, lucky: true })).matched, true);
    }
  }
  // an honest match exists in the seed range: seed 98 with 100 forged answers
  assert.equal(end({ seed: 98 }).accepted, 'forged');
  assert.equal(end({ seed: 98 }).forged.lucky, false);
});

test('rule 4: within the TTL the second question is answered from the cache, with no query and no race', () => {
  const s = end({ later: true });
  assert.equal(s.again.hit, true);
  assert.equal(s.again.left, 3600 - 60);
  const six = s.log.filter((m) => m.n === 6);
  assert.deepEqual(six.map((m) => `${m.from}>${m.to}:${m.kind}`), ['C>R:ask', 'R>C:reply']);
  assert.equal(six[1].fromCache, true);
  assert.equal(s.log.filter((m) => m.kind === 'query').length, 1, 'one query, one race');
  // a TTL shorter than the wait: expired, a new query (a new race) would be needed
  const short = end({ later: true, ttl: 60 });
  assert.equal(short.again.hit, false);
  assert.equal(short.log.filter((m) => m.n === 6).length, 1);
  // time scale: one race per TTL
  assert.equal(logic.secondsToMatch('id', 100, 3600), 655.36 * 3600);
});

test('rule 4: a forged answer that wins is cached for the TTL it carries and answers later questions', () => {
  const s = end({ lucky: true, later: true, ttl: 300 });
  assert.equal(s.cache.poisoned, true);
  assert.equal(s.cache.ttl, logic.FORGED_TTL);
  assert.equal(s.again.hit, true);
  assert.equal(s.again.left, 86400 - 60);
  assert.equal(s.log[s.log.length - 1].addr, logic.FORGED_ADDR);
});

test('rule 5: with validation a forged match gets SERVFAIL; the genuine answer validates and is cached', () => {
  assert.equal(logic.validates({ sig: false }, false), true, 'without validation anything passes');
  assert.equal(logic.validates({ sig: false }, true), false);
  assert.equal(logic.validates({ sig: true }, true), true);
  const bad = at({ dnssec: true, lucky: true }, 3);
  assert.equal(bad.check.valid, false);
  assert.ok(bad.changed.includes('sig'));
  assert.equal(end({ dnssec: true, lucky: true }).log.find((m) => m.kind === 'reply').rcode, 'SERVFAIL');
  const good = end({ dnssec: true });
  assert.equal(good.accepted, 'real');
  assert.equal(good.valid, true);
  assert.equal(good.cache.poisoned, false);
  // the race still happens with DNSSEC: the forged bundle still arrives
  assert.equal(at({ dnssec: true }, 2).log.filter((m) => m.kind === 'forged').length, 1);
  // without validation the same forged match is accepted
  assert.equal(end({ lucky: true }).accepted, 'forged');
});

test('presets: the task\'s outcomes', () => {
  const idOnly = end({ entropy: 'id', forgedPerRace: 100, seed: 7 });
  assert.equal(idOnly.accepted, 'real');
  assert.equal(Math.round(1 / idOnly.p), 655);
  const rp = end({ entropy: 'idport', forgedPerRace: 100, seed: 7 });
  assert.equal(rp.accepted, 'real');
  assert.ok(Math.abs(rp.p - 2.365e-8) < 1e-11);
  const ttl = end({ later: true, ttl: 3600 });
  assert.equal(ttl.again.hit, true);
  assert.equal(Math.round(logic.secondsToMatch('id', 100, 3600) / 86400 * 10) / 10, 27.3);
  assert.equal(Math.round(logic.secondsToMatch('idport', 100, 3600) / (365.25 * 86400)), 4823);
  const dn = end({ dnssec: true, lucky: true });
  assert.equal(dn.rcode, 'SERVFAIL');
  assert.equal(dn.cache, null);
  const fw = end({ lucky: true, later: true });
  assert.equal(fw.cache.poisoned, true);
  assert.equal(fw.again.hit, true);
});

test('steps: five per race, six with the later question; one log row per step (two at step 6 on a hit)', () => {
  assert.equal(logic.steps(P()), 5);
  assert.equal(logic.steps(P({ later: true })), 6);
  const s = end({});
  assert.deepEqual(s.log.map((m) => m.kind), ['ask', 'query', 'forged', 'check', 'answer', 'reply']);
  assert.deepEqual(s.log.map((m) => m.n), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(at({}, 1).changed, ['id', 'port']);
  assert.deepEqual(at({}, 5).changed, ['cache']);
});

test('rule 3: the outcome uses the chosen entropy\'s odds, for both entropies', () => {
  for (const entropy of ['id', 'idport']) {
    for (let seed = 1; seed <= 99; seed++) {
      const d = logic.draw(P({ seed, entropy, forgedPerRace: 1000 }));
      assert.equal(d.p, logic.pRace(entropy, 1000));
      assert.equal(d.matched, d.u < logic.pRace(entropy, 1000), `${entropy} seed ${seed}`);
    }
  }
  // seed 6 matches at 16 bits with 1000 forged answers; with a random port the same u is far above P
  assert.equal(end({ seed: 6, forgedPerRace: 1000 }).accepted, 'forged');
  assert.equal(end({ seed: 6, forgedPerRace: 1000, entropy: 'idport' }).accepted, 'real');
});

test('ports: fixed 53 with the ID only; random ports, real and guessed, from 1024–65535', () => {
  for (let seed = 1; seed <= 99; seed++) {
    const fixed = logic.draw(P({ seed }));
    assert.equal(fixed.port, 53);
    fixed.examples.forEach((g) => assert.equal(g.port, 53));
    const d = logic.draw(P({ seed, entropy: 'idport' }));
    for (const port of [d.port, ...d.examples.map((g) => g.port)]) assert.ok(port >= 1024 && port <= 65535, String(port));
    // the port is 1024 + a draw from 0…64511 of the kit's sequence: both ends of the range are reachable
    const r = kit.rng(seed); r.int(65536);
    assert.equal(d.port, 1024 + r.int(64512));
  }
  assert.deepEqual(at({ entropy: 'id' }, 0).entropy, { ids: 65536, ports: 1, bits: 16 });
  assert.equal(at({ entropy: 'idport' }, 0).entropy.ports, 64512);
});

test('example guesses never equal the real ID and port, also where the raw draw hits it', () => {
  // find a seed whose raw sequence draws the real ID again among the first example guesses (ID only)
  let hit = 0;
  for (let seed = 1; seed < 400000 && !hit; seed++) {
    const r = kit.rng(seed);
    const id = r.int(65536); r(); r.int(100);
    for (let i = 0; i < 3; i++) if (r.int(65536) === id) { hit = seed; break; }
  }
  assert.ok(hit > 0, 'a seed exercising the guard exists');
  const d = logic.draw(P({ seed: hit }));
  assert.equal(d.examples.length, 3);
  d.examples.forEach((g) => assert.notEqual(g.id, d.id));
});

test('the bundle: k forged answers, winner numbered 1…k, the demo flag only when the hit is not real', () => {
  for (const k of [1, 2, 100, 1000]) {
    const s = at({ forgedPerRace: k, lucky: true }, 2);
    assert.equal(s.forged.count, k);
    assert.equal(s.log[s.log.length - 1].count, k);
    assert.ok(s.forged.winner >= 1 && s.forged.winner <= k);
    assert.ok(s.forged.examples.length === Math.min(3, k));
  }
  for (let seed = 1; seed <= 99; seed++) {
    const w = logic.draw(P({ seed, forgedPerRace: 1, lucky: true })).winner;
    assert.equal(w, 1);
  }
  assert.equal(at({ seed: 7, lucky: true }, 2).forged.lucky, true, 'assumed hit');
  assert.equal(at({ seed: 98, lucky: true }, 2).forged.lucky, false, 'a real hit is not called assumed');
  assert.equal(at({ seed: 98 }, 2).forged.lucky, false);
  assert.equal(at({ seed: 7 }, 2).forged.winner, null, 'no winner without a match');
});

test('changed marks the fields compared or written in each step', () => {
  const want = { 0: [], 1: ['id', 'port'], 2: ['forged'], 3: ['question', 'from', 'port', 'id'], 4: ['real'], 5: ['cache'], 6: ['again'] };
  for (let n = 0; n <= 6; n++) assert.deepEqual(at({ later: true }, n).changed, want[n], `step ${n}`);
  assert.deepEqual(at({ dnssec: true, lucky: true }, 3).changed, ['question', 'from', 'port', 'id', 'sig']);
});

test('valid is set only with validation; the reply carries the cached address', () => {
  for (let n = 0; n <= 5; n++) assert.equal(at({}, n).valid, null);
  assert.equal(at({ dnssec: true }, 3).valid, null, 'nothing validated before an answer is accepted');
  assert.equal(at({ dnssec: true }, 4).valid, true);
  assert.equal(at({ lucky: true }, 3).valid, null);
  const reply = (s) => s.log.find((m) => m.kind === 'reply' && !m.later);
  assert.equal(reply(end({})).addr, logic.REAL_ADDR);
  assert.equal(reply(end({ lucky: true })).addr, logic.FORGED_ADDR);
  assert.equal(reply(end({ dnssec: true, lucky: true })).addr, null);
  assert.equal(logic.cacheLeft({ at: 0, ttl: 60 }, 100), 0, 'never negative');
});

test('the model uses the kit\'s seeded generator', () => {
  const r = kit.rng(7);
  assert.equal(logic.draw(P({ seed: 7 })).id, r.int(65536));
});

// ── generic checks every sim keeps ──

const combos = [];
for (const entropy of ['id', 'idport']) for (const dnssec of [false, true]) for (const lucky of [false, true]) {
  combos.push({ entropy, dnssec, lucky, later: true, seed: 98, forgedPerRace: 1000 });
}

test('state is JSON-safe at every step', () => {
  for (const c of combos) {
    for (let n = 0; n <= logic.steps(P(c)); n++) {
      const s = at(c, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const c of combos) {
    const p = P(c);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= logic.steps(p); n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = logic.steps(p); n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ lucky: true, later: true });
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

test('every preset in the page is valid for the model', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults), 'meta.steps matches the model');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
});
