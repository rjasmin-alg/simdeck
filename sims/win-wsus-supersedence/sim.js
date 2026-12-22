/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-wsus-supersedence: a year of monthly releases on one WSUS server, with and without cleanup.
   One step = one month, in five phases: (1) releases; (2) each new update supersedes the previous one of its family;
   (3) approvals (all by the admin on release day; automatic approval rules are out of scope), content downloaded on
   approval; (4) clients that are present scan (report what they need) and install; (5) cleanup, if it runs monthly:
   decline superseded updates, then delete unneeded update files.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. Rules and numbers: SPEC.md.
   Reusable part: updates and clients are plain objects; release/supersede/approve/scan/cleanup are separate functions
   over a state of that shape, with no strings and no page code (the update and client objects follow win-wsus-flow's,
   sims/win-wsus-flow/sim.js @ 3bfd921, extended with supersedence; its event-time code does not fit a month timeline). */
(function (root) {
  'use strict';

  var MONTHS = 12;
  /** Families released every month: how many updates, content per update in GB, and who installs them (SPEC rule 6). */
  var FAMILIES = [
    { id: 'client', prefix: 'CL', count: 1, gb: 0.7, kinds: ['pc'] },
    { id: 'server', prefix: 'SV', count: 1, gb: 0.7, kinds: ['srv'] },
    { id: 'framework', prefix: 'FW', count: 1, gb: 0.1, kinds: ['pc', 'srv'] },
    { id: 'defs', prefix: 'DF', count: 90, gb: 0, kinds: ['pc', 'srv'] }
  ];
  var MIN_AGE = 1;           // months on the server before cleanup may decline a superseded update (30 days, rule 3)
  var ONLINE_PCS = 10;       // workstations that report every month
  var SERVERS = 2;           // member servers that report every month
  var AWAY_FROM = 2;         // the offline laptops report in month 1 and leave before installing; back in month 5
  var AWAY_TO = 4;

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function fam(id) { return FAMILIES.filter(function (f) { return f.id === id; })[0]; }
  function tenth(x) { return Math.round(x * 10) / 10; }

  function clientOf(id, kind, away) {
    var installed = {};
    FAMILIES.forEach(function (f) { if (f.kinds.indexOf(kind) >= 0) installed[f.id] = 0; });
    return { id: id, kind: kind, away: away, installed: installed, report: null };
  }

  var logic = {
    MONTHS: MONTHS,
    FAMILIES: FAMILIES,
    MIN_AGE: MIN_AGE,
    AWAY_FROM: AWAY_FROM,
    AWAY_TO: AWAY_TO,
    steps: MONTHS,

    defaults: { monthlyCleanup: false, declineSuperseded: true, deleteFiles: true, offlinePcs: 0 },

    /** Month 0: an empty catalogue (the year starts with a freshly synced server), the clients with nothing installed. */
    initial: function (p) {
      var clients = [];
      for (var i = 1; i <= ONLINE_PCS; i++) clients.push(clientOf('PC-' + two(i), 'pc', false));
      for (var j = 1; j <= SERVERS; j++) clients.push(clientOf('SRV-' + two(j), 'srv', false));
      for (var k = 1; k <= p.offlinePcs; k++) clients.push(clientOf('LT-' + k, 'pc', true));
      return {
        month: 0,
        updates: [],
        newest: {},              // family → index in updates of its newest update
        clients: clients,
        cleanup: { monthly: !!p.monthlyCleanup, declineSuperseded: !!p.declineSuperseded, deleteFiles: !!p.deleteFiles },
        catalogue: { active: 0, supersededOpen: 0, declined: 0 },
        contentGB: 0,
        scanCost: 0,
        history: [],
        last: null
      };
    },

    /** Is the client at work (scanning) in month m? */
    present: function (c, m) { return !(c.away && m >= AWAY_FROM && m <= AWAY_TO); },

    /** (1) + (2): release this month's updates; each supersedes the previous update of its family (rule 1). */
    release: function (s, m, ev) {
      FAMILIES.forEach(function (f) {
        for (var k = 1; k <= f.count; k++) {
          var prevIdx = s.newest[f.id];
          var seq = prevIdx == null ? 1 : s.updates[prevIdx].seq + 1;
          var u = { id: f.prefix + '-' + two(m) + (f.count > 1 ? '-' + two(k) : ''), family: f.id, seq: seq, released: m,
            supersededBy: null, supersededAt: null, approved: false, declined: false, declinedAt: null, neededBy: 0,
            contentGB: f.gb, files: false };
          s.updates.push(u);
          s.newest[f.id] = s.updates.length - 1;
          ev.released.push(u.id);
          if (prevIdx != null) {
            var old = s.updates[prevIdx];
            old.supersededBy = u.id;
            old.supersededAt = m;
            if (f.count === 1) ev.superseded.push({ old: old.id, by: u.id });
          }
        }
      });
    },

    /** (3): approvals, and the content download that follows each approval (files only for updates that have any). */
    approve: function (s, m, ev) {
      s.updates.forEach(function (u) {
        if (u.released !== m || u.approved) return;
        u.approved = true;
        if (u.contentGB > 0) { u.files = true; ev.downloadedGB = tenth(ev.downloadedGB + u.contentGB); }
      });
    },

    /** Does client c's last report list update u as needed? Its family is the client's, u was released by the report,
        and the client had not installed u or a newer update of that family (rule 2). Declined updates are not reported. */
    needs: function (c, u) {
      if (!c.report || u.declined) return false;
      var had = c.report.installed[u.family];
      return had != null && u.released <= c.report.month && u.seq > had;
    },

    /** (4): present clients scan (the report records what they need) and then install the newest approved,
        not declined update of each of their families; cumulative, so it replaces every older one. In the last month
        before they are away the laptops report and leave before installing (rule 7). */
    scan: function (s, m, ev) {
      s.clients.forEach(function (c) {
        if (!logic.present(c, m)) { ev.away.push(c.id); return; }
        if (c.away && m === AWAY_TO + 1) ev.back.push(c.id);
        c.report = { month: m, installed: JSON.parse(JSON.stringify(c.installed)) };
        if (c.away && m === AWAY_FROM - 1) { ev.left.push(c.id); return; }
        Object.keys(c.installed).forEach(function (f) {
          var best = c.installed[f];
          s.updates.forEach(function (u) { if (u.family === f && u.approved && !u.declined && u.seq > best) best = u.seq; });
          c.installed[f] = best;
        });
      });
      s.updates.forEach(function (u) {
        u.neededBy = 0;
        s.clients.forEach(function (c) { if (logic.needs(c, u)) u.neededBy++; });
      });
    },

    /** (5): one cleanup run: decline first, then delete the files of declined updates (rules 3 and 4). */
    clean: function (s, m, ev) {
      ev.ran = true;
      if (s.cleanup.declineSuperseded) {
        var byId = {};
        s.updates.forEach(function (u) { byId[u.id] = u; });
        s.updates.forEach(function (u) {
          if (u.declined || u.supersededBy == null) return;
          var by = byId[u.supersededBy];
          var aged = m - u.released >= MIN_AGE;
          if (by.approved && aged && u.neededBy === 0) {
            u.declined = true;
            u.declinedAt = m;
            ev.declined++;
            if (u.contentGB > 0) ev.declinedCU.push(u.id);
          } else if (aged && u.neededBy > 0) {
            ev.held++;
            if (u.contentGB > 0) ev.heldCU.push(u.id);
          }
        });
      }
      if (s.cleanup.deleteFiles) {
        s.updates.forEach(function (u) {
          if (u.declined && u.files) { u.files = false; ev.freedGB = tenth(ev.freedGB + u.contentGB); }
        });
      }
    },

    /** Derived numbers: the catalogue by state, content on disk, and what a client's scan evaluates (rule 5). */
    derive: function (s) {
      var cat = { active: 0, supersededOpen: 0, declined: 0 }, gb = 0;
      s.updates.forEach(function (u) {
        if (u.declined) cat.declined++;
        else if (u.supersededBy == null) cat.active++;
        else cat.supersededOpen++;
        if (u.files) gb += u.contentGB;
      });
      s.catalogue = cat;
      s.contentGB = tenth(gb);
      s.scanCost = cat.active + cat.supersededOpen;
    },

    /** State after month n, from the state after month n − 1. */
    step: function (s0, n, p) {
      var s = JSON.parse(JSON.stringify(s0));
      var m = n;
      s.month = m;
      s.cleanup = { monthly: !!p.monthlyCleanup, declineSuperseded: !!p.declineSuperseded, deleteFiles: !!p.deleteFiles };
      var ev = { month: m, released: [], superseded: [], downloadedGB: 0, left: [], away: [], back: [], ran: false, declined: 0,
        declinedCU: [], held: 0, heldCU: [], freedGB: 0 };
      logic.release(s, m, ev);
      logic.approve(s, m, ev);
      logic.scan(s, m, ev);
      if (s.cleanup.monthly) logic.clean(s, m, ev);
      logic.derive(s);
      s.last = ev;
      s.history = s0.history.concat([{ month: m, active: s.catalogue.active, supersededOpen: s.catalogue.supersededOpen,
        declined: s.catalogue.declined, contentGB: s.contentGB, scanCost: s.scanCost, declinedNow: ev.declined,
        freedGB: ev.freedGB, held: ev.held }]);
      return s;
    },

    /** Scan cost relative to month 1 (1 at month 1; 0 before any release). */
    relScan: function (s) {
      if (!s.history.length) return 0;
      return s.scanCost / s.history[0].scanCost;
    },

    family: fam
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
