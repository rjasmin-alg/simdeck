// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-smb-session's model (rules: SPEC.md). Run: node --test sims/win-smb-session/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const end = (over) => { const p = P(over); return kit.stateAt(logic, p, logic.steps(p)); };
const at = (over, n) => kit.stateAt(logic, P(over), n);
const names = (s) => s.log.map((e) => (e.kind === 'note' ? `note@${e.lane}:${e.what}` : `${e.name}${e.response ? '<' : '>'}`));

const OFFERS = ['smb1', 'smb2', 'smb3'];
const MINS = ['smb1', 'smb2', 'smb3'];
const SIGN = ['off', 'enabled', 'required'];
function* all() {
  for (const clientOffers of OFFERS) for (const serverMin of MINS) for (const signing of SIGN)
    for (const encryption of [false, true]) for (const tamper of [false, true]) yield { clientOffers, serverMin, signing, encryption, tamper };
}

// ── tie-breaks first ──

test('rule 2 tie-break: no common dialect fails negotiation in 3 steps, no session, no share', () => {
  for (const over of [{ clientOffers: 'smb1', serverMin: 'smb2' }, { clientOffers: 'smb1', serverMin: 'smb3' },
    { clientOffers: 'smb2', serverMin: 'smb3' }]) {
    const s = end(over);
    assert.equal(logic.steps(P(over)), 3, JSON.stringify(over));
    assert.equal(s.outcome, 'no-dialect');
    assert.equal(s.dialect, null);
    assert.equal(s.user, null);
    assert.equal(s.sessionKey, false);
    assert.equal(s.tree, null);
    // an SMB1-only client is disconnected without a reply; a client with SMB2 gets an error response
    const smb1Only = over.clientOffers === 'smb1';
    assert.deepEqual(names(s), ['TCP>', 'NEGOTIATE>', smb1Only ? 'note@S:no-dialect' : 'NEGOTIATE<'], JSON.stringify(over));
    assert.equal(s.log[2].status, smb1Only ? undefined : 'NOT_SUPPORTED');
    assert.equal(s.log[2].fail, true);
  }
  // even with every other option on, it stays an outcome
  const s = end({ clientOffers: 'smb1', serverMin: 'smb2', signing: 'required', encryption: true, tamper: true });
  assert.equal(s.outcome, 'no-dialect');
  assert.equal(s.tamper.detected, null);
  assert.equal(logic.pickDialect(['1'], ['2.0.2', '2.1', '3.0', '3.0.2', '3.1.1']), null);
  assert.equal(logic.pickDialect([], logic.DIALECTS), null);
});

test('rule 2 tie-break: the highest common dialect wins, not the oldest one both share', () => {
  assert.equal(logic.pickDialect(['1', '2.0.2', '2.1'], logic.DIALECTS), '2.1');
  assert.equal(end({ clientOffers: 'smb2', serverMin: 'smb1' }).dialect, '2.1');
  // the order of the offer does not matter
  assert.equal(logic.pickDialect(['3.1.1', '1', '2.1'], ['2.1', '1']), '2.1');
  assert.equal(logic.pickDialect(['2.1', '1', '3.0'], logic.DIALECTS), '3.0');
});

// ── rules ──

test('rule 2: the server picks the highest dialect in both lists; SMB1 only when it is the only one', () => {
  const want = { smb1: { smb1: '1', smb2: null, smb3: null }, smb2: { smb1: '2.1', smb2: '2.1', smb3: null },
    smb3: { smb1: '3.1.1', smb2: '3.1.1', smb3: '3.1.1' } };
  for (const c of OFFERS) for (const m of MINS) assert.equal(end({ clientOffers: c, serverMin: m }).dialect, want[c][m], `${c}/${m}`);
  assert.deepEqual(logic.offered('smb2'), ['1', '2.0.2', '2.1']);
  assert.deepEqual(logic.serverRange('smb2'), ['2.0.2', '2.1', '3.0', '3.0.2', '3.1.1']);
  assert.deepEqual(logic.serverRange('smb3'), ['3.0', '3.0.2', '3.1.1']);
  assert.deepEqual(logic.serverRange('smb1'), logic.DIALECTS);
  assert.deepEqual(logic.offered('smb3'), logic.DIALECTS);
});

