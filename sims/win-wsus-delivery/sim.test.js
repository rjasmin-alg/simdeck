// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-wsus-delivery: the rules of SPEC.md (tie-breaks first), then the presets, then the generic block.
// Run: node --test sims/win-wsus-delivery/sim.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

// tests may speak the task's names (files, peering, throttleMbps); the page's switches are express, peerCache, throttle
const task = (o) => {
  const r = Object.assign({}, o);
  if ('files' in r) { r.express = r.files === 'express'; delete r.files; }
  if ('peering' in r) { r.peerCache = r.peering === 'peerCache'; delete r.peering; }
  if ('throttleMbps' in r) { r.throttle = r.throttleMbps === 2; delete r.throttleMbps; }
  return r;
};
const P = (over) => Object.assign({}, logic.defaults, task(over));
const at = (over) => logic.initial(P(over));
const preset = (id) => logic.presets.find((p) => p.id === id).params;
const src = (s) => s.perClient.map(logic.sourceOf);
const count = (s, k) => src(s).filter((x) => x === k).length;

const ALL = [];
for (const clients of [5, 6, 50, 199, 200]) {
  for (const wanMbps of logic.WAN_CHOICES) for (const throttle of [false, true]) {
    for (const express of [false, true]) for (const peerCache of [false, true]) for (const branchServer of [false, true]) {
      for (const updateFullMB of [100, 600, 1500]) ALL.push(P({ clients, wanMbps, throttle, express, peerCache, branchServer, updateFullMB }));
    }
  }
}

// ── tie-breaks first ──

test('T1: branch server and peer cache both on: the branch server wins, the peer cache adds nothing', () => {
  for (const files of ['full', 'express']) {
    const both = at({ branchServer: true, peering: 'peerCache', files });
    const server = at({ branchServer: true, files });
    assert.equal(both.mode, 'server');
    assert.equal(both.wanMB, server.wanMB);
    assert.deepEqual(both.perClient, server.perClient);
    assert.equal(count(both, 'peer'), 0);
    assert.equal(count(both, 'server'), 50);
    assert.equal(both.peerIdle, true);
    assert.equal(server.peerIdle, false);
  }
  assert.equal(at({ peering: 'peerCache' }).peerIdle, false);
});

test('T2: a cap equal to the link changes nothing; only a cap below the link is active', () => {
  const capped = at({ clients: 40, wanMbps: 2, throttleMbps: 2 });
  const free = at({ clients: 40, wanMbps: 2 });
  assert.equal(capped.rateMbps, 2);
  assert.equal(capped.seconds, 96000);
  assert.equal(capped.seconds, free.seconds);
  assert.equal(capped.throttleActive, false);
  assert.equal(at({ branchServer: true, wanMbps: 2, throttleMbps: 2 }).throttleActive, false, 'one transfer, cap = link');
  assert.equal(at({ branchServer: true, wanMbps: 10, throttleMbps: 2 }).throttleActive, true);
  assert.equal(at({ branchServer: true, wanMbps: 100, throttleMbps: 2 }).rateMbps, 2);
  // n × cap equal to the link changes nothing either: 50 clients × 2 = 100 Mbit/s
  const fifty = at({ wanMbps: 100, throttleMbps: 2 });
  assert.equal(fifty.rateMbps, 100);
  assert.equal(fifty.throttleActive, false);
  assert.equal(fifty.throttleBelowLink, true);
  assert.equal(at({ clients: 49, wanMbps: 100, throttleMbps: 2 }).rateMbps, 98);
  assert.equal(logic.rateMbps(2, 2), 2);
  assert.equal(logic.rateMbps(2, 10), 2, 'a cap above the link: the link');
  assert.equal(logic.rateMbps(10, 0), 10, '0 is no cap');
});

test('T3: under a peer cache the first client pulls over the WAN, every other from peers', () => {
  const s = at({ peering: 'peerCache' });
  assert.equal(logic.sourceOf(s.perClient[0]), 'wan');
  assert.deepEqual(s.perClient[0], { fromWan: 600, fromServer: 0, fromPeer: 0 });
  assert.deepEqual(s.perClient[1], { fromWan: 0, fromServer: 0, fromPeer: 600 });
  assert.equal(count(s, 'wan'), 1);
  assert.equal(count(s, 'peer'), 49);
  const few = at({ clients: 5, peering: 'peerCache', files: 'express' });
  assert.deepEqual(src(few), ['wan', 'peer', 'peer', 'peer', 'peer']);
  assert.equal(few.wanMB, 100);
});

