/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for the registry explorer: the keys and values of one Windows machine as stored in its hives (HKLM and
   HKEY_USERS), the two views over them (HKCU = the acting user's hive under HKEY_USERS, HKCR = a merged view of the
   machine's and the user's Classes), the hive file behind every key, and one policy setting applied as a machine
   policy, a user policy or both, with the ladder an application reads it by. A reference page: no steps; the state
   is derived from the params (user, policyScope, setting, showDisk, the selected key). Rules: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  var SEP = '\\';

  /** The two people who sign in to this machine. Only the acting user's hive is loaded under HKEY_USERS. The SID's
      domain part is elided (…): it is data, the same for both. */
  var USERS = {
    ana: { id: 'ana', name: 'Ana', sid: 'S-1-5-21-…-1001', profile: 'C:\\Users\\Ana' },
    admin: { id: 'admin', name: 'Admin', sid: 'S-1-5-21-…-1002', profile: 'C:\\Users\\Admin' }
  };
  var USER_IDS = ['ana', 'admin'];

  /** The user policy is linked where Ana's account is (rule 4: a user policy affects only the users it targets). */
  var USER_POLICY_TARGET = 'ana';

  var TYPES = ['REG_SZ', 'REG_EXPAND_SZ', 'REG_MULTI_SZ', 'REG_DWORD', 'REG_QWORD', 'REG_BINARY'];

  var MACHINE_DIR = 'C:\\Windows\\System32\\config';

  /** Rule 3: the hives and their files. root: the canonical key the hive is mounted at ({sid} = the acting user).
      file: null for a volatile hive (built in memory at boot). */
  var HIVES = [
    { id: 'HARDWARE', root: 'HKLM\\HARDWARE', file: null, scope: 'machine' },
    { id: 'SAM', root: 'HKLM\\SAM', file: MACHINE_DIR + '\\SAM', scope: 'machine' },
    { id: 'SECURITY', root: 'HKLM\\SECURITY', file: MACHINE_DIR + '\\SECURITY', scope: 'machine' },
    { id: 'SOFTWARE', root: 'HKLM\\SOFTWARE', file: MACHINE_DIR + '\\SOFTWARE', scope: 'machine' },
    { id: 'SYSTEM', root: 'HKLM\\SYSTEM', file: MACHINE_DIR + '\\SYSTEM', scope: 'machine' },
    { id: 'DEFAULT', root: 'HKU\\.DEFAULT', file: MACHINE_DIR + '\\DEFAULT', scope: 'machine' },
    { id: 'NTUSER', root: 'HKU\\{sid}', file: '{profile}\\NTUSER.DAT', scope: 'user' },
    { id: 'USRCLASS', root: 'HKU\\{sid}_Classes', file: '{profile}\\AppData\\Local\\Microsoft\\Windows\\UsrClass.dat', scope: 'user' }
  ];

  var ENV_HKLM = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment';

  /** The policy settings the panel can apply (rules 4 and 5). Paths are display paths (HKCU = the acting user).
      plain: the ordinary value the application reads when no policy is set. machine / user: what the policy writes
      in that scope; null where the setting exists in one scope only. m: the meaning the page words. */
  var SETTINGS = {
    autoplay: {
      plain: { key: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\AutoplayHandlers', name: 'DisableAutoplay', type: 'REG_DWORD', data: 0, m: 'apOn' },
      machine: { key: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer', name: 'NoDriveTypeAutoRun', type: 'REG_DWORD', data: 255, m: 'apOffAll' },
      user: { key: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer', name: 'NoDriveTypeAutoRun', type: 'REG_DWORD', data: 181, m: 'apOffCd' },
      fallback: 'apOn'
    },
    'error-reporting': {
      plain: { key: 'HKLM\\SOFTWARE\\Microsoft\\Windows\\Windows Error Reporting', name: 'Disabled', type: 'REG_DWORD', data: 0, m: 'werOn' },
      machine: { key: 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Error Reporting', name: 'Disabled', type: 'REG_DWORD', data: 1, m: 'werOff' },
      user: { key: 'HKCU\\Software\\Policies\\Microsoft\\Windows\\Windows Error Reporting', name: 'Disabled', type: 'REG_DWORD', data: 0, m: 'werOn' },
      fallback: 'werOn'
    },
    'screen-saver': {
      plain: { key: 'HKCU\\Control Panel\\Desktop', name: 'ScreenSaveTimeOut', type: 'REG_SZ', data: '900', m: 'ssSecs' },
      machine: null,
      user: { key: 'HKCU\\Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop', name: 'ScreenSaveTimeOut', type: 'REG_SZ', data: '300', m: 'ssSecs' },
      fallback: 'ssNone'
    }
  };
  var SETTING_IDS = Object.keys(SETTINGS);
  var SCOPES = ['none', 'user', 'machine', 'both'];

  /** The same setting kept in more than one place (rule 2; rule 6 for Classes). members: display paths; name: the
      value compared. */
  var TWINS = [
    { id: 'environment', name: 'TEMP', members: [ENV_HKLM, 'HKCU\\Environment'] },
    { id: 'classes', name: '(Default)', members: ['HKLM\\SOFTWARE\\Classes\\.txt', 'HKCU\\Software\\Classes\\.txt', 'HKCR\\.txt'] }
  ];

  function own(table, key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key); }
  function userOf(id) { return USERS[own(USERS, id) ? id : 'ana']; }
  function low(s) { return String(s).toLowerCase(); }
  function cmp(a, b) { var x = low(a), y = low(b); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; }
  function join(a, b) { return a + SEP + b; }
  function parentOf(path) { var i = path.lastIndexOf(SEP); return i < 0 ? null : path.slice(0, i); }
  function nameOf(path) { var i = path.lastIndexOf(SEP); return i < 0 ? path : path.slice(i + 1); }
  /** Under (or equal to) a key, by whole names, case-insensitive like the registry. */
  function under(path, base) { var p = low(path), b = low(base); return p === b || p.indexOf(b + SEP) === 0; }

  // ── rule 1: a tree of keys, each with values (name, type, data) ──

  function V(name, type, data) { return { name: name, type: type, data: data }; }

  /** The store: canonical paths (HKLM\…, HKU\…) → { values }. Every ancestor of a key is a key. */
  function addKey(store, path) {
    var p = path;
    while (p && !own(store, p)) { store[p] = { values: [] }; p = parentOf(p); }
    return store[path];
  }
  function setValue(store, path, v) {
    var k = addKey(store, path);
    k.values = k.values.filter(function (x) { return low(x.name) !== low(v.name); }).concat([V(v.name, v.type, v.data)]);
  }

  /** The machine as it is before any policy: the machine hives and the acting user's two hives. */
  function baseStore(user) {
    var u = userOf(user);
    var s = {};
    ['HKLM', 'HKU', 'HKLM\\HARDWARE', 'HKLM\\SAM', 'HKLM\\SECURITY', 'HKLM\\SOFTWARE\\Policies',
      'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies', 'HKU\\.DEFAULT',
      'HKU\\' + u.sid + '\\Software\\Policies', 'HKU\\' + u.sid + '\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies',
      'HKU\\' + u.sid + '_Classes'].forEach(function (k) { addKey(s, k); });
    setValue(s, 'HKLM\\SOFTWARE\\Classes\\.txt', V('(Default)', 'REG_SZ', 'txtfile'));
    setValue(s, 'HKLM\\SOFTWARE\\Classes\\.log', V('(Default)', 'REG_SZ', 'txtfile'));
    setValue(s, ENV_HKLM, V('ComSpec', 'REG_EXPAND_SZ', '%SystemRoot%\\system32\\cmd.exe'));
    setValue(s, ENV_HKLM, V('Path', 'REG_EXPAND_SZ', '%SystemRoot%\\system32;%SystemRoot%'));
    setValue(s, ENV_HKLM, V('TEMP', 'REG_EXPAND_SZ', '%SystemRoot%\\TEMP'));
    var hu = 'HKU\\' + u.sid;
    setValue(s, hu + '\\Environment', V('TEMP', 'REG_EXPAND_SZ', '%USERPROFILE%\\AppData\\Local\\Temp'));
    setValue(s, hu + '\\Control Panel\\Desktop', V('ScreenSaveActive', 'REG_SZ', '1'));
    // the plain values of the three settings
    SETTING_IDS.forEach(function (id) { var pl = SETTINGS[id].plain; setValue(s, canonical(pl.key, u.id), pl); });
    // Ana chose her own program for .txt: a per-user Classes entry (rule 6)
    if (u.id === 'ana') setValue(s, 'HKU\\' + u.sid + '_Classes\\.txt', V('(Default)', 'REG_SZ', 'Editor.Ana'));
    return s;
  }

  // ── rule 2: HKCU is a link to the acting user's hive under HKEY_USERS; HKCU\Software\Classes to its Classes hive ──
  // ── rule 6: HKCR merges HKLM\SOFTWARE\Classes and the user's Classes, the user's entry winning ──

  /** The canonical key a display path stands for. HKCR is resolved against a store (the user's side when it holds the
      key, else the machine's); without a store, the machine side. */
  function canonical(path, user, store) {
    var u = userOf(user);
    var parts = String(path).split(SEP);
    var head = parts[0], rest = parts.slice(1).join(SEP);
    if (head === 'HKCU') {
      if (parts.length >= 3 && low(parts[1]) === 'software' && low(parts[2]) === 'classes') {
        var tail = parts.slice(3).join(SEP);
        return 'HKU\\' + u.sid + '_Classes' + (tail ? SEP + tail : '');
      }
      return 'HKU\\' + u.sid + (rest ? SEP + rest : '');
    }
    if (head === 'HKCR') {
      var mine = 'HKU\\' + u.sid + '_Classes' + (rest ? SEP + rest : '');
      var machine = 'HKLM\\SOFTWARE\\Classes' + (rest ? SEP + rest : '');
      if (rest && store && own(store, mine)) return mine;
      return machine;
    }
    return path;
  }

  /** Children of a display path, as display names, sorted like the registry editor (case-insensitive). */
  function childrenOf(store, path, user) {
    var u = userOf(user);
    if (path === '') return ['HKCR', 'HKCU', 'HKLM', 'HKU'];
    var names = {};
    function collect(canon) {
      Object.keys(store).forEach(function (k) { if (parentOf(k) === canon) names[nameOf(k)] = true; });
    }
    if (path === 'HKCR' || path.indexOf('HKCR' + SEP) === 0) {
      var rest = path.slice(4);
      collect('HKLM\\SOFTWARE\\Classes' + rest);
      collect('HKU\\' + u.sid + '_Classes' + rest);
    } else {
      collect(canonical(path, u.id, store));
      if (low(path) === 'hkcu\\software') names.Classes = true; // HKCU\Software\Classes is the Classes hive's view
    }
    return Object.keys(names).sort(cmp);
  }

  /** A display path exists when every name on it is a child of the one before, spelled as the tree lists it. */
  function exists(store, path, user) {
    if (typeof path !== 'string' || !path) return false;
    var parts = path.split(SEP), at = '';
    for (var i = 0; i < parts.length; i++) {
      if (childrenOf(store, at, user).indexOf(parts[i]) < 0) return false;
      at = at ? join(at, parts[i]) : parts[i];
    }
    return true;
  }

  // ── rule 3: every key is stored in a hive file ──

  /** The hive a canonical key lives in (the hive whose root holds it, by whole names), with its file for this user;
      null for HKLM and HKU themselves (a root is not a hive). No two hive roots nest. */
  function hiveOf(canon, user) {
    var u = userOf(user);
    var best = null;
    HIVES.forEach(function (h) {
      var r = h.root.replace('{sid}', u.sid);
      if (under(canon, r) && (!best || r.length > best.rootLen)) best = { h: h, rootLen: r.length, root: r };
    });
    if (!best) return null;
    return {
      id: best.h.id, root: best.root, scope: best.h.scope,
      file: best.h.file === null ? null : best.h.file.replace('{profile}', u.profile)
    };
  }

  // ── rule 4: policies are written under the Policies branches ──

  function isPolicyPath(path) {
    return /\\Software\\Policies(\\|$)/i.test(path) || /\\CurrentVersion\\Policies(\\|$)/i.test(path);
  }

  /** What the panel writes: [{scope, key (display), canonical, value}], machine first. A user policy is written only
      into the hive of the user it targets; a scope the setting does not have writes nothing. */
  function writesOf(settingId, scope, user) {
    var st = SETTINGS[own(SETTINGS, settingId) ? settingId : 'autoplay'];
    var u = userOf(user);
    var out = [];
    if ((scope === 'machine' || scope === 'both') && st.machine) {
      out.push({ scope: 'machine', key: st.machine.key, canonical: canonical(st.machine.key, u.id), value: V(st.machine.name, st.machine.type, st.machine.data) });
    }
    if ((scope === 'user' || scope === 'both') && st.user && u.id === USER_POLICY_TARGET) {
      out.push({ scope: 'user', key: st.user.key, canonical: canonical(st.user.key, u.id), value: V(st.user.name, st.user.type, st.user.data) });
    }
    return out;
  }

  // ── rules 4 and 5: what the application reads ──

  function findValue(store, canon, name) {
    if (!own(store, canon)) return null;
    var v = store[canon].values.filter(function (x) { return low(x.name) === low(name); })[0];
    return v ? V(v.name, v.type, v.data) : null;
  }

  /** The ladder for one setting, in reading order: machine policy, user policy, plain value. The first rung that
      holds a value is the effective source; with none, the built-in default. */
  function ladderOf(store, settingId, user) {
    var st = SETTINGS[own(SETTINGS, settingId) ? settingId : 'autoplay'];
    var u = userOf(user);
    var rungs = [
      { rung: 'machine-policy', def: st.machine },
      { rung: 'user-policy', def: st.user },
      { rung: 'plain', def: st.plain }
    ].map(function (r) {
      var canon = r.def ? canonical(r.def.key, u.id) : null;
      var v = r.def ? findValue(store, canon, r.def.name) : null;
      return {
        rung: r.rung, exists: !!r.def, key: r.def ? r.def.key : null, canonical: canon,
        name: r.def ? r.def.name : null, value: v, m: v ? meaningOf(st, r.rung, v) : null, effective: false
      };
    });
    var hit = rungs.filter(function (r) { return r.value; })[0];
    if (hit) hit.effective = true;
    return {
      rungs: rungs,
      from: hit ? hit.rung : 'default',
      key: hit ? hit.key : null,
      value: hit ? hit.value : null,
      m: hit ? hit.m : st.fallback
    };
  }

  /** The meaning of a value on a rung: the setting's word for the value it was written with. */
  function meaningOf(st, rung, v) {
    var d = rung === 'machine-policy' ? st.machine : rung === 'user-policy' ? st.user : st.plain;
    if (d && String(d.data) === String(v.data)) return d.m;
    return st.fallback;
  }

  // ── edge case: a REG_DWORD reads in hex and in decimal ──

  function hex8(n) { var s = (n >>> 0).toString(16); while (s.length < 8) s = '0' + s; return '0x' + s; }
  function dwordOf(n) { return { hex: hex8(n), dec: String(n >>> 0) }; }

  // ── the tree the page draws ──

  /** Rows of the explorer: the four roots, and the children of every key on the way to the selection (the selection
      is expanded too). written: display paths a policy wrote. */
  function rowsOf(store, user, selected, written) {
    var rows = [];
    var open = {};
    if (selected) { var p = selected; while (p) { open[p] = true; p = parentOf(p); } }
    function walk(path, depth) {
      childrenOf(store, path, user).forEach(function (name) {
        var full = path ? join(path, name) : name;
        var kids = childrenOf(store, full, user);
        var canon = canonical(full, user, store);
        var isOpen = !!open[full];
        rows.push({
          path: full, name: name, depth: depth, hasKids: kids.length > 0, open: isOpen && kids.length > 0,
          selected: full === selected, onPath: isOpen, policy: depth > 0 && isPolicyPath(canon),
          written: written.indexOf(canon) >= 0,
          scope: viewScope(full, canon, user)
        });
        if (isOpen) walk(full, depth + 1);
      });
    }
    walk('', 0);
    return rows;
  }

  /** machine / user for a key in one hive; 'merged' for HKCR and its keys; null for HKLM, HKU themselves. */
  function viewScope(display, canon, user) {
    if (display === 'HKCR') return 'merged';
    if (display === 'HKCU') return 'user';
    var h = hiveOf(canon, user);
    return h ? h.scope : null;
  }

  function valuesOf(store, canon) {
    if (!own(store, canon)) return [];
    return store[canon].values.slice().sort(function (a, b) {
      if (a.name === '(Default)') return -1;
      if (b.name === '(Default)') return 1;
      return cmp(a.name, b.name);
    }).map(function (v) {
      var o = { name: v.name, type: v.type, data: v.data };
      if (v.type === 'REG_DWORD') { var d = dwordOf(v.data); o.hex = d.hex; o.dec = d.dec; }
      return o;
    });
  }

  /** Every display path the explorer can select, for both users and every policy (the hidden param's options). */
  function allPaths() {
    var seen = {};
    USER_IDS.forEach(function (u) {
      var s = baseStore(u);
      SETTING_IDS.forEach(function (id) { writesOf(id, 'both', u).forEach(function (w) { setValue(s, w.canonical, w.value); }); });
      (function walk(path) {
        childrenOf(s, path, u).forEach(function (n) { var f = path ? join(path, n) : n; seen[f] = true; walk(f); });
      })('');
    });
    return Object.keys(seen).sort(cmp);
  }

  function scopeOf(p) { return SCOPES.indexOf(p.policyScope) >= 0 ? p.policyScope : 'none'; }
  function settingOf(p) { return own(SETTINGS, p.setting) ? p.setting : 'autoplay'; }

  var logic = {
    USERS: USERS, USER_IDS: USER_IDS, USER_POLICY_TARGET: USER_POLICY_TARGET, TYPES: TYPES, HIVES: HIVES,
    SETTINGS: SETTINGS, SETTING_IDS: SETTING_IDS, SCOPES: SCOPES, TWINS: TWINS, ENV_HKLM: ENV_HKLM,

    defaults: { user: 'ana', policyScope: 'none', setting: 'autoplay', showDisk: true, sel: '' },

    /** A reference page: no steps. */
    steps: 0,

    initial: function (p) {
      var u = userOf(p.user);
      var scope = scopeOf(p);
      var settingId = settingOf(p);
      var st = SETTINGS[settingId];
      var store = baseStore(u.id);
      var writes = writesOf(settingId, scope, u.id);
      writes.forEach(function (w) { setValue(store, w.canonical, w.value); });
      var written = writes.map(function (w) { return w.canonical; });
      var lad = ladderOf(store, settingId, u.id);

      // The jump: the key a policy wrote, the effective one first (rule 5).
      var jump = null;
      if (writes.length) jump = (writes.filter(function (w) { return lad.key === w.key; })[0] || writes[0]).key;
      var notTargeted = (scope === 'user' || scope === 'both') && !!st.user && u.id !== USER_POLICY_TARGET;
      if (!jump && notTargeted) {
        // Nothing was written for this user: show where it would be, the deepest key of that path that exists.
        jump = st.user.key;
        while (jump && !exists(store, jump, u.id)) jump = parentOf(jump);
      }
      var last = writes.filter(function (w) { return w.key === jump; })[0] || null;
      var selected = typeof p.sel === 'string' && p.sel && exists(store, p.sel, u.id) ? p.sel : jump;

      var info = null;
      if (selected) {
        var canon = canonical(selected, u.id, store);
        var hv = hiveOf(canon, u.id);
        var head = selected.split(SEP)[0];
        var twin = TWINS.filter(function (g) { return g.members.indexOf(selected) >= 0; })[0] || null;
        info = {
          path: selected,
          canonical: canon,
          via: head === 'HKCU' || head === 'HKCR' ? head : null,
          origin: head === 'HKCR' && selected !== 'HKCR' ? (under(canon, 'HKLM') ? 'machine' : 'user') : null,
          hive: hv,
          scope: viewScope(selected, canon, u.id),
          policy: isPolicyPath(canon),
          written: written.indexOf(canon) >= 0,
          effective: lad.from !== 'default' && canonical(lad.key, u.id, store) === canon ? lad.value.name : null,
          values: valuesOf(store, canon),
          twins: twin ? twin.members.filter(function (m) { return m !== selected && exists(store, m, u.id); }).map(function (m) {
            var c = canonical(m, u.id, store);
            var h = hiveOf(c, u.id);
            return { path: m, canonical: c, scope: viewScope(m, c, u.id), hive: h ? h.id : null, value: findValue(store, c, twin.name) };
          }) : [],
          twinName: twin ? twin.name : null
        };
      }

      var hives = HIVES.map(function (h) {
        var r = h.root.replace('{sid}', u.sid);
        return {
          id: h.id, root: r, scope: h.scope,
          file: h.file === null ? null : h.file.replace('{profile}', u.profile),
          current: !!(info && info.hive && info.hive.id === h.id),
          written: writes.some(function (w) { var x = hiveOf(w.canonical, u.id); return x && x.id === h.id; })
        };
      });

      return {
        user: u.id, sid: u.sid, profile: u.profile,
        policyScope: scope, setting: settingId, showDisk: p.showDisk !== false,
        selected: selected,
        info: info,
        rows: rowsOf(store, u.id, selected, written),
        hives: hives,
        written: writes,
        lastPolicy: last ? { name: settingId, root: last.key.split(SEP)[0], key: last.key, value: last.value } : null,
        effective: { setting: settingId, from: lad.from, key: lad.key, value: lad.value, m: lad.m },
        ladder: lad.rungs,
        notTargeted: notTargeted,
        noMachine: (scope === 'machine' || scope === 'both') && !st.machine
      };
    },

    step: function (s) { return s; },

    baseStore: baseStore, canonical: canonical, childrenOf: childrenOf, exists: exists, hiveOf: hiveOf,
    isPolicyPath: isPolicyPath, writesOf: writesOf, ladderOf: ladderOf, dwordOf: dwordOf, setValue: setValue,
    valuesOf: valuesOf, allPaths: allPaths
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
