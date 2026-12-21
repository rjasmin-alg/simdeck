// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for the registry explorer. Run: node --test sims/win-registry/
// Order: tie-breaks, then the rules of SPEC.md §2, then the expected values of SPEC.md §3, then the generic block.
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
const S = (over) => logic.initial(P(over));
const ANA = logic.USERS.ana.sid;
const ADMIN = logic.USERS.admin.sid;
const AP_M = 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer';
const AP_U = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer';
const AP_PLAIN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\AutoplayHandlers';

// ── tie-breaks (SPEC.md §5) ──

test('tie-break: a machine policy beats a user policy for the same setting', () => {
  const s = S({ policyScope: 'both' });
  assert.equal(s.effective.from, 'machine-policy');
  assert.equal(s.effective.key, AP_M);
  assert.equal(s.effective.value.data, 255);
  // both were written, the user one is still there but not read
  assert.deepEqual(s.written.map((w) => w.scope), ['machine', 'user']);
  assert.equal(s.ladder[1].value.data, 181);
  assert.equal(s.ladder[1].effective, false);
  assert.deepEqual(s.ladder.map((r) => r.effective), [true, false, false]);
  for (const id of ['autoplay', 'error-reporting']) {
    assert.equal(S({ setting: id, policyScope: 'both' }).effective.from, 'machine-policy', id);
  }
});

test('tie-break: HKCR reads a key from the user side when both sides hold it, else from the machine', () => {
  const store = logic.baseStore('ana');
  assert.equal(logic.canonical('HKCR\\.txt', 'ana', store), 'HKU\\' + ANA + '_Classes\\.txt');
  assert.equal(logic.canonical('HKCR\\.log', 'ana', store), 'HKLM\\SOFTWARE\\Classes\\.log');
  const admin = logic.baseStore('admin');
  assert.equal(logic.canonical('HKCR\\.txt', 'admin', admin), 'HKLM\\SOFTWARE\\Classes\\.txt');
  assert.equal(S({ sel: 'HKCR\\.txt' }).info.values[0].data, 'Editor.Ana');
  assert.equal(S({ sel: 'HKCR\\.txt' }).info.origin, 'user');
  assert.equal(S({ sel: 'HKCR\\.txt', user: 'admin' }).info.values[0].data, 'txtfile');
  assert.equal(S({ sel: 'HKCR\\.txt', user: 'admin' }).info.origin, 'machine');
});

test('tie-break: an existing selection beats the jump; a missing one falls back to it', () => {
  assert.equal(S({ policyScope: 'machine' }).selected, AP_M);
  assert.equal(S({ policyScope: 'machine', sel: 'HKCU\\Environment' }).selected, 'HKCU\\Environment');
  // Ana's Classes hive is not loaded for Admin
  assert.equal(S({ user: 'admin', sel: 'HKU\\' + ANA + '_Classes' }).selected, null);
  assert.equal(S({ user: 'admin', policyScope: 'machine', sel: 'HKU\\' + ANA }).selected, AP_M);
  // the jump is the effective write when several were written
  assert.equal(S({ policyScope: 'both' }).selected, AP_M);
  assert.equal(S({ policyScope: 'both' }).lastPolicy.key, AP_M);
  assert.equal(S({ policyScope: 'both', setting: 'screen-saver' }).selected, 'HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop');
});

test('tie-break: unknown params are the defaults, never an error', () => {
  for (const k of ['constructor', '__proto__', 'toString', 'x', null, undefined, '']) {
    const s = S({ user: k, policyScope: k, setting: k, sel: k });
    assert.equal(s.user, 'ana', String(k));
    assert.equal(s.policyScope, 'none');
    assert.equal(s.setting, 'autoplay');
    assert.equal(s.selected, null);
    assert.equal(s.lastPolicy, null);
  }
  assert.equal(S({ sel: 'HKLM\\NOPE' }).selected, null);
  assert.equal(S({ sel: 'HKLM\\SOFTWARE\\Classes\\constructor' }).selected, null);
});

// ── rule 1: keys and values ──

