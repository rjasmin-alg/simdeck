// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-laps's model (SPEC.md). Run: node --test sims/win-laps/
// The tie-break first, then one test per rule, then the presets' numbers, then the template's generic block.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const run = (over) => at(over, logic.steps(P(over)));
const kinds = (over) => run(over).log.map((e) => e.kind);
const m = (s, id) => logic.machineOf(s, id);
const WS = ['WS1', 'WS2', 'WS3', 'WS4', 'LT1'];

const PRESETS = {
  shared: {},
  'laps-on': { laps: true },
  rotation: { laps: true, rotation: true },
  'who-can-read': { laps: true, rotation: true, reader: 'admin' },
  denied: { laps: true, rotation: true, reader: 'user' },
  'laps-not-enough': { laps: true, daCached: true }
};

// ── tie-break: expired but not rotated stays valid ──

test('tie-break: a machine off the network on the expiry day keeps its expired password, valid, and is overdue', () => {
  const s = run({ laps: true, rotation: true, breachMachine: 'LT1' });
  const lt = m(s, 'LT1');
  assert.equal(lt.overdue, true);
  assert.equal(lt.localAdminSecretId, 'LT1-1', 'not rotated');
  assert.ok(s.clock >= lt.laps.expiry, 'expired');
  assert.deepEqual(s.reachable, ['LT1'], 'the leaked value still works there');
  assert.deepEqual(s.last.overdue, ['LT1']);
  assert.equal(logic.entryOf(s, 'LT1').secretId, 'LT1-1', 'the directory still holds the old one');
});

test('tie-break: rotation happens on the expiry day itself (clock = expiry), not a day later', () => {
  for (const d of [1, 7, 30, 90]) {
    const s = run({ laps: true, rotation: true, rotationDays: d });
    assert.equal(s.clock, d);
    assert.equal(m(s, 'WS1').localAdminSecretId, 'WS1-2');
    assert.equal(m(s, 'WS1').laps.expiry, 2 * d);
  }
});

test('tie-break: a machine that is online is never overdue', () => {
  const s = run({ laps: true, rotation: true });
  assert.deepEqual(s.machines.filter((x) => x.overdue).map((x) => x.id), ['LT1']);
});

// ── rule 1: one shared local password ──

test('rule 1: without LAPS every machine has the same local Administrator secret', () => {
  const s = at({}, 2);
  assert.ok(s.machines.every((x) => x.localAdminSecretId === logic.SHARED));
  assert.equal(s.last.same, 5);
});

test('rule 1: one breach without LAPS reaches every machine, not the DC (no local accounts)', () => {
  const s = at({}, 5);
  assert.deepEqual(s.reachable, WS);
  assert.ok(!s.reachable.includes('DC1'));
  assert.deepEqual(s.results, [{ phase: 'shared', reach: 5 }]);
});

test('rule 1: reach is set on the reach step, not before', () => {
  assert.deepEqual(at({}, 4).reachable, []);
  assert.equal(at({}, 4).known.length, 1);
  assert.equal(at({}, 3).known.length, 0);
  assert.equal(at({}, 3).breach.machine, 'WS1');
});

// ── rule 2: LAPS, unique and in the directory ──

test('rule 2: LAPS gives each machine its own secret and stores it in the directory with an expiry', () => {
  const s = at({ laps: true, rotationDays: 14 }, 6);
  const ids = s.machines.map((x) => x.localAdminSecretId);
  assert.equal(new Set(ids).size, 5, 'all different');
  assert.ok(!ids.includes(logic.SHARED));
  assert.equal(s.directory.stored.length, 5);
  for (const x of s.machines) {
    const e = logic.entryOf(s, x.id);
    assert.equal(e.secretId, x.localAdminSecretId);
    assert.equal(e.expiry, 14);
    assert.deepEqual(e.readableBy, ['it-admin']);
    assert.equal(x.laps.managed, true);
  }
});

test('rule 2: switching LAPS on clears the first run but keeps its result', () => {
  const s = at({ laps: true }, 6);
  assert.equal(s.breach.machine, null);
  assert.deepEqual(s.known, []);
  assert.deepEqual(s.reachable, []);
  assert.deepEqual(s.results, [{ phase: 'shared', reach: 5 }]);
});

// ── rule 3: containment ──

test('rule 3: with LAPS the same breach reaches exactly one machine, for every breached machine', () => {
  for (const b of WS) {
    const s = at({ laps: true, breachMachine: b }, 8);
    assert.deepEqual(s.reachable, [b]);
    assert.deepEqual(s.results, [{ phase: 'shared', reach: 5 }, { phase: 'laps', reach: 1 }]);
  }
});

