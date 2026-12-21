/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-ipam-discovery: the IPAM server IPAM1 discovers the DCs, DNS and DHCP servers of corp.example, the
   admin provisions access (three GPOs, or by hand) and sets servers Managed, and IPAM's access to each server role turns
   Unblocked only after the server has applied the settings and IPAM has refreshed its access status.
   One step = one event: the admin's next action, or the next Group Policy refresh that applies something (SPEC.md
   "One step"). Refreshes that apply nothing are folded. Rules and numbers: SPEC.md.
   Not built on win-ipam-address-plan's model: that one plans address blocks and ranges and has no servers or inventory
   (NOTES.md, "Reuse"). Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a
   classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var DOMAIN = 'corp.example';
  var LAB = 'lab.corp.example';
  var PREFIX = 'IPAM1';
  var MAX_STEPS = 20;
  var ADMIN_MIN = 1;          // an admin action takes one minute (derived)
  var DC_INTERVAL = 5;        // DCs refresh Group Policy every 5 min (rule 5, checked)
  var MEMBER_BASE = 90;       // members every 90 min + their own offset 0–30 min (rule 5, checked)

  /** The IPAM server: a domain member, not a DC (rule 1). */
  var IPAM = { name: 'IPAM1', member: true, dc: false };

  /** The servers of the scene. first: a member's next background refresh after 0:00 (derived from 90 + offset). */
  var SERVERS = [
    { name: 'DC1', roles: ['DC', 'DNS'], os: 'windows', dc: true, ip: '10.0.0.10' },
    { name: 'DC2', roles: ['DC', 'DNS'], os: 'windows', dc: true, ip: '10.0.0.11' },
    { name: 'DHCP1', roles: ['DHCP'], os: 'windows', dc: false, ip: '10.0.0.21', first: 101, offset: 17, scope: '10.0.10.0/24' },
    { name: 'DHCP2', roles: ['DHCP'], os: 'windows', dc: false, ip: '10.0.0.22', first: 112, offset: 23, scope: '10.0.20.0/24' },
    { name: 'NS-X', roles: ['DNS'], os: 'other', dc: false, ip: '10.0.0.53', zone: LAB }
  ];

  /** What AD and DNS say (rule 2): DCs, authorized DHCP servers, and the NS records of each zone. NS-X is the name
      server of the delegated lab.corp.example only. */
  var AD = { dcs: ['DC1', 'DC2'], dhcpAuthorized: ['DHCP1', 'DHCP2'] };
  var NS = {}; NS[DOMAIN] = ['DC1', 'DC2']; NS[LAB] = ['NS-X'];

  var ROLES = ['DC', 'DNS', 'DHCP'];
  /** Rule 4: one GPO per role kind, in the order the provisioning lists them. */
  var GPO_ROLE = [['DC_NPS', 'DC'], ['DHCP', 'DHCP'], ['DNS', 'DNS']];
  /** Rule 5: the access settings each role needs (firewall rules, local group memberships, the DHCP audit share,
      the DNS read permission). */
  var ITEMS = { DC: ['fw', 'grp'], DNS: ['fw', 'grp', 'perm'], DHCP: ['fw', 'grp', 'share'] };
  /** Rule 5: the ones a GPO brings. The DNS read permission is not one: GPO provisioning sets it on the DNS servers
      itself, when it creates the GPOs. */
  var GPO_ITEMS = { DC: ['fw', 'grp'], DNS: ['fw', 'grp'], DHCP: ['fw', 'grp', 'share'] };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function def(name) { return SERVERS.filter(function (x) { return x.name === name; })[0] || null; }
  function srv(s, name) { return s.servers.filter(function (x) { return x.name === name; })[0] || null; }
  function row(s, name) { return s.ipam.inventory.filter(function (r) { return r.server === name; })[0] || null; }
  function gpoName(role) { return PREFIX + '_' + GPO_ROLE.filter(function (g) { return g[1] === role; })[0][0]; }
  function gpoFor(s, role) { var n = gpoName(role); return s.gpos.filter(function (g) { return g.name === n; })[0] || null; }

  /** Rule 2: what discovery finds in the configured domains: DCs from AD, DHCP servers from AD's list of authorized
      servers, DNS servers from the NS records of the domain's zone; only Windows servers. Inventory order = SERVERS. */
  function discover(domains) {
    var found = {};
    function add(name, role) { (found[name] = found[name] || []).push(role); }
    domains.forEach(function (d) {
      if (d !== DOMAIN) return;
      AD.dcs.forEach(function (n) { add(n, 'DC'); });
      (NS[d] || []).forEach(function (n) { add(n, 'DNS'); });
      AD.dhcpAuthorized.forEach(function (n) { add(n, 'DHCP'); });
    });
    return SERVERS.filter(function (x) { return found[x.name] && x.os === 'windows'; }).map(function (x) {
      var roles = ROLES.filter(function (r) { return found[x.name].indexOf(r) >= 0; });
      var access = {}; roles.forEach(function (r) { access[r] = 'blocked'; });   // discovery checks access too (rule 6)
      return { server: x.name, roles: roles, manageability: 'unspecified', access: access };
    });
  }

  /** Rules 6–8: a role is unblocked when every setting it needs is present on the server. */
  function roleOpen(x, role) { return ITEMS[role].every(function (k) { return !!x.items[role][k]; }); }
  /** The server's summary status: blocked if any of its roles is (rule 8). */
  function summary(r) {
    var ks = Object.keys(r.access);
    if (ks.some(function (k) { return r.access[k] === 'blocked'; })) return 'blocked';
    return 'unblocked';
  }

  /** Rule 5: the roles a refresh of x would apply now: GPO exists, x in its filter, not yet applied. */
  function wouldApply(s, x) {
    if (x.os !== 'windows') return [];
    return x.roles.filter(function (r) {
      var g = gpoFor(s, r);
      return g && g.filter.indexOf(x.name) >= 0 && !x.applied[r];
    });
  }
  /** A managed server still waiting for its GPO (rule 6: retrieval waits for it). */
  function waiting(s) {
    return s.ipam.inventory.some(function (r) { return r.manageability === 'managed' && wouldApply(s, srv(s, r.server)).length > 0; });
  }
  /** Rule 5: the first background refresh of x at or after `from` and after its last refresh. */
  function nextRefresh(x, from) {
    var d = def(x.name);
    if (x.os !== 'windows') return null;
    var after = Math.max(from, x.lastRefresh + 1);
    if (d.dc) return Math.ceil(after / DC_INTERVAL) * DC_INTERVAL || DC_INTERVAL;
    var tm = d.first;
    while (tm < after) tm += MEMBER_BASE + d.offset;
    return tm;
  }

  function log(s, n, e) { e.n = n; e.t = s.t; s.log.push(e); }

  function apply(s, names) {
    var out = [];
    names.forEach(function (name) {
      var x = srv(s, name), roles = wouldApply(s, x);
      roles.forEach(function (r) { x.applied[r] = true; GPO_ITEMS[r].forEach(function (k) { x.items[r][k] = true; }); });
      if (roles.length) out.push({ server: name, roles: roles });
    });
    return out;
  }

  /** The admin's next action, or null: the script (configure, discover, provision, set Managed), then a follow-up
      (access refresh, retrieval), then a forced refresh the user asked for. */
  function adminDue(s, p, n) {
    if (!s.ipam.domains.length) return 'configure';
    if (!s.done.discover) return 'discover';
    if (!s.done.provision) return 'provision';
    if (!s.done.manage) return 'manage';
    if (s.pending) return s.pending;
    if (p.provisioning === 'gpo' && p.forceAt >= 0 && p.forceAt <= n - 1 && !s.done.force) return 'force';
    return null;
  }
  /** The next background refresh that applies something: { at, names } (all servers due at that minute), or null. */
  function timedDue(s) {
    var best = null;
    s.servers.forEach(function (x) {
      if (!wouldApply(s, x).length) return;
      var at = nextRefresh(x, s.t);
      if (best === null || at < best.at) best = { at: at, names: [x.name] };
      else if (at === best.at) best.names.push(x.name);
    });
    return best;
  }

  function doAdmin(s, p, n, what) {
    s.t += ADMIN_MIN;
    var managedNow = [];
    if (what === 'configure') {
      s.ipam.domains = [DOMAIN]; s.ipam.roles = ['DC', 'DNS', 'DHCP'];
      log(s, n, { kind: 'configure', domain: DOMAIN });
      s.last = { did: 'configure' };
    } else if (what === 'discover') {
      s.done.discover = true;
      s.ipam.inventory = discover(s.ipam.domains);
      log(s, n, { kind: 'discover', found: s.ipam.inventory.map(function (r) { return r.server; }) });
      s.last = { did: 'discover', found: s.ipam.inventory.length };
    } else if (what === 'provision') {
      s.done.provision = true;
      if (p.provisioning === 'gpo') {
        s.gpos = GPO_ROLE.map(function (g) { return { name: PREFIX + '_' + g[0], role: g[1], linked: DOMAIN, filter: [] }; });
        // the DNS read permission comes with the provisioning itself, on every DNS server found (rule 5)
        s.ipam.inventory.forEach(function (r) { if (r.roles.indexOf('DNS') >= 0) srv(s, r.server).items.DNS.perm = true; });
        log(s, n, { kind: 'gpos', names: s.gpos.map(function (g) { return g.name; }) });
        s.last = { did: 'gpos' };
      } else {
        // Rule 7: the same settings by hand on every discovered server; skipFirewall misses DC2's DNS firewall rule
        s.ipam.inventory.forEach(function (r) {
          var x = srv(s, r.server);
          r.roles.forEach(function (role) {
            ITEMS[role].forEach(function (k) { x.items[role][k] = !(p.skipFirewall && x.name === 'DC2' && role === 'DNS' && k === 'fw'); });
          });
        });
        log(s, n, { kind: 'manual', missed: p.skipFirewall ? 'DC2' : null });
        s.last = { did: 'manual', missed: !!p.skipFirewall };
      }
    } else if (what === 'manage') {
      s.done.manage = true;
      s.ipam.inventory.forEach(function (r) {
        if (r.server === 'DHCP2' && !p.setManaged) return;   // left Unspecified (rule 3)
        r.manageability = 'managed';
        managedNow.push(r.server);
        if (p.provisioning === 'gpo') r.roles.forEach(function (role) {      // rule 4: into the matching filters
          var g = gpoFor(s, role); if (g.filter.indexOf(r.server) < 0) g.filter.push(r.server);
        });
      });
      if (p.provisioning === 'manual') s.pending = 'access';
      log(s, n, { kind: 'manage', servers: managedNow });
      s.last = { did: 'manage', servers: managedNow, left: s.ipam.inventory.filter(function (r) { return r.manageability !== 'managed'; }).map(function (r) { return r.server; }) };
    } else if (what === 'access') {
      s.pending = null;
      var opened = [];
      s.ipam.inventory.forEach(function (r) {
        var x = srv(s, r.server);
        r.roles.forEach(function (role) {
          var v = roleOpen(x, role) ? 'unblocked' : 'blocked';
          if (v !== r.access[role] && v === 'unblocked') opened.push(r.server + ':' + role);
          r.access[role] = v;
        });
      });
      var collectable = s.ipam.inventory.some(function (r) {
        return r.manageability === 'managed' && r.roles.some(function (role) { return r.access[role] === 'unblocked'; });
      });
      if (!waiting(s) && collectable) s.pending = 'retrieve';
      log(s, n, { kind: 'access', opened: opened });
      s.last = { did: 'access', opened: opened, waiting: waiting(s) };
    } else if (what === 'retrieve') {
      s.pending = null;
      var data = { zones: [], scopes: [], logs: [] };
      s.ipam.inventory.forEach(function (r) {
        if (r.manageability !== 'managed') return;                 // rule 3
        var d = def(r.server);
        r.roles.forEach(function (role) {
          if (r.access[role] !== 'unblocked') return;              // rule 6
          if (role === 'DC') data.logs.push(r.server);
          if (role === 'DHCP') data.scopes.push({ scope: d.scope, from: r.server });
          if (role === 'DNS') {
            var z = data.zones.filter(function (q) { return q.zone === DOMAIN; })[0];
            if (!z) { z = { zone: DOMAIN, from: [] }; data.zones.push(z); }
            z.from.push(r.server);
          }
        });
      });
      s.ipam.data = data;
      log(s, n, { kind: 'retrieve' });
      s.last = { did: 'retrieve' };
    } else if (what === 'force') {
      s.done.force = true;
      var names = s.servers.filter(function (x) { return x.os === 'windows'; }).map(function (x) { return x.name; });
      var got = apply(s, names);
      if (got.length) s.pending = 'access';
      log(s, n, { kind: 'force', applied: got });
      s.last = { did: 'force', applied: got };
    }
  }

  function doRefresh(s, n, ev) {
    s.t = ev.at;
    ev.names.forEach(function (name) { srv(s, name).lastRefresh = ev.at; });
    var got = apply(s, ev.names);
    s.pending = 'access';
    log(s, n, { kind: 'refresh', applied: got });
    s.last = { did: 'refresh', applied: got, dc: def(ev.names[0]).dc };
  }

  /** One event; false when nothing is left. s is the caller's copy. */
  function advance(s, p, n) {
    var a = adminDue(s, p, n), tm = timedDue(s);
    // a refresh strictly before the admin's next minute comes first; at the same minute the admin goes first
    if (tm && (!a || tm.at < s.t + ADMIN_MIN)) { doRefresh(s, n, tm); return true; }
    if (a) { doAdmin(s, p, n, a); return true; }
    return false;
  }

  var logic = {
    defaults: { provisioning: 'gpo', setManaged: true, skipFirewall: false, forceAt: -1 },

    DOMAIN: DOMAIN, LAB: LAB, PREFIX: PREFIX, MAX_STEPS: MAX_STEPS, ADMIN_MIN: ADMIN_MIN, DC_INTERVAL: DC_INTERVAL,
    MEMBER_BASE: MEMBER_BASE, IPAM: IPAM, SERVERS: SERVERS, AD: AD, NS: NS, ROLES: ROLES, ITEMS: ITEMS, GPO_ITEMS: GPO_ITEMS,
    GPO_ROLE: GPO_ROLE,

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

    /** State at step 0: 0:00, IPAM1 installed, nothing configured, no GPOs, no settings on any server. */
    initial: function () {
      return {
        t: 0,
        servers: SERVERS.map(function (d) {
          var items = {}, applied = {};
          d.roles.forEach(function (r) { applied[r] = false; items[r] = {}; ITEMS[r].forEach(function (k) { items[r][k] = false; }); });
          return { name: d.name, roles: d.roles.slice(), os: d.os, applied: applied, items: items, lastRefresh: -1 };
        }),
        ipam: { domains: [], roles: [], inventory: [], data: { zones: [], scopes: [], logs: [] } },
        gpos: [],
        pending: null,
        done: { discover: false, provision: false, manage: false, force: false },
        log: [],
        last: null
      };
    },

    /** State after step n; the same object when nothing is left (steps() stops there). */
    step: function (s0, n, p) {
      var s = clone(s0);
      s.last = null;
      if (!advance(s, p, n)) return s0;
      return s;
    },

    // for the page and the tests
    server: srv, row: row, def: def, discover: discover, roleOpen: roleOpen, summary: summary, wouldApply: wouldApply,
    waiting: waiting, nextRefresh: nextRefresh, gpoName: gpoName, gpoFor: gpoFor, adminDue: adminDue, timedDue: timedDue
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