test('T4: express with a branch server puts four times the full file on the WAN', () => {
  const s = at({ branchServer: true, files: 'express' });
  assert.equal(s.wanMB, 2400);
  assert.equal(s.perClientMB, 100);
  assert.ok(s.wanMB > at({ branchServer: true, files: 'full' }).wanMB, 'more than with full files');
  for (const p of ALL.filter((x) => x.branchServer)) {
    const e = logic.initial(Object.assign({}, p, { express: true })), f = logic.initial(Object.assign({}, p, { express: false }));
    assert.equal(e.wanMB, 4 * f.wanMB);
  }
});

// ── rules ──

test('rule 1: express files download one sixth, and the server stores four times the full file', () => {
  assert.equal(logic.perClientMB('full', 600), 600);
  assert.equal(logic.perClientMB('express', 600), 100);
  assert.equal(logic.storeMB('full', 600), 600);
  assert.equal(logic.storeMB('express', 600), 2400);
  const e = at({ files: 'express' });
  assert.equal(e.expressDeltaMB, 100);
  assert.equal(e.storeHqMB, 2400);
  assert.equal(e.storeBrMB, 0, 'no branch server, nothing stored there');
  assert.equal(at({ files: 'express', branchServer: true }).storeBrMB, 2400);
  assert.equal(at({ branchServer: true }).storeBrMB, 600);
  assert.equal(at({}).storeHqMB, 600);
  assert.equal(at({ updateFullMB: 1500, files: 'express' }).perClientMB, 250);
  assert.equal(at({ updateFullMB: 1500, files: 'express' }).storeHqMB, 6000);
});

test('rule 2: no branch server, no peer cache: every client pulls its own copy over the WAN', () => {
  assert.equal(at({}).wanMB, 30000);
  assert.equal(at({ clients: 7, updateFullMB: 300 }).wanMB, 2100);
  for (const p of ALL.filter((x) => !x.branchServer && !x.peerCache)) {
    const s = logic.initial(p);
    assert.equal(s.mode, 'wan');
    assert.equal(s.wanMB, p.clients * s.perClientMB);
    assert.equal(count(s, 'wan'), p.clients);
    for (const c of s.perClient) assert.equal(c.fromWan, s.perClientMB);
  }
});

test('rule 3: a branch server fetches what it stores once; the clients download from it', () => {
  const s = at({ branchServer: true });
  assert.equal(s.wanMB, 600);
  assert.equal(s.seconds, 480);
  for (const p of ALL.filter((x) => x.branchServer)) {
    const q = logic.initial(p);
    assert.equal(q.wanMB, q.storeBrMB, 'WAN = what WSUS-BR stores');
    assert.equal(q.wanMB, logic.storeMB(q.files, p.updateFullMB));
    assert.equal(count(q, 'server'), p.clients);
    for (const c of q.perClient) assert.equal(c.fromServer, q.perClientMB);
    // the WAN does not grow with the clients
    assert.equal(q.wanMB, logic.initial(Object.assign({}, p, { clients: 5 })).wanMB);
  }
});

test('rule 4: a peer cache puts one copy on the WAN, whatever the number of clients', () => {
  assert.equal(at({ peering: 'peerCache' }).wanMB, 600);
  assert.equal(at({ peering: 'peerCache', files: 'express' }).wanMB, 100);
  assert.equal(at({ peering: 'peerCache', files: 'express' }).seconds, 80);
  for (const p of ALL.filter((x) => !x.branchServer && x.peerCache)) {
    const s = logic.initial(p);
    assert.equal(s.mode, 'peer');
    assert.equal(s.wanMB, s.perClientMB);
    assert.equal(count(s, 'wan'), 1);
    assert.equal(count(s, 'peer'), p.clients - 1);
  }
});

