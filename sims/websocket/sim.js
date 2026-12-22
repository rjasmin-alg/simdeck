/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for websocket: the opening handshake of a WebSocket (an HTTP/1.1 GET with Upgrade, the server's checks and
   its Sec-WebSocket-Accept, then 101 or an HTTP error), then frames both ways on the same TCP connection, and the same
   server messages delivered by polling for comparison (SPEC.md). Reused from sims/http-exchange: the message form
   (start line, header fields as [name, value], body) and its helpers, copied below; new here: the upgrade, the accept
   computation (SHA-1, base64) and the frames.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. */
(function (root) {
  'use strict';

  var GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';                 // RFC 6455 §1.3, §4.2.2
  var HOST = 'chat.example';
  var TARGET = '/chat';
  var KEYS = { rfc: 'dGhlIHNhbXBsZSBub25jZQ==', other: 'nEEH4lvTGGrwLpNMcagNNQ==' };
  var MASKS = [[0x37, 0xfa, 0x21, 0x3d], [0x5c, 0x0e, 0x92, 0x61], [0xa3, 0x47, 0x1b, 0xd8], [0x08, 0xc6, 0x7f, 0x24]];
  var PUSH_T = [1, 2, 7, 11, 12, 16, 19, 20, 24, 27, 30, 31, 35, 38, 40, 43, 47];
  var WHO = ['ana', 'marko', 'iva'];
  var PAGE = '<!doctype html><title>Chat</title><h1>Chat</h1>';
  var OP = { text: 0x1, binary: 0x2, close: 0x8, ping: 0x9, pong: 0xA };   // RFC 6455 §5.2
  var CLOSE_NORMAL = 1000;                                                  // RFC 6455 §7.4.1
  var ACTIONS = { push: ['push'], send: ['send'], ping: ['ping', 'pong'], close: ['close', 'close-echo'] };
  var MAX_STEPS = 20;
  var REASON = { 101: 'Switching Protocols', 200: 'OK', 400: 'Bad Request', 426: 'Upgrade Required' };
  var CHECKS = ['method', 'upgrade', 'connection', 'key', 'version'];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // ── bytes: UTF-8, hex, base64, SHA-1 ──

  function utf8(s) {
    var out = [], b = unescape(encodeURIComponent(s));
    for (var i = 0; i < b.length; i++) out.push(b.charCodeAt(i));
    return out;
  }
  function hex(bytes) { return bytes.map(function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }

  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function base64(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] +
        (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
    }
    return out;
  }
  /** base64 → bytes, or null when it is not canonical base64 (length a multiple of 4, padding only at the end). */
  function unbase64(s) {
    if (typeof s !== 'string' || s.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
    var out = [];
    for (var i = 0; i < s.length; i += 4) {
      var q = s.substr(i, 4), pad = (q.match(/=/g) || []).length;
      var n = 0;
      for (var j = 0; j < 4; j++) n = (n << 6) | (q[j] === '=' ? 0 : B64.indexOf(q[j]));
      out.push((n >> 16) & 255);
      if (pad < 2) out.push((n >> 8) & 255);
      if (pad < 1) out.push(n & 255);
    }
    return out;
  }

  // from sims/wpa-handshake/sim.js @ 1efcb6e
  function sha1(msg) {
    var bytes = msg.concat([0x80]), ml = msg.length, i;
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(ml / 0x20000000), lo = (ml * 8) >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0, w = new Array(80);
    for (var off = 0; off < bytes.length; off += 64) {
      for (i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
      for (i = 16; i < 80; i++) { var x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
      var a = h0, b = h1, c = h2, d = h3, e = h4;
      for (i = 0; i < 80; i++) {
        var f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        var tmp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
        e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = tmp;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
    }
    var out = [];
    [h0, h1, h2, h3, h4].forEach(function (v) { out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); });
    return out;
  }

  // ── HTTP messages: from sims/http-exchange/sim.js @ eea1718 (startLine, fieldValues, utf8Length) ──

  function startLine(m) {
    return m.dir === 'req' ? m.method + ' ' + m.target + ' ' + m.version : m.version + ' ' + m.code + ' ' + m.reason;
  }
  /** Header field names are case-insensitive. Every value of the field `name`, in order. */
  function fieldValues(headers, name) {
    var k = name.toLowerCase();
    return headers.filter(function (f) { return f[0].toLowerCase() === k; }).map(function (f) { return f[1]; });
  }
  function utf8Length(s) { return utf8(s).length; }
  /** Comma-separated tokens of every value of `name`, lowercased (Connection: keep-alive, Upgrade). */
  function tokens(headers, name) {
    var out = [];
    fieldValues(headers, name).forEach(function (v) {
      v.split(',').forEach(function (x) { x = x.trim().toLowerCase(); if (x) out.push(x); });
    });
    return out;
  }

  // ── the handshake (rules 1–3) ──

  /** Rule 1: the opening handshake a browser sends; Origin is the page's own (RFC 6455 §4.1 item 8). */
  function buildRequest(p) {
    var headers = [['Host', HOST]];
    if (!p.missingUpgrade) headers.push(['Upgrade', 'websocket']);
    headers.push(['Connection', 'Upgrade'], ['Sec-WebSocket-Key', KEYS[p.key] || KEYS.rfc], ['Origin', 'http://' + HOST], ['Sec-WebSocket-Version', String(p.version)]);
    return { dir: 'req', method: 'GET', target: TARGET, version: 'HTTP/1.1', headers: headers, body: '' };
  }

  /** "HTTP/1.1 or higher" (RFC 6455 §4.1, §4.2.1). */
  function httpAtLeast11(v) {
    var m = /^HTTP\/(\d+)\.(\d+)$/.exec(v || '');
    return !!m && (Number(m[1]) > 1 || (Number(m[1]) === 1 && Number(m[2]) >= 1));
  }

  /** The server's checks, in order (SPEC T1). Returns [{ id, ok }] for every check. */
  function checks(req) {
    var key = fieldValues(req.headers, 'Sec-WebSocket-Key');
    var bytes = key.length === 1 ? unbase64(key[0].trim()) : null;
    var ver = fieldValues(req.headers, 'Sec-WebSocket-Version');
    var ok = {
      method: req.method === 'GET' && httpAtLeast11(req.version),
      upgrade: tokens(req.headers, 'Upgrade').indexOf('websocket') >= 0,
      connection: tokens(req.headers, 'Connection').indexOf('upgrade') >= 0,
      key: !!bytes && bytes.length === 16,
      version: ver.length === 1 && ver[0].trim() === '13'
    };
    return CHECKS.map(function (id) { return { id: id, ok: ok[id] }; });
  }

  /** The first failing check decides: 'upgrade' (all pass), 'plain' (no Upgrade: an ordinary GET), 'version' (426),
      or 'bad' (400). */
  function decide(list) {
    var fail = list.filter(function (c) { return !c.ok; })[0];
    if (!fail) return 'upgrade';
    if (fail.id === 'upgrade') return 'plain';
    if (fail.id === 'version') return 'version';
    return 'bad';
  }

  /** Rule 2: Sec-WebSocket-Accept = base64(SHA-1(key + GUID)). */
  function acceptOf(key) {
    var concat = key + GUID;
    var digest = sha1(utf8(concat));
    return { key: key, concat: concat, sha1: hex(digest), base64: base64(digest) };
  }

  /** The browser reads the response (RFC 6455 §4.1): only a 101 whose accept equals its own computation opens the
      WebSocket; anything else leaves the connection HTTP. */
  function clientReads(req, resp) {
    if (resp.code !== 101) return { clientCheck: null, phase: 'http' };
    var expect = acceptOf(fieldValues(req.headers, 'Sec-WebSocket-Key')[0]).base64;
    var got = fieldValues(resp.headers, 'Sec-WebSocket-Accept')[0];
    var ok = expect === got;
    return { clientCheck: { expected: expect, got: got, ok: ok }, phase: ok ? 'open' : 'http' };
  }

  function response(decision, accept) {
    var code = { upgrade: 101, plain: 200, version: 426, bad: 400 }[decision];
    var headers, body = '';
    if (code === 101) headers = [['Upgrade', 'websocket'], ['Connection', 'Upgrade'], ['Sec-WebSocket-Accept', accept.base64]];
    else if (code === 426) headers = [['Sec-WebSocket-Version', '13'], ['Upgrade', 'websocket'], ['Connection', 'Upgrade'], ['Content-Length', '0']];
    else if (code === 400) headers = [['Content-Length', '0']];
    else { body = PAGE; headers = [['Content-Type', 'text/html; charset=utf-8'], ['Content-Length', String(utf8Length(PAGE))]]; }
    return { dir: 'resp', version: 'HTTP/1.1', code: code, reason: REASON[code], headers: headers, body: body };
  }

  /** The decision for these params (the request is fixed by them). */
  function decisionOf(p) { return decide(checks(buildRequest(p))); }
  function handshakeSteps(p) { return decisionOf(p) === 'plain' ? 2 : 3; }
  function upgrades(p) { return decisionOf(p) === 'upgrade'; }

  // ── the script and the plan (frames after 101) ──

  function parseScript(s) {
    return String(s || '').split(/\s+/).filter(function (x) { return ACTIONS.hasOwnProperty(x); });
  }
  function scriptOf(list) { return list.join(' '); }

  /** The frame steps after the handshake: [{ kind, act }] where act is the index of the script action. Empty when the
      handshake does not end in 101; nothing after a close (T4); an action that does not fit whole in 20 steps is
      dropped with everything after it. */
  function plan(p) {
    var out = [];
    if (!upgrades(p)) return out;
    var room = MAX_STEPS - handshakeSteps(p);
    var acts = parseScript(p.script);
    for (var i = 0; i < acts.length; i++) {
      var kinds = ACTIONS[acts[i]];
      if (out.length + kinds.length > room) break;
      kinds.forEach(function (k) { out.push({ kind: k, act: i }); });
      if (acts[i] === 'close') break;
    }
    return out;
  }

  /** Queue `act` (push or send) at step n (SPEC T6). Returns { script } or { why }. */
  function queueAt(p, n, act) {
    if (!upgrades(p)) return { why: 'notUpgraded' };
    var H = handshakeSteps(p);
    var pl = plan(p);
    var keepActs = -1;   // keep actions whose first step is ≤ n
    pl.forEach(function (x, i) { if (H + i + 1 <= n) keepActs = Math.max(keepActs, x.act); });
    var kept = parseScript(p.script).slice(0, keepActs + 1);
    if (kept.indexOf('close') >= 0) return { why: 'closed' };
    var next = scriptOf(kept.concat([act]));
    var q = Object.assign({}, p, { script: next });
    if (plan(q).length < plan(Object.assign({}, p, { script: scriptOf(kept) })).length + ACTIONS[act].length) return { why: 'full' };
    return { script: next };
  }

  // ── frames (rules 4–7) ──

  function frameBytes(opcode, masked, maskKey, payload) {
    var b0 = 0x80 | opcode;                      // FIN = 1
    var b1 = (masked ? 0x80 : 0) | payload.length;
    var body = masked ? payload.map(function (x, i) { return x ^ maskKey[i % 4]; }) : payload.slice();
    return [b0, b1].concat(masked ? maskKey : [], body);
  }

  function makeFrame(dir, opcode, payloadBytes, text, s) {
    var masked = dir === 'c2s';                   // rule 5
    var maskKey = masked ? MASKS[s.clientFrames % MASKS.length].slice() : null;
    if (masked) s.clientFrames += 1;
    return { dir: dir, opcode: opcode, masked: masked, maskKey: maskKey, payload: text, len: payloadBytes.length,
      bytes: frameBytes(opcode, masked, maskKey, payloadBytes) };
  }

  // ── polling (rule 8) ──

  /** The polls an interval-I client makes to receive messages at times ts (sorted): up to the poll that delivers the
      last one; a message at t arrives with the first poll at time ≥ t (T5). */
  function pollsFor(ts, I) {
    if (!ts.length) return [];
    var last = Math.ceil(ts[ts.length - 1] / I) * I;
    var out = [], got = 0;
    for (var t = I; t <= last + 1e-9; t += I) {
      var batch = [];
      while (got < ts.length && ts[got] <= t + 1e-9) { got += 1; batch.push(got); }
      out.push({ t: t, request: 'GET /chat/messages?after=' + (got - batch.length), response: batch });
    }
    return out;
  }
  function arrivalOf(t, I) { return Math.ceil(t / I - 1e-9) * I; }

  // ── the stepper ──

  var logic = {
    defaults: { version: '13', missingUpgrade: false, pollInterval: 5, key: 'rfc', script: '' },
    maxSteps: MAX_STEPS,

    steps: function (p) { return handshakeSteps(p) + plan(p).length; },

    initial: function (p) {
      return {
        n: 0, t: 0, phase: 'http',
        request: null, response: null, checks: null, decision: null, accept: null, clientCheck: null,
        frames: [], serverMsgs: [], polling: [], clientFrames: 0, pushes: 0, received: 0,
        log: [], event: 'start'
      };
    },

    step: function (s0, n, p) {
      var s = clone(s0);
      var H = handshakeSteps(p);
      var ev = { n: n };
      if (n === 1) {
        s.request = buildRequest(p);
        ev.kind = 'request';
        s.event = 'request';
      } else if (n === 2 && H === 3) {
        s.checks = checks(s.request);
        s.decision = decide(s.checks);
        if (s.decision === 'upgrade') s.accept = acceptOf(fieldValues(s.request.headers, 'Sec-WebSocket-Key')[0]);
        ev.kind = 'validate';
        s.event = 'validate-' + s.decision;
      } else if (n === H) {
        if (!s.checks) { s.checks = checks(s.request); s.decision = decide(s.checks); }
        s.response = response(s.decision, s.accept);
        ev.kind = 'response';
        ev.code = s.response.code;
        var cr = clientReads(s.request, s.response);
        s.clientCheck = cr.clientCheck;
        s.phase = cr.phase;
        s.event = 'response-' + s.response.code;
      } else {
        var item = plan(p)[n - H - 1];
        var f;
        if (item.kind === 'push') {
          s.pushes += 1;
          s.t = Math.max(s.t + 1, PUSH_T[(s.pushes - 1) % PUSH_T.length]);
          var text = '{"from":"' + WHO[(s.pushes - 1) % WHO.length] + '","n":' + s.pushes + '}';
          f = makeFrame('s2c', OP.text, utf8(text), text, s);
          s.serverMsgs.push({ k: s.pushes, t: s.t });
          s.received = s.pushes;
        } else if (item.kind === 'send') {
          s.t += 1;
          var txt = '{"read":' + s.received + '}';
          f = makeFrame('c2s', OP.text, utf8(txt), txt, s);
        } else if (item.kind === 'ping') {
          s.t += 1;
          f = makeFrame('c2s', OP.ping, [], '', s);
        } else if (item.kind === 'pong') {
          var ping = s.frames[s.frames.length - 1];
          f = makeFrame('s2c', OP.pong, [], ping.payload, s);   // same application data as the ping (§5.5.3)
        } else if (item.kind === 'close') {
          s.t += 1;
          f = makeFrame('c2s', OP.close, [CLOSE_NORMAL >> 8, CLOSE_NORMAL & 255], '', s);
          f.code = CLOSE_NORMAL;
          s.phase = 'closing';
        } else {   // close-echo
          f = makeFrame('s2c', OP.close, [CLOSE_NORMAL >> 8, CLOSE_NORMAL & 255], '', s);
          f.code = CLOSE_NORMAL;
          s.phase = 'closed';
        }
        f.n = n;
        f.t = s.t;
        f.kind = item.kind;
        s.frames.push(f);
        ev.kind = item.kind;
        s.event = item.kind;
        s.polling = pollsFor(s.serverMsgs.map(function (m) { return m.t; }), p.pollInterval);
      }
      ev.t = s.t;
      s.log.push(ev);
      s.n = n;
      return s;
    },

    // helpers the page and the tests read
    GUID: GUID, KEYS: KEYS, HOST: HOST, TARGET: TARGET, OP: OP, MASKS: MASKS, PUSH_T: PUSH_T, CHECKS: CHECKS,
    sha1: function (bytes) { return sha1(bytes); },
    utf8: utf8, hex: hex, base64: base64, unbase64: unbase64,
    startLine: startLine, fieldValues: fieldValues,
    buildRequest: buildRequest, checks: checks, clientReads: clientReads, decide: decide, acceptOf: acceptOf, response: response,
    decisionOf: decisionOf, handshakeSteps: handshakeSteps, upgrades: upgrades,
    parseScript: parseScript, scriptOf: scriptOf, plan: plan, queueAt: queueAt,
    frameBytes: frameBytes, pollsFor: pollsFor, arrivalOf: arrivalOf
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