test('rule 1: Negotiate, then Session Setup, then Tree Connect, then the tree, in every run', () => {
  const order = ['TCP', 'NEGOTIATE', 'SESSION', 'TREE', 'IO', 'WRITE'];
  const kind = (e) => (e.kind === 'note' ? null : e.tcp ? 'TCP' : e.name === 'NEGOTIATE' ? 'NEGOTIATE'
    : /^SESSION/.test(e.name) ? 'SESSION' : /^TREE/.test(e.name) ? 'TREE' : /^WRITE/.test(e.name) ? 'WRITE' : 'IO');
  for (const over of all()) {
    const p = P(over);
    let s = logic.initial(p), last = -1;
    for (let n = 1; n <= logic.steps(p); n++) {
      s = logic.step(s, n, p);
      for (const e of s.log.filter((x) => x.n === n)) {
        const k = kind(e);
        if (!k) continue;
        assert.ok(order.indexOf(k) >= last, `${JSON.stringify(over)}: ${k} after ${order[last]}`);
        last = order.indexOf(k);
        if (k === 'TREE') assert.ok(s.user && s.sessionKey, 'tree connect only with an authenticated session');
        if (k === 'SESSION') assert.ok(s.dialect, 'session setup only after a dialect');
      }
    }
    if (s.tree) assert.ok(s.at.user < s.at.tree && s.at.dialect < s.at.user, 'dialect < user < tree');
  }
  assert.equal(logic.canTreeConnect({ dialect: '3.1.1', user: null, sessionKey: false }), false);
  assert.equal(logic.canTreeConnect({ dialect: '3.1.1', user: 'ana', sessionKey: false }), false);
  assert.equal(logic.canTreeConnect({ dialect: null, user: 'ana', sessionKey: true }), false);
  assert.equal(logic.canTreeConnect({ dialect: '3.1.1', user: 'ana', sessionKey: true }), true);
});

test('rule 3: the dialect fixes the features: encryption only in 3.x, pre-auth integrity only in 3.1.1', () => {
  const f = (d) => logic.features(d);
  assert.deepEqual(f('1'), { signing: true, encryption: false, preauth: false });
  assert.deepEqual(f('2.0.2'), { signing: true, encryption: false, preauth: false });
  assert.deepEqual(f('2.1'), { signing: true, encryption: false, preauth: false });
  assert.deepEqual(f('3.0'), { signing: true, encryption: true, preauth: false });
  assert.deepEqual(f('3.0.2'), { signing: true, encryption: true, preauth: false });
  assert.deepEqual(f('3.1.1'), { signing: true, encryption: true, preauth: true });
  // settled with the dialect, at step 3, and not before
  assert.equal(at({}, 2).features, null);
  assert.deepEqual(at({}, 3).features, f('3.1.1'));
  assert.equal(at({}, 3).at.dialect, 3);
  assert.deepEqual(end({ clientOffers: 'smb2' }).features, f('2.1'));
});

test('rule 4: Session Setup carries the folded Kerberos exchange; the session key and user come with its response', () => {
  const s4 = at({}, 4), s5 = at({}, 5);
  assert.equal(s4.user, null);
  assert.equal(s4.sessionKey, false);
  assert.deepEqual(s4.log.filter((e) => e.n === 4).map((e) => [e.name, e.from, e.auth]), [['SESSION_SETUP', 'C', 'AP-REQ']]);
  assert.equal(s5.user, logic.USER);
  assert.equal(s5.sessionKey, true);
  assert.deepEqual(s5.log.filter((e) => e.n === 5).map((e) => [e.name, e.from, e.auth]), [['SESSION_SETUP', 'S', 'AP-REP']]);
  // no message carries the key itself
  for (const e of end({ tamper: true }).log) assert.equal('key' in e || 'sessionKey' in e, false);
  // SMB1 names
  assert.equal(at({ clientOffers: 'smb1', serverMin: 'smb1' }, 4).log[3].name, 'SESSION_SETUP_ANDX');
});

