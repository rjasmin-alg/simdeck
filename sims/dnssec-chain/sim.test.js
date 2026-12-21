// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for dnssec-chain's model: tie-breaks first, then one test per rule (SPEC.md), the presets' numbers, and the
// template's generic block. Run: node --test sims/dnssec-chain/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, logic.steps(P(over)));
const results = (s) => s.checks.map((c) => c.result);
/** Run every check of a hand-modified world in order, as the model does, and return the checks and the verdict. */
function validate(w) {
  const checks = logic.plan();
  for (const c of checks) {
    Object.assign(c, logic.runCheck(w, c));
    if (c.result !== 'pass') return { checks, verdict: c.result === 'fail' ? 'bogus' : 'insecure', at: c.n, reason: c.reason };
  }
  return { checks, verdict: 'secure', at: checks.length, reason: null };
}
const W = (over) => logic.world(P(over));
const zone = (w, name) => w.zones.find((z) => z.name === name);

// ── tie-breaks ──

test('tie-break: a signature is still valid at its expiration time, expired one second later (rule 4)', () => {
  const w = W();
  w.answer.sig.expires = w.now;
  assert.equal(validate(w).verdict, 'secure');
  w.answer.sig.expires = '20261221095959';
  assert.deepEqual([validate(w).at, validate(w).reason], [7, 'expired']);
  assert.equal(logic.timeReason({ inception: logic.NOW, expires: logic.NOW }, logic.NOW), null, 'inception = now is valid too');
});

test('tie-break: a signature before its inception is not yet valid (rule 4)', () => {
  const w = W();
  w.answer.sig.inception = '20261221100001';
  assert.deepEqual([validate(w).verdict, validate(w).reason], ['bogus', 'not-yet-valid']);
});

test('tie-break: times are checked before the signature, so expired and changed is reported as expired (rule 4)', () => {
  const s = end({ tamper: true, expireSig: true });
  assert.equal(s.checks[6].result, 'fail');
  assert.equal(s.checks[6].reason, 'expired');
  assert.equal(end({ tamper: true }).checks[6].reason, 'sig-invalid');
});

test('tie-break: an absent DS without a denial proof is bogus, with one insecure (rule 5)', () => {
  const no = end({ removeDs: true, dsProof: false });
  assert.deepEqual([logic.steps(P({ removeDs: true, dsProof: false })), no.verdict, no.checks[4].reason], [5, 'bogus', 'no-denial-proof']);
  assert.equal(no.response.rcode, 'SERVFAIL');
  const yes = end({ removeDs: true });
  assert.deepEqual([yes.verdict, yes.checks[4].result], ['insecure', 'insecure']);
});

test('tie-break: the first check that does not pass ends validation; later checks stay open (rule 5)', () => {
  const s = end({ dsMismatch: 'after-ksk-rollover', tamper: true });
  assert.deepEqual(results(s), ['pass', 'pass', 'pass', 'pass', 'pass', 'fail', null]);
  const after = logic.step(s, 7, P({ dsMismatch: 'after-ksk-rollover', tamper: true }));
  assert.equal(after.checks[6].result, null, 'a step after the verdict changes nothing');
  assert.equal(after.cur, -1);
});

test('tie-break: removeDs wins over dsMismatch; dsProof matters only with removeDs', () => {
  const s = end({ removeDs: true, dsMismatch: 'after-ksk-rollover' });
  assert.deepEqual([s.verdict, s.checks[4].result, logic.steps(P({ removeDs: true, dsMismatch: 'after-ksk-rollover' }))], ['insecure', 'insecure', 5]);
  assert.deepEqual(results(end({ dsProof: false })), results(end({})));
  assert.deepEqual(at({ removeDs: true, dsMismatch: 'after-ksk-rollover' }, 0).zones, at({ removeDs: true }, 0).zones, 'the disabled rollover changes nothing');
});

// ── rules ──

test('rule 1: validation starts at the trust anchor (the root KSK) and checks nothing above it', () => {
  const checks = logic.plan();
  assert.equal(checks[0].kind, 'anchor');
  assert.equal(checks[0].zone, '.');
  assert.ok(!checks.some((c) => c.kind === 'ds' && c.child === '.'), 'no DS for the root');
  const w = W();
  assert.equal(w.anchor.tag, zone(w, '.').ksk.tag);
  w.anchor.tag = 20326; // an anchor the root no longer uses
  assert.deepEqual([validate(w).at, validate(w).reason], [1, 'anchor-mismatch']);
  // the root's DNSKEY set is vouched for by the anchor, not by a DS
  const w2 = W();
  zone(w2, '.').dnskeySig.by = zone(w2, '.').zsk.tag;
  assert.deepEqual([validate(w2).at, validate(w2).reason], [2, 'unknown-key']);
});

