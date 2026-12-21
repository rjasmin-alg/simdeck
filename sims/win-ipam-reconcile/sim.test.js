// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for win-ipam-reconcile's model (rules and tie-breaks: SPEC.md). Run: node --test sims/win-ipam-reconcile/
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
const addr = (s, n) => logic.addr(s, n);
const trail = (over) => { const out = []; for (let n = 1; n <= steps(over); n++) out.push(at(over, n).last.did); return out; };
const times = (over) => { const out = []; for (let n = 1; n <= steps(over); n++) out.push(at(over, n).t); return out; };
const H = (h, m) => h * 60 + (m || 0);
const PRESETS = {
  'outside-change': {},
  'dns-mismatch': { action: 'dns', reconcileDirection: 'ipam' },
  'overlap': { action: 'overlap' },
  'stale-reservation': { action: 'retire' },
  'wrong-direction': { action: 'dns' },
  'both-changed': { ipamToo: true }
};
/** A bare state for the pure comparison functions. */
function bare() {
  const s = logic.initial(P({}));
  return s;
}

// ── tie-breaks first ──

test('tie-break (rule 7): both IPAM and DHCP1 changed .45 between runs → mismatch, the run changes neither side', () => {
  const p = PRESETS['both-changed'];
  const before = at(p, 3);                     // 11:00: IPAM records .45 static for srv-7
  assert.equal(before.last.did, 'ipamEdit');
  assert.deepEqual([addr(before, 45).host, addr(before, 45).assignment], ['srv-7', 'static']);
  const s = at(p, 4);                          // 12:00 run
  assert.equal(s.last.did, 'collect');
  assert.equal(addr(s, 45).host, 'srv-7');
  assert.equal(addr(s, 45).assignment, 'static');
  assert.equal(addr(s, 45).reservationStatus, 'mismatch');
  assert.equal(logic.reservationAt(s, 45).name, 'cam-1');
  assert.deepEqual(s.last.added, [], 'nothing imported: IPAM already has a record of .45');
  assert.deepEqual(s.last.edited, [45]);
  assert.equal(s.pending, 'reconcile');
  // and with only the server changed, the run imports the reservation instead
  assert.deepEqual(at({}, 3).last.added, [{ ip: 45 }]);
});

test('tie-break (rule 2): a record pointing elsewhere wins over a missing one (mismatch before not found)', () => {
  const s = bare();
  s.dns = s.dns.filter((r) => !(r.type === 'PTR' && r.name === '20'));
  s.dns.find((r) => r.type === 'A' && r.name === 'prn-2').data = 21;
  assert.equal(logic.dnsStatus(s, addr(s, 20)), 'mismatch');
  s.dns = s.dns.filter((r) => !(r.type === 'A' && r.name === 'prn-2'));
  assert.equal(logic.dnsStatus(s, addr(s, 20)), 'notfound');
});

test('tie-break (rule 4): scopes of one failover relationship are one range, not an overlap', () => {
  const a = { id: 'a', from: 10, to: 200, failover: 'fo1' };
  const b = { id: 'b', from: 100, to: 150, failover: 'fo1' };
  assert.deepEqual(logic.overlaps([a, b]), {});
  assert.deepEqual(logic.overlaps([a, Object.assign({}, b, { failover: null })]), { a: true, b: true });
  assert.deepEqual(logic.overlaps([a, { id: 'c', from: 201, to: 250 }]), {}, 'touching is not overlapping');
  assert.deepEqual(logic.overlaps([a, { id: 'c', from: 200, to: 250 }]), { a: true, c: true }, 'one shared address is');
});

test('tie-break (one step): same minute goes outside event → run → admin; a manual run pressed at step 0 waits for the change', () => {
  assert.deepEqual(trail({ collectAt: 0 }).slice(0, 2), ['change', 'collect']);
  assert.deepEqual(times({ collectAt: 0 }).slice(0, 2), [H(10, 5), H(10, 10)]);
});

