/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-laps: unique, rotated local administrator passwords stop lateral movement.
   A row of five workstations (WS1–WS4 and the laptop LT1) and a domain controller DC1 that holds the directory. First
   every machine has the same local Administrator password (one image): one breached machine gives a credential that
   is valid on all five. Then LAPS gives each machine its own password, stored in the directory with an expiry date:
   the same breach reaches one machine. Optional steps: a Domain Admin's credential cached on the breached machine
   (LAPS does not cover it; tiering does), the rotation on the expiry date, and a read of the stored password by an
   authorized or an unauthorized principal.
   Defensive framing: the breach is one abstract event; no technique is modelled. A password is never a literal in the
   state, only an opaque secret id. Rules, tie-breaks and expected numbers: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  /** Tier of an ordinary user account (admin nowhere); admin tiers are 0 (identity), 1 (servers), 2 (workstations). */
  var USER = 3;

  /** The row of machines, in display order. LT1 is a laptop that is off the network on the rotation day. */
  var MACHINES = [
    { id: 'WS1', role: 'ws', tier: 2 },
    { id: 'WS2', role: 'ws', tier: 2 },
    { id: 'WS3', role: 'ws', tier: 2 },
    { id: 'WS4', role: 'ws', tier: 2 },
    { id: 'LT1', role: 'laptop', tier: 2, away: true }
  ];
  /** The domain controller: it holds the directory; a DC has no local accounts (lateral-movement rule 3). */
  var DC = { id: 'DC1', tier: 0 };

  /** Principals that may ask the directory for a stored password; only it-admin was granted the read right. */
  var PRINCIPALS = { admin: 'it-admin', user: 'ana' };
  var READERS = ['it-admin'];

  /** The Domain Admin who may have logged on to the breached machine (laps-not-enough). */
  var DA = { who: 'da-admin', tier: 0 };

  /** The opaque id of the one password every machine shares without LAPS (one image). */
  var SHARED = 'image';

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function machineOf(s, id) { for (var i = 0; i < s.machines.length; i++) if (s.machines[i].id === id) return s.machines[i]; return null; }
  function hasMachine(id) { return MACHINES.some(function (m) { return m.id === id; }); }

  // from sims/lateral-movement/sim.js @ e919c3b (logonAllowed; ACCOUNTS[who].tier taken as an argument here)
  /** Tiering: an admin account never logs on to an asset of a lower tier (a higher tier number). */
  function logonAllowed(accountTier, machineTier, tiering) {
    return !tiering || accountTier === USER || accountTier >= machineTier;
  }

  // from sims/lateral-movement/sim.js @ e919c3b (works; the local hash is an opaque secret id here, and the DC is
  // a target of its own)
  /**
   * Rules 1–3 and 6: does credential c give admin rights on machine m? A local Administrator credential works where
   * the machine's local Administrator has the same secret; a Tier 0 domain account works everywhere, the DC included.
   */
  function works(c, m) {
    if (c.kind === 'local') return m.localAdminSecretId != null && m.localAdminSecretId === c.secretId;
    if (c.tier === 0) return true;
    if (c.tier === USER) return false;
    return m.tier === c.tier;
  }

  /** The reachable set: every machine (and the DC) where some credential the attacker knows works. In row order. */
  function reachOf(s) {
    var targets = s.machines.concat([{ id: DC.id, tier: DC.tier, localAdminSecretId: null }]);
    return targets.filter(function (m) {
      return s.known.some(function (c) { return works(c, m); });
    }).map(function (m) { return m.id; });
  }

  /** Rule 5: may this principal read a stored password? Only the principals the entry names. */
  function canRead(principal, entry) { return !!entry && entry.readableBy.indexOf(principal) >= 0; }

  /** The secret id of machine `id`'s LAPS password of generation g: opaque, unique per machine and generation. */
  function lapsSecret(id, g) { return id + '-' + g; }

  /**
   * Rule 4 and the tie-break: on the clock's day, every managed machine whose password has expired rotates it, if it
   * can reach the directory (the new password is stored there first). A machine off the network keeps its expired
   * password, still valid, and is marked overdue until it rotates.
   */
  function rotate(s, rotationDays) {
    var out = [];
    s.machines.forEach(function (m) {
      if (!m.laps.managed || s.clock < m.laps.expiry) return;
      if (m.away) { m.overdue = true; out.push({ machine: m.id, overdue: true }); return; }
      m.laps.gen += 1;
      m.localAdminSecretId = lapsSecret(m.id, m.laps.gen);
      m.laps.expiry = s.clock + rotationDays;
      m.overdue = false;
      var e = entryOf(s, m.id);
      e.secretId = m.localAdminSecretId; e.expiry = m.laps.expiry;
      out.push({ machine: m.id, overdue: false });
    });
    return out;
  }

  function entryOf(s, id) { for (var i = 0; i < s.directory.stored.length; i++) if (s.directory.stored[i].machine === id) return s.directory.stored[i]; return null; }

  /** The run for these params, one event kind per step (SPEC.md "One step"). */
  function plan(p) {
    var out = ['baseline', 'compare', 'breach', 'known', 'reach'];
    if (!p.laps) return out;
    out.push('lapsOn', 'breachAgain', 'reachAgain');
    if (p.daCached) out.push('cached');
    if (p.rotation) out.push('rotate');
    if (p.reader === 'admin' || p.reader === 'user') out.push('read');
    return out;
  }

  /** The machine breached in this run: the param, or WS1 for an unknown id. */
  function breachIdOf(p) { return hasMachine(p.breachMachine) ? p.breachMachine : MACHINES[0].id; }

  var logic = {
    USER: USER,
    MACHINES: MACHINES,
    DC: DC,
    PRINCIPALS: PRINCIPALS,
    READERS: READERS,
    DA: DA,
    SHARED: SHARED,
    logonAllowed: logonAllowed,
    works: works,
    reachOf: reachOf,
    canRead: canRead,
    lapsSecret: lapsSecret,
    plan: plan,
    machineOf: machineOf,
    entryOf: entryOf,

    /** Defaults are the preset `shared`: LAPS off, the breach on WS1. */
    defaults: { laps: false, rotationDays: 30, breachMachine: 'WS1', daCached: false, tieringOn: false, rotation: false, reader: 'none' },

    /** Steps for these params: shared 5, laps-on 8, rotation 9, who-can-read 10, laps-not-enough 9. */
    steps: function (p) { return plan(p).length; },

    /** State at step 0: the machines, their local Administrator accounts not yet shown; LAPS off. */
    initial: function (p) {
      return {
        machines: MACHINES.map(function (m) {
          return { id: m.id, role: m.role, tier: m.tier, away: !!m.away, shown: false, localAdminSecretId: SHARED,
            laps: { managed: false, expiry: null, gen: 0 }, overdue: false };
        }),
        laps: { enabled: false, rotationDays: p.rotationDays },
        directory: { stored: [], audit: [] },
        breach: { machine: null },
        known: [],
        refused: [],
        reachable: [],
        results: [],
        reader: null,
        clock: 0,
        phase: 'shared',
        done: false,
        last: null,
        log: []
      };
    },

    /** State after step n: the n-th event of the plan. */
    step: function (prev, n, p) {
      var s = clone(prev), kind = plan(p)[n - 1], e = { kind: kind, n: n }, b = breachIdOf(p);
      if (!kind) return s;
      switch (kind) {
        case 'baseline':                                   // every machine has a local Administrator account
          s.machines.forEach(function (m) { m.shown = true; });
          break;
        case 'compare': {                                  // without LAPS: one password, the same everywhere
          var ids = s.machines.map(function (m) { return m.localAdminSecretId; });
          e.same = ids.filter(function (x) { return x === ids[0]; }).length;
          break;
        }
        case 'breach':
        case 'breachAgain':                                // one machine is breached (abstract event)
          s.breach.machine = b;
          e.machine = b;
          if (kind === 'breachAgain') {
            s.known = [{ kind: 'local', secretId: machineOf(s, b).localAdminSecretId, from: b }];
            e.secretId = s.known[0].secretId;
          }
          break;
        case 'known':                                      // its local Administrator credential is now known
          s.known = [{ kind: 'local', secretId: machineOf(s, b).localAdminSecretId, from: b }];
          e.secretId = s.known[0].secretId;
          break;
        case 'reach':
        case 'reachAgain':                                 // where the known credential is valid
          s.reachable = reachOf(s);
          s.results.push({ phase: s.phase, reach: s.reachable.length });
          e.reach = s.reachable.length;
          break;
        case 'lapsOn':                                     // LAPS: a unique password per machine, in the directory
          s.laps.enabled = true;
          s.phase = 'laps';
          s.clock = 0;
          s.breach.machine = null; s.known = []; s.reachable = [];
          s.machines.forEach(function (m) {
            m.laps = { managed: true, expiry: s.clock + p.rotationDays, gen: 1 };
            m.localAdminSecretId = lapsSecret(m.id, 1);
            s.directory.stored.push({ machine: m.id, secretId: m.localAdminSecretId, expiry: m.laps.expiry, readableBy: READERS.slice() });
          });
          break;
        case 'cached': {                                   // a Domain Admin logged on to the breached machine
          var m = machineOf(s, b);
          if (logonAllowed(DA.tier, m.tier, p.tieringOn)) {
            s.known.push({ kind: 'domain', who: DA.who, tier: DA.tier, from: b });
            e.allowed = true;
            s.results.push({ phase: 'lapsDa', reach: reachOf(s).length });   // LAPS does not contain this one
          } else {
            s.refused.push({ who: DA.who, tier: DA.tier, machine: b });
            e.allowed = false;
          }
          s.reachable = reachOf(s);
          e.reach = s.reachable.length;
          break;
        }
        case 'rotate':                                     // the expiry date: passwords rotate
          s.clock = p.rotationDays;
          e.changes = rotate(s, p.rotationDays);
          s.reachable = reachOf(s);
          e.reach = s.reachable.length;
          e.overdue = s.machines.filter(function (x) { return x.overdue; }).map(function (x) { return x.id; });
          break;
        case 'read': {                                     // a principal asks the directory for b's password
          var who = PRINCIPALS[p.reader];
          var ok = canRead(who, entryOf(s, b));
          s.reader = { principal: who, machine: b, allowed: ok };
          s.directory.audit.push({ principal: who, machine: b, allowed: ok, day: s.clock });
          e.principal = who; e.machine = b; e.allowed = ok;
          break;
        }
      }
      if (n === plan(p).length) s.done = true;
      s.last = e;
      s.log.push(e);
      return s;
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
