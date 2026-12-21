/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for adsb-frame: one 112-bit Mode S extended squitter (DF 17) decoded field by field, and for airborne
   position a pair of even/odd frames decoded with global CPR. Rules and numbers: SPEC.md (R1–R9).
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON.
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  // ── frames (SPEC.md, presets) ──
  var ID_HEX = '8D4840D6202CC371C32CE0576098';
  var FRAMES = {
    identification: [{ hex: ID_HEX, flip: [] }],
    position: [
      { hex: '8D40621D58C382D690C8AC2863A7', flip: [] }, // even
      { hex: '8D40621D58C386435CC412692AD6', flip: [] }  // odd
    ],
    'bit-error': [{ hex: ID_HEX, flip: [46] }]
  };

  // R3: the 6-bit character table; index 32 is a space, '#' marks an unused index
  var CHARSET = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ##### ###############0123456789######';

  // R8: CRC-24 generator, 25 bits
  var GENERATOR = '1111111111111010000001001';

  // Field positions, 1-based inclusive over the whole frame (R1, R3–R5).
  var FIELDS = {
    df: [1, 5], ca: [6, 8], icao: [9, 32], me: [33, 88], pi: [89, 112],
    tc: [33, 37], cat: [38, 40], chars: [41, 88],
    ss: [38, 39], nic: [40, 40], alt: [41, 52], t: [53, 53], f: [54, 54], lat: [55, 71], lon: [72, 88],
    header: [1, 32]
  };

  function hexToBits(hex) {
    var out = [];
    for (var i = 0; i < hex.length; i++) {
      var v = parseInt(hex.charAt(i), 16);
      for (var k = 3; k >= 0; k--) out.push((v >> k) & 1);
    }
    return out;
  }
  function bitsToHex(bits) {
    var s = '';
    for (var i = 0; i < bits.length; i += 4) s += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3]).toString(16).toUpperCase();
    return s;
  }
  /** Unsigned value of bits a..z (1-based inclusive). */
  function field(bits, a, z) {
    var v = 0;
    for (var i = a - 1; i < z; i++) v = v * 2 + bits[i];
    return v;
  }
  function slice(bits, a, z) { return bits.slice(a - 1, z).join(''); }

  /** R8: remainder of the long division of all bits by the generator (24-bit number). */
  function crcRemainder(bits) {
    var a = bits.slice();
    var g = GENERATOR.split('').map(Number);
    for (var i = 0; i + g.length <= a.length; i++) {
      if (!a[i]) continue;
      for (var j = 0; j < g.length; j++) a[i + j] ^= g[j];
    }
    return field(a, a.length - 23, a.length);
  }

  /** R3: the 8 characters (with padding) and the callsign (trailing spaces removed). */
  function callsign(bits) {
    var idx = [], chars = '';
    for (var i = 0; i < 8; i++) {
      var v = field(bits, 41 + 6 * i, 46 + 6 * i);
      idx.push(v);
      chars += CHARSET.charAt(v);
    }
    return { idx: idx, chars: chars, callsign: chars.replace(/ +$/, '') };
  }

  /** R4: barometric altitude of a TC 9–18 frame. */
  function altitude(bits) {
    var raw = slice(bits, 41, 52);
    var q = bits[47];
    if (!q) return { raw: raw, q: 0, n: null, ft: null };
    var n = parseInt(raw.slice(0, 7) + raw.slice(8), 2);
    return { raw: raw, q: 1, n: n, ft: n * 25 - 1000 };
  }

  function tcKind(tc) {
    if (tc >= 1 && tc <= 4) return 'ident';
    if (tc >= 9 && tc <= 18) return 'airpos';
    return 'other';
  }

  function mod(a, n) { return ((a % n) + n) % n; }

  /** R6: number of longitude zones at a latitude. */
  function NL(lat) {
    var a = Math.abs(lat);
    if (a === 0) return 59;
    if (a === 87) return 2;
    if (a > 87) return 1;
    var nz = 15;
    var c = 1 - Math.cos(Math.PI / (2 * nz));
    var cl = Math.cos(Math.PI * a / 180);
    return Math.floor(2 * Math.PI / Math.acos(1 - c / (cl * cl)));
  }

  /** R6–R7: global decoding of an even/odd pair. Inputs are the raw 17-bit values; newer is 'even' or 'odd'. */
  function cprGlobal(even, odd, newer) {
    var D = 131072;
    var le = even.lat / D, lo = odd.lat / D, Le = even.lon / D, Lo = odd.lon / D;
    var j = Math.floor(59 * le - 60 * lo + 0.5);
    var latE = (360 / 60) * (mod(j, 60) + le);
    var latO = (360 / 59) * (mod(j, 59) + lo);
    if (latE >= 270) latE -= 360;
    if (latO >= 270) latO -= 360;
    var nlE = NL(latE), nlO = NL(latO);
    var out = { j: j, latEven: latE, latOdd: latO, nlEven: nlE, nlOdd: nlO, ok: nlE === nlO,
      nl: null, m: null, n: null, lat: null, lon: null };
    if (!out.ok) return out;
    var nl = nlE;
    var i = newer === 'odd' ? 1 : 0;
    var m = Math.floor(Le * (nl - 1) - Lo * nl + 0.5);
    var n = Math.max(nl - i, 1);
    var lon = (360 / n) * (mod(m, n) + (i ? Lo : Le));
    if (lon >= 180) lon -= 360;
    out.nl = nl; out.m = m; out.n = n; out.lat = i ? latO : latE; out.lon = lon;
    return out;
  }

  // ── frames of a preset, in receive order ──
  function framesOf(p) {
    var src = FRAMES[p.frame] || FRAMES.identification;
    var list = src.map(function (f, k) {
      var bits = hexToBits(f.hex);
      f.flip.forEach(function (b) { bits[b - 1] ^= 1; });
      return { hex: bitsToHex(bits), bits: bits, flip: f.flip.slice(), cpr: p.frame === 'position' ? (k === 0 ? 'even' : 'odd') : null };
    });
    if (p.frame === 'position') {
      // the newer frame is received second (SPEC.md, receive order)
      if (p.newer !== 'odd') list = [list[1], list[0]];
    }
    list.forEach(function (f, k) { f.rxOrder = k + 1; });
    return list;
  }

  /** The step plan: [{ frame, op }] in order (SPEC.md, Steps). */
  function plan(p) {
    if (p.frame === 'position') {
      return [
        { frame: 0, op: 'header' }, { frame: 0, op: 'tc' }, { frame: 0, op: 'alt' }, { frame: 0, op: 'cpr' }, { frame: 0, op: 'pi' },
        { frame: 1, op: 'header' }, { frame: 1, op: 'tcalt' }, { frame: 1, op: 'cpr' }, { frame: 1, op: 'pi' },
        { frame: null, op: 'j' }, { frame: null, op: 'lats' }, { frame: null, op: 'nl' }, { frame: null, op: 'lon' }, { frame: null, op: 'result' }
      ];
    }
    return [
      { frame: 0, op: 'df' }, { frame: 0, op: 'ca' }, { frame: 0, op: 'icao' }, { frame: 0, op: 'tc' },
      { frame: 0, op: 'callsign' }, { frame: 0, op: 'pi' }, { frame: null, op: 'verdict' }
    ];
  }

  // which bits an op reads (for the outline), and which fields it reveals
  var READS = {
    df: ['df'], ca: ['ca'], icao: ['icao'], header: ['header'], tc: ['tc'], callsign: ['chars'], alt: ['alt'],
    tcalt: ['tc', 'alt'], cpr: ['f', 'lat', 'lon'], pi: ['pi']
  };
  var REVEALS = {
    df: ['df'], ca: ['ca'], icao: ['icao'], header: ['df', 'ca', 'icao'], tc: ['tc'], callsign: ['callsign'], alt: ['alt'],
    tcalt: ['tc', 'alt'], cpr: ['f', 'lat', 'lon'], pi: ['pi']
  };

  /** Everything a frame's fields decode to (the step reveals them one by one). */
  function decodeFrame(f) {
    var b = f.bits;
    var tc = field(b, 33, 37);
    var d = {
      df: field(b, 1, 5), ca: field(b, 6, 8), icao: ('00000' + field(b, 9, 32).toString(16).toUpperCase()).slice(-6),
      tc: tc, kind: tcKind(tc), crc: crcRemainder(b)
    };
    if (d.df !== 17) d.kind = 'not-es'; // R1: not an extended squitter, ME is not read
    if (d.kind === 'ident') { var c = callsign(b); d.chars = c.chars; d.idx = c.idx; d.callsign = c.callsign; }
    if (d.kind === 'airpos') {
      var a = altitude(b);
      d.altRaw = a.raw; d.q = a.q; d.altN = a.n; d.altitudeFt = a.ft;
      d.cprFormat = b[53] ? 'odd' : 'even'; d.latCpr = field(b, 55, 71); d.lonCpr = field(b, 72, 88);
    }
    return d;
  }

  function pairOf(frames, decs, p) {
    var e = null, o = null;
    frames.forEach(function (f, k) {
      var d = decs[k];
      if (d.kind !== 'airpos') return;
      if (d.cprFormat === 'even') e = d; else o = d;
    });
    if (!e || !o) return null;
    if (e.icao !== o.icao) return null; // R6: a pair is two frames of the same aircraft
    return cprGlobal({ lat: e.latCpr, lon: e.lonCpr }, { lat: o.latCpr, lon: o.lonCpr }, p.newer === 'odd' ? 'odd' : 'even');
  }

  var logic = {
    defaults: { frame: 'identification', newer: 'even' },

    steps: function (p) { return plan(p).length; },

    initial: function (p) {
      var frames = framesOf(p);
      return {
        frames: frames.map(function (f) { return { hex: f.hex, bits: f.bits, rxOrder: f.rxOrder, flip: f.flip, cpr: f.cpr, shown: {} }; }),
        cursor: null,
        reads: [],
        decoded: {},
        done: [],
        changed: [],
        verdict: null
      };
    },

    step: function (s, n, p) {
      var st = JSON.parse(JSON.stringify(s));
      var op = plan(p)[n - 1];
      st.changed = [];
      st.reads = [];
      st.cursor = op ? { frame: op.frame, op: op.op } : null;
      if (!op) return st;
      var decs = st.frames.map(decodeFrame);
      if (op.frame != null) {
        var fr = st.frames[op.frame], d = decs[op.frame];
        st.reads = READS[op.op].slice();
        var reveal = REVEALS[op.op];
        // a TC out of scope (R2) reveals no ME contents: callsign, alt, f, lat and lon stay null
        reveal.forEach(function (k) {
          var v = null;
          // R1: a frame that is not DF 17 is not read past DF; only its parity is still checked
          if (d.kind === 'not-es' && k !== 'df' && k !== 'pi') { fr.shown[k] = null; st.changed.push(op.frame + '.' + k); return; }
          if (k === 'df') v = d.df;
          else if (k === 'ca') v = d.ca;
          else if (k === 'icao') v = d.icao;
          else if (k === 'tc') v = d.tc;
          else if (k === 'callsign') v = d.kind === 'ident' ? { chars: d.chars, idx: d.idx, callsign: d.callsign } : null;
          else if (k === 'alt') v = d.kind === 'airpos' ? { raw: d.altRaw, q: d.q, n: d.altN, ft: d.altitudeFt } : null;
          else if (k === 'f') v = d.kind === 'airpos' ? d.cprFormat : null;
          else if (k === 'lat') v = d.kind === 'airpos' ? d.latCpr : null;
          else if (k === 'lon') v = d.kind === 'airpos' ? d.lonCpr : null;
          else if (k === 'pi') v = d.crc;
          fr.shown[k] = v;
          st.changed.push(op.frame + '.' + k);
        });
        st.done.push(op.op + '@' + op.frame);
        return st;
      }
      var pair = pairOf(st.frames, decs, p);
      var D = st.decoded;
      if (op.op === 'verdict') {
        st.verdict = decs.every(function (x) { return x.df === 17 && x.crc === 0; }) ? 'accept' : 'reject';
        st.changed.push('verdict');
      } else if (op.op === 'j') {
        D.j = pair ? pair.j : null; st.changed.push('j');
      } else if (op.op === 'lats') {
        D.latEven = pair ? pair.latEven : null; D.latOdd = pair ? pair.latOdd : null; st.changed.push('lats');
      } else if (op.op === 'nl') {
        D.nlEven = pair ? pair.nlEven : null; D.nlOdd = pair ? pair.nlOdd : null; D.nlOk = pair ? pair.ok : false; st.changed.push('nl');
      } else if (op.op === 'lon') {
        D.nl = pair ? pair.nl : null; D.m = pair ? pair.m : null; D.n = pair ? pair.n : null; D.lon = pair ? pair.lon : null;
        st.changed.push('lon');
      } else if (op.op === 'result') {
        D.lat = pair ? pair.lat : null;
        D.lon = pair ? pair.lon : null;
        st.verdict = pair && pair.ok && decs.every(function (x) { return x.df === 17 && x.crc === 0; }) ? 'accept' : 'reject';
        st.changed.push('result');
      }
      st.done.push(op.op);
      return st;
    },

    // exposed for the page and the tests
    FRAMES: FRAMES,
    CHARSET: CHARSET,
    GENERATOR: GENERATOR,
    FIELDS: FIELDS,
    hexToBits: hexToBits,
    bitsToHex: bitsToHex,
    field: field,
    crcRemainder: crcRemainder,
    callsign: callsign,
    altitude: altitude,
    tcKind: tcKind,
    NL: NL,
    cprGlobal: cprGlobal,
    framesOf: framesOf,
    plan: plan,
    decodeFrame: decodeFrame,
    pairOf: pairOf,
    mod: mod
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