test('tie-break (one step): a scheduled run with nothing changed since the last run is folded, not a step', () => {
  // retire: nothing on the servers changes on day 0, so the 12:00 and later runs are no steps until day 60
  assert.deepEqual(trail(PRESETS['stale-reservation']), ['change', 'days', 'collect', 'compare']);
  assert.equal(at(PRESETS['stale-reservation'], 2).t, 60 * logic.DAY + H(11));
  // after a manual run caught everything, the 12:00 run has nothing new and is folded
  assert.deepEqual(trail({ action: 'dns', collectAt: 1, reconcileDirection: 'ipam' }), ['change', 'collect', 'reconcile', 'print']);
});

// ── rules ──

test('rule 1: a change made on DHCP1 is not in IPAM until the next run (12:00); IPAM shows the old state as true', () => {
  const s1 = at({}, 1), s2 = at({}, 2);
  assert.equal(s1.t, H(10, 5));
  assert.ok(logic.reservationAt(s1, 45), 'DHCP1 holds the reservation');
  assert.equal(addr(s1, 45), null, 'IPAM does not');
  assert.equal(addr(s2, 45), null);
  assert.deepEqual(s2.dirty.sort(), ['dns:45', 'lease:45', 'res:45']);
  assert.equal(s2.lastCollection, logic.INTERVAL, 'the last run is still 6:00');
  assert.equal(logic.nextSlot(s2), H(12));
  const s3 = at({}, 3);
  assert.equal(s3.t, H(12));
  assert.deepEqual([addr(s3, 45).assignment, addr(s3, 45).host, addr(s3, 45).reservationStatus, addr(s3, 45).dnsStatus],
    ['reserved', 'cam-1', 'consistent', 'consistent']);
  assert.deepEqual(s3.dirty, []);
  // the DNS change too: prn-2 stays ✓ in IPAM until the run
  const d = PRESETS['wrong-direction'];
  assert.equal(addr(at(d, 1), 20).dnsStatus, 'consistent');
  assert.equal(addr(at(d, 2), 20).dnsStatus, 'consistent');
  assert.equal(addr(at(d, 3), 20).dnsStatus, 'mismatch');
});

test('rule 1: "run collection now" starts a run 5 minutes after the step it was pressed at', () => {
  const s = at({ action: 'dns', collectAt: 1 }, 2);
  assert.equal(s.last.did, 'collect');
  assert.equal(s.last.manual, true);
  assert.equal(s.t, H(10, 10));
  assert.equal(addr(s, 20).dnsStatus, 'mismatch');
});

test('rule 2: DNS status per address: A(host) must give the address and PTR(address) the host', () => {
  const s = bare();
  assert.equal(logic.dnsStatus(s, addr(s, 20)), 'consistent');
  s.dns = s.dns.filter((r) => !(r.type === 'PTR' && r.name === '20'));
  assert.equal(logic.dnsStatus(s, addr(s, 20)), 'notfound');
  s.dns.push({ name: '20', type: 'PTR', data: 'other' });
  assert.equal(logic.dnsStatus(s, addr(s, 20)), 'mismatch');
  assert.equal(logic.dnsStatus(s, { ip: 50, host: null }), null, 'no host name, no DNS status');
});

test('rule 3: reservation status both ways', () => {
  const s = bare();
  assert.equal(logic.reservationStatus(s, addr(s, 30)), 'consistent');
  assert.equal(logic.reservationStatus(s, { ip: 30, mac: 'x', assignment: 'reserved' }), 'mismatch', 'other MAC');
  assert.equal(logic.reservationStatus(s, { ip: 31, mac: 'x', assignment: 'reserved' }), 'notfound', 'IPAM has it, DHCP lacks it');
  assert.equal(logic.reservationStatus(s, { ip: 30, assignment: 'static' }), 'mismatch', 'DHCP has it, IPAM lacks it');
  assert.equal(logic.reservationStatus(s, addr(s, 20)), null, 'static and no reservation: nothing to compare');
});

