// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-ipam-discovery's model (rules and tie-breaks: SPEC.md). Run: node --test sims/win-ipam-discovery/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const steps = (over) => logic.steps(P(over));
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, steps(over));
const srv = (s, id) => logic.server(s, id);
const row = (s, id) => logic.row(s, id);
/** The first step whose `last` matches, or -1. */
function stepWhere(over, pred) {
  const N = steps(over);
  for (let n = 1; n <= N; n++) { const s = at(over, n); if (pred(s.last, s)) return n; }
  return -1;
}
const trail = (over) => { const out = []; for (let n = 1; n <= steps(over); n++) out.push(at(over, n).last.did); return out; };
const PRESETS = {
  'gpo-happy': { forceAt: 6 },
  'not-managed': { setManaged: false, forceAt: 4 },
  'wait-for-refresh': {},
  'non-windows-dns': { forceAt: 4 },
  'manual-miss': { provisioning: 'manual', skipFirewall: true }
};

// ── tie-breaks first ──

test('tie-break (rule 8): a two-role server needs the settings of both roles; access is per role', () => {
  const s = end({ provisioning: 'manual', skipFirewall: true });
  assert.deepEqual(row(s, 'DC2').access, { DC: 'unblocked', DNS: 'blocked' });
  assert.equal(logic.summary(row(s, 'DC2')), 'blocked');
  assert.equal(logic.summary(row(s, 'DC1')), 'unblocked');
  // the role check alone: DC settings present, DNS permission missing → DC open, DNS not
  const x = { items: { DC: { fw: true, grp: true }, DNS: { fw: true, perm: false } } };
  assert.equal(logic.roleOpen(x, 'DC'), true);
  assert.equal(logic.roleOpen(x, 'DNS'), false);
});

test('tie-break (one step): a refresh at the admin\'s minute waits for the admin; one strictly before goes first', () => {
  // not-managed: Set Managed at 0:04, force pressed: the admin\'s 0:05 beats the DCs\' 0:05 refresh
  const p = { setManaged: false, forceAt: 4 };
  assert.equal(at(p, 5).last.did, 'force');
  assert.equal(at(p, 5).t, 5);
  // without the button the DCs\' refresh at 0:05 is the next event
  assert.equal(at({}, 5).last.did, 'refresh');
  assert.equal(at({}, 5).t, 5);
});

test('tie-break (one step): servers refreshing in the same minute share one step, in scene order', () => {
  const s = at({}, 5);
  assert.deepEqual(s.last.applied.map((a) => a.server), ['DC1', 'DC2']);
});

test('tie-break (one step): a follow-up goes before a forced refresh; a refresh pressed early lands after Set Managed', () => {
  // pressed after step 5 (the DCs applied): the access refresh comes first, then the forced refresh
  assert.equal(at({ forceAt: 5 }, 6).last.did, 'access');
  assert.equal(at({ forceAt: 5 }, 7).last.did, 'force');
  // pressed at step 0: the script still runs first
  assert.deepEqual(trail({ forceAt: 0 }).slice(0, 5), ['configure', 'discover', 'gpos', 'manage', 'force']);
});

// ── rules ──

test('rule 1: IPAM1 is a domain member, not a DC, and is not in the inventory', () => {
  assert.equal(logic.IPAM.member, true);
  assert.equal(logic.IPAM.dc, false);
  assert.equal(logic.AD.dcs.indexOf(logic.IPAM.name), -1);
  assert.equal(row(end({}), 'IPAM1'), null);
});