test('rule 2: a zone\'s DNSKEY set must be signed by the KSK whose digest is in the parent\'s DS', () => {
  for (const [child, n] of [['hr.', 4], ['grafo.hr.', 6]]) {
    const w = W();
    zone(w, child).ksk.tag = 11111;
    zone(w, child).dnskeySig.by = 11111;
    assert.deepEqual([validate(w).at, validate(w).reason], [n, 'no-matching-key'], child + ' with a new KSK');
    const w2 = W();
    const parent = w2.zones[w2.zones.findIndex((z) => z.name === child) - 1];
    parent.ds.digestOk = false; // same tag, digest of another key
    assert.deepEqual([validate(w2).at, validate(w2).reason], [n, 'no-matching-key'], child + ' with a wrong digest');
    const w3 = W();
    zone(w3, child).dnskeySig.by = zone(w3, child).zsk.tag; // signed by the ZSK only
    assert.deepEqual([validate(w3).at, validate(w3).reason], [n, 'unknown-key'], child + ' signed by its ZSK');
    const w4 = W();
    zone(w4, child).dnskeySig.valid = false;
    assert.deepEqual([validate(w4).at, validate(w4).reason], [n, 'sig-invalid'], child + ' DNSKEY set changed');
  }
});

test('rule 3: the DS set and the answer are signed by a key in their zone\'s DNSKEY set', () => {
  const w = W();
  w.answer.sig.by = zone(w, 'hr.').zsk.tag; // signed by another zone's key
  assert.deepEqual([validate(w).at, validate(w).reason], [7, 'unknown-key']);
  for (const [parent, n] of [['.', 3], ['hr.', 5]]) {
    const w2 = W();
    zone(w2, parent).ds.sig.by = 99;
    assert.deepEqual([validate(w2).at, validate(w2).reason], [n, 'unknown-key'], 'DS in ' + parent);
    const w3 = W();
    zone(w3, parent).ds.sig.valid = false;
    assert.deepEqual([validate(w3).at, validate(w3).reason], [n, 'sig-invalid'], 'DS in ' + parent + ' changed');
  }
  for (const [parent, child, n] of [['.', 'hr.', 3], ['hr.', 'grafo.hr.', 5]]) {
    const w4 = W();
    zone(w4, parent).ds.sig.by = zone(w4, child).zsk.tag; // the DS set is the parent's data, not the child's
    assert.deepEqual([validate(w4).at, validate(w4).reason], [n, 'unknown-key'], 'DS in ' + parent + ' signed by the child');
    const w5 = W();
    zone(w5, parent).ds.sig.by = zone(w5, parent).ksk.tag; // any key of the parent's DNSKEY set will do
    assert.equal(validate(w5).verdict, 'secure', 'DS in ' + parent + ' signed by the parent\'s KSK');
  }
  const s = W();
  assert.equal(zone(s, '.').ds.sig.by, zone(s, '.').zsk.tag, 'the DS set is signed by the parent\'s ZSK');
  assert.equal(s.answer.sig.by, zone(s, 'grafo.hr.').zsk.tag, 'the answer by its zone\'s ZSK');
});

test('rule 4: an expired signature fails even though no data changed', () => {
  const s = end({ expireSig: true });
  assert.equal(s.answer.sig.expires, logic.YESTERDAY);
  assert.equal(s.answer.sig.valid, true, 'the data verifies');
  assert.deepEqual([s.verdict, s.checks[6].reason], ['bogus', 'expired']);
  const w = W();
  zone(w, 'hr.').dnskeySig.expires = logic.YESTERDAY;
  assert.deepEqual([validate(w).at, validate(w).reason], [4, 'expired'], 'the clock applies to every RRSIG');
});