test('rule 5: SMB2 and 3.x sign only when a side requires it; "enabled" has no effect', () => {
  for (const d of ['2.0.2', '2.1', '3.0', '3.0.2', '3.1.1']) {
    assert.equal(logic.signingOn(d, 'required'), true, d);
    assert.equal(logic.signingOn(d, 'enabled'), false, d);
    assert.equal(logic.signingOn(d, 'off'), false, d);
    assert.equal(logic.signingOn(d, 'off', 'required'), true, `${d} client requires`);
  }
  assert.equal(end({ signing: 'required' }).signed, true);
  assert.equal(end({ signing: 'enabled' }).signed, false);
  assert.equal(end({ signing: 'off' }).signed, false);
});

test('rule 5: SMB1 signs when both sides enable it or one requires it', () => {
  assert.equal(logic.signingOn('1', 'enabled'), true);
  assert.equal(logic.signingOn('1', 'required'), true);
  assert.equal(logic.signingOn('1', 'off'), false);
  assert.equal(logic.signingOn('1', 'enabled', 'off'), false);
  assert.equal(logic.signingOn('1', 'off', 'required'), true);
  assert.equal(logic.CLIENT_SIGNING, 'enabled');
  const smb1 = { clientOffers: 'smb1', serverMin: 'smb1' };
  assert.equal(end(Object.assign({ signing: 'enabled' }, smb1)).signed, true);
  assert.equal(end(Object.assign({ signing: 'off' }, smb1)).signed, false);
});

test('rule 5: signing is settled at step 6, after the session key, on both lanes', () => {
  assert.equal(at({ signing: 'required' }, 5).signed, null);
  const s = at({ signing: 'required' }, 6);
  assert.equal(s.signed, true);
  assert.equal(s.at.signing, 6);
  assert.deepEqual(s.log.filter((e) => e.n === 6).map((e) => [e.lane, e.what, e.on]), [['C', 'signing', true], ['S', 'signing', true]]);
  // the messages on the tree carry signatures only when signing is on
  const io = (over) => end(over).log.filter((e) => e.n === 8);
  assert.ok(io({ signing: 'required' }).every((e) => e.signed === true));
  assert.ok(io({ signing: 'enabled' }).every((e) => e.signed === false));
  // before the settlement only the 3.1.1 session setup response is signed (it proves the pre-auth hash)
  for (const over of all()) {
    const s = end(over);
    for (const e of s.log.filter((x) => x.n < 6)) {
      const want = e.n === 5 && s.dialect === '3.1.1';
      assert.equal(!!e.signed, want, `${JSON.stringify(over)} step ${e.n}`);
    }
  }
  // the notes say what was settled
  assert.deepEqual(at({ signing: 'off' }, 6).log.filter((e) => e.n === 6).map((e) => e.on), [false, false]);
});

test('rule 5 (3.1.1): the TREE_CONNECT request is always signed; the rest follows the settlement', () => {
  for (const over of all()) {
    const s = end(over);
    const tree = s.log.filter((e) => e.n === 7 && e.kind === 'msg');
    if (!tree.length) continue;
    assert.equal(tree[0].signed, s.signed || s.dialect === '3.1.1', JSON.stringify(over));
    assert.equal(tree[1].signed, s.signed, JSON.stringify(over));
  }
  assert.equal(end({ clientOffers: 'smb2', signing: 'enabled' }).log.find((e) => /^TREE/.test(e.name)).signed, false);
});

