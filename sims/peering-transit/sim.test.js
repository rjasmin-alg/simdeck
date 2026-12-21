// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for peering-transit (rules: SPEC.md). Tie-breaks first, then the rules in order, then the presets and the
// generic block every sim keeps. Run: node --test sims/peering-transit/sim.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (o) => Object.assign({}, logic.defaults, o || {});
const S = (o) => logic.initial(P(o));
const preset = (id) => logic.presets.find((x) => x.id === id).params;
const hops = (h) => (h ? h.join(' ') : null);
const pays = (s) => s.payments.map((x) => `${x.payer}>${x.payee} ${x.cost}`);
const FAILS = ['none'].concat(logic.LINKS.map((l) => l.id));
/** Every combination of peering, leak, failed link and destination: 112 states. */
function every(fn) {
  for (const ixpPeering of [false, true]) for (const r2Leaks of [false, true]) for (const failLink of FAILS) {
    for (const dest of logic.DESTS) {
      const p = P({ ixpPeering, r2Leaks, failLink, dest });
      fn(p, logic.initial(p));
    }
  }
}
const route = (from, rel, path) => ({ from, rel, lp: logic.LP[rel], path });

// ── tie-breaks (rule 4) ──

test('tie-break (rule 4): equal relationship and length → the lower router ID (T1 192.0.2.1 before T2 192.0.2.2)', () => {
  const d = logic.decide([route('T2', 'provider', [64497, 64501]), route('T1', 'provider', [64496, 64501])]);
  assert.equal(d.best.from, 'T1');
  assert.equal(d.by, 'rid');
});

test('tie-break (rule 4): equal relationship → the shorter AS path', () => {
  const d = logic.decide([route('T1', 'provider', [64496, 64497, 64501]), route('T2', 'provider', [64497, 64501])]);
  assert.equal(d.best.from, 'T2');
  assert.equal(d.by, 'len');
});

test('tie-break (rule 4): relationship (local preference) decides before length: a longer peer route beats a shorter provider route', () => {
  const d = logic.decide([route('T1', 'provider', [64496]), route('R2', 'peer', [64499, 64497, 64496])]);
  assert.equal(d.best.from, 'R2');
  assert.equal(d.by, 'lp');
});

test('tie-break: router IDs compare as numbers, not as text or joined digits', () => {
  assert.ok(logic.ridNum('192.0.2.10') > logic.ridNum('192.0.2.9'));
  assert.ok(logic.ridNum('192.0.2.10') < logic.ridNum('192.0.3.1'));
});

// ── rule 1: transit ──

test('rule 1: on every link that carries the traffic, a c2p link is paid by the customer (a) to the provider (b)', () => {
  every((p, s) => {
    for (const x of s.payments) {
      const l = logic.linkOf(x.link);
      assert.equal(l.kind, 'c2p');
      assert.equal(x.payer, l.a);
      assert.equal(x.payee, l.b);
    }
  });
});

test('rule 1: a provider announces its customer\'s routes to everyone, so every AS reaches L1 with all links up', () => {
  const s = S();
  for (const id of ['T1', 'T2', 'R1', 'R2', 'L2']) assert.ok(s.reach[id].to.includes('L1'), id);
  assert.equal(logic.relOf('T1', 'R1'), 'customer');
  assert.equal(logic.relOf('R1', 'T1'), 'provider');
  assert.equal(logic.relOf('T1', 'T2'), 'peer');
  assert.equal(logic.relOf('L1', 'T1'), null);
});

// ── rule 2: peering ──

test('rule 2: at the IXP, R2 gives R1 only its own and its customer\'s routes (R2, L2), not T2\'s or T1\'s', () => {
  const s = S({ ixpPeering: true });
  assert.deepEqual(s.ixp.R2toR1.filter((x) => x.sends).map((x) => x.origin), ['R2', 'L2']);
  assert.deepEqual(s.ixp.R1toR2.filter((x) => x.sends).map((x) => x.origin), ['R1', 'L1']);
});

test('rule 2: each side announces at the IXP in a fixed order: own, its customer\'s, then the tier-1s\'', () => {
  const s = S({ ixpPeering: true });
  assert.deepEqual(s.ixp.R2toR1.map((x) => x.origin), ['R2', 'L2', 'T2', 'T1']);
  assert.deepEqual(s.ixp.R1toR2.map((x) => x.origin), ['R1', 'L1', 'T1', 'T2']);
});