test('rule 2: discovery finds DC1, DC2, DHCP1, DHCP2 with their roles; NS-X never appears', () => {
  const s = at({}, 2);
  assert.equal(s.last.did, 'discover');
  assert.deepEqual(s.ipam.inventory.map((r) => [r.server, r.roles]),
    [['DC1', ['DC', 'DNS']], ['DC2', ['DC', 'DNS']], ['DHCP1', ['DHCP']], ['DHCP2', ['DHCP']]]);
  for (const k of Object.keys(PRESETS)) assert.equal(row(end(PRESETS[k]), 'NS-X'), null, k);
  // before discovery is configured nothing is found; an unconfigured domain finds nothing
  assert.deepEqual(at({}, 1).ipam.inventory, []);
  assert.deepEqual(logic.discover(['other.example']), []);
  // a DNS server is found through the NS records of the configured zone: NS-X serves only lab.corp.example
  assert.deepEqual(logic.NS[logic.DOMAIN], ['DC1', 'DC2']);
});

test('rule 2: only Windows servers: a non-Windows server named in NS records is left out', () => {
  const ns = logic.NS[logic.DOMAIN];
  ns.push('NS-X');
  try { assert.equal(logic.discover([logic.DOMAIN]).filter((r) => r.server === 'NS-X').length, 0); }
  finally { ns.pop(); }
});

test('rule 3: discovered servers start Unspecified and Blocked; IPAM collects only from Managed servers', () => {
  const s = at({}, 2);
  for (const r of s.ipam.inventory) {
    assert.equal(r.manageability, 'unspecified');
    for (const k of r.roles) assert.equal(r.access[k], 'blocked');
  }
  // manual provisioning, DHCP2 left Unspecified: its access is unblocked, but its scope is not collected
  const m = end({ provisioning: 'manual', setManaged: false });
  assert.equal(row(m, 'DHCP2').access.DHCP, 'unblocked');
  assert.equal(row(m, 'DHCP2').manageability, 'unspecified');
  assert.deepEqual(m.ipam.data.scopes.map((x) => x.from), ['DHCP1']);
});

test('rule 4: GPO provisioning creates three linked GPOs with empty filters; Managed adds servers by role', () => {
  const s = at({}, 3);
  assert.deepEqual(s.gpos.map((g) => [g.name, g.linked, g.filter]),
    [['IPAM1_DC_NPS', 'corp.example', []], ['IPAM1_DHCP', 'corp.example', []], ['IPAM1_DNS', 'corp.example', []]]);
  const m = at({}, 4);
  assert.deepEqual(m.gpos.map((g) => g.filter), [['DC1', 'DC2'], ['DHCP1', 'DHCP2'], ['DC1', 'DC2']]);
  // Unspecified: no change to the filter
  assert.deepEqual(at({ setManaged: false }, 4).gpos[1].filter, ['DHCP1']);
  // manual provisioning makes no GPOs
  assert.deepEqual(end({ provisioning: 'manual' }).gpos, []);
});

test('rule 5: nothing reaches a server until it applies the GPO; DCs at 0:05, members at their own refresh', () => {
  const m = at({}, 4);
  for (const x of m.servers) for (const r of x.roles) assert.equal(x.applied[r], false, x.name);
  assert.equal(at({}, 5).t, 5);
  const d1 = stepWhere({}, (l) => l.did === 'refresh' && l.applied.some((a) => a.server === 'DHCP1'));
  const d2 = stepWhere({}, (l) => l.did === 'refresh' && l.applied.some((a) => a.server === 'DHCP2'));
  assert.equal(at({}, d1).t, 101);
  assert.equal(at({}, d2).t, 112);
  // the members' times are within 90 + 0–30 min; their next ones too
  for (const d of logic.SERVERS.filter((x) => x.first)) {
    assert.ok(d.offset >= 0 && d.offset <= 30 && d.first >= 90 && d.first <= 120, d.name);
  }
  assert.equal(logic.nextRefresh({ name: 'DHCP1', os: 'windows', lastRefresh: 101 }, 101), 101 + 90 + 17);
  assert.equal(logic.nextRefresh({ name: 'DC1', os: 'windows', lastRefresh: 5 }, 6), 10);
  assert.equal(logic.nextRefresh({ name: 'NS-X', os: 'other', lastRefresh: -1 }, 0), null);
  // provisioning sets the DNS read permission itself; the GPO brings the firewall rules and the groups
  assert.deepEqual(srv(at({}, 3), 'DC1').items.DNS, { fw: false, grp: false, perm: true });
  assert.equal(srv(at({}, 3), 'DHCP1').items.DHCP.fw, false);
  const s = at({}, 5);
  assert.deepEqual(srv(s, 'DC1').items, { DC: { fw: true, grp: true }, DNS: { fw: true, grp: true, perm: true } });
  const e = end({});
  assert.deepEqual(srv(e, 'DHCP1').items, { DHCP: { fw: true, grp: true, share: true } });
  assert.deepEqual(logic.ITEMS.DHCP, ['fw', 'grp', 'share']);
  // without the share, DHCP stays blocked
  assert.equal(logic.roleOpen({ items: { DHCP: { fw: true, grp: true, share: false } } }, 'DHCP'), false);
});

