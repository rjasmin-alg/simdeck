/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for ftp-active-passive: one FTP session from a client behind a NAT router to a server, five steps: the
   control connection, the login, PORT or PASV, the data connection attempt, the result (SPEC.md).
   The NAT part (freePort, translateOut, translateIn) is copied from sims/nat/sim.js @ ccc7732 (COMMON.md §6: nat is
   not in models/ yet); new here are the two FTP connections, the address inside PORT and 227, the NAT helper and the
   server's passive range.
   Pure: no DOM, no Math.random, no Date, no timers. Addresses are strings ("a.b.c.d"), ports numbers; state is plain
   JSON. Every step replays the session from the start, so a param change recomputes at the same step. */
(function (root) {
  'use strict';

  /** Scene (SPEC.md "Scene"): RFC 1918 client, RFC 5737 documentation addresses for the router and the server. */
  var CLIENT = '192.168.1.10';
  var PUBLIC = '203.0.113.5';
  var SERVER = '198.51.100.20';
  var CTRL_PORT = 21;          // RFC 959 §3.2: the server's control port L
  var DATA_PORT = 20;          // RFC 959 §3.2: the server's active data port L-1
  var CLIENT_CTRL = 50001;     // the client's control connection, chosen
  var CLIENT_LISTEN = 50000;   // the client's data listener in active mode (task preset 1)
  var CLIENT_DATA = 50002;     // the client's data connection in passive mode, chosen
  var PASV_RANGE = [30000, 30099]; // the server's passive range; PASV picks the first port (task preset 2)
  var USER = 'ana', PASS = 'tajna';

  // ── NAT, from sims/nat/sim.js @ ccc7732 (PAT only; Basic NAT is not needed here) ──

  var FIRST_PORT = 61000;
  function ep(ip, port) { return { ip: ip, port: port }; }
  function same(a, b) { return a.ip === b.ip && a.port === b.port; }

  /** The lowest port from `first` up that no row of the table uses on outside address `ip`. */
  function freePort(table, ip, first) {
    var port = first;
    for (;;) {
      var taken = table.some(function (r) { return r.outside.ip === ip && r.outside.port === port; });
      if (!taken) return port;
      port++;
    }
  }

  /** An outbound packet { src, dst } reaches the router (PAT on `pub`). A row for this connection is reused;
      otherwise a new row takes the lowest free outside port. Returns { table, row, outcome, out }; the input table
      is not changed. A row is { inside, outside, dest } as in nat. */
  function translateOut(table, pub, pkt) {
    for (var i = 0; i < table.length; i++) {
      var r = table[i];
      if (same(r.inside, pkt.src) && same(r.dest, pkt.dst)) {
        return { table: table, row: i, outcome: 'reuse', out: { src: ep(r.outside.ip, r.outside.port), dst: pkt.dst } };
      }
    }
    var outside = ep(pub, freePort(table, pub, FIRST_PORT));
    var row = { inside: ep(pkt.src.ip, pkt.src.port), outside: outside, dest: ep(pkt.dst.ip, pkt.dst.port) };
    return { table: table.concat([row]), row: table.length, outcome: 'new', out: { src: outside, dst: pkt.dst } };
  }

  /** An inbound packet { src, dst } reaches the router's outside: PAT looks up the outside address and port. Returns
      { row, out }: the row found and the packet with its destination rewritten, or row -1 and out null (dropped). */
  function translateIn(table, pkt) {
    for (var i = 0; i < table.length; i++) {
      var r = table[i];
      if (same(r.outside, pkt.dst)) return { row: i, out: { src: pkt.src, dst: ep(r.inside.ip, r.inside.port) } };
    }
    return { row: -1, out: null };
  }

  // ── FTP's host-port argument (RFC 959 §4.1.2, §5.3.2) ──

  /** { ip, port } → "h1,h2,h3,h4,p1,p2" with p1 = port div 256, p2 = port mod 256. */
  function encodeHostPort(e) {
    return e.ip.split('.').concat([Math.floor(e.port / 256), e.port % 256]).join(',');
  }
  /** "h1,h2,h3,h4,p1,p2" → { ip, port } with port = p1 × 256 + p2. */
  function decodeHostPort(s) {
    var v = s.split(',').map(Number);
    return { ip: v.slice(0, 4).join('.'), port: v[4] * 256 + v[5] };
  }

  /** RFC 1918 §3: 10/8, 172.16/12, 192.168/16 are private and not routed on the Internet. */
  function isPrivate(ip) {
    var o = ip.split('.').map(Number);
    return o[0] === 10 || (o[0] === 172 && o[1] >= 16 && o[1] <= 31) || (o[0] === 192 && o[1] === 168);
  }

  /** The helper rewrites PORT only in active mode on a control connection it can read (SPEC tie-breaks). */
  function helperActs(p) { return !!p.natHelper && !p.ftps && p.mode === 'active'; }

  /** Everything the page shows after step n (0–5). log: the chart's rows so far, each with the step n that made it. */
  function analyze(p, n) {
    var table = [], log = [], changed = [];
    var control = { up: false, enc: !!p.ftps, lastCmd: null, lastReply: null };
    var data = { opener: null, from: null, to: null, ok: null, why: null };
    var portCmd = null, inbound = null, result = null;
    var ctrl = ep(CLIENT, CLIENT_CTRL), srv21 = ep(SERVER, CTRL_PORT);
    var ctrlOut = null;

    function add(k, m) { m.n = k; log.push(m); }
    function cmd(k, text, from) { // FTPS: the 220 greeting is in clear, TLS starts at step 2 (RFC 4217 §4)
      add(k, { kind: from === 'C' ? 'cmd' : 'reply', conn: 'control', from: from, to: from === 'C' ? 'S' : 'C', text: text, lock: !!p.ftps && k >= 2 });
      if (from === 'C') control.lastCmd = text; else control.lastReply = text;
    }

    for (var k = 1; k <= n; k++) {
      var mark = function (key) { if (k === n) changed.push(key); };
      if (k === 1) {
        // Rule 1, 4: the control connection goes out through the router and gets an entry.
        var res = translateOut(table, PUBLIC, { src: ctrl, dst: srv21 });
        table = res.table;
        table[res.row] = Object.assign({}, table[res.row], { by: 'control', n: k });
        ctrlOut = res.out.src;
        add(k, { kind: 'syn', conn: 'control', from: 'C', to: 'R', src: ctrl, dst: srv21 });
        add(k, { kind: 'syn', conn: 'control', from: 'R', to: 'S', src: ctrlOut, dst: srv21, row: res.row });
        control.up = true;
        cmd(k, '220', 'S');
        mark('table'); mark('control');
      } else if (k === 2) {
        // Rule 8: the login, readable unless the control connection is encrypted.
        if (p.ftps) add(k, { kind: 'note', lane: 'C', note: 'tls' });
        cmd(k, 'USER ' + USER, 'C');
        cmd(k, '331', 'S');
        cmd(k, 'PASS ' + PASS, 'C');
        log[log.length - 1].secret = true;
        cmd(k, '230', 'S');
        mark('control');
      } else if (k === 3) {
        if (p.mode === 'active') {
          // Rule 2: the client names its private address and listening port.
          var sent = ep(CLIENT, CLIENT_LISTEN), wire = sent;
          var acts = helperActs(p);
          portCmd = { cmd: 'PORT', sent: sent, arg: encodeHostPort(sent), onWire: sent, wireArg: encodeHostPort(sent),
            rewritten: false, helperBlind: !!p.natHelper && !!p.ftps };
          if (acts) {
            // Rule 6: the helper rewrites PORT and makes the entry in advance.
            var port = freePort(table, PUBLIC, FIRST_PORT);
            wire = ep(PUBLIC, port);
            table = table.concat([{ inside: sent, outside: wire, dest: ep(SERVER, DATA_PORT), by: 'helper', n: k }]);
            portCmd.onWire = wire;
            portCmd.wireArg = encodeHostPort(wire);
            portCmd.rewritten = true;
            add(k, { kind: 'cmd', conn: 'control', from: 'C', to: 'R', text: 'PORT ' + portCmd.arg, lock: false });
            add(k, { kind: 'cmd', conn: 'control', from: 'R', to: 'S', text: 'PORT ' + portCmd.wireArg, lock: false, rewritten: true });
            control.lastCmd = 'PORT ' + portCmd.wireArg;
            mark('table');
          } else {
            cmd(k, 'PORT ' + portCmd.arg, 'C');
            if (portCmd.helperBlind) add(k, { kind: 'note', lane: 'R', note: 'blind' });
          }
          cmd(k, '200', 'S');
        } else {
          // Rule 3: the server names the address and port it listens on.
          var listen = ep(SERVER, PASV_RANGE[0]);
          portCmd = { cmd: 'PASV', sent: listen, arg: encodeHostPort(listen), onWire: listen, wireArg: encodeHostPort(listen),
            rewritten: false, helperBlind: false };
          cmd(k, 'PASV', 'C');
          cmd(k, '227 (' + portCmd.arg + ')', 'S');
        }
        mark('port');
      } else if (k === 4) {
        if (p.mode === 'active') {
          cmd(k, 'LIST', 'C');
          var from20 = ep(SERVER, DATA_PORT), target = portCmd.onWire;
          data.opener = 'S'; data.from = from20; data.to = target;
          // Rule 4, 5: the public lookup is shown either way (the private address, or 203.0.113.5:50000).
          var asked = isPrivate(target.ip) ? ep(PUBLIC, target.port) : target;
          var look = translateIn(table, { src: from20, dst: asked });
          inbound = { dst: asked, row: look.row, to: look.out ? look.out.dst : null, hypothetical: isPrivate(target.ip) };
          if (isPrivate(target.ip)) {
            data.ok = false; data.why = 'private';
            add(k, { kind: 'syn', conn: 'data', from: 'S', to: 'C', src: from20, dst: target, drop: true, why: 'private' });
          } else if (look.row < 0) {
            data.ok = false; data.why = 'nomap';
            add(k, { kind: 'syn', conn: 'data', from: 'S', to: 'R', src: from20, dst: target, lost: true, why: 'nomap' });
          } else {
            data.ok = true;
            add(k, { kind: 'syn', conn: 'data', from: 'S', to: 'R', src: from20, dst: target, row: look.row });
            add(k, { kind: 'syn', conn: 'data', from: 'R', to: 'C', src: from20, dst: look.out.dst, row: look.row });
          }
        } else {
          // Rule 3, 4, 7: the client opens the data connection outbound; the server's firewall decides.
          var mine = ep(CLIENT, CLIENT_DATA), dst = portCmd.onWire;
          var r2 = translateOut(table, PUBLIC, { src: mine, dst: dst });
          table = r2.table;
          table[r2.row] = Object.assign({}, table[r2.row], { by: 'data', n: k });
          data.opener = 'C'; data.from = mine; data.to = dst;
          add(k, { kind: 'syn', conn: 'data', from: 'C', to: 'R', src: mine, dst: dst });
          var open = !!p.serverPassiveRangeOpen; // the 227 port is always in the passive range
          add(k, { kind: 'syn', conn: 'data', from: 'R', to: 'S', src: r2.out.src, dst: dst, row: r2.row, lost: !open, why: open ? null : 'firewall' });
          data.ok = open; data.why = open ? null : 'firewall';
          mark('table');
        }
        mark('data');
      } else {
        // Step 5: the transfer, or the failure (SPEC tie-breaks: the control connection stays up).
        if (data.ok) {
          if (p.mode === 'passive') cmd(k, 'LIST', 'C');
          cmd(k, '150', 'S');
          add(k, { kind: 'listing', conn: 'data', from: 'S', to: 'C' });
          cmd(k, '226', 'S');
          result = 'ok';
        } else if (p.mode === 'active') {
          add(k, { kind: 'note', lane: 'S', note: 'timeout' });
          cmd(k, '425', 'S');
          result = 'fail';
        } else {
          add(k, { kind: 'note', lane: 'C', note: 'timeout' });
          result = 'fail';
        }
        mark('result');
      }
    }
    return {
      mode: p.mode, helper: !!p.natHelper, helperActs: helperActs(p), ftps: !!p.ftps,
      nat: table, control: control, data: data, portCmd: portCmd, inbound: inbound, result: result,
      serverFirewall: { passiveRangeOpen: !!p.serverPassiveRangeOpen, range: PASV_RANGE.slice() },
      log: log, changed: changed
    };
  }

  var PHASES = ['start', 'control', 'login', 'mode', 'data', 'result'];

  var logic = {
    /** Task "Params": active mode, no helper, the server's passive range open, plain FTP. */
    defaults: { mode: 'active', natHelper: false, serverPassiveRangeOpen: true, ftps: false },
    modes: ['active', 'passive'],
    steps: 5,

    initial: function (p) { return Object.assign({ phase: 'start', n: 0 }, analyze(p, 0)); },
    step: function (s, n, p) { return Object.assign({ phase: PHASES[n], n: n }, analyze(p, n)); },

    hosts: { C: CLIENT, R: PUBLIC, S: SERVER },
    ports: { control: CTRL_PORT, data: DATA_PORT, clientCtrl: CLIENT_CTRL, clientListen: CLIENT_LISTEN, clientData: CLIENT_DATA, firstNat: FIRST_PORT },
    passiveRange: PASV_RANGE,
    analyze: analyze,
    helperActs: helperActs,
    encodeHostPort: encodeHostPort,
    decodeHostPort: decodeHostPort,
    isPrivate: isPrivate,
    freePort: freePort,
    translateOut: translateOut,
    translateIn: translateIn
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