test('rule 1: every value has a name, a known type and data; every ancestor of a key is a key', () => {
  for (const u of logic.USER_IDS) {
    const store = logic.baseStore(u);
    for (const [k, key] of Object.entries(store)) {
      const parent = k.includes('\\') ? k.slice(0, k.lastIndexOf('\\')) : null;
      if (parent) assert.ok(parent in store, `parent of ${k}`);
      for (const v of key.values) {
        assert.equal(typeof v.name, 'string');
        assert.ok(logic.TYPES.includes(v.type), `${k}\\${v.name}: ${v.type}`);
        if (v.type === 'REG_DWORD') assert.ok(Number.isInteger(v.data) && v.data >= 0 && v.data <= 0xffffffff);
        else assert.equal(typeof v.data, 'string');
      }
    }
  }
});

test('rule 1: children sort case-insensitively; (Default) comes first among values', () => {
  const store = logic.baseStore('ana');
  assert.deepEqual(logic.childrenOf(store, '', 'ana'), ['HKCR', 'HKCU', 'HKLM', 'HKU']);
  assert.deepEqual(logic.childrenOf(store, 'HKLM', 'ana'), ['HARDWARE', 'SAM', 'SECURITY', 'SOFTWARE', 'SYSTEM']);
  assert.deepEqual(logic.childrenOf(store, 'HKU', 'ana'), ['.DEFAULT', ANA, ANA + '_Classes']);
  assert.deepEqual(logic.childrenOf(store, 'HKCU', 'ana'), ['Control Panel', 'Environment', 'Software']);
  logic.setValue(store, 'HKLM\\SYSTEM\\T', { name: 'b', type: 'REG_SZ', data: '' });
  logic.setValue(store, 'HKLM\\SYSTEM\\T', { name: '(Default)', type: 'REG_SZ', data: '' });
  logic.setValue(store, 'HKLM\\SYSTEM\\T', { name: 'A', type: 'REG_SZ', data: '' });
  logic.setValue(store, 'HKLM\\SYSTEM\\T', { name: '$x', type: 'REG_SZ', data: '' }); // sorts before '(' by code
  assert.deepEqual(logic.valuesOf(store, 'HKLM\\SYSTEM\\T').map((v) => v.name), ['(Default)', '$x', 'A', 'b']);
  // value names compare case-insensitively: writing B replaces b
  logic.setValue(store, 'HKLM\\SYSTEM\\T', { name: 'B', type: 'REG_SZ', data: 'x' });
  assert.deepEqual(logic.valuesOf(store, 'HKLM\\SYSTEM\\T').map((v) => v.name), ['(Default)', '$x', 'A', 'B']);
});

test('edge case: a REG_DWORD reads in hex and in decimal, each labelled', () => {
  assert.deepEqual(logic.dwordOf(255), { hex: '0x000000ff', dec: '255' });
  assert.deepEqual(logic.dwordOf(181), { hex: '0x000000b5', dec: '181' });
  assert.deepEqual(logic.dwordOf(0), { hex: '0x00000000', dec: '0' });
  assert.deepEqual(logic.dwordOf(0xffffffff), { hex: '0xffffffff', dec: '4294967295' });
  const v = S({ policyScope: 'machine' }).info.values[0];
  assert.equal(v.hex, '0x000000ff');
  assert.equal(v.dec, '255');
  // a REG_SZ that holds digits stays a string, no hex
  const ss = S({ sel: 'HKCU\\Control Panel\\Desktop' }).info.values.find((x) => x.name === 'ScreenSaveTimeOut');
  assert.equal(ss.data, '900');
  assert.equal(ss.hex, undefined);
});

// ── rule 2: HKCU is a link to the acting user's hive ──