test('rule 3: a local credential works only where the secret matches', () => {
  const c = { kind: 'local', secretId: 'WS2-1' };
  assert.equal(logic.works(c, { localAdminSecretId: 'WS2-1', tier: 2 }), true);
  assert.equal(logic.works(c, { localAdminSecretId: 'WS3-1', tier: 2 }), false);
  assert.equal(logic.works(c, { localAdminSecretId: null, tier: 0 }), false);
});

// ── rule 4: rotation ──

test('rule 4: after rotation the leaked value works nowhere (reach 0) and the directory holds the new one', () => {
  const s = run({ laps: true, rotation: true });
  assert.deepEqual(s.reachable, []);
  assert.equal(s.known[0].secretId, 'WS1-1');
  assert.equal(m(s, 'WS1').localAdminSecretId, 'WS1-2');
  assert.equal(logic.entryOf(s, 'WS1').secretId, 'WS1-2');
  assert.equal(logic.entryOf(s, 'WS1').expiry, 60);
});

test('rule 4: rotation changes every online managed machine', () => {
  const s = run({ laps: true, rotation: true });
  const rotated = s.last.changes.filter((c) => !c.overdue).map((c) => c.machine);
  assert.deepEqual(rotated, ['WS1', 'WS2', 'WS3', 'WS4']);
});

// ── rule 5: who may read ──

test('rule 5: the authorized admin may read the stored password; the read is audited', () => {
  const s = run(PRESETS['who-can-read']);
  assert.deepEqual(s.reader, { principal: 'it-admin', machine: 'WS1', allowed: true });
  assert.deepEqual(s.directory.audit, [{ principal: 'it-admin', machine: 'WS1', allowed: true, day: 30 }]);
});

test('rule 5: another user is denied; the denied request is audited too', () => {
  const s = run(PRESETS.denied);
  assert.equal(s.reader.principal, 'ana');
  assert.equal(s.reader.allowed, false);
  assert.equal(s.directory.audit[0].allowed, false);
});

test('rule 5: canRead needs the principal on the entry', () => {
  assert.equal(logic.canRead('it-admin', { readableBy: ['it-admin'] }), true);
  assert.equal(logic.canRead('ana', { readableBy: ['it-admin'] }), false);
  assert.equal(logic.canRead('it-admin', null), false);
});

// ── rule 6: LAPS is not enough ──

test('rule 6: a cached Domain Admin credential reaches every machine and the DC, LAPS or not', () => {
  const s = run(PRESETS['laps-not-enough']);
  assert.deepEqual(s.reachable, WS.concat(['DC1']));
  assert.equal(s.last.allowed, true);
  assert.equal(s.known.filter((c) => c.kind === 'domain').length, 1);
  assert.deepEqual(s.results.map((r) => [r.phase, r.reach]), [['shared', 5], ['laps', 1], ['lapsDa', 6]], 'the comparison shows it');
});

test('rule 6: with tiering the Domain Admin logon is refused: nothing cached, reach stays 1', () => {
  const s = run({ laps: true, daCached: true, tieringOn: true });
  assert.deepEqual(s.reachable, ['WS1']);
  assert.equal(s.last.allowed, false);
  assert.deepEqual(s.refused, [{ who: 'da-admin', tier: 0, machine: 'WS1' }]);
  assert.deepEqual(s.results.map((r) => r.phase), ['shared', 'laps'], 'a refused logon adds no result');
});

test('rule 6: the Domain Admin credential does not rotate: reach 6 after the rotation too', () => {
  const s = run({ laps: true, daCached: true, rotation: true });
  assert.equal(s.reachable.length, 6);
});

test('rule 6: tiering (copied logonAllowed): Tier 0 never on Tier 2; users anywhere', () => {
  assert.equal(logic.logonAllowed(0, 2, true), false);
  assert.equal(logic.logonAllowed(0, 2, false), true);
  assert.equal(logic.logonAllowed(0, 0, true), true);
  assert.equal(logic.logonAllowed(logic.USER, 2, true), true);
});

// ── presets and the run ──

test('steps per preset: shared 5, laps-on 8, rotation 9, who-can-read 10, denied 10, laps-not-enough 9', () => {
  const want = { shared: 5, 'laps-on': 8, rotation: 9, 'who-can-read': 10, denied: 10, 'laps-not-enough': 9 };
  for (const [k, over] of Object.entries(PRESETS)) assert.equal(logic.steps(P(over)), want[k], k);
});