test('rule 5: time = WAN megabytes × 8 / min(link, transfers × cap); the cap is per computer and leaves the bytes alone', () => {
  assert.equal(logic.seconds(30000, 10), 24000);
  assert.equal(logic.seconds(30000, 2), 120000);
  // one transfer over the WAN (WSUS-BR): the cap stretches it
  const capped = at({ branchServer: true, throttleMbps: 2 }), free = at({ branchServer: true });
  assert.equal(capped.wanMB, free.wanMB, 'same bytes');
  assert.equal(capped.seconds, 5 * free.seconds, 'longer');
  assert.equal(capped.seconds, 2400);
  assert.equal(capped.secondsUncapped, free.seconds);
  assert.equal(capped.wanTransfers, 1);
  // the first peer alone: capped too
  assert.equal(at({ peerCache: true, throttleMbps: 2 }).seconds, 2400);
  // fifty clients, each capped at 2 Mbit/s, still fill a 10 Mbit/s link together
  const many = at({ throttleMbps: 2 });
  assert.equal(many.wanTransfers, 50);
  assert.equal(many.rateMbps, 10);
  assert.equal(many.seconds, 24000);
  assert.equal(many.throttleActive, false);
  assert.equal(many.throttleBelowLink, true);
  // four clients' worth: 5 clients × 2 = 10 < 100
  assert.equal(at({ clients: 5, wanMbps: 100, throttleMbps: 2 }).rateMbps, 10);
  // no cap: never active
  for (const p of ALL.filter((x) => !x.throttle)) {
    const s = logic.initial(p);
    assert.equal(s.throttleActive, false);
    assert.equal(s.throttleBelowLink, false);
  }
  for (const p of ALL) {
    const s = logic.initial(p);
    const n = s.mode === 'wan' ? p.clients : 1;
    assert.equal(s.wanTransfers, n);
    const rate = p.throttle ? Math.min(p.wanMbps, 2 * n) : p.wanMbps;
    assert.equal(s.throttleMbps, p.throttle ? 2 : 0);
    assert.equal(s.rateMbps, rate);
    assert.ok(Math.abs(s.seconds - s.wanMB * 8 / rate) < 1e-9);
  }
});

test('rule 6 and the time format: seconds under a minute, else rounded minutes as h and min', () => {
  assert.deepEqual(logic.timeParts(24000), { h: 6, min: 40 });
  assert.deepEqual(logic.timeParts(4000), { h: 1, min: 7 });
  assert.deepEqual(logic.timeParts(480), { h: 0, min: 8 });
  assert.deepEqual(logic.timeParts(120000), { h: 33, min: 20 });
  assert.deepEqual(logic.timeParts(80), { h: 0, min: 1 });
  assert.deepEqual(logic.timeParts(48), { s: 48 });
  assert.deepEqual(logic.timeParts(59.4), { s: 59 });
  assert.deepEqual(logic.timeParts(59.6), { h: 0, min: 1 });
  assert.deepEqual(logic.timeParts(3599), { h: 1, min: 0 });
  assert.deepEqual(logic.timeParts(1200000), { h: 333, min: 20 });
});

test('every client gets the per-client size from exactly one source', () => {
  for (const p of ALL) {
    const s = logic.initial(p);
    assert.equal(s.perClient.length, p.clients);
    for (const c of s.perClient) {
      const parts = [c.fromWan, c.fromServer, c.fromPeer];
      assert.equal(parts.filter((x) => x > 0).length, 1);
      assert.equal(parts.reduce((a, b) => a + b, 0), s.perClientMB);
    }
    assert.equal(s.baselineMB, p.clients * p.updateFullMB);
    assert.ok(Math.abs(s.wanSharePerClientMB * p.clients - s.wanMB) < 1e-9);
    assert.ok(s.wanMB <= s.baselineMB * 4, 'never more than the express set per client');
  }
});

// ── presets (SPEC.md, "Expected numbers") ──

test('presets give the expected numbers', () => {
  const want = {
    'full-from-hq': [30000, 10, 24000, { wan: 50 }],
    'express-from-hq': [5000, 10, 4000, { wan: 50 }],
    'peer-cache': [600, 10, 480, { wan: 1, peer: 49 }],
    'branch-server-express': [2400, 10, 1920, { server: 50 }],
    throttled: [600, 2, 2400, { server: 50 }]
  };
  assert.deepEqual(logic.presets.map((p) => p.id), Object.keys(want));
  for (const [id, [wan, rate, sec, bars]] of Object.entries(want)) {
    const s = at(preset(id));
    assert.equal(s.wanMB, wan, id);
    assert.equal(s.rateMbps, rate, id);
    assert.equal(s.seconds, sec, id);
    for (const k of ['wan', 'server', 'peer']) assert.equal(count(s, k), bars[k] || 0, `${id} ${k}`);
  }
  assert.equal(at(preset('express-from-hq')).storeHqMB, 2400);
  assert.deepEqual(logic.timeParts(at(preset('throttled')).seconds), { h: 0, min: 40 });
  assert.equal(at(preset('throttled')).throttleActive, true);
});