test('rule 2: HKCU\\X is HKU\\<SID>\\X of the acting user; Classes is the user\'s Classes hive', () => {
  assert.equal(logic.canonical('HKCU\\Environment', 'ana'), 'HKU\\' + ANA + '\\Environment');
  assert.equal(logic.canonical('HKCU\\Environment', 'admin'), 'HKU\\' + ADMIN + '\\Environment');
  assert.equal(logic.canonical('HKCU', 'ana'), 'HKU\\' + ANA);
  assert.equal(logic.canonical('HKCU\\Software\\Classes\\.txt', 'ana'), 'HKU\\' + ANA + '_Classes\\.txt');
  assert.equal(logic.canonical('HKCU\\Software\\Microsoft', 'ana'), 'HKU\\' + ANA + '\\Software\\Microsoft');
  // the same key through HKCU and through HKU: the same values
  const a = S({ sel: 'HKCU\\Environment' }).info;
  const b = S({ sel: 'HKU\\' + ANA + '\\Environment' }).info;
  assert.deepEqual(a.values, b.values);
  assert.equal(a.canonical, b.canonical);
  assert.equal(a.via, 'HKCU');
  assert.equal(b.via, null);
  // only the acting user's hives are loaded
  assert.ok(!logic.childrenOf(logic.baseStore('admin'), 'HKU', 'admin').includes(ANA));
});

test('rule 2: the same setting in HKLM and HKCU: HKLM is machine-wide, HKCU the current user (tour)', () => {
  const s = S({ sel: logic.ENV_HKLM });
  assert.equal(s.info.scope, 'machine');
  assert.equal(s.info.values.find((v) => v.name === 'TEMP').data, '%SystemRoot%\\TEMP');
  assert.equal(s.info.twins.length, 1);
  assert.equal(s.info.twins[0].path, 'HKCU\\Environment');
  assert.equal(s.info.twins[0].scope, 'user');
  assert.equal(s.info.twins[0].hive, 'NTUSER');
  assert.equal(s.info.twins[0].value.data, '%USERPROFILE%\\AppData\\Local\\Temp');
  const u = S({ sel: 'HKCU\\Environment' });
  assert.equal(u.info.scope, 'user');
  assert.equal(u.info.twins[0].path, logic.ENV_HKLM);
});

test('rule 2: switching the user switches what HKCU shows', () => {
  const a = S({ sel: 'HKCU\\Software\\Classes\\.txt' });
  assert.equal(a.selected, 'HKCU\\Software\\Classes\\.txt');
  assert.equal(a.info.hive.file, 'C:\\Users\\Ana\\AppData\\Local\\Microsoft\\Windows\\UsrClass.dat');
  // Admin has no per-user .txt: the key does not exist for him
  assert.equal(S({ user: 'admin', sel: 'HKCU\\Software\\Classes\\.txt' }).selected, null);
  const e = S({ user: 'admin', sel: 'HKCU\\Environment' });
  assert.equal(e.info.canonical, 'HKU\\' + ADMIN + '\\Environment');
  assert.equal(e.info.hive.file, 'C:\\Users\\Admin\\NTUSER.DAT');
});

// ── rule 3: every key lives in a hive file ──

test('rule 3: hive and file of a key, its root matched by whole names; roots are no hives', () => {
  const f = (p, u = 'ana') => { const h = logic.hiveOf(p, u); return h && [h.id, h.file, h.scope]; };
  assert.deepEqual(f('HKLM\\SOFTWARE\\Policies'), ['SOFTWARE', 'C:\\Windows\\System32\\config\\SOFTWARE', 'machine']);
  assert.deepEqual(f(logic.ENV_HKLM), ['SYSTEM', 'C:\\Windows\\System32\\config\\SYSTEM', 'machine']);
  assert.deepEqual(f('HKLM\\SAM'), ['SAM', 'C:\\Windows\\System32\\config\\SAM', 'machine']);
  assert.deepEqual(f('HKLM\\SECURITY'), ['SECURITY', 'C:\\Windows\\System32\\config\\SECURITY', 'machine']);
  assert.deepEqual(f('HKU\\.DEFAULT'), ['DEFAULT', 'C:\\Windows\\System32\\config\\DEFAULT', 'machine']);
  assert.deepEqual(f('HKLM\\HARDWARE'), ['HARDWARE', null, 'machine']);
  assert.deepEqual(f('HKU\\' + ANA + '\\Environment'), ['NTUSER', 'C:\\Users\\Ana\\NTUSER.DAT', 'user']);
  // _Classes is its own hive, not a child of the SID's (whole names, not a string prefix)
  assert.deepEqual(f('HKU\\' + ANA + '_Classes\\.txt'), ['USRCLASS', 'C:\\Users\\Ana\\AppData\\Local\\Microsoft\\Windows\\UsrClass.dat', 'user']);
  assert.deepEqual(f('HKU\\' + ADMIN, 'admin'), ['NTUSER', 'C:\\Users\\Admin\\NTUSER.DAT', 'user']);
  assert.equal(logic.hiveOf('HKLM', 'ana'), null);
  assert.equal(logic.hiveOf('HKU', 'ana'), null);
  assert.equal(logic.hiveOf('HKLM\\SOFTWAREX', 'ana'), null);
  // the disk strip marks the selected key's hive, one at a time
  const s = S({ sel: 'HKCU\\Environment' });
  assert.deepEqual(s.hives.filter((h) => h.current).map((h) => h.id), ['NTUSER']);
  assert.deepEqual(S({}).hives.filter((h) => h.current), []);
});