test('rule 4: the run adds DHCP2\'s new scope as a range and flags both overlapping ranges', () => {
  const p = PRESETS.overlap;
  assert.equal(at(p, 2).ipam.ranges.length, 1);
  const s = at(p, 3);
  assert.equal(s.last.did, 'collect');
  assert.deepEqual(s.last.added, [{ range: 'DHCP2:100-150' }]);
  assert.deepEqual(s.ipam.ranges.map((r) => [r.id, r.status]), [['DHCP1:10-200', 'overlap'], ['DHCP2:100-150', 'overlap']]);
  // two servers leased one address: LAPTOP-A and LAPTOP-B both at .120
  assert.equal(s.net.filter((x) => x.ip === 120 && x.up).length, 2);
});

test('rule 5: reconcile IPAM → server restores the A record; server → IPAM records the wrong one and all is ✓', () => {
  const good = end(PRESETS['dns-mismatch']);
  assert.equal(logic.rec(good, 'A', 'prn-2').data, 20);
  assert.equal(logic.rec(good, 'PTR', '20').data, 'prn-2');
  assert.equal(logic.rec(good, 'PTR', '21'), null);
  assert.equal(good.last.res.device, 'PRN-2');
  const bad = end(PRESETS['wrong-direction']);
  assert.equal(addr(bad, 20), null);
  assert.equal(addr(bad, 21).host, 'prn-2');
  assert.deepEqual(logic.flagged(bad), [], 'nothing flagged');
  assert.deepEqual(bad.last.res, { ip: 21, device: null }, 'and the printer at .20 is unreachable by name');
  assert.ok(bad.net.some((x) => x.name === 'PRN-2' && x.ip === 20 && x.up));
});

test('rule 5: reconcile on both-changed: server → IPAM takes the reservation; IPAM → server deletes it', () => {
  const srv = end(PRESETS['both-changed']);
  assert.deepEqual([addr(srv, 45).host, addr(srv, 45).assignment], ['cam-1', 'reserved']);
  assert.deepEqual(logic.flagged(srv), []);
  const ip = end({ ipamToo: true, reconcileDirection: 'ipam' });
  assert.equal(logic.reservationAt(ip, 45), null);
  assert.deepEqual([addr(ip, 45).host, addr(ip, 45).assignment], ['srv-7', 'static']);
  assert.equal(logic.rec(ip, 'A', 'srv-7').data, 45);
  assert.equal(logic.rec(ip, 'PTR', '45').data, 'srv-7');
  assert.deepEqual(logic.flagged(ip), []);
  assert.ok(logic.dhcp(ip, 'DHCP1').leases.some((l) => l.ip === 45 && l.host === 'cam-1'), 'CAM-1 keeps its lease');
});

test('rule 5: overlapping ranges have nothing to copy in either direction; ⧉ stays', () => {
  for (const dir of ['server', 'ipam']) {
    const s = end({ action: 'overlap', reconcileDirection: dir });
    assert.equal(s.last.did, 'reconcile');
    assert.deepEqual(s.last.copied, []);
    assert.equal(logic.flagged(s).filter((f) => f.status === 'overlap').length, 2);
    assert.equal(logic.dhcp(s, 'DHCP2').scopes.length, 1);
  }
});

test('rule 5: with DNS "not found", server → IPAM has nothing to copy', () => {
  const s = at({ ipamToo: true, collectAt: 1 }, 3);
  assert.equal(s.last.did, 'reconcile');
  assert.deepEqual(s.last.copied, []);
  assert.equal(addr(s, 45).dnsStatus, 'notfound');
});

test('rule 6: a stale reservation is never flagged; only comparing with lease history shows it (30 days)', () => {
  const p = PRESETS['stale-reservation'];
  const run = at(p, 3);
  assert.equal(run.last.did, 'collect');
  assert.deepEqual(run.last.flagged, []);
  assert.equal(addr(run, 30).reservationStatus, 'consistent');
  assert.equal(addr(run, 30).dnsStatus, 'consistent');
  assert.equal(run.last.used, 3, '.20, .30 and .120: the retired printer\'s address counts as in use');
  const cmp = at(p, 4);
  assert.deepEqual(cmp.stale, [{ ip: 30, server: 'DHCP1', days: 60 }]);
  // the threshold
  const s = bare();
  s.t = logic.START + 29 * logic.DAY;
  assert.deepEqual(logic.stale(s), []);
  s.t = logic.START + 30 * logic.DAY;
  assert.deepEqual(logic.stale(s).map((x) => x.ip), [30]);
});