test('rule 2: a peering link costs nothing, whatever it carries', () => {
  every((p, s) => {
    for (const l of s.links) if (l.kind === 'p2p') assert.equal(l.cost, 0, l.id);
  });
});

test('rule 2: without ixpPeering there is no R1–R2 session even when its IXP port is up', () => {
  const s = S({ ixpPeering: false, failLink: 'none' });
  assert.equal(s.rel.find((l) => l.id === 'R1-R2').up, false);
  assert.equal(s.ixp, null);
});

// ── rule 3: export (valley-free) ──

test('rule 3: own and customer routes go to everyone; peer and provider routes only to customers', () => {
  const scene = logic.sceneOf(P());
  const own = { local: true, path: [] }, fromCust = { rel: 'customer', path: [1] };
  const fromPeer = { rel: 'peer', path: [1] }, fromProv = { rel: 'provider', path: [1] };
  for (const n of ['T1', 'R2', 'L1']) {
    assert.equal(logic.exports(scene, 'R1', own, n), true, 'own to ' + n);
    assert.equal(logic.exports(scene, 'R1', fromCust, n), true, 'customer route to ' + n);
  }
  assert.equal(logic.exports(scene, 'R1', fromProv, 'L1'), true, 'provider route to a customer');
  assert.equal(logic.exports(scene, 'R1', fromProv, 'R2'), false, 'provider route to a peer');
  assert.equal(logic.exports(scene, 'R1', fromPeer, 'T1'), false, 'peer route to a provider');
  assert.equal(logic.exports(scene, 'T1', fromPeer, 'T2'), false, 'peer route to another peer');
  assert.equal(logic.exports(scene, 'R1', null, 'L1'), false, 'no route, nothing to export');
});

test('rule 3: without the leak, every traffic path is valley-free: up (c2p)*, at most one peering, then down', () => {
  every((p, s) => {
    if (p.r2Leaks) return;
    for (const h of [s.out, s.back]) {
      if (!h) continue;
      let phase = 0;   // 0 up, 1 after the peering, 2 down
      for (let i = 0; i + 1 < h.length; i++) {
        const rel = logic.relOf(h[i], h[i + 1]);   // what the next hop is to this one
        if (rel === 'provider') assert.equal(phase, 0, hops(h));
        else if (rel === 'peer') { assert.equal(phase, 0, hops(h)); phase = 1; }
        else phase = 2;
      }
    }
  });
});

test('rule 3: R1 reaches T2 via T1 even when it peers with T2\'s customer R2', () => {
  const s = S({ ixpPeering: true, dest: 'T2' });
  assert.equal(hops(s.out), 'L1 R1 T1 T2');
  assert.deepEqual(s.rib.rib.map((e) => e.from), ['T1']);
  assert.equal(s.ixp.R2toR1.find((x) => x.origin === 'T2').why, 'blocked');
});

test('rule 3 broken (route leak): R2 announces its provider\'s routes to R1, and only to R1', () => {
  const s = S({ ixpPeering: true, dest: 'T2', r2Leaks: true });
  assert.equal(s.ixp.R2toR1.find((x) => x.origin === 'T2').why, 'leak');
  assert.equal(s.ixp.R1toR2.find((x) => x.origin === 'T2').sends, false, 'R1 does not leak');
  const scene = logic.sceneOf(P({ r2Leaks: true }));
  assert.equal(logic.exports(scene, 'R2', { rel: 'provider', path: [1] }, 'R1'), true);
  assert.equal(logic.exports(scene, 'R2', { rel: 'peer', path: [1] }, 'T2'), false, 'not up to its provider');
});

// ── rule 4: preference by relationship ──

test('rule 4: local preference customer > peer > provider', () => {
  assert.ok(logic.LP.customer > logic.LP.peer && logic.LP.peer > logic.LP.provider);
});

test('rule 4: with peering on, R1 prefers the peer route to L2 over the provider route, by local preference', () => {
  const s = S({ ixpPeering: true });
  assert.deepEqual(s.rib.rib.map((e) => e.from).sort(), ['R2', 'T1']);
  assert.equal(s.rib.best.from, 'R2');
  assert.equal(s.rib.by, 'lp');
});

