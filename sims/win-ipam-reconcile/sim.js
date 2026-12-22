/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-ipam-reconcile: IPAM's records of one range, 10.0.10.0/24, drift from what the DHCP and DNS servers
   hold. Changes made directly on a server reach IPAM only at its next data collection run; the page compares and flags
   (consistent, mismatch, not found, overlap); reconcile copies one side onto the other, the side the admin picks.
   One step = one event: a change made outside IPAM, something a client does, an IPAM collection run, the admin's
   reconcile, or the admin's comparison of reservations with lease history (SPEC.md "One step"). Rules and numbers:
   SPEC.md. Not built on win-ipam-address-plan's model: that one places ranges in a block and has no servers, no
   collection and no comparison (NOTES.md, "Reuse").
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var NET = '10.0.10.';            // the range 10.0.10.0/24; addresses are kept as their last octet
  var MAX_STEPS = 20;
  var START = 600;                 // 10:00 on day 0 (minutes)
  var INTERVAL = 360;              // IPAM collects DHCP and DNS data every 6 h: 0:00, 6:00, 12:00, 18:00 (rule 1; checked)
  var LAST_RUN = 360;              // the last run before the scene: 6:00
  var RUN_MANUAL = 5;              // "run collection now" starts 5 min after the press (derived)
  var ADMIN = 15;                  // the admin's reconcile or comparison takes 15 min (derived)
  var DAY = 1440;
  var LEASE = 8 * DAY;             // DHCP lease duration 8 days (the Windows DHCP default; check)
  var STALE_DAYS = 30;             // a reservation whose MAC was not seen for 30 days is stale (rule 6; derived)

  var MAC = {
    'PRN-2': '00:1b:a9:20:02:20', 'PRN-9': '00:1b:a9:20:09:30', 'LAPTOP-A': '3c:52:82:a1:01:78',
    'LAPTOP-B': '3c:52:82:b2:02:9c', 'CAM-1': 'a4:14:37:c1:00:45'
  };

  /** The scripted events per action: time (min), kind, and what changes (rule 1: all of it happens outside IPAM). */
  var SCRIPT = {
    reservation: [
      { at: 605, kind: 'change' },          // a technician adds reservation .45 for CAM-1 directly on DHCP1
      { at: 630, kind: 'lease' },           // CAM-1 takes its reserved address; DHCP1 registers its name in DNS
      { at: 660, kind: 'ipamEdit' }         // ipamToo only: an IPAM admin, seeing .45 free, records it static for SRV-7
    ],
    dns: [
      { at: 605, kind: 'change' },          // someone moves prn-2's A and PTR records to .21 by hand
      { at: 660, kind: 'print' }            // a user prints to prn-2 by name (skipped once reconciled)
    ],
    overlap: [
      { at: 605, kind: 'change' },          // an admin creates scope .100–.150 on DHCP2, no failover with DHCP1
      { at: 660, kind: 'lease' }            // DHCP2 leases .120 to LAPTOP-B; DHCP1 has leased .120 to LAPTOP-A
    ],
    retire: [
      { at: 605, kind: 'change' },          // PRN-9 is unplugged and retired; nobody touches DHCP, DNS or IPAM
      { at: 60 * DAY + 660, kind: 'days' }  // 60 days later: the other clients have renewed their leases
    ]
  };
  var ACTIONS = Object.keys(SCRIPT);
  /** Same-minute order (tie-break, SPEC "One step"): outside events, then a run, then the admin's follow-ups. */
  var ORDER = { change: 0, ipamEdit: 1, lease: 2, print: 3, days: 4, collect: 5, reconcile: 6, check: 7, compare: 8 };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function ip(n) { return NET + n; }
  function hhmm(t) { var m = t % DAY; return Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }

  // ── lookups ──
  function addr(s, n) { return s.ipam.addresses.filter(function (a) { return a.ip === n; })[0] || null; }
  function dhcp(s, name) { return s.dhcp.filter(function (d) { return d.server === name; })[0]; }
  function reservationAt(s, n) {
    var out = null;
    s.dhcp.forEach(function (d) { d.reservations.forEach(function (r) { if (r.ip === n && !out) out = { server: d.server, ip: r.ip, mac: r.mac, name: r.name }; }); });
    return out;
  }
  function rec(s, type, name) { return s.dns.filter(function (r) { return r.type === type && r.name === name; })[0] || null; }
  function leaseActive(l, t) { return t - l.lastSeen < LEASE; }

  // ── comparison (rules 2–4) ──

  /** Rule 2: IPAM's DNS status for an address it records with a host name: A(host) must give the address and
      PTR(address) must give the host. A record pointing elsewhere or a PTR naming another host: mismatch; a missing
      record (and nothing pointing elsewhere): not found. Tie-break: mismatch wins over not found. */
  function dnsStatus(s, a) {
    if (!a.host) return null;
    var A = rec(s, 'A', a.host), P = rec(s, 'PTR', String(a.ip));
    if ((A && A.data !== a.ip) || (P && P.data !== a.host)) return 'mismatch';
    if (!A || !P) return 'notfound';
    return 'consistent';
  }
  /** Rule 3: IPAM's reservation status. IPAM records a reservation: the DHCP server must hold one at that address
      for the same MAC (other MAC: mismatch; none: not found). IPAM records none but a server holds one: mismatch. */
  function reservationStatus(s, a) {
    var r = reservationAt(s, a.ip);
    if (a.assignment === 'reserved') return !r ? 'notfound' : r.mac === a.mac ? 'consistent' : 'mismatch';
    return r ? 'mismatch' : null;
  }
  /** Rule 4: two ranges overlap when they share an address; scopes of one failover relationship are one range. */
  function overlaps(ranges) {
    var hit = {};
    ranges.forEach(function (x, i) {
      ranges.forEach(function (y, j) {
        if (j <= i) return;
        if (x.failover && x.failover === y.failover) return;
        if (x.from <= y.to && y.from <= x.to) { hit[x.id] = true; hit[y.id] = true; }
      });
    });
    return hit;
  }
  function rangeKey(server, sc) { return server + ':' + sc.from + '-' + sc.to; }
  /** Addresses in use in IPAM's view: its static and reserved records plus the active leases it collected. */
  function used(s) {
    var set = {};
    s.ipam.addresses.forEach(function (a) { set[a.ip] = true; });
    s.ipam.leases.forEach(function (l) { if (leaseActive(l, s.ipam.leasesAt)) set[l.ip] = true; });
    return Object.keys(set).length;
  }
  function flagged(s) {
    var out = [];
    s.ipam.addresses.forEach(function (a) {
      if (a.dnsStatus && a.dnsStatus !== 'consistent') out.push({ ip: a.ip, what: 'dns', status: a.dnsStatus });
      if (a.reservationStatus && a.reservationStatus !== 'consistent') out.push({ ip: a.ip, what: 'reservation', status: a.reservationStatus });
    });
    s.ipam.ranges.forEach(function (r) { if (r.status === 'overlap') out.push({ range: r.id, what: 'range', status: 'overlap' }); });
    return out;
  }

  /** Rules 1–4 and 7: a collection run. New server objects IPAM has no record of are added (a scope becomes a range,
      a reservation an address); a record IPAM already has is never changed by a run, whichever side changed it
      (tie-break 7): the run only sets its statuses. */
  function collect(s) {
    var added = [];
    s.dhcp.forEach(function (d) {
      d.scopes.forEach(function (sc) {
        var id = rangeKey(d.server, sc);
        if (!s.ipam.ranges.some(function (r) { return r.id === id; })) {
          s.ipam.ranges.push({ id: id, server: d.server, from: sc.from, to: sc.to, failover: sc.failover || null, status: null });
          added.push({ range: id });
        }
      });
      d.reservations.forEach(function (r) {
        if (!addr(s, r.ip)) {
          s.ipam.addresses.push({ ip: r.ip, host: r.name, mac: r.mac, assignment: 'reserved', dnsStatus: null, reservationStatus: null });
          added.push({ ip: r.ip });
        }
      });
    });
    s.ipam.addresses.sort(function (x, y) { return x.ip - y.ip; });
    s.ipam.addresses.forEach(function (a) { a.dnsStatus = dnsStatus(s, a); a.reservationStatus = reservationStatus(s, a); });
    var ov = overlaps(s.ipam.ranges);
    s.ipam.ranges.forEach(function (r) { r.status = ov[r.id] ? 'overlap' : 'consistent'; });
    s.ipam.leases = [];
    s.dhcp.forEach(function (d) { d.leases.forEach(function (l) { s.ipam.leases.push({ server: d.server, ip: l.ip, mac: l.mac, host: l.host, lastSeen: l.lastSeen }); }); });
    s.ipam.leasesAt = s.t;
    s.lastCollection = s.t;
    s.dirty = [];
    return added;
  }

  /** Rule 5: reconcile copies one side onto the other for every flagged address; the admin picks the side.
      Overlapping ranges have nothing to copy: both sides agree that both ranges exist. */
  function reconcile(s, dir) {
    var copied = [];
    s.ipam.addresses.slice().forEach(function (a) {
      var rs = a.reservationStatus, ds = a.dnsStatus;
      if (rs && rs !== 'consistent') {
        var r = reservationAt(s, a.ip);
        if (dir === 'server') {
          if (r) { a.assignment = 'reserved'; a.mac = r.mac; a.host = r.name; } else a.assignment = 'static';
        } else {
          s.dhcp.forEach(function (d) { d.reservations = d.reservations.filter(function (x) { return x.ip !== a.ip; }); });
          if (a.assignment === 'reserved') dhcp(s, 'DHCP1').reservations.push({ ip: a.ip, mac: a.mac, name: a.host });
        }
        copied.push({ ip: a.ip, what: 'reservation' });
      }
      ds = dnsStatus(s, a);
      if (ds && ds !== 'consistent') {
        var A = rec(s, 'A', a.host);
        if (dir === 'server') {
          // IPAM takes the address DNS gives the host; with no A record there is nothing to copy
          if (A && A.data !== a.ip && !addr(s, A.data)) { a.ip = A.data; copied.push({ ip: a.ip, what: 'dns' }); }
        } else {
          s.dns = s.dns.filter(function (x) {
            return !(x.type === 'A' && x.name === a.host) && !(x.type === 'PTR' && (x.name === String(a.ip) || x.data === a.host));
          });
          s.dns.push({ name: a.host, type: 'A', data: a.ip }, { name: String(a.ip), type: 'PTR', data: a.host });
          copied.push({ ip: a.ip, what: 'dns' });
        }
      }
    });
    s.ipam.addresses.sort(function (x, y) { return x.ip - y.ip; });
    // IPAM knows what it wrote or recorded: the statuses of the rows it touched are fresh
    s.ipam.addresses.forEach(function (a) { a.dnsStatus = dnsStatus(s, a); a.reservationStatus = reservationStatus(s, a); });
    return copied;
  }

  /** Rule 6: a reservation is stale when its MAC has not been seen in any lease for STALE_DAYS. IPAM raises no flag
      for it; only comparing reservations with lease history shows it. */
  function stale(s) {
    var out = [];
    s.dhcp.forEach(function (d) {
      d.reservations.forEach(function (r) {
        var seen = -Infinity;
        s.dhcp.forEach(function (e) { e.leases.forEach(function (l) { if (l.mac === r.mac) seen = Math.max(seen, l.lastSeen); }); });
        if (s.t - seen >= STALE_DAYS * DAY) out.push({ ip: r.ip, server: d.server, days: seen === -Infinity ? null : Math.floor((s.t - seen) / DAY) });
      });
    });
    return out;
  }

  /** Who answers a client that uses the name: A(name) → address → the device up at that address. */
  function resolve(s, name) {
    var A = rec(s, 'A', name);
    if (!A) return { ip: null, device: null };
    var dev = s.net.filter(function (x) { return x.ip === A.data && x.up; });
    return { ip: A.data, device: dev.length === 1 ? dev[0].name : dev.length ? 'conflict' : null };
  }

  function dirty(s, key) { if (s.dirty.indexOf(key) < 0) s.dirty.push(key); }
  function log(s, n, e) { e.n = n; e.t = s.t; s.log.push(e); }

  // ── the outside events (rule 1: none of them reaches IPAM before a run) ──
  function doScript(s, p, ev) {
    var a = p.action, last = { did: ev.kind, action: a };
    if (a === 'reservation' && ev.kind === 'change') {
      dhcp(s, 'DHCP1').reservations.push({ ip: 45, mac: MAC['CAM-1'], name: 'cam-1' });
      dirty(s, 'res:45');
    } else if (a === 'reservation' && ev.kind === 'lease') {
      dhcp(s, 'DHCP1').leases.push({ ip: 45, mac: MAC['CAM-1'], host: 'cam-1', lastSeen: s.t });
      s.net.push({ name: 'CAM-1', ip: 45, up: true });
      // DHCP1 registers the name, replacing whatever A(cam-1) and PTR(.45) held
      s.dns = s.dns.filter(function (r) { return !(r.type === 'A' && r.name === 'cam-1') && !(r.type === 'PTR' && r.name === '45'); });
      s.dns.push({ name: 'cam-1', type: 'A', data: 45 }, { name: '45', type: 'PTR', data: 'cam-1' });
      dirty(s, 'lease:45'); dirty(s, 'dns:45');
    } else if (a === 'reservation' && ev.kind === 'ipamEdit') {
      s.ipam.addresses.push({ ip: 45, host: 'srv-7', mac: null, assignment: 'static', dnsStatus: null, reservationStatus: null });
      s.ipam.addresses.sort(function (x, y) { return x.ip - y.ip; });
      s.edited.push(45);
    } else if (a === 'dns' && ev.kind === 'change') {
      s.dns = s.dns.filter(function (r) { return !(r.name === 'prn-2' && r.type === 'A') && !(r.name === '20' && r.type === 'PTR'); });
      s.dns.push({ name: 'prn-2', type: 'A', data: 21 }, { name: '21', type: 'PTR', data: 'prn-2' });
      dirty(s, 'dns:20'); dirty(s, 'dns:21');
    } else if (a === 'dns' && ev.kind === 'print') {
      last.res = resolve(s, 'prn-2');
    } else if (a === 'overlap' && ev.kind === 'change') {
      dhcp(s, 'DHCP2').scopes.push({ from: 100, to: 150, excl: null, failover: null });
      dirty(s, 'scope:DHCP2');
    } else if (a === 'overlap' && ev.kind === 'lease') {
      dhcp(s, 'DHCP2').leases.push({ ip: 120, mac: MAC['LAPTOP-B'], host: 'laptop-b', lastSeen: s.t });
      s.net.push({ name: 'LAPTOP-B', ip: 120, up: true });
      dirty(s, 'lease:120');
    } else if (a === 'retire' && ev.kind === 'change') {
      s.net.forEach(function (x) { if (x.name === 'PRN-9') x.up = false; });
    } else if (a === 'retire' && ev.kind === 'days') {
      // every client still on the network has renewed its lease; PRN-9's was last seen on day 0
      s.dhcp.forEach(function (d) { d.leases.forEach(function (l) {
        if (s.net.some(function (x) { return x.up && x.ip === l.ip && MAC[x.name] === l.mac; })) l.lastSeen = s.t;
      }); });
      dirty(s, 'lease:120');
    }
    s.last = last;
  }

  /** The next scheduled run slot at or after t that is later than the last scheduled run. */
  function nextSlot(s) {
    var slot = Math.ceil(s.t / INTERVAL) * INTERVAL;
    if (slot <= s.lastSlot) slot = s.lastSlot + INTERVAL;
    return slot;
  }

  /** Every event that could come next: { at, kind, ev? }. */
  function candidates(s, p, n) {
    var out = [];
    var script = SCRIPT[p.action] || [];
    script.forEach(function (ev, i) {
      if (s.scriptDone.indexOf(i) >= 0) return;
      if (ev.kind === 'ipamEdit' && (!p.ipamToo || addr(s, 45))) return;   // the admin only takes an address IPAM shows free
      if (ev.kind === 'print' && s.done.reconcile) return;                  // after a reconcile the check print replaces it
      out.push({ at: Math.max(ev.at, s.t), kind: ev.kind, ev: ev, i: i });
    });
    if (p.collectAt >= 0 && p.collectAt <= n - 1 && !s.done.manual) out.push({ at: s.t + RUN_MANUAL, kind: 'collect', manual: true });
    if (s.dirty.length || s.edited.length) out.push({ at: nextSlot(s), kind: 'collect', manual: false });
    if (s.pending) out.push({ at: s.pendingAt, kind: s.pending });
    return out;
  }
  /** Earliest first; same minute: ORDER; then script order. */
  function pick(list) {
    return list.slice().sort(function (x, y) {
      return x.at - y.at || ORDER[x.kind] - ORDER[y.kind] || (x.manual ? 0 : 1) - (y.manual ? 0 : 1) || (x.i || 0) - (y.i || 0);
    })[0] || null;
  }

  /** Folded runs (nothing new): the scheduled slots passed on the way to c still ran, so IPAM's last run moves to the
      latest of them (its statuses can't change: nothing on either side changed). */
  function fold(s, c) {
    if (s.dirty.length || s.edited.length || (c.kind === 'collect' && !c.manual)) return;
    var slot = Math.floor(c.at / INTERVAL) * INTERVAL;
    if (slot > s.lastSlot && slot < c.at) { s.lastSlot = slot; s.lastCollection = Math.max(s.lastCollection, slot); }
  }

  function advance(s, p, n) {
    var c = pick(candidates(s, p, n));
    if (!c) return false;
    fold(s, c);
    s.t = c.at;
    if (c.ev) {
      s.scriptDone.push(c.i);
      doScript(s, p, c.ev);
      log(s, n, { kind: c.kind });
      return true;
    }
    if (c.kind === 'collect') {
      if (c.manual) s.done.manual = true;
      else s.lastSlot = c.at;
      var before = s.dirty.slice(), edited = s.edited.slice();
      var added = collect(s);
      s.edited = [];
      var fl = flagged(s);
      // a follow-up already owed keeps its time; a run never cancels it
      if (s.pending) { /* keep */ }
      else if (fl.length && !s.done.reconcile) { s.pending = 'reconcile'; s.pendingAt = s.t + ADMIN; }
      else if (p.action === 'retire' && s.scriptDone.length === SCRIPT.retire.length && !s.done.compare) { s.pending = 'compare'; s.pendingAt = s.t + ADMIN; }
      s.last = { did: 'collect', manual: !!c.manual, added: added, flagged: fl, collected: before, edited: edited, used: used(s) };
    } else if (c.kind === 'reconcile') {
      s.done.reconcile = true;
      var fl0 = flagged(s);
      var copied = reconcile(s, p.reconcileDirection);
      s.pending = p.action === 'dns' ? 'check' : null;
      s.pendingAt = s.t + ADMIN;
      s.last = { did: 'reconcile', dir: p.reconcileDirection, copied: copied, flagged: fl0, after: flagged(s) };
    } else if (c.kind === 'check') {
      s.pending = null;
      s.last = { did: 'print', action: p.action, res: resolve(s, 'prn-2'), after: true };
    } else if (c.kind === 'compare') {
      s.done.compare = true;
      s.pending = null;
      s.stale = stale(s);
      s.last = { did: 'compare', stale: s.stale };
    }
    log(s, n, { kind: c.kind });
    return true;
  }

  var logic = {
    defaults: { action: 'reservation', ipamToo: false, reconcileDirection: 'server', collectAt: -1 },

    NET: NET, MAX_STEPS: MAX_STEPS, START: START, INTERVAL: INTERVAL, RUN_MANUAL: RUN_MANUAL, ADMIN: ADMIN, DAY: DAY,
    LEASE: LEASE, STALE_DAYS: STALE_DAYS, MAC: MAC, SCRIPT: SCRIPT, ACTIONS: ACTIONS,

    /** Steps for these params: until nothing is left to happen, at most MAX_STEPS. */
    steps: function (p) {
      var s = logic.initial(p), n = 0;
      while (n < MAX_STEPS) {
        var nx = logic.step(s, n + 1, p);
        if (nx === s) break;
        s = nx; n++;
      }
      return n;
    },

    /** State at step 0: 10:00 on day 0; IPAM's 6:00 run found everything consistent, and nothing changed since. */
    initial: function () {
      var s = {
        t: START,
        lastCollection: START,
        lastSlot: START,
        ipam: {
          ranges: [],
          addresses: [
            { ip: 20, host: 'prn-2', mac: MAC['PRN-2'], assignment: 'static', dnsStatus: null, reservationStatus: null },
            { ip: 30, host: 'prn-9', mac: MAC['PRN-9'], assignment: 'reserved', dnsStatus: null, reservationStatus: null }
          ],
          leases: [],
          leasesAt: START
        },
        dhcp: [
          { server: 'DHCP1', scopes: [{ from: 10, to: 200, excl: [10, 49], failover: null }],
            reservations: [{ ip: 30, mac: MAC['PRN-9'], name: 'prn-9' }],
            leases: [{ ip: 30, mac: MAC['PRN-9'], host: 'prn-9', lastSeen: START }, { ip: 120, mac: MAC['LAPTOP-A'], host: 'laptop-a', lastSeen: START }] },
          { server: 'DHCP2', scopes: [], reservations: [], leases: [] }
        ],
        dns: [
          { name: 'prn-2', type: 'A', data: 20 }, { name: '20', type: 'PTR', data: 'prn-2' },
          { name: 'prn-9', type: 'A', data: 30 }, { name: '30', type: 'PTR', data: 'prn-9' }
        ],
        net: [{ name: 'PRN-2', ip: 20, up: true }, { name: 'PRN-9', ip: 30, up: true }, { name: 'LAPTOP-A', ip: 120, up: true }],
        dirty: [],
        edited: [],
        scriptDone: [],
        pending: null,
        pendingAt: null,
        done: { manual: false, reconcile: false, compare: false },
        stale: [],
        log: [],
        last: null
      };
      collect(s);           // the 6:00 run: IPAM starts in step with the servers
      s.lastCollection = s.lastSlot = LAST_RUN;
      return s;
    },

    /** State after step n; the same object when nothing is left (steps() stops there). */
    step: function (s0, n, p) {
      var s = clone(s0);
      s.last = null;
      if (!advance(s, p, n)) return s0;
      return s;
    },

    // for the page and the tests
    ip: ip, hhmm: hhmm, addr: addr, dhcp: dhcp, reservationAt: reservationAt, rec: rec, leaseActive: leaseActive,
    dnsStatus: dnsStatus, reservationStatus: reservationStatus, overlaps: overlaps, collect: collect, reconcile: reconcile,
    flagged: flagged, stale: stale, resolve: resolve, used: used, nextSlot: nextSlot, rangeKey: rangeKey
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