test('scene: leases last 8 days; the 60-day jump renews only clients still on the network', () => {
  const s = at(PRESETS['stale-reservation'], 2);
  const l = logic.dhcp(s, 'DHCP1').leases;
  assert.equal(logic.leaseActive(l.find((x) => x.ip === 30), s.t), false);
  assert.equal(logic.leaseActive(l.find((x) => x.ip === 120), s.t), true);
});

test('presets: steps and times', () => {
  const N = Object.fromEntries(Object.entries(PRESETS).map(([k, o]) => [k, steps(o)]));
  assert.deepEqual(N, { 'outside-change': 3, 'dns-mismatch': 5, overlap: 4, 'stale-reservation': 4, 'wrong-direction': 5, 'both-changed': 5 });
  assert.deepEqual(times(PRESETS['dns-mismatch']), [H(10, 5), H(11), H(12), H(12, 15), H(12, 30)]);
  assert.deepEqual(trail(PRESETS['dns-mismatch']), ['change', 'print', 'collect', 'reconcile', 'print']);
  assert.deepEqual(trail(PRESETS.overlap), ['change', 'lease', 'collect', 'reconcile']);
  assert.deepEqual(trail(PRESETS['both-changed']), ['change', 'lease', 'ipamEdit', 'collect', 'reconcile']);
  assert.equal(at(PRESETS['dns-mismatch'], 2).last.res.ip, 21);
  assert.equal(at(PRESETS['dns-mismatch'], 2).last.res.device, null);
});

test('every combination ends within 20 steps, time never runs backwards, the end is stable', () => {
  for (const action of logic.ACTIONS) for (const ipamToo of [true, false]) for (const reconcileDirection of ['server', 'ipam']) {
    for (let collectAt = -1; collectAt <= 6; collectAt++) {
      const o = { action, ipamToo, reconcileDirection, collectAt };
      const N = steps(o);
      assert.ok(N > 0 && N < logic.MAX_STEPS, JSON.stringify(o));
      let prev = -1;
      for (let n = 0; n <= N; n++) { const t = at(o, n).t; assert.ok(t >= prev, JSON.stringify(o)); prev = t; }
      const e = end(o);
      assert.equal(logic.step(e, N + 1, P(o)), e);
    }
  }
});

// ── from the fresh review: the button at later steps, follow-ups, folded runs, unreached rule-5 branches ──

test('one step: the manual run starts after the step it was pressed at, not before (collectAt 2 → 10:35)', () => {
  assert.deepEqual(trail({ collectAt: 2 }), ['change', 'lease', 'collect']);
  assert.equal(at({ collectAt: 2 }, 3).t, H(10, 35));
  assert.equal(at({ collectAt: 2 }, 3).last.manual, true);
  // with .45 already in IPAM by 10:35, the IPAM admin no longer sees it free: no ipamEdit
  assert.ok(!trail({ ipamToo: true, collectAt: 2 }).includes('ipamEdit'));
});

test('one step: a run never cancels a pending follow-up (dns, button after the reconcile → the check print still comes)', () => {
  const o = { action: 'dns', collectAt: 4 };
  assert.deepEqual(trail(o), ['change', 'print', 'collect', 'reconcile', 'collect', 'print']);
  assert.deepEqual(times(o).slice(3), [H(12, 15), H(12, 20), H(12, 30)]);
  // and a follow-up keeps its first time when a second run comes before it
  assert.equal(at({ ipamToo: true, collectAt: 4 }, 6).t, H(12, 15));
});

test('one step: the admin reconciles once per run of the sim; compare comes only after the 60 days', () => {
  assert.deepEqual(trail({ action: 'overlap', collectAt: 0 }), ['change', 'collect', 'reconcile', 'lease', 'collect']);
  assert.deepEqual(trail({ action: 'retire', collectAt: 0 }), ['change', 'collect', 'days', 'collect', 'compare']);
});

