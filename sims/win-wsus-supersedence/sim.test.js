// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-wsus-supersedence. Run: node --test sims/win-wsus-supersedence/
// Tie-breaks first, then one or more tests per rule (SPEC.md), the presets' numbers, then the template's generic block.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const at = (over, n) => kit.stateAt(logic, P(over), n);
const U = (s, id) => s.updates.find((u) => u.id === id);
const MONTHLY = { monthlyCleanup: true };
const OFFLINE = { monthlyCleanup: true, offlinePcs: 2 };
const NO_DELETE = { monthlyCleanup: true, deleteFiles: false };

// ── tie-breaks ──

test('T1: an update superseded in its release month is not declined by that month\'s run, but by the next', () => {
  const s2 = at(MONTHLY, 2);
  assert.equal(U(s2, 'DF-02-01').supersededAt, 2);
  assert.equal(U(s2, 'DF-02-01').declined, false);
  assert.equal(U(s2, 'DF-02-89').declined, false);
  assert.equal(U(s2, 'DF-02-90').supersededBy, null, 'the newest definition is active');
  const s3 = at(MONTHLY, 3);
  assert.equal(U(s3, 'DF-02-01').declined, true);
  assert.equal(U(s3, 'DF-02-01').declinedAt, 3);
  assert.equal(at(MONTHLY, 1).last.declined, 0, 'month 1: nothing has been on the server a month');
});

test('T2: last month\'s cumulative update, superseded this month, is declined in this month\'s run', () => {
  const s = at(MONTHLY, 2);
  for (const id of ['CL-01', 'SV-01', 'FW-01', 'DF-01-90']) {
    assert.equal(U(s, id).supersededAt, 2, id);
    assert.equal(U(s, id).declined, true, id);
  }
  assert.equal(s.last.declined, 93);
});

test('T3: the scan comes before the cleanup: a returning machine\'s report counts in the same month\'s run', () => {
  const s4 = at(OFFLINE, 4), s5 = at(OFFLINE, 5);
  assert.equal(U(s4, 'CL-04').neededBy, 10, 'the old report does not know CL-04: only the present PCs need it');
  assert.deepEqual(s5.last.back, ['LT-1', 'LT-2']);
  assert.equal(U(s5, 'CL-04').neededBy, 2);
  assert.equal(U(s5, 'CL-04').declined, false, 'held by the report made this month');
});

test('T4: decline before delete: an update declined in a run loses its files in the same run', () => {
  const s = at(MONTHLY, 2);
  assert.equal(U(s, 'CL-01').files, false);
  assert.equal(s.last.freedGB, 1.5);
});

test('T5: a declined update is not reported as needed and not installed; an absent client keeps its old report', () => {
  const s = at(OFFLINE, 5);
  assert.ok(s.updates.filter((u) => u.declined).every((u) => u.neededBy === 0));
  const lt = at(OFFLINE, 3).clients.find((c) => c.id === 'LT-1');
  assert.equal(lt.report.month, 1);
  assert.equal(lt.installed.client, 0, 'it left before installing');
  // a returning laptop installs the newest client CU, never a declined one
  const back = s.clients.find((c) => c.id === 'LT-1');
  assert.equal(back.installed.client, 5);
});

test('T6: cleanup off runs neither toggle; decline off leaves delete nothing to delete', () => {
  const off = at({ monthlyCleanup: false, declineSuperseded: true, deleteFiles: true }, 12);
  assert.equal(off.catalogue.declined, 0);
  assert.equal(off.contentGB, 18);
  assert.equal(off.last.ran, false);
  const noDecline = at({ monthlyCleanup: true, declineSuperseded: false, deleteFiles: true }, 12);
  assert.equal(noDecline.last.ran, true);
  assert.equal(noDecline.catalogue.declined, 0);
  assert.equal(noDecline.contentGB, 18);
});

// ── rules ──