test('rule 5: a forced refresh with nothing new to apply is a step of its own, with no access refresh after it', () => {
  const p = { forceAt: 11 };                    // pressed at the end of the default run
  assert.equal(steps(p), 12);
  const s = at(p, 12);
  assert.equal(s.last.did, 'force');
  assert.deepEqual(s.last.applied, []);
  assert.equal(s.pending, null);
  assert.equal(logic.step(s, 13, P(p)), s);
});

test('rule 5: a forced refresh applies at once on every server in a filter', () => {
  const s = at({ forceAt: 4 }, 5);
  assert.equal(s.last.did, 'force');
  assert.deepEqual(s.last.applied.map((a) => a.server), ['DC1', 'DC2', 'DHCP1', 'DHCP2']);
  // manual provisioning: the button does nothing
  assert.equal(trail({ provisioning: 'manual', forceAt: 4 }).indexOf('force'), -1);
});

test('rule 6: applied is not unblocked: access changes only at the access refresh; data comes after that', () => {
  const s5 = at({}, 5);
  assert.equal(srv(s5, 'DC1').applied.DNS, true);
  assert.equal(row(s5, 'DC1').access.DNS, 'blocked');
  const s6 = at({}, 6);
  assert.equal(s6.last.did, 'access');
  assert.deepEqual(row(s6, 'DC1').access, { DC: 'unblocked', DNS: 'unblocked' });
  assert.equal(row(s6, 'DHCP1').access.DHCP, 'blocked');              // in the filter, not applied yet
  assert.deepEqual(s6.ipam.data, { zones: [], scopes: [], logs: [] }); // DHCP servers still waiting: no retrieval
  const e = end({});
  assert.equal(e.last.did, 'retrieve');
  assert.deepEqual(e.ipam.data.zones, [{ zone: 'corp.example', from: ['DC1', 'DC2'] }]);
  assert.deepEqual(e.ipam.data.scopes, [{ scope: '10.0.10.0/24', from: 'DHCP1' }, { scope: '10.0.20.0/24', from: 'DHCP2' }]);
  assert.deepEqual(e.ipam.data.logs, ['DC1', 'DC2']);
});

test('rule 6: not Managed means not in the filter: DHCP2 stays Blocked for good, the run ends', () => {
  const p = { setManaged: false, forceAt: 4 };
  const e = end(p);
  assert.equal(row(e, 'DHCP2').access.DHCP, 'blocked');
  assert.equal(srv(e, 'DHCP2').applied.DHCP, false);
  assert.equal(logic.timedDue(e), null);
  assert.equal(logic.waiting(e), false);
});

test('rule 7: manual provisioning sets everything at once; no refresh needed; a missed firewall rule blocks one role', () => {
  assert.deepEqual(trail({ provisioning: 'manual' }), ['configure', 'discover', 'manual', 'manage', 'access', 'retrieve']);
  const ok = end({ provisioning: 'manual' });
  for (const r of ok.ipam.inventory) assert.equal(logic.summary(r), 'unblocked', r.server);
  const miss = at({ provisioning: 'manual', skipFirewall: true }, 3);
  assert.equal(srv(miss, 'DC2').items.DNS.fw, false);
  assert.equal(srv(miss, 'DC2').items.DNS.perm, true);
  assert.equal(srv(miss, 'DC2').items.DNS.grp, true);
  assert.equal(srv(miss, 'DC1').items.DNS.fw, true);
  // skipFirewall means nothing with GPO provisioning
  assert.deepEqual(end({ skipFirewall: true }), end({}));
});