test('folded runs still count as IPAM\'s last run (day 60 at 11:00: last run day 60, 6:00)', () => {
  const s = at(PRESETS['stale-reservation'], 2);
  assert.equal(s.lastCollection, 60 * logic.DAY + H(6));
  assert.equal(logic.nextSlot(s), 60 * logic.DAY + H(12));
  assert.equal(logic.used(s), 3, 'the in-use count does not change with a folded run');
  assert.equal(at({ action: 'retire', collectAt: 0 }, 3).lastCollection, 60 * logic.DAY + H(6));
});

test('scene: the dns change removes PTR .20; a lease registers its name once, replacing what was there', () => {
  const s = at({ action: 'dns' }, 1);
  assert.equal(logic.rec(s, 'PTR', '20'), null);
  assert.equal(logic.rec(s, 'PTR', '21').data, 'prn-2');
  const e = end({ collectAt: 0, reconcileDirection: 'ipam' });   // IPAM wrote cam-1's records at 10:25, the lease at 10:30
  assert.equal(e.dns.filter((r) => r.name === 'cam-1').length, 1);
  assert.equal(e.dns.filter((r) => r.type === 'PTR' && r.name === '45').length, 1);
});

test('rule 5 on hand-built states: the branches no preset reaches', () => {
  // server → IPAM, IPAM reserved but DHCP has no reservation → IPAM's record becomes static
  let s = bare();
  logic.dhcp(s, 'DHCP1').reservations = [];
  addr(s, 30).reservationStatus = logic.reservationStatus(s, addr(s, 30));
  assert.equal(addr(s, 30).reservationStatus, 'notfound');
  logic.reconcile(s, 'server');
  assert.equal(addr(s, 30).assignment, 'static');
  // IPAM → server with the same state: IPAM's reservation is created on DHCP1
  s = bare();
  logic.dhcp(s, 'DHCP1').reservations = [];
  addr(s, 30).reservationStatus = 'notfound';
  logic.reconcile(s, 'ipam');
  assert.deepEqual(logic.reservationAt(s, 30), { server: 'DHCP1', ip: 30, mac: logic.MAC['PRN-9'], name: 'prn-9' });
  // server → IPAM DNS move when IPAM already has a record at the target: nothing moves
  s = bare();
  s.dns.find((r) => r.type === 'A' && r.name === 'prn-2').data = 30;
  addr(s, 20).dnsStatus = logic.dnsStatus(s, addr(s, 20));
  const copied = logic.reconcile(s, 'server');
  assert.ok(addr(s, 20), 'prn-2 stays at .20');
  assert.deepEqual(copied.filter((x) => x.what === 'dns'), []);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const k of Object.keys(PRESETS)) {
    for (let n = 0; n <= steps(PRESETS[k]); n++) { const s = at(PRESETS[k], n); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
  }
});

test('replay is deterministic and step back equals replay', () => {
  const p = P({ action: 'dns', collectAt: 2 });
  const forward = [];
  let s = logic.initial(p);
  forward.push(s);
  for (let n = 1; n <= logic.steps(p); n++) { s = logic.step(s, n, p); forward.push(s); }
  for (let n = forward.length - 1; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
});

test('step does not mutate its input', () => {
  const p = P({ ipamToo: true, reconcileDirection: 'ipam' });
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
  const fs = require('node:fs'), path = require('node:path');
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, steps({}), 'meta.steps matches the model at the defaults');
  const sim = JSON.parse(fs.readFileSync(path.join(__dirname, 'sim.json'), 'utf8'));
  assert.equal(sim.steps, steps({}), 'sim.json steps matches the model at the defaults');
  const found = [...html.matchAll(/\{ id: '([\w-]+)',[^\n]*?params: (\{[^}]*\})/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(found.map((f) => f[0]), Object.keys(PRESETS));
  for (const [id, src] of found) {
    const o = Function('return ' + src)();
    for (const k of Object.keys(o)) assert.ok(k in logic.defaults, `preset ${id}: ${k} is a model param`);
    assert.deepEqual(o, PRESETS[id], `preset ${id} matches the tests`);
  }
});