test('rule 4: with the leak, R1 takes the longer peer route to T1 ([R2 T2 T1]) over its provider T1 directly', () => {
  const s = S({ ixpPeering: true, dest: 'T1', r2Leaks: true });
  assert.equal(s.rib.best.from, 'R2');
  assert.deepEqual(s.rib.best.path, [64499, 64497, 64496]);
  assert.equal(hops(s.out), 'L1 R1 R2 T2 T1');
});

// ── rule 5: tier-1 ──

test('rule 5: with every link up, T1 and T2 reach every AS and none of their best routes comes from a provider', () => {
  every((p, s) => {
    if (p.failLink !== 'none') return;
    for (const id of ['T1', 'T2']) {
      assert.equal(s.reach[id].to.length, 5, id);
      assert.equal(s.reach[id].viaProvider, false, id);
    }
  });
});

test('rule 5: the other ASes do buy transit: L1, L2, R1 and R2 each have a best route from a provider', () => {
  const s = S();
  for (const id of ['R1', 'R2', 'L1', 'L2']) assert.equal(s.reach[id].viaProvider, true, id);
});

test('rule 5: without the T1–T2 peering, L1 and L2 lose each other; R1–R2 peering brings back L2, never T2', () => {
  assert.equal(S({ failLink: 'T1-T2' }).out, null);
  assert.equal(hops(S({ failLink: 'T1-T2', ixpPeering: true }).out), 'L1 R1 R2 L2');
  assert.equal(S({ failLink: 'T1-T2', ixpPeering: true, dest: 'T2' }).out, null);
});

// ── rule 6: cost ──

test('rule 6: each paying link costs price × Mbit/s, in whole euros without float error', () => {
  assert.deepEqual(pays(S({ price: 0.3 })).map((x) => x.split(' ')[1]), ['300', '300', '300', '300']);
  assert.equal(S({ price: 2, mbps: 10000 }).total, 80000);
  assert.equal(S({ price: 0.1, mbps: 100 }).total, 40);
  every((p, s) => {
    for (const l of s.links) assert.ok(Number.isInteger(l.cost) && l.cost >= 0, l.id);
  });
});

test('rule 6: every price step (0.1–2, as a slider sums it) × every volume gives whole euros', () => {
  for (let k = 1; k <= 20; k++) {
    const price = [k / 10, 0.1 * k, 0.1 + 0.1 * (k - 1)];   // the same step, reached three float ways
    for (const pr of price) for (const mbps of [100, 300, 700, 1000, 3300, 9900, 10000]) {
      const s = S({ price: pr, mbps });
      for (const x of s.payments) assert.equal(x.cost, (k * mbps) / 10, `${pr} × ${mbps}`);
    }
  }
});

test('rule 6: a link carrying one direction only is billed on it in full (the larger direction)', () => {
  const s = S({ ixpPeering: true, dest: 'T2', r2Leaks: true });
  const r1t1 = s.links.find((l) => l.id === 'R1-T1');
  assert.equal(r1t1.out, null);
  assert.equal(r1t1.back, 'T1');
  assert.equal(r1t1.cost, 500);
});

test('rule 6: a route one way only: that direction still flows and is billed, the other carries nothing', () => {
  const s = S({ ixpPeering: true, r2Leaks: true, failLink: 'R1-T1', dest: 'T2' });
  assert.equal(hops(s.out), 'L1 R1 R2 T2');
  assert.equal(s.back, null, 'T2 learns L1 from nobody: R2 does not leak towards T2');
  assert.deepEqual(pays(s), ['L1>R1 500', 'R2>T2 500']);
});

test('rule 6: no route, no traffic, no payment', () => {
  const s = S({ failLink: 'T1-T2' });
  assert.deepEqual(s.payments, []);
  assert.equal(s.total, 0);
});

// ── convergence ──

test('every combination converges within 6 rounds, and the traffic never loops', () => {
  every((p, s) => {
    assert.ok(s.converged);
    assert.ok(s.rounds <= 6, String(s.rounds));
    for (const h of [s.out, s.back]) if (h) assert.equal(new Set(h).size, h.length);
  });
});

// ── presets (SPEC.md) ──

test('preset transit-only: L1 R1 T1 T2 R2 L2; four payments of 500 €, the T1–T2 peering free', () => {
  const s = S(preset('transit-only'));
  assert.equal(hops(s.out), 'L1 R1 T1 T2 R2 L2');
  assert.equal(hops(s.back), 'L2 R2 T2 T1 R1 L1');
  assert.deepEqual(pays(s), ['L1>R1 500', 'R1>T1 500', 'L2>R2 500', 'R2>T2 500']);
  assert.equal(s.links.find((l) => l.id === 'T1-T2').mbps, 1000);
  assert.equal(s.links.find((l) => l.id === 'T1-T2').cost, 0);
});

