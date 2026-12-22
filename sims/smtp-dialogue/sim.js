/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for smtp-dialogue: one SMTP session typed by hand from democli1 to demosrv1:25 (SPEC.md). Step 1 is the
   connection and the 220 greeting; every later step sends one command of the script (or the whole letter with its
   final dot) and the server's reply. New here: the command/reply state machine, the relay decision at RCPT and the
   reply-code reading. The scene (hosts, lab.example, the envelope) is the one of sims/email-path; no model code is
   shared with it (email-path's model routes a message between hosts, which this sim does not need).
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. */
(function (root) {
  'use strict';

  /** Scene (SPEC.md "Scene"): UL ch18/ch20. */
  var SERVER = { host: 'demosrv1.lab.local', name: 'demosrv1', ip: '192.168.180.1', port: 25 };
  var CLIENT = { name: 'democli1', ip: '192.168.180.100', helo: 'klijent.lab.example' };
  var OWN_DOMAINS = ['lab.example'];
  var TRUSTED = ['127.0.0.1/32', '192.168.180.1/32'];   // UL ch20: mynetworks in force (style host)
  var TRUSTED_LAB = '192.168.180.0/24';                 // UL ch20: the default list's lab segment
  var SENDERS = { own: 'student@lab.example', foreign: 'netko@drugdje.example' };
  var RCPT = { rcpt: 'student@lab.example', 'rcpt-x': 'meta@vani.example' };
  var CAPS = ['PIPELINING', 'SIZE 10240000', 'VRFY', 'ETRN', 'STARTTLS', 'ENHANCEDSTATUSCODES', '8BITMIME', 'DSN',
    'SMTPUTF8', 'CHUNKING'];                            // UL ch20 transcript, in its order
  var TOKENS = ['helo', 'ehlo', 'mail', 'rcpt', 'rcpt-x', 'data', 'dot', 'quit'];
  var MAX_STEPS = 20;
  var QUEUE_BASE = 0x3C1F25A0D4;

  // ── helpers ──

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /** "a.b.c.d" → unsigned 32-bit number. */
  function ipNum(ip) {
    return ip.split('.').reduce(function (acc, o) { return acc * 256 + Number(o); }, 0);
  }
  /** Is ip inside "net/len"? */
  function inNet(ip, cidr) {
    var parts = cidr.split('/'), len = Number(parts[1]);
    var size = Math.pow(2, 32 - len);
    return Math.floor(ipNum(ip) / size) === Math.floor(ipNum(parts[0]) / size);
  }
  function domainOf(addr) { return addr.slice(addr.lastIndexOf('@') + 1).toLowerCase(); }

  /** The script param: tokens separated by spaces; unknown tokens are dropped, at most MAX_STEPS - 1 kept. */
  function parseScript(s) {
    return String(s || '').split(/\s+/).filter(function (x) { return TOKENS.indexOf(x) >= 0; }).slice(0, MAX_STEPS - 1);
  }
  function scriptOf(list) { return list.join(' '); }

  /** Rule 7: who may send to addr. Order: own domain, trusted network, authenticated, then the policy. */
  function relayDecision(addr, server, policy) {
    var dom = domainOf(addr);
    if (server.ownDomains.some(function (d) { return d.toLowerCase() === dom; })) return 'local';
    if (server.trustedNets.some(function (n) { return inNet(server.clientIp, n); })) return 'trusted';
    if (server.authenticated) return 'auth';
    return policy === 'reject' ? 'reject' : 'defer';
  }

  /** Rule 8: the reading of a reply. code "454", enhanced "4.7.1" or null. */
  function readReply(code, enhanced) {
    var e = enhanced ? enhanced.split('.').map(Number) : null;
    return {
      cls: Number(code.charAt(0)),
      enhanced: enhanced || null,
      subject: e ? e[1] : null,
      detail: e ? e[2] : null,
      retry: code.charAt(0) === '4',
      final: code.charAt(0) === '5'
    };
  }

  /** The badge (SPEC "State"): derived in a fixed order. */
  function phaseOf(se) {
    if (se.closed) return 'done';
    if (se.inData) return 'data';
    if (se.rcpts.length) return 'rcpt';
    if (se.mailFrom) return 'mail';
    if (se.greeted) return 'greeted';
    if (se.connected) return 'connected';
    return null;
  }

  function queueId(k) { return (QUEUE_BASE + 0x1111 * k).toString(16).toUpperCase(); }

  /** The letter sent after 354 (rule 4): header, empty line, body, dot. The subject and the body are words, so a
      line is { line, text }: the page appends its string for text ('subject', 'body') to line. */
  function letterLines(se) {
    return ['From: <' + se.mailFrom + '>', 'To: <' + (se.rcpts[0] || '') + '>', { line: 'Subject: ', text: 'subject' },
      '', { line: '', text: 'body' }, '.'];
  }

  /** One command against the session. Returns { client: [lines], reply: [lines] | null, code, enhanced, event,
      relay }, and changes se (a copy) in place. */
  function exchange(se, server, tok, p) {
    var r = { cmd: tok, client: [], reply: null, code: null, enhanced: null, event: null, relay: null };
    function reply(code, enhanced, rest) {
      r.code = code; r.enhanced = enhanced || null;
      r.reply = [code + ' ' + (enhanced ? enhanced + ' ' : '') + rest];
    }
    function bad(rest) { reply('503', '5.5.1', 'Error: ' + rest); }

    // Rule 9: nothing reaches a closed connection.
    if (se.closed) {
      r.client = [commandLine(tok, p)];
      r.event = 'closed';
      return r;
    }
    // Edge case: inside DATA every line is data until the lone dot.
    if (se.inData && tok !== 'dot') {
      r.client = [commandLine(tok, p)];
      se.dataLines = (se.dataLines || 0) + 1;
      r.event = 'data-line';
      return r;
    }
    switch (tok) {
      case 'ehlo':
      case 'helo': {
        r.client = [(tok === 'ehlo' ? 'EHLO ' : 'HELO ') + CLIENT.helo];
        resetTx(se);
        se.greeted = true;
        if (tok === 'ehlo') {
          var lines = [SERVER.host].concat(CAPS);
          r.reply = lines.map(function (l, i) { return '250' + (i < lines.length - 1 ? '-' : ' ') + l; });
        } else {
          r.reply = ['250 ' + SERVER.host];
        }
        r.code = '250';
        r.event = tok;
        return r;
      }
      case 'mail': {
        var from = SENDERS[p.sender] || SENDERS.own;
        r.client = ['MAIL FROM:<' + from + '>'];
        if (!se.greeted) { bad('send HELO/EHLO first'); r.event = 'not-greeted'; return r; }
        if (se.mailFrom) { bad('nested MAIL command'); r.event = 'nested-mail'; return r; }
        se.mailFrom = from;   // rule 6: not checked against anything
        reply('250', '2.1.0', 'Ok');
        r.event = 'mail-ok';
        return r;
      }
      case 'rcpt':
      case 'rcpt-x': {
        var to = RCPT[tok];
        r.client = ['RCPT TO:<' + to + '>'];
        if (!se.greeted) { bad('send HELO/EHLO first'); r.event = 'not-greeted'; return r; }
        if (!se.mailFrom) { bad('need MAIL command'); r.event = 'rcpt-no-mail'; return r; }
        var d = relayDecision(to, server, p.relayPolicy);
        r.relay = d;
        if (d === 'defer') { reply('454', '4.7.1', '<' + to + '>: Relay access denied'); r.event = 'rcpt-defer'; }
        else if (d === 'reject') { reply('554', '5.7.1', '<' + to + '>: Relay access denied'); r.event = 'rcpt-reject'; }
        else {
          if (se.rcpts.indexOf(to) < 0) se.rcpts.push(to);
          reply('250', '2.1.5', 'Ok');
          r.event = 'rcpt-' + d;
        }
        se.refused = se.refused || [];
        if (d === 'defer' || d === 'reject') se.refused.push({ to: to, code: r.code });
        return r;
      }
      case 'data': {
        r.client = ['DATA'];
        if (!se.greeted) { bad('send HELO/EHLO first'); r.event = 'not-greeted'; return r; }
        if (!se.mailFrom) { bad('need MAIL command'); r.event = 'data-no-mail'; return r; }
        if (!se.rcpts.length) { bad('need RCPT command'); r.event = 'data-no-rcpt'; return r; }
        se.inData = true;
        se.dataLines = 0;
        reply('354', null, 'End data with <CR><LF>.<CR><LF>');
        r.event = 'data-ok';
        return r;
      }
      case 'dot': {
        if (!se.inData) {
          r.client = ['.'];
          reply('500', '5.5.2', 'Error: command not recognized');
          r.event = 'dot-outside';
          return r;
        }
        r.client = letterLines(se);
        var id = queueId(se.messages);
        se.letter = { from: se.mailFrom, to: se.rcpts.slice(), queuedId: id };
        se.queuedId = id;
        se.messages += 1;
        reply('250', '2.0.0', 'Ok: queued as ' + id);
        resetTx(se);                     // rule 3: the transaction is over; the session stays
        r.event = 'queued';
        return r;
      }
      case 'quit': {
        r.client = ['QUIT'];
        reply('221', '2.0.0', 'Bye');
        se.closed = true;
        se.inData = false;
        r.event = 'quit';
        return r;
      }
    }
    return r;
  }

  /** The line a token puts on the wire when it is sent as it is (inside DATA or after QUIT). */
  function commandLine(tok, p) {
    switch (tok) {
      case 'ehlo': return 'EHLO ' + CLIENT.helo;
      case 'helo': return 'HELO ' + CLIENT.helo;
      case 'mail': return 'MAIL FROM:<' + (SENDERS[p.sender] || SENDERS.own) + '>';
      case 'rcpt': case 'rcpt-x': return 'RCPT TO:<' + RCPT[tok] + '>';
      case 'data': return 'DATA';
      case 'dot': return '.';
      default: return 'QUIT';
    }
  }

  /** RSET's effect (RFC 5321 §4.1.1.5): the envelope and the data are dropped; the greeting stays. */
  function resetTx(se) {
    se.mailFrom = null;
    se.rcpts = [];
    se.refused = [];
    se.inData = false;
  }

  function serverOf(p) {
    return {
      ownDomains: OWN_DOMAINS.slice(),
      trustedNets: TRUSTED.concat(p.clientTrusted ? [TRUSTED_LAB] : []),
      clientIp: CLIENT.ip,
      authenticated: false
    };
  }

  var logic = {
    /** Task "Params", with the script and sender of book-envelope-only (SPEC "Presets"). */
    defaults: { script: 'ehlo mail rcpt quit', sender: 'own', clientTrusted: false, relayPolicy: 'defer' },
    steps: function (p) { return 1 + parseScript(p.script).length; },
    maxSteps: MAX_STEPS,

    initial: function (p) {
      return {
        n: 0,
        transcript: [],
        session: { connected: false, greeted: false, mailFrom: null, rcpts: [], refused: [], inData: false,
          dataLines: 0, queuedId: null, letter: null, closed: false, messages: 0 },
        server: serverOf(p),
        lastReply: null,
        log: [],
        phase: null,
        event: 'start'
      };
    },

    /** State after step n: step 1 connects, step k ≥ 2 sends script[k - 2]. */
    step: function (s, n, p) {
      var out = clone(s);
      var se = out.session;
      var r;
      if (n === 1) {
        se.connected = true;
        r = { cmd: 'connect', client: [], reply: ['220 ' + SERVER.host + ' ESMTP'], code: '220', enhanced: null,
          event: 'greeting', relay: null };
      } else {
        var tok = parseScript(p.script)[n - 2];
        r = exchange(se, out.server, tok, p);
      }
      r.n = n;
      r.phaseBefore = s.phase;
      r.client.forEach(function (l) {
        out.transcript.push(typeof l === 'string' ? { who: 'C', line: l, n: n } : { who: 'C', line: l.line, text: l.text, n: n });
      });
      (r.reply || []).forEach(function (line) { out.transcript.push({ who: 'S', line: line, n: n }); });
      if (r.code) out.lastReply = { code: r.code, enhanced: r.enhanced, line: r.reply[r.reply.length - 1], lines: r.reply.length, n: n };
      out.log.push(r);
      out.n = n;
      out.phase = phaseOf(se);
      out.event = r.event;
      return out;
    },

    scene: { server: SERVER, client: CLIENT, ownDomains: OWN_DOMAINS, trusted: TRUSTED, trustedLab: TRUSTED_LAB,
      senders: SENDERS, rcpt: RCPT, caps: CAPS },
    tokens: TOKENS,
    parseScript: parseScript,
    scriptOf: scriptOf,
    relayDecision: relayDecision,
    readReply: readReply,
    phaseOf: phaseOf,
    inNet: inNet,
    queueId: queueId
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