test('rows carry what the page draws: offer, dialect, port, path, status, flags', () => {
  const s = end({ signing: 'required', tamper: true });
  assert.equal(s.log[0].port, 445);
  assert.equal(logic.PORT, 445);
  assert.deepEqual(s.log[1].offer, logic.DIALECTS);
  assert.equal(s.log[2].dialect, '3.1.1');
  assert.deepEqual(end({ clientOffers: 'smb2', serverMin: 'smb1' }).log[1].offer, ['1', '2.0.2', '2.1']);
  assert.equal(end({ clientOffers: 'smb2', serverMin: 'smb1' }).log[2].dialect, '2.1');
  const tree = s.log.filter((e) => e.n === 7);
  assert.equal(tree[0].path, logic.SHARE);
  assert.equal(tree[1].status, 'SUCCESS');
  assert.equal(tree[1].encryptShare, false);
  assert.equal(end({ encryption: true }).log.filter((e) => e.n === 7)[1].encryptShare, true);
  const denied = end({ clientOffers: 'smb2', encryption: true }).log.filter((e) => e.n === 7)[1];
  assert.equal(denied.fail, true);
  assert.equal(denied.status, 'ACCESS_DENIED');
  // a 3.1.1 run without share encryption sends its listing in the clear
  assert.ok(end({}).log.filter((e) => e.n === 8).every((e) => e.encrypted === false));
  // failing notes are marked, and a no-dialect run settles no features
  const nd = end({ clientOffers: 'smb1', serverMin: 'smb2' });
  assert.equal(nd.log[2].fail, true);
  assert.equal(nd.features, null);
  assert.equal(s.log[s.log.length - 1].fail, true);
  assert.equal(end({ signing: 'enabled', tamper: true }).log.slice(-1)[0].fail, false);
  assert.equal(s.user, 'QUILLMOOR\\ana');
  // SMB1 command names all the way
  const smb1 = end({ clientOffers: 'smb1', serverMin: 'smb1', tamper: true });
  assert.deepEqual(smb1.log.filter((e) => e.kind === 'msg' && !e.tcp).map((e) => e.name), ['NEGOTIATE', 'NEGOTIATE',
    'SESSION_SETUP_ANDX', 'SESSION_SETUP_ANDX', 'TREE_CONNECT_ANDX', 'TREE_CONNECT_ANDX', 'FIND_FIRST2', 'FIND_FIRST2', 'WRITE_ANDX']);
});

test('tree-denied leaves no tree and no encryption settled', () => {
  const s = end({ clientOffers: 'smb2', encryption: true });
  assert.equal(s.encryption, null);
  assert.equal(s.at.tree, undefined);
  assert.equal(s.at.encryption, undefined);
  assert.equal(at({ encryption: true }, 7).at.encryption, 7);
});

test('rule 6: per-share encryption needs 3.x; with an older dialect the Tree Connect is denied (7 steps)', () => {
  assert.deepEqual(logic.treeConnect('3.1.1', true), { ok: true, status: 'SUCCESS', encrypt: true });
  assert.deepEqual(logic.treeConnect('3.0', true), { ok: true, status: 'SUCCESS', encrypt: true });
  assert.deepEqual(logic.treeConnect('2.1', true), { ok: false, status: 'ACCESS_DENIED', encrypt: false });
  assert.deepEqual(logic.treeConnect('1', true), { ok: false, status: 'ACCESS_DENIED', encrypt: false });
  assert.deepEqual(logic.treeConnect('2.1', false), { ok: true, status: 'SUCCESS', encrypt: false });
  for (const over of [{ clientOffers: 'smb2', encryption: true }, { clientOffers: 'smb1', serverMin: 'smb1', encryption: true, tamper: true }]) {
    const s = end(over);
    assert.equal(logic.steps(P(over)), 7);
    assert.equal(s.outcome, 'tree-denied');
    assert.equal(s.tree, null);
    assert.ok(s.user, 'authenticated, but no share');
    assert.equal(s.log[s.log.length - 1].status, 'ACCESS_DENIED');
  }
  // settled at Tree Connect: unknown before, on after; the tree's messages are then encrypted
  assert.equal(at({ encryption: true }, 6).encryption, null);
  assert.equal(at({ encryption: true }, 7).encryption, true);
  assert.equal(at({ encryption: false }, 7).encryption, false);
  const io = end({ encryption: true }).log.filter((e) => e.n === 8);
  assert.ok(io.length === 2 && io.every((e) => e.encrypted === true && e.signed === false));
  // with signing required too, encrypted messages carry no separate signature (encryption authenticates them)
  const both = end({ encryption: true, signing: 'required', tamper: true });
  assert.equal(both.signed, true);
  assert.ok(both.log.filter((e) => e.n >= 8 && e.kind === 'msg').every((e) => e.encrypted === true && e.signed === false));
  // the Tree Connect itself is not encrypted: the share asks for encryption in its response
  assert.ok(both.log.filter((e) => e.n === 7).every((e) => !e.encrypted));
});