// ── rule 4: policies are written under the Policies branches ──

test('rule 4: a policy writes only under a Policies branch, in the scope it was applied', () => {
  assert.equal(logic.isPolicyPath('HKLM\\SOFTWARE\\Policies\\Microsoft'), true);
  assert.equal(logic.isPolicyPath('HKU\\x\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer'), true);
  assert.equal(logic.isPolicyPath('HKLM\\SOFTWARE\\Microsoft\\Windows\\Windows Error Reporting'), false);
  assert.equal(logic.isPolicyPath('HKLM\\SOFTWARE\\PoliciesX'), false);
  for (const id of logic.SETTING_IDS) {
    for (const scope of logic.SCOPES) {
      for (const w of logic.writesOf(id, scope, 'ana')) {
        assert.ok(logic.isPolicyPath(w.canonical), `${id}/${scope}: ${w.canonical}`);
        assert.ok(w.canonical.startsWith(w.scope === 'machine' ? 'HKLM\\' : 'HKU\\' + ANA), w.canonical);
      }
    }
    // the plain value is never in a Policies branch
    assert.equal(logic.isPolicyPath(logic.canonical(logic.SETTINGS[id].plain.key, 'ana')), false, id);
  }
  assert.deepEqual(logic.writesOf('autoplay', 'none', 'ana'), []);
  const m = S({ policyScope: 'machine' });
  assert.deepEqual(m.written.map((w) => w.key), [AP_M]);
  assert.equal(m.info.written, true);
  assert.equal(m.info.policy, true);
  assert.ok(m.rows.find((r) => r.path === AP_M).written);
  assert.ok(m.rows.find((r) => r.path === AP_M).policy);
  assert.deepEqual(m.hives.filter((h) => h.written).map((h) => h.id), ['SOFTWARE']);
});