test('preset ixp-peering: L1 R1 R2 L2; R1 and R2 stop paying (−500 € each), L1 and L2 still pay', () => {
  const s = S(preset('ixp-peering'));
  assert.equal(hops(s.out), 'L1 R1 R2 L2');
  assert.deepEqual(pays(s), ['L1>R1 500', 'L2>R2 500']);
  const before = logic.billOf(S(preset('transit-only'))), now = logic.billOf(s);
  assert.equal(before.R1 - now.R1, 500);
  assert.equal(before.R2 - now.R2, 500);
  assert.deepEqual(logic.changedLinks(S(preset('transit-only')), s), ['R1-T1', 'R2-T2', 'T1-T2', 'R1-R2']);
});

test('preset no-free-transit: L1 ↔ T2 via T1 both ways; L1 and R1 pay', () => {
  const s = S(preset('no-free-transit'));
  assert.equal(hops(s.out), 'L1 R1 T1 T2');
  assert.equal(hops(s.back), 'T2 T1 R1 L1');
  assert.deepEqual(pays(s), ['L1>R1 500', 'R1>T1 500']);
});

test('preset no-free-transit with the leak on: out via R2, back via T1; R2 pays T2 500 € for R1\'s traffic', () => {
  const s = S(Object.assign({}, preset('no-free-transit'), { r2Leaks: true }));
  assert.equal(hops(s.out), 'L1 R1 R2 T2');
  assert.equal(hops(s.back), 'T2 T1 R1 L1');
  assert.deepEqual(pays(s), ['L1>R1 500', 'R1>T1 500', 'R2>T2 500']);
});

test('preset peering-down: back to the transit path and its four payments', () => {
  const s = S(preset('peering-down'));
  assert.equal(hops(s.out), 'L1 R1 T1 T2 R2 L2');
  assert.deepEqual(pays(s), pays(S(preset('transit-only'))));
  assert.equal(s.ixp, null);
});

test('changed marks a link whose traffic only changed direction (preset 3 → leak: R1–T1 carries the return only)', () => {
  const base = S(preset('no-free-transit'));
  const leak = S(Object.assign({}, preset('no-free-transit'), { r2Leaks: true }));
  const ch = logic.changedLinks(base, leak);
  assert.ok(ch.includes('R1-T1'), ch.join());
  assert.ok(ch.includes('T1-T2'), ch.join());
  assert.deepEqual(ch, ['R1-T1', 'R2-T2', 'T1-T2', 'R1-R2']);
});

test('every preset names a base preset that exists (the page compares with it)', () => {
  for (const p of logic.presets) if (p.base) assert.ok(logic.presets.some((x) => x.id === p.base), p.id);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe', () => {
  every((p, s) => assert.deepEqual(JSON.parse(JSON.stringify(s)), s));
});

test('the model is deterministic and does not mutate its params', () => {
  const p = P({ ixpPeering: true, dest: 'T2', r2Leaks: true });
  const copy = structuredClone(p);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  assert.deepEqual(p, copy);
  assert.equal(kit.stepsOf(logic, p), 0, 'explorer: no steps');
});

test('out-of-range params are clamped, an unknown destination falls back to L2', () => {
  const s = S({ mbps: 99999, price: -1, dest: 'X', failLink: 'X' });
  assert.equal(s.mbps, 10000);
  assert.equal(s.price, 0.1);
  assert.equal(s.dest, 'L2');
  assert.ok(s.rel.every((l) => l.up || l.ixp), 'an unknown failed link fails nothing');
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset is valid for the model and named in both tables; the page is an explorer', () => {
  for (const p of logic.presets) {
    for (const k of Object.keys(p.params)) assert.ok(k in logic.defaults, `${p.id}: ${k}`);
    for (const lang of ['hr', 'en']) {
      assert.ok(strings[lang]['preset_' + p.id], `${lang} name of ${p.id}`);
      assert.ok(strings[lang]['hint_' + p.id], `${lang} hint of ${p.id}`);
    }
  }
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.class, 'explorer');
  assert.equal(meta.steps, undefined);
});