test('rule 9: what IPAM sees: the zone from each DNS role unblocked; lab.corp.example never', () => {
  const e = end({ provisioning: 'manual', skipFirewall: true });
  assert.deepEqual(e.ipam.data.zones, [{ zone: 'corp.example', from: ['DC1'] }]);
  assert.deepEqual(e.ipam.data.logs, ['DC1', 'DC2']);
  for (const k of Object.keys(PRESETS)) {
    assert.equal(JSON.stringify(end(PRESETS[k]).ipam.data).indexOf(logic.LAB), -1, k);
  }
});

test('presets: the step counts and expected numbers in SPEC.md', () => {
  assert.equal(steps(PRESETS['gpo-happy']), 9);
  assert.equal(steps(PRESETS['not-managed']), 7);
  assert.equal(steps(PRESETS['wait-for-refresh']), 11);
  assert.equal(steps(PRESETS['non-windows-dns']), 7);
  assert.equal(steps(PRESETS['manual-miss']), 6);
  assert.deepEqual(trail(PRESETS['gpo-happy']), ['configure', 'discover', 'gpos', 'manage', 'refresh', 'access', 'force', 'access', 'retrieve']);
  assert.deepEqual([5, 6, 7, 8, 9].map((n) => at(PRESETS['gpo-happy'], n).t), [5, 6, 7, 8, 9]);
  assert.deepEqual([7, 8, 9, 10, 11].map((n) => at({}, n).t), [101, 102, 112, 113, 114]);
  assert.equal(at({}, 2).ipam.inventory.length, 4);
});

test('every combination ends within 20 steps, time never runs backwards, the end is stable', () => {
  for (const provisioning of ['gpo', 'manual']) for (const setManaged of [true, false]) for (const skipFirewall of [true, false]) {
    for (let forceAt = -1; forceAt <= 12; forceAt++) {
      const o = { provisioning, setManaged, skipFirewall, forceAt };
      const N = steps(o);
      assert.ok(N > 0 && N < logic.MAX_STEPS, JSON.stringify(o));
      let prev = -1;
      for (let n = 0; n <= N; n++) { const t = at(o, n).t; assert.ok(t >= prev, JSON.stringify(o)); prev = t; }
      const e = end(o);
      assert.equal(logic.step(e, N + 1, P(o)), e);
    }
  }
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const k of Object.keys(PRESETS)) {
    for (let n = 0; n <= steps(PRESETS[k]); n++) { const s = at(PRESETS[k], n); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P({ setManaged: false, forceAt: 6 });
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= logic.steps(p); n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = forward.length - 1; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P({ forceAt: 4 });
  let s = logic.initial(p);
  for (let n = 1; n <= logic.steps(p); n++) {
    const copy = structuredClone(s);
    const nx = logic.step(s, n, p);
    assert.deepEqual(s, copy);
    s = nx;
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is valid for the model and matches these tests', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, steps({}), 'meta.steps matches the model at the defaults');
  const sim = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(sim.steps, steps({}), 'sim.json steps matches the model at the defaults');
  const found = [...html.matchAll(/\{ id: '([\w-]+)',[^\n]*?params: (\{[^}]*\})/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(found.map((f) => f[0]), Object.keys(PRESETS));
  for (const [id, src] of found) {
    const o = Function('return ' + src)();
    for (const k of Object.keys(o)) assert.ok(k in logic.defaults, `preset ${id}: ${k} is a model param`);
    assert.deepEqual(o, PRESETS[id], `preset ${id} matches the tests`);
  }
});