test('rule 5: secure sets AD and returns the data; bogus is SERVFAIL without data; insecure returns the data without AD', () => {
  assert.deepEqual(end({}).response, { rcode: 'NOERROR', ad: true, data: logic.ADDR });
  assert.deepEqual(end({ tamper: true }).response, { rcode: 'SERVFAIL', ad: false, data: null });
  assert.deepEqual(end({ removeDs: true }).response, { rcode: 'NOERROR', ad: false, data: logic.ADDR });
  // an insecure delegation does not check the answer: a changed address is delivered
  assert.deepEqual(end({ removeDs: true, tamper: true }).response, { rcode: 'NOERROR', ad: false, data: logic.ADDR_TAMPERED });
  assert.equal(at({}, 0).verdict, null);
  assert.equal(at({}, 6).response, null, 'no response before the last check');
});

test('rule 6: a changed answer breaks exactly one link; the DS chain above holds', () => {
  const s = end({ tamper: true });
  assert.deepEqual(results(s), ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'fail']);
  assert.equal(s.answer.rrset.data, logic.ADDR_TAMPERED);
  assert.deepEqual(s.zones, at({}, 0).zones, 'zones unchanged by tampering');
});

test('one check per step, top-down, the changed check marked', () => {
  const ids = logic.plan().map((c) => c.id);
  assert.deepEqual(ids, ['anchor', 'dnskey:.', 'ds:hr.', 'dnskey:hr.', 'ds:grafo.hr.', 'dnskey:grafo.hr.', 'answer']);
  for (let n = 1; n <= 7; n++) {
    const s = at({}, n);
    assert.equal(s.cur, n - 1);
    assert.equal(s.checks.filter((c) => c.result !== null).length, n);
  }
  assert.equal(at({}, 0).cur, -1);
});

test('rollover: the DS keeps the old tag 31406, grafo.hr\'s KSK is 48213', () => {
  const s = at({ dsMismatch: 'after-ksk-rollover' }, 0);
  assert.equal(logic.zoneOf(s, 'hr.').ds.keyTag, 31406);
  assert.equal(logic.zoneOf(s, 'grafo.hr.').ksk.tag, logic.ROLLED_KSK);
  assert.equal(logic.zoneOf(at({}, 0), 'grafo.hr.').ksk.tag, 31406);
});

// ── presets (SPEC.md, "Presets and expected numbers") ──

const PRESETS = {
  secure: [{}, 7, 'secure', ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'pass'], 'NOERROR', true],
  'tampered-answer': [{ tamper: true }, 7, 'bogus', ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'fail'], 'SERVFAIL', false],
  'expired-signature': [{ expireSig: true }, 7, 'bogus', ['pass', 'pass', 'pass', 'pass', 'pass', 'pass', 'fail'], 'SERVFAIL', false],
  'unsigned-child': [{ removeDs: true }, 5, 'insecure', ['pass', 'pass', 'pass', 'pass', 'insecure', null, null], 'NOERROR', false],
  'ksk-rollover-mismatch': [{ dsMismatch: 'after-ksk-rollover' }, 6, 'bogus', ['pass', 'pass', 'pass', 'pass', 'pass', 'fail', null], 'SERVFAIL', false]
};
for (const [id, [p, steps, verdict, res, rcode, ad]] of Object.entries(PRESETS)) {
  test('preset ' + id + ': ' + steps + ' steps, ' + verdict, () => {
    assert.equal(logic.steps(P(p)), steps);
    const s = end(p);
    assert.equal(s.verdict, verdict);
    assert.deepEqual(results(s), res);
    assert.equal(s.response.rcode, rcode);
    assert.equal(s.response.ad, ad);
    assert.equal(at(p, steps - 1).verdict, null, 'no verdict before the last step');
  });
}

test('the page lists exactly these presets with these params', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/\{ id: '([a-z-]+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, Object.keys(PRESETS));
});

// ── generic checks every sim keeps ──

const COMBOS = [{}, { tamper: true }, { expireSig: true }, { removeDs: true }, { removeDs: true, dsProof: false },
  { dsMismatch: 'after-ksk-rollover' }, { tamper: true, expireSig: true, removeDs: true, dsMismatch: 'after-ksk-rollover' }];

test('state is JSON-safe at every step', () => {
  for (const p of COMBOS) {
    for (let n = 0; n <= logic.steps(P(p)); n++) {
      const s = at(p, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const over of COMBOS) {
    const p = P(over), steps = logic.steps(p);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= steps; n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = steps; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ tamper: true });
  const s0 = logic.initial(p);
  const copy = structuredClone(s0);
  logic.step(s0, 1, p);
  assert.deepEqual(s0, copy);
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
