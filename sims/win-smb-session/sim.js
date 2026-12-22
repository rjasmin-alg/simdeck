/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-smb-session: ana on PC07 connects to \\fs01\projects. TCP to port 445, Negotiate (the server picks the
   highest common dialect, or none), Session Setup (ana's Kerberos AP exchange from win-kerberos, folded into one
   request and one response; both sides then hold a session key), signing settled from the dialect and FS01's
   policy, Tree Connect (the share; per-share encryption needs SMB 3.x), one request on the tree, and with tamper on a
   WRITE altered in transit. One step = one message, one request/response pair or one settlement. Rules: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  /** Dialects oldest first; '1' is SMB1 (NT LM 0.12). */
  var DIALECTS = ['1', '2.0.2', '2.1', '3.0', '3.0.2', '3.1.1'];
  /** What the client offers, per clientOffers. */
  var OFFERS = { smb1: ['1'], smb2: ['1', '2.0.2', '2.1'], smb3: DIALECTS.slice() };
  /** The server's lowest allowed dialect, per serverMin; its highest is always 3.1.1. */
  var SERVER_MIN = { smb1: '1', smb2: '2.0.2', smb3: '3.0' };
  /** PC07's own signing policy (SPEC rule 5). */
  var CLIENT_SIGNING = 'enabled';

  // win-kerberos's names (sims/win-kerberos/sim.js): ana on PC07, \\fs01\projects
  var USER = 'QUILLMOOR\\ana';
  var SERVER = 'fs01.quillmoor.example';
  var SHARE = '\\\\fs01\\projects';
  var PORT = 445;

  // ── the rules, as pure functions ──

  function rank(d) { return DIALECTS.indexOf(d); }
  /** The dialects the client offers. */
  function offered(clientOffers) { return OFFERS[clientOffers].slice(); }
  /** The dialects the server allows: from its minimum up to 3.1.1. */
  function serverRange(serverMin) { return DIALECTS.slice(rank(SERVER_MIN[serverMin])); }
  /** Rule 2: the highest dialect in both lists, or null when there is none. */
  function pickDialect(offer, range) {
    var best = null;
    for (var i = 0; i < offer.length; i++) {
      if (range.indexOf(offer[i]) >= 0 && (best === null || rank(offer[i]) > rank(best))) best = offer[i];
    }
    return best;
  }
  function is3x(d) { return !!d && d.charAt(0) === '3'; }
  /** Rule 3: what the dialect makes available. Signing exists in every dialect. */
  function features(d) { return { signing: !!d, encryption: is3x(d), preauth: d === '3.1.1' }; }
  /** Rule 5: are messages signed? SMB2/3: when either side requires it. SMB1: when both enable it or one requires. */
  function signingOn(d, server, client) {
    client = client || CLIENT_SIGNING;
    if (server === 'required' || client === 'required') return true;
    if (d === '1') return server === 'enabled' && client === 'enabled';
    return false;
  }
  /** Rule 6: the Tree Connect answer. A share that needs encryption refuses a dialect without it. */
  function treeConnect(d, encryptShare) {
    if (encryptShare && !is3x(d)) return { ok: false, status: 'ACCESS_DENIED', encrypt: false };
    return { ok: true, status: 'SUCCESS', encrypt: !!encryptShare };
  }
  /** Rule 8: an altered message is caught when it is signed or encrypted; otherwise it goes through. */
  function tamperResult(signed, encrypted) { return signed || encrypted ? 'rejected' : 'tampered'; }
  /** Rule 1: a Tree Connect needs an authenticated session (a user and a session key). */
  function canTreeConnect(s) { return !!s.dialect && !!s.user && !!s.sessionKey; }
  /** Command names per dialect family (SPEC "Steps"). */
  function commands(d) {
    return d === '1'
      ? { negotiate: 'NEGOTIATE', session: 'SESSION_SETUP_ANDX', tree: 'TREE_CONNECT_ANDX', list: 'FIND_FIRST2', write: 'WRITE_ANDX' }
      : { negotiate: 'NEGOTIATE', session: 'SESSION_SETUP', tree: 'TREE_CONNECT', list: 'QUERY_DIRECTORY', write: 'WRITE' };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var logic = {
    /** Parameter defaults: a client up to 3.1.1, SMB1 off on the server, signing enabled (not required). */
    defaults: { clientOffers: 'smb3', serverMin: 'smb2', signing: 'enabled', encryption: false, tamper: false },

    DIALECTS: DIALECTS,
    OFFERS: OFFERS,
    SERVER_MIN: SERVER_MIN,
    CLIENT_SIGNING: CLIENT_SIGNING,
    USER: USER,
    SERVER: SERVER,
    SHARE: SHARE,
    PORT: PORT,

    /** Steps for these params: until the run ends (defaults and modern: 8; tamper: 9; no common dialect: 3). */
    steps: function (p) {
      var s = logic.initial(p), n = 0;
      while (s.outcome === null && n < 20) { n++; s = logic.step(s, n, p); }
      return n;
    },

    /** State at step 0: what each side allows; nothing sent, nothing agreed. */
    initial: function (p) {
      return {
        phase: 'start',
        offered: offered(p.clientOffers),
        range: serverRange(p.serverMin),
        dialect: null,
        features: null,
        signing: p.signing,
        signed: null,
        encryption: null,
        user: null,
        sessionKey: false,
        tree: null,
        tamper: { active: !!p.tamper, detected: null },
        outcome: null,
        at: {},
        log: []
      };
    },

    /** State after step n. */
    step: function (s0, n, p) {
      var s = clone(s0);
      if (s.outcome !== null) return s;
      var cmd = commands(s.dialect);
      var rows = [];
      switch (s.phase) {
        case 'start':
          s.phase = 'tcp';
          rows.push({ kind: 'msg', name: 'TCP', from: 'C', to: 'S', port: PORT, tcp: true });
          break;
        case 'tcp':
          // rule 2: the client lists every dialect it speaks
          s.phase = 'negotiate';
          rows.push({ kind: 'msg', name: 'NEGOTIATE', from: 'C', to: 'S', offer: s.offered.slice() });
          break;
        case 'negotiate': {
          var d = pickDialect(s.offered, s.range);
          s.phase = 'negotiated';
          if (d === null) {
            // tie-break: no common dialect, no session. A client that speaks SMB2 gets an error response (MS-SMB2
            // §3.3.5.4); with an SMB1-only client the server disconnects without a reply (§3.3.5.3.2).
            s.outcome = 'no-dialect';
            if (s.offered.some(function (x) { return x !== '1'; })) {
              rows.push({ kind: 'msg', name: 'NEGOTIATE', from: 'S', to: 'C', response: true, status: 'NOT_SUPPORTED', fail: true });
            } else rows.push({ kind: 'note', lane: 'S', what: 'no-dialect', fail: true });
            break;
          }
          s.dialect = d;
          s.features = features(d);
          s.at.dialect = n;
          rows.push({ kind: 'msg', name: 'NEGOTIATE', from: 'S', to: 'C', response: true, dialect: d });
          break;
        }
        case 'negotiated':
          // rule 4: the folded Kerberos AP-REQ (win-kerberos) travels in the session setup request
          s.phase = 'session-req';
          rows.push({ kind: 'msg', name: cmd.session, from: 'C', to: 'S', auth: 'AP-REQ' });
          break;
        case 'session-req':
          s.phase = 'session';
          s.user = USER;
          s.sessionKey = true;
          s.at.user = n;
          // 3.1.1: the final session setup response is signed even when signing is not required (it proves the
          // pre-authentication hash; MS-SMB2 §3.3.5.5.3)
          rows.push({ kind: 'msg', name: cmd.session, from: 'S', to: 'C', response: true, auth: 'AP-REP', signed: s.dialect === '3.1.1' });
          break;
        case 'session':
          // rule 5: both sides settle signing from the dialect and the policies; no message
          s.phase = 'settled';
          s.signed = signingOn(s.dialect, s.signing);
          s.at.signing = n;
          rows.push({ kind: 'note', lane: 'C', what: 'signing', on: s.signed });
          rows.push({ kind: 'note', lane: 'S', what: 'signing', on: s.signed });
          break;
        case 'settled': {
          // rule 1 and rule 6
          if (!canTreeConnect(s)) { s.outcome = 'error'; break; }
          var tc = treeConnect(s.dialect, p.encryption);
          s.phase = 'tree';
          // 3.1.1: the TREE_CONNECT request is always signed (MS-SMB2 §3.2.4.2.4)
          rows.push({ kind: 'msg', name: cmd.tree, from: 'C', to: 'S', path: SHARE, signed: s.signed || s.dialect === '3.1.1' });
          if (!tc.ok) {
            s.outcome = 'tree-denied';
            rows.push({ kind: 'msg', name: cmd.tree, from: 'S', to: 'C', response: true, status: tc.status, signed: s.signed, fail: true });
            break;
          }
          s.tree = SHARE;
          s.encryption = tc.encrypt;
          s.at.tree = n;
          s.at.encryption = n;
          rows.push({ kind: 'msg', name: cmd.tree, from: 'S', to: 'C', response: true, status: tc.status, encryptShare: tc.encrypt, signed: s.signed });
          break;
        }
        case 'tree':
          // one request and its response on the tree: signed, encrypted or plain
          s.phase = 'io';
          rows.push({ kind: 'msg', name: cmd.list, from: 'C', to: 'S', signed: s.signed && !s.encryption, encrypted: s.encryption });
          rows.push({ kind: 'msg', name: cmd.list, from: 'S', to: 'C', response: true, signed: s.signed && !s.encryption, encrypted: s.encryption });
          if (!s.tamper.active) s.outcome = 'ok';
          break;
        case 'io': {
          // rule 8: a man in the middle alters a WRITE request
          var r = tamperResult(s.signed, s.encryption);
          s.phase = 'tampered';
          s.tamper.detected = r === 'rejected';
          s.outcome = r;
          rows.push({ kind: 'msg', name: cmd.write, from: 'C', to: 'S', altered: true, signed: s.signed && !s.encryption,
            encrypted: s.encryption });
          rows.push({ kind: 'note', lane: 'S', what: r, fail: r === 'rejected' });
          break;
        }
        default:
          return s;
      }
      rows.forEach(function (x) { x.n = n; s.log.push(x); });
      return s;
    },

    // exported for the page and the tests
    rank: rank,
    offered: offered,
    serverRange: serverRange,
    pickDialect: pickDialect,
    is3x: is3x,
    features: features,
    signingOn: signingOn,
    treeConnect: treeConnect,
    tamperResult: tamperResult,
    canTreeConnect: canTreeConnect,
    commands: commands
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