test('the run order: shared part, LAPS part, then cached, rotation, read', () => {
  assert.deepEqual(kinds({ laps: true, daCached: true, rotation: true, reader: 'admin' }),
    ['baseline', 'compare', 'breach', 'known', 'reach', 'lapsOn', 'breachAgain', 'reachAgain', 'cached', 'rotate', 'read']);
  assert.deepEqual(kinds({ daCached: true, rotation: true, reader: 'admin' }), ['baseline', 'compare', 'breach', 'known', 'reach'],
    'without LAPS the LAPS-phase params do nothing');
});

test('every combination ends within 11 steps; done only at the last step', () => {
  for (const laps of [false, true]) for (const daCached of [false, true]) for (const tieringOn of [false, true])
    for (const rotation of [false, true]) for (const reader of ['none', 'admin', 'user']) for (const b of WS) {
      const p = P({ laps, daCached, tieringOn, rotation, reader, breachMachine: b });
      const n = logic.steps(p);
      assert.ok(n >= 5 && n <= 11);
      assert.equal(at(p, n - 1).done, false);
      assert.equal(at(p, n).done, true);
    }
});

test('the breached machine from the param flows into every event, credential, read and audit entry', () => {
  const over = { laps: true, daCached: true, rotation: true, reader: 'user', breachMachine: 'WS3' };
  const s = run(over);
  for (const e of s.log.filter((x) => x.kind === 'breach' || x.kind === 'breachAgain')) assert.equal(e.machine, 'WS3');
  assert.ok(s.known.every((k) => k.from === 'WS3'));
  assert.equal(at(over, 4).known[0].from, 'WS3');
  assert.equal(at(over, 7).known[0].secretId, 'WS3-1');
  assert.equal(s.reader.machine, 'WS3');
  assert.equal(s.directory.audit[0].machine, 'WS3');
  assert.ok(at(over, 0).machines.every((x) => !x.shown));
  assert.ok(at(over, 1).machines.every((x) => x.shown));
  assert.equal(at(over, 5).laps.enabled, false);
  assert.equal(at(over, 6).laps.enabled, true);
  assert.equal(at(Object.assign({}, over, { rotationDays: 14 }), 0).laps.rotationDays, 14);
});

test('reach per event: cached and rotate report it; the read runs end at 0; everything on ends at 6 in 11 steps', () => {
  assert.equal(run(PRESETS['laps-not-enough']).last.reach, 6);
  assert.equal(run(PRESETS.rotation).last.reach, 0);
  assert.deepEqual(run(PRESETS['who-can-read']).reachable, []);
  assert.deepEqual(run(PRESETS.denied).reachable, []);
  const all = P({ laps: true, daCached: true, rotation: true, reader: 'admin' });
  assert.equal(logic.steps(all), 11);
  assert.equal(at(all, 11).reachable.length, 6);
});

test('works (copied): a Tier 1 domain account on its own tier only; a user account nowhere', () => {
  assert.equal(logic.works({ kind: 'domain', tier: 1 }, { tier: 1, localAdminSecretId: 'x' }), true);
  assert.equal(logic.works({ kind: 'domain', tier: 1 }, { tier: 2, localAdminSecretId: 'x' }), false);
  assert.equal(logic.works({ kind: 'domain', tier: logic.USER }, { tier: 2, localAdminSecretId: 'x' }), false);
});

test('an unknown breach machine falls back to WS1', () => {
  assert.equal(at({ breachMachine: 'XX9' }, 3).breach.machine, 'WS1');
});

test('the password is never a literal: secret ids only', () => {
  const s = run({ laps: true, rotation: true, daCached: true, reader: 'admin' });
  const json = JSON.stringify(s);
  assert.ok(!/password"\s*:/.test(json));
  for (const x of s.machines) assert.match(x.localAdminSecretId, /^[A-Z]+\d-\d+$/);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const over of Object.values(PRESETS)) {
    const p = P(over);
    for (let n = 0; n <= logic.steps(p); n++) {
      const s = at(over, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P({ laps: true, daCached: true, rotation: true, reader: 'user' });
  const steps = logic.steps(p);
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= steps; n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = steps; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P({ laps: true, daCached: true, rotation: true, reader: 'admin' });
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
  assert.equal(meta.steps, logic.steps(P({})), 'meta.steps matches the model');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((x) => [...x[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
});