test('rule 1: each new update supersedes the previous one of its family; the old one stays until declined', () => {
  const s = at({}, 3);
  assert.equal(U(s, 'CL-01').supersededBy, 'CL-02');
  assert.equal(U(s, 'CL-02').supersededBy, 'CL-03');
  assert.equal(U(s, 'CL-03').supersededBy, null);
  assert.equal(U(s, 'SV-02').supersededBy, 'SV-03');
  assert.equal(U(s, 'FW-02').supersededBy, 'FW-03');
  assert.equal(U(s, 'DF-02-90').supersededBy, 'DF-03-01', 'definitions chain across months');
  assert.equal(U(s, 'DF-03-44').supersededBy, 'DF-03-45');
  assert.equal(U(s, 'CL-01').declined, false);
  assert.deepEqual(s.last.superseded, [{ old: 'CL-02', by: 'CL-03' }, { old: 'SV-02', by: 'SV-03' }, { old: 'FW-02', by: 'FW-03' }]);
  assert.equal(s.updates.length, 3 * 93);
  assert.equal(s.catalogue.active, 4);
});

test('rule 2: a client that installed the newer update no longer needs the older one', () => {
  const s1 = at({}, 1);
  // month 1: everyone had nothing, so the month-1 report lists every update of the client's families
  assert.equal(U(s1, 'CL-01').neededBy, 10 + 0);
  assert.equal(U(s1, 'SV-01').neededBy, 2);
  assert.equal(U(s1, 'FW-01').neededBy, 12);
  assert.equal(U(s1, 'DF-01-05').neededBy, 12);
  const s2 = at({}, 2);
  assert.equal(U(s2, 'CL-01').neededBy, 0, 'every PC reported CL-01 installed');
  assert.equal(U(s2, 'CL-02').neededBy, 10);
  for (const c of s2.clients) {
    for (const f of Object.keys(c.installed)) {
      const newest = s2.updates[s2.newest[f]];
      assert.equal(c.installed[f], newest.seq, `${c.id} ${f} has the newest`);
    }
  }
});

test('rule 2: declining superseded updates never leaves a present client without the newest fix', () => {
  for (const over of [MONTHLY, OFFLINE, NO_DELETE, { monthlyCleanup: true, offlinePcs: 5 }]) {
    for (let n = 1; n <= 12; n++) {
      const s = at(over, n);
      const gone = s.last.left;   // rule 7: reported this month and left before installing
      for (const f of Object.keys(s.newest)) assert.equal(s.updates[s.newest[f]].declined, false, `newest ${f} never declined`);
      for (const c of s.clients.filter((c) => logic.present(c, n) && !gone.includes(c.id))) {
        for (const f of Object.keys(c.installed)) assert.equal(c.installed[f], s.updates[s.newest[f]].seq);
      }
    }
  }
});

test('rule 3b: an update superseded by an update that is not approved is not declined', () => {
  const p = P(MONTHLY);
  let s = kit.stateAt(logic, p, 1);
  // month 2, by hand: release, but the admin does not approve CL-02 (approvals are toy; the rule is the wizard's)
  s = JSON.parse(JSON.stringify(s));
  const ev = { released: [], superseded: [], downloadedGB: 0, away: [], back: [], ran: false, declined: 0, declinedCU: [], held: 0, heldCU: [], freedGB: 0 };
  logic.release(s, 2, ev);
  logic.approve(s, 2, ev);
  U(s, 'CL-02').approved = false;
  logic.scan(s, 2, ev);
  logic.clean(s, 2, ev);
  assert.equal(U(s, 'CL-01').declined, false);
  assert.equal(U(s, 'SV-01').declined, true);
  assert.equal(s.clients.find((c) => c.id === 'PC-01').installed.client, 1, 'an unapproved update is not installed');
  assert.equal(s.clients.find((c) => c.id === 'SRV-01').installed.server, 2);
});

test('rule 3c: an update on the server less than a month is never declined', () => {
  for (const over of [MONTHLY, OFFLINE]) {
    for (let n = 1; n <= 12; n++) {
      const s = at(over, n);
      for (const u of s.updates) if (u.declined) assert.ok(u.declinedAt - u.released >= 1, u.id);
    }
  }
});