test('rule 8: an altered message is rejected when signed or encrypted, accepted otherwise', () => {
  assert.equal(logic.tamperResult(true, false), 'rejected');
  assert.equal(logic.tamperResult(false, true), 'rejected');
  assert.equal(logic.tamperResult(true, true), 'rejected');
  assert.equal(logic.tamperResult(false, false), 'tampered');
  const signed = end({ signing: 'required', tamper: true });
  assert.equal(signed.outcome, 'rejected');
  assert.equal(signed.tamper.detected, true);
  const plain = end({ signing: 'enabled', tamper: true });
  assert.equal(plain.outcome, 'tampered');
  assert.equal(plain.tamper.detected, false);
  const enc = end({ signing: 'off', encryption: true, tamper: true });
  assert.equal(enc.outcome, 'rejected');
  const smb1 = end({ clientOffers: 'smb1', serverMin: 'smb1', signing: 'enabled', tamper: true });
  assert.equal(smb1.outcome, 'rejected');
  const last = signed.log.filter((e) => e.n === 9);
  assert.deepEqual(last.map((e) => e.kind), ['msg', 'note']);
  assert.equal(last[0].altered, true);
  assert.equal(last[0].name, 'WRITE');
  // tamper off: no altered message anywhere
  for (const over of all()) if (!over.tamper) assert.ok(end(over).log.every((e) => !e.altered));
});

test('presets and step counts (SPEC.md "Expected numbers")', () => {
  const presets = {
    modern: [{ clientOffers: 'smb3', serverMin: 'smb3', signing: 'required' }, 8, '3.1.1', 'ok', true],
    'downgrade-blocked': [{ clientOffers: 'smb3', serverMin: 'smb2', signing: 'enabled' }, 8, '3.1.1', 'ok', false],
    tamper: [{ clientOffers: 'smb3', serverMin: 'smb2', signing: 'required', tamper: true }, 9, '3.1.1', 'rejected', true],
    'no-common-dialect': [{ clientOffers: 'smb1', serverMin: 'smb2' }, 3, null, 'no-dialect', null],
    encrypted: [{ clientOffers: 'smb3', serverMin: 'smb2', signing: 'enabled', encryption: true }, 8, '3.1.1', 'ok', false]
  };
  for (const [id, [over, steps, dialect, outcome, signed]] of Object.entries(presets)) {
    assert.equal(logic.steps(P(over)), steps, id);
    const s = end(over);
    assert.equal(s.dialect, dialect, id);
    assert.equal(s.outcome, outcome, id);
    assert.equal(s.signed, signed, id);
  }
  assert.equal(end({ encryption: true }).encryption, true);
  assert.equal(logic.steps(logic.defaults), 8);
  let max = 0, count = 0;
  for (const over of all()) { max = Math.max(max, logic.steps(P(over))); count++; }
  assert.equal(count, 108);
  assert.equal(max, 9);
  assert.deepEqual(names(end({ signing: 'required', tamper: true })), ['TCP>', 'NEGOTIATE>', 'NEGOTIATE<', 'SESSION_SETUP>',
    'SESSION_SETUP<', 'note@C:signing', 'note@S:signing', 'TREE_CONNECT>', 'TREE_CONNECT<', 'QUERY_DIRECTORY>',
    'QUERY_DIRECTORY<', 'WRITE>', 'note@S:rejected']);
});

test('the run ends exactly once: every outcome is set at the last step, and stepping past it changes nothing', () => {
  for (const over of all()) {
    const p = P(over), k = logic.steps(p);
    assert.equal(kit.stateAt(logic, p, k - 1).outcome, null, JSON.stringify(over));
    const s = kit.stateAt(logic, p, k);
    assert.ok(['ok', 'no-dialect', 'tree-denied', 'rejected', 'tampered'].includes(s.outcome));
    assert.deepEqual(logic.step(s, k + 1, p), s);
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const over of [{}, { tamper: true, signing: 'required' }, { clientOffers: 'smb1' }, { clientOffers: 'smb2', encryption: true }]) {
    const p = P(over);
    for (let n = 0; n <= logic.steps(p); n++) {
      const s = kit.stateAt(logic, p, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P({ tamper: true, encryption: true });
  const steps = logic.steps(p);
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= steps; n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = steps; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P({ tamper: true });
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
  const sim = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(sim.steps, logic.steps(logic.defaults), 'sim.json steps matches the model');
});