test('rule 4: a user policy affects only the user it targets', () => {
  const ana = S({ policyScope: 'user' });
  assert.equal(ana.selected, AP_U);
  assert.equal(ana.effective.from, 'user-policy');
  assert.equal(ana.info.hive.file, 'C:\\Users\\Ana\\NTUSER.DAT');
  const admin = S({ policyScope: 'user', user: 'admin' });
  assert.deepEqual(admin.written, []);
  assert.equal(admin.notTargeted, true);
  assert.equal(admin.effective.from, 'plain');
  // the view shows where the policy would be: Admin's Policies branch, empty
  assert.equal(admin.selected, 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies');
  assert.deepEqual(admin.info.values, []);
  assert.equal(admin.info.canonical, 'HKU\\' + ADMIN + '\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies');
  assert.equal(admin.lastPolicy, null);
  // a machine policy reaches every user
  assert.equal(S({ policyScope: 'machine', user: 'admin' }).effective.from, 'machine-policy');
});

test('rule 4: a setting with no machine version writes nothing in that scope', () => {
  const s = S({ setting: 'screen-saver', policyScope: 'machine' });
  assert.deepEqual(s.written, []);
  assert.equal(s.noMachine, true);
  assert.equal(s.effective.from, 'plain');
  assert.equal(s.ladder[0].exists, false);
  assert.equal(S({ setting: 'autoplay', policyScope: 'machine' }).noMachine, false);
});

// ── rule 5: what the application reads ──

test('rule 5: policy before plain value; no policy, the plain value; nothing at all, the default', () => {
  assert.equal(S({}).effective.from, 'plain');
  assert.equal(S({}).effective.key, AP_PLAIN);
  assert.equal(S({ policyScope: 'user' }).effective.from, 'user-policy');
  assert.equal(S({ policyScope: 'machine' }).effective.from, 'machine-policy');
  // the plain value is still there under a policy: the policy is read first, nothing was overwritten
  const s = S({ policyScope: 'machine' });
  assert.equal(s.ladder[2].value.data, 0);
  assert.equal(s.ladder[2].effective, false);
  // with no plain value either, the built-in default
  const store = logic.baseStore('ana');
  delete store['HKU\\' + ANA + '\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\AutoplayHandlers'];
  const lad = logic.ladderOf(store, 'autoplay', 'ana');
  assert.equal(lad.from, 'default');
  assert.equal(lad.m, 'apOn');
  assert.ok(lad.rungs.every((r) => !r.effective));
});

test('rule 5: the effective key is marked where it is selected', () => {
  assert.equal(S({ policyScope: 'both' }).info.effective, 'NoDriveTypeAutoRun');
  assert.equal(S({ policyScope: 'both', sel: AP_U }).info.effective, null);
  assert.equal(S({ sel: AP_PLAIN }).info.effective, 'DisableAutoplay');
});

// ── rule 6: HKCR is a merged view ──

test('rule 6: HKCR lists the union of the machine\'s and the user\'s Classes', () => {
  const ana = logic.baseStore('ana');
  assert.deepEqual(logic.childrenOf(ana, 'HKCR', 'ana'), ['.log', '.txt']);
  assert.deepEqual(logic.childrenOf(ana, 'HKCU\\Software\\Classes', 'ana'), ['.txt']);
  assert.deepEqual(logic.childrenOf(ana, 'HKLM\\SOFTWARE\\Classes', 'ana'), ['.log', '.txt']);
  // a key only the user has still shows in HKCR
  logic.setValue(ana, 'HKU\\' + ANA + '_Classes\\.md', { name: '(Default)', type: 'REG_SZ', data: 'x' });
  assert.deepEqual(logic.childrenOf(ana, 'HKCR', 'ana'), ['.log', '.md', '.txt']);
  assert.equal(logic.canonical('HKCR\\.md', 'ana', ana), 'HKU\\' + ANA + '_Classes\\.md');
  const s = S({ sel: 'HKCR\\.txt' });
  assert.equal(s.info.via, 'HKCR');
  assert.deepEqual(s.info.twins.map((t) => [t.path, t.value.data]),
    [['HKLM\\SOFTWARE\\Classes\\.txt', 'txtfile'], ['HKCU\\Software\\Classes\\.txt', 'Editor.Ana']]);
  assert.equal(S({ sel: 'HKCR' }).info.scope, 'merged');
});

// ── expected values (SPEC.md §3) ──

test('expected: the effective source and value per setting and scope (Ana)', () => {
  const want = {
    autoplay: { none: ['plain', 0], user: ['user-policy', 181], machine: ['machine-policy', 255], both: ['machine-policy', 255] },
    'error-reporting': { none: ['plain', 0], user: ['user-policy', 0], machine: ['machine-policy', 1], both: ['machine-policy', 1] },
    'screen-saver': { none: ['plain', '900'], user: ['user-policy', '300'], machine: ['plain', '900'], both: ['user-policy', '300'] }
  };
  for (const [id, row] of Object.entries(want)) {
    for (const [scope, [from, data]] of Object.entries(row)) {
      const s = S({ setting: id, policyScope: scope });
      assert.equal(s.effective.from, from, `${id}/${scope}`);
      assert.equal(s.effective.value.data, data, `${id}/${scope}`);
    }
  }
  assert.equal(S({ policyScope: 'both' }).effective.m, 'apOffAll');
  assert.equal(S({ policyScope: 'user' }).effective.m, 'apOffCd');
  assert.equal(S({}).effective.m, 'apOn');
});

test('expected: for Admin a user policy changes nothing', () => {
  for (const id of logic.SETTING_IDS) {
    for (const scope of ['none', 'user']) {
      const s = S({ user: 'admin', setting: id, policyScope: scope });
      assert.equal(s.effective.from, 'plain', `${id}/${scope}`);
    }
  }
});

test('expected: the presets\' views', () => {
  const tour = S({ sel: logic.ENV_HKLM });
  assert.ok(tour.rows.find((r) => r.path === logic.ENV_HKLM).selected);
  assert.equal(tour.rows.filter((r) => r.selected).length, 1);
  // every ancestor of the selection is open; the rows fit a projector (≤ 20)
  const cases = [[logic.ENV_HKLM, 'autoplay'], [AP_M, 'autoplay'], [AP_U, 'autoplay'], [AP_PLAIN, 'autoplay'],
    ['HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop', 'screen-saver'],
    ['HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Error Reporting', 'error-reporting']];
  for (const [p, setting] of cases) {
    const s = S({ sel: p, policyScope: 'both', setting });
    assert.equal(s.selected, p);
    assert.ok(s.rows.length <= 20, `${p}: ${s.rows.length} rows`);
    const parts = p.split('\\');
    for (let i = 1; i < parts.length; i++) assert.ok(s.rows.find((r) => r.path === parts.slice(0, i).join('\\')).open, p);
  }
});

test('allPaths covers every key either user can select, and only those', () => {
  const all = logic.allPaths();
  assert.ok(all.includes(AP_M) && all.includes(AP_U) && all.includes('HKU\\' + ADMIN + '_Classes'));
  for (const u of logic.USER_IDS) {
    for (const scope of logic.SCOPES) {
      for (const id of logic.SETTING_IDS) {
        for (const r of S({ user: u, policyScope: scope, setting: id, sel: AP_PLAIN }).rows) assert.ok(all.includes(r.path), r.path);
      }
    }
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe for every preset and param combination', () => {
  for (const u of logic.USER_IDS) for (const scope of logic.SCOPES) for (const id of logic.SETTING_IDS) {
    for (const sel of ['', logic.ENV_HKLM, 'HKCR\\.txt', 'HKCU\\Software\\Classes\\.txt']) {
      const s = S({ user: u, policyScope: scope, setting: id, sel });
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('initial is deterministic and does not mutate its params', () => {
  const p = P({ policyScope: 'both', sel: 'HKCR\\.txt' });
  const copy = structuredClone(p);
  assert.deepEqual(logic.initial(p), logic.initial(p));
  assert.deepEqual(p, copy);
  assert.equal(logic.steps, 0);
  const s = logic.initial(p);
  assert.equal(logic.step(s, 1, p), s);
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every meaning, rung and scope the model can produce has a string', () => {
  for (const lang of ['hr', 'en']) {
    const t = strings[lang];
    for (const st of Object.values(logic.SETTINGS)) {
      for (const d of [st.plain, st.machine, st.user]) if (d) assert.ok('m_' + d.m in t, lang + ' m_' + d.m);
      assert.ok('m_' + st.fallback in t, lang + ' m_' + st.fallback);
    }
    for (const id of logic.SETTING_IDS) assert.ok('set_' + id in t, lang + ' set_' + id);
    for (const r of ['machine-policy', 'user-policy', 'plain', 'default']) assert.ok('rung_' + r in t, lang + ' rung_' + r);
    for (const h of logic.HIVES) assert.ok('hive_' + h.id in t, lang + ' hive_' + h.id);
  }
});

test('every preset in the page is valid for the model', () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.class, 'reference');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  const ids = [...html.matchAll(/\{\s*id:\s*'([\w-]+)'/g)].map((m) => m[1]);
  for (const e of json.entries || []) assert.ok(ids.includes(e.preset), `entry ${e.preset} is a page preset`);
});

// ── found by the fresh review (NOTES.md, Checks) ──

test('rule 2: the marks follow the key, not the spelling: HKCU\\X and HKU\\<SID>\\X are marked alike', () => {
  const viaHku = 'HKU\\' + ANA + '\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer';
  const a = S({ policyScope: 'user', sel: AP_U });
  const b = S({ policyScope: 'user', sel: viaHku });
  assert.equal(b.selected, viaHku);
  assert.equal(b.info.written, true);
  assert.equal(b.info.effective, 'NoDriveTypeAutoRun');
  assert.equal(a.info.effective, 'NoDriveTypeAutoRun');
  assert.ok(b.rows.find((r) => r.path === viaHku).written);
});

test('rule 2: HKCU\\Software lists Classes, the user\'s Classes hive', () => {
  const store = logic.baseStore('admin');
  assert.ok(logic.childrenOf(store, 'HKCU\\Software', 'admin').includes('Classes'));
  assert.ok(S({ user: 'admin', sel: 'HKCU\\Software' }).rows.some((r) => r.path === 'HKCU\\Software\\Classes'));
});

test('rule 1: children sort case-insensitively, whatever the case of the names', () => {
  const store = logic.baseStore('ana');
  logic.setValue(store, 'HKLM\\SYSTEM\\b', { name: 'x', type: 'REG_SZ', data: '' });
  logic.setValue(store, 'HKLM\\SYSTEM\\Z', { name: 'x', type: 'REG_SZ', data: '' });
  assert.deepEqual(logic.childrenOf(store, 'HKLM\\SYSTEM', 'ana'), ['b', 'CurrentControlSet', 'Z']);
});

test('rule 6: a key only the user has can be selected through HKCR', () => {
  const store = logic.baseStore('ana');
  logic.setValue(store, 'HKU\\' + ANA + '_Classes\\.md', { name: '(Default)', type: 'REG_SZ', data: 'x' });
  assert.equal(logic.exists(store, 'HKCR\\.md', 'ana'), true);
  assert.equal(logic.exists(store, 'HKCR\\.md', 'admin'), false);
});

test('a key path exists only as the tree spells it: no other case, no trailing backslash', () => {
  const store = logic.baseStore('ana');
  for (const p of ['HKCU\\', 'HKCU\\Software\\Classes\\', 'HKCU\\software\\classes\\.txt', 'hklm\\SOFTWARE', 'HKLM\\\\SOFTWARE', '']) {
    assert.equal(logic.exists(store, p, 'ana'), false, p);
    assert.equal(S({ sel: p }).selected, null, p);
  }
  assert.equal(logic.exists(store, 'HKCU\\Software\\Classes\\.txt', 'ana'), true);
});

test('twins list only keys that exist for the acting user', () => {
  const s = S({ user: 'admin', sel: 'HKCR\\.txt' });
  assert.deepEqual(s.info.twins.map((w) => w.path), ['HKLM\\SOFTWARE\\Classes\\.txt']);
  assert.equal(s.info.origin, 'machine');
});

test('a value that is not the one a rung writes reads as the setting\'s fallback meaning', () => {
  const store = logic.baseStore('ana');
  logic.setValue(store, AP_M, { name: 'NoDriveTypeAutoRun', type: 'REG_DWORD', data: 4 });
  const lad = logic.ladderOf(store, 'autoplay', 'ana');
  assert.equal(lad.from, 'machine-policy');
  assert.equal(lad.m, 'apOn');
  assert.equal(S({ policyScope: 'machine' }).effective.m, 'apOffAll');
});

test('showDisk passes through; only false hides the strip', () => {
  assert.equal(S({ showDisk: false }).showDisk, false);
  assert.equal(S({ showDisk: true }).showDisk, true);
  assert.equal(S({}).showDisk, true);
});