test('rule 3d: a superseded update still needed by an away machine is held, then declined at the next run', () => {
  for (let n = 2; n <= 4; n++) {
    const s = at(OFFLINE, n);
    assert.equal(U(s, 'CL-01').neededBy, 2, `month ${n}`);
    assert.equal(U(s, 'CL-01').declined, false);
    assert.equal(U(s, 'FW-01').declined, false);
    assert.equal(U(s, 'DF-01-01').declined, false);
    assert.equal(U(s, 'SV-01').declined, true, 'no laptop needs the server CU');
    assert.equal(s.last.held, 92);
    assert.deepEqual(s.last.heldCU, ['CL-01', 'FW-01']);
  }
  assert.equal(U(at(OFFLINE, 3), 'CL-02').declined, true, 'the laptops never reported CL-02');
  const s5 = at(OFFLINE, 5);
  assert.deepEqual(s5.last.heldCU, ['CL-01', 'FW-01', 'CL-04', 'FW-04'], 'back with nothing installed: they still need month 1, and month 4');
  assert.equal(U(s5, 'CL-01').neededBy, 2);
  assert.equal(U(s5, 'CL-04').neededBy, 2);
  const s6 = at(OFFLINE, 6);
  for (const id of ['CL-01', 'FW-01', 'CL-04', 'FW-04']) assert.equal(U(s6, id).declinedAt, 6, id);
  assert.equal(s6.last.declined, 277);
});

test('rule 4: declining alone frees no disk space; delete removes only declined updates\' files', () => {
  const s = at(NO_DELETE, 12);
  assert.equal(s.catalogue.declined, 1023);
  assert.equal(s.contentGB, 18);
  assert.ok(at(MONTHLY, 12).updates.filter((u) => u.files).every((u) => !u.declined));
  assert.ok(at(MONTHLY, 12).updates.filter((u) => !u.declined && u.contentGB > 0).every((u) => u.files));
});

test('rule 4: delete removes every declined update\'s files, not only this run\'s', () => {
  // a year of declining without deleting, then one run with delete on
  const s = logic.step(at(NO_DELETE, 11), 12, P(MONTHLY));
  assert.equal(s.last.freedGB, 16.5);
  assert.equal(s.contentGB, 1.5);
  assert.equal(at(NO_DELETE, 12).history[11].freedGB, 0);
  assert.equal(at(MONTHLY, 12).history[11].freedGB, 1.5);
});

test('rule 5: scan cost counts every update not declined', () => {
  for (const over of [{}, MONTHLY, OFFLINE]) {
    const s = at(over, 7);
    assert.equal(s.scanCost, s.updates.filter((u) => !u.declined).length);
    assert.equal(s.scanCost, s.catalogue.active + s.catalogue.supersededOpen);
  }
  assert.equal(logic.relScan(at({}, 12)), 12);
  assert.equal(logic.relScan(at(MONTHLY, 12)), 1);
  assert.equal(logic.relScan(at({}, 0)), 0);
});

test('rule 6: content per month: 0.7 + 0.7 + 0.1 GB, definitions store nothing, downloaded on approval', () => {
  const s = at({}, 1);
  assert.equal(s.contentGB, 1.5);
  assert.equal(s.last.downloadedGB, 1.5);
  assert.ok(s.updates.filter((u) => u.family === 'defs').every((u) => u.contentGB === 0 && !u.files));
  assert.equal(U(s, 'CL-01').files, true);
});

test('rule 7: the laptops report in month 1 and leave before installing: what is held is what they really lack', () => {
  const s1 = at(OFFLINE, 1);
  assert.deepEqual(s1.last.left, ['LT-1', 'LT-2']);
  assert.deepEqual(at(OFFLINE, 2).last.left, []);
  assert.deepEqual(at({}, 1).last.left, []);
  for (let n = 1; n <= 4; n++) {
    const s = at(OFFLINE, n);
    for (const c of s.clients.filter((c) => c.away)) {
      assert.equal(c.report.month, 1);
      assert.deepEqual(c.installed, { client: 0, framework: 0, defs: 0 }, `month ${n}: nothing installed`);
      assert.ok(s.updates.filter((u) => logic.needs(c, u)).every((u) => u.seq > c.installed[u.family]), 'needed and not installed');
    }
  }
  assert.equal(at(OFFLINE, 5).clients.find((c) => c.id === 'LT-1').installed.client, 5, 'installed on return');
});