test('changed names the totals and bars that differ', () => {
  const a = at({}), b = at({ peering: 'peerCache' });
  const c = logic.changed(a, b);
  assert.deepEqual(c.totals, ['wanMB', 'seconds']);
  assert.equal(c.bars.length, 49);
  assert.equal(c.bars[0], 1);
  assert.deepEqual(logic.changed(null, a), { totals: [], bars: [] });
  assert.deepEqual(logic.changed(a, at({})), { totals: [], bars: [] });
  // more clients: the new bars are changed, the old ones not
  const more = logic.changed(at({ clients: 50 }), at({ clients: 52 }));
  assert.deepEqual(more.bars, [50, 51]);
  assert.deepEqual(more.totals, ['wanMB', 'seconds']);
  // express: every bar shrinks, the store grows
  const ex = logic.changed(a, at({ files: 'express' }));
  assert.equal(ex.bars.length, 50);
  assert.ok(ex.totals.includes('storeHqMB') && ex.totals.includes('perClientMB'));
  // the cap on one transfer: the time, the rate and the cap's state
  assert.deepEqual(logic.changed(at({ branchServer: true }), at({ branchServer: true, throttleMbps: 2 })).totals, ['seconds', 'rateMbps', 'throttleActive']);
  // the cap on fifty clients: nothing changes
  assert.deepEqual(logic.changed(a, at({ throttleMbps: 2 })).totals, []);
  // the link under an active cap: the cap stops binding
  assert.deepEqual(logic.changed(at({ branchServer: true, throttleMbps: 2 }), at({ branchServer: true, throttleMbps: 2, wanMbps: 2 })).totals, ['throttleActive']);
});

test('params are normalised: out of range and unknown values fall back', () => {
  assert.deepEqual(logic.norm({ clients: 999, wanMbps: 7, throttle: 'no', express: 2, peerCache: 'x', branchServer: 'no', updateFullMB: 9999 }),
    { clients: 200, wanMbps: 10, throttle: false, express: false, peerCache: false, branchServer: false, updateFullMB: 1500 });
  assert.equal(logic.norm({ clients: 1 }).clients, 5);
  assert.equal(logic.norm({ clients: 'x' }).clients, 50);
  assert.equal(logic.norm({ clients: null }).clients, 50);
  assert.equal(logic.norm({ clients: true }).clients, 50, 'a boolean is no number');
  assert.equal(logic.norm({ clients: 12.6 }).clients, 13);
  assert.equal(logic.norm({ updateFullMB: 640 }).updateFullMB, 600, 'snapped to the step of 100');
  assert.equal(logic.norm({ updateFullMB: 0 }).updateFullMB, 100);
  assert.equal(logic.norm({ wanMbps: '100' }).wanMbps, 100, 'a URL string');
  assert.equal(logic.norm({ throttle: 'true' }).throttle, true);
  assert.equal(logic.norm({ branchServer: 'true' }).branchServer, true);
  assert.deepEqual(logic.norm(undefined), logic.defaults);
});

test('the switches give the task\'s names: files, peering, throttleMbps', () => {
  assert.deepEqual(logic.expand(logic.norm({})), { clients: 50, wanMbps: 10, throttleMbps: 0, files: 'full', peering: 'none', branchServer: false, updateFullMB: 600 });
  const e = logic.expand(logic.norm({ throttle: true, express: true, peerCache: true }));
  assert.equal(e.throttleMbps, 2);
  assert.equal(e.files, 'express');
  assert.equal(e.peering, 'peerCache');
  const s = at({ throttle: true, express: true, peerCache: true });
  assert.equal(s.throttleMbps, 2);
  assert.equal(s.files, 'express');
  assert.equal(s.peering, 'peerCache');
  assert.equal(logic.THROTTLE_MBPS, 2);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe', () => {
  for (const p of ALL) {
    const s = logic.initial(p);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});

test('the model is deterministic and does not mutate its params', () => {
  const p = P(preset('branch-server-express'));
  const copy = structuredClone(p);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  assert.deepEqual(p, copy);
  assert.equal(kit.stepsOf(logic, p), 0, 'explorer: no steps');
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset is named in both tables; the page is an explorer', () => {
  for (const lang of ['hr', 'en']) {
    for (const p of logic.presets) {
      for (const k of Object.keys(p.params)) assert.ok(k in logic.defaults, `${p.id}: ${k} is a model param`);
      assert.ok(strings[lang]['preset_' + p.id], `${lang} name of ${p.id}`);
      assert.ok(strings[lang]['hint_' + p.id], `${lang} hint of ${p.id}`);
    }
    for (const k of ['wan', 'server', 'peer']) assert.ok(strings[lang]['leg_' + k], `${lang} leg_${k}`);
  }
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.class, 'explorer');
  assert.equal(meta.steps, undefined);
});