test('rule 7: the laptops are away in months 2–4 and back in month 5', () => {
  assert.deepEqual(at(OFFLINE, 1).last.away, []);
  assert.deepEqual(at(OFFLINE, 2).last.away, ['LT-1', 'LT-2']);
  assert.deepEqual(at(OFFLINE, 4).last.away, ['LT-1', 'LT-2']);
  assert.deepEqual(at(OFFLINE, 5).last.away, []);
  assert.deepEqual(at(OFFLINE, 5).last.back, ['LT-1', 'LT-2']);
  assert.deepEqual(at(OFFLINE, 6).last.back, []);
  assert.equal(at({ offlinePcs: 5 }, 1).clients.length, 17);
});

// ── presets: the numbers of SPEC.md "Expected numbers" ──

const row = (s, m) => { const h = s.history[m - 1]; return [h.active, h.supersededOpen, h.declined, h.contentGB, h.scanCost]; };

test('preset no-cleanup: 1112 superseded open, 18 GB, scan ×12', () => {
  const s = at({}, 12);
  assert.deepEqual(row(s, 1), [4, 89, 0, 1.5, 93]);
  assert.deepEqual(row(s, 2), [4, 182, 0, 3, 186]);
  assert.deepEqual(row(s, 5), [4, 461, 0, 7.5, 465]);
  assert.deepEqual(row(s, 12), [4, 1112, 0, 18, 1116]);
  const sup = (f) => s.updates.filter((u) => u.family === f && u.supersededBy).length;
  assert.equal(sup('client') + sup('server'), 22);
  assert.equal(sup('framework'), 11);
  assert.equal(sup('defs'), 1079);
});

test('preset monthly-cleanup: 89 superseded open, 1.5 GB, scan flat', () => {
  const s = at(MONTHLY, 12);
  assert.deepEqual(row(s, 1), [4, 89, 0, 1.5, 93]);
  for (let m = 2; m <= 12; m++) assert.deepEqual(row(s, m), [4, 89, 93 * (m - 1), 1.5, 93], `month ${m}`);
  assert.equal(s.history[11].declinedNow, 93);
  assert.equal(s.history[11].freedGB, 1.5);
});

test('preset decline-no-delete: catalogue as monthly, disk 18 GB', () => {
  const s = at(NO_DELETE, 12);
  for (let m = 1; m <= 12; m++) {
    const r = row(s, m);
    assert.deepEqual([r[0], r[1], r[2], r[4]], row(at(MONTHLY, 12), m).filter((_, i) => i !== 3));
    assert.equal(r[3], 1.5 * m);
  }
});

test('preset offline-machine: 92 held in months 2–4, 184 in month 5, released in month 6', () => {
  const s = at(OFFLINE, 12);
  assert.deepEqual(row(s, 1), [4, 89, 0, 1.5, 93]);
  assert.deepEqual(row(s, 2), [4, 181, 1, 2.3, 185]);
  assert.deepEqual(row(s, 3), [4, 181, 94, 2.3, 185]);
  assert.deepEqual(row(s, 4), [4, 181, 187, 2.3, 185]);
  assert.deepEqual(row(s, 5), [4, 273, 188, 3.1, 277]);
  assert.deepEqual(row(s, 6), [4, 89, 465, 1.5, 93]);
  assert.deepEqual(row(s, 12), [4, 89, 1023, 1.5, 93]);
  assert.deepEqual(s.history.map((h) => h.held), [0, 92, 92, 92, 184, 0, 0, 0, 0, 0, 0, 0]);
});

test('offlinePcs without cleanup changes nothing in the catalogue', () => {
  assert.deepEqual(at({ offlinePcs: 3 }, 12).history, at({}, 12).history);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (let n = 0; n <= logic.steps; n++) {
    const s = at(OFFLINE, n);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P(OFFLINE);
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= logic.steps; n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = logic.steps; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P(OFFLINE);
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
