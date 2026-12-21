// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests for adsb-frame's model (rules R1–R9 in SPEC.md). Run: node --test sims/adsb-frame/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kit = require('../../kit/kit.js');
const glossary = require('../../kit/glossary.js');
const logic = require('./sim.js');
const strings = require('./strings.js');

const P = (over) => Object.assign({}, logic.defaults, over);
const steps = (over) => kit.stepsOf(logic, P(over));
const at = (over, n) => kit.stateAt(logic, P(over), n);
const end = (over) => at(over, steps(over));
const bitsOf = (hex) => logic.hexToBits(hex);
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} vs ${b}`);

const ID = '8D4840D6202CC371C32CE0576098';
const EVEN = '8D40621D58C382D690C8AC2863A7';
const ODD = '8D40621D58C386435CC412692AD6';


// build a valid 112-bit frame: fields as [value, width] in order for bits 1–88, then the CRC-24 parity
function makeFrame(parts) {
  const bits = [];
  for (const [v, w] of parts) for (let k = w - 1; k >= 0; k--) bits.push(Math.floor(v / 2 ** k) % 2);
  assert.equal(bits.length, 88);
  const pad = bits.concat(new Array(24).fill(0));
  const rem = logic.crcRemainder(pad);
  for (let k = 23; k >= 0; k--) bits.push((rem >> k) & 1);
  assert.equal(logic.crcRemainder(bits), 0);
  return logic.bitsToHex(bits);
}
// an airborne-position frame (TC 11, altitude 38 000 ft) for an address and raw CPR values
const posFrame = (icao, f, lat, lon) => makeFrame([[17, 5], [5, 3], [icao, 24], [11, 5], [0, 2], [0, 1], [0xC38, 12], [0, 1], [f, 1], [lat, 17], [lon, 17]]);
// encode a position exactly as a transmitter would (airborne, 17 bits)
const encLat = (lat, nz) => { const d = 360 / nz; return Math.floor(131072 * (((lat % d) + d) % d) / d + 0.5) % 131072; };
const encLon = (lat, lon, odd) => {
  const nl = logic.NL(lat); const d = 360 / Math.max(nl - (odd ? 1 : 0), 1);
  return Math.floor(131072 * (((lon % d) + d) % d) / d + 0.5) % 131072;
};
// run a preset with its frames swapped for others (FRAMES is the model's own table)
function withFrames(key, frames, fn) {
  const old = logic.FRAMES[key];
  logic.FRAMES[key] = frames;
  try { return fn(); } finally { logic.FRAMES[key] = old; }
}

// ── tie-breaks first ──

test('R6 tie-break: a latitude of exactly 270 becomes −90; just under 270 stays', () => {
  // lat_cpr_e = 0, lat_cpr_o = 0.25: j = ⌊0 − 15 + ½⌋ = −15; 6 · (−15 mod 60) = 270 and 360/59 · (44 + 0.25) = 270
  const r = logic.cprGlobal({ lat: 0, lon: 0 }, { lat: 32768, lon: 0 }, 'even');
  assert.equal(r.j, -15);
  assert.equal(r.latEven, -90);
  assert.equal(r.latOdd, -90);
  // lat_cpr_e = 130941/2¹⁷ ≈ 0.999: j = 44, lat_e = 6 · 44.999 ≈ 269.994 < 270 stays
  const s = logic.cprGlobal({ lat: 130941, lon: 0 }, { lat: 32768, lon: 0 }, 'even');
  assert.equal(s.j, 44);
  assert.ok(s.latEven > 269.9 && s.latEven < 270, String(s.latEven));
});

test('R6 tie-break: j negative uses the non-negative mod (southern hemisphere)', () => {
  assert.equal(logic.mod(-15, 60), 45);
  assert.equal(logic.mod(-15, 59), 44);
  assert.equal(logic.mod(0, 59), 0);
  // a southern pair: encode lat −33.9 in both formats and decode it back
  const enc = (lat, nz) => Math.floor(131072 * (((lat % (360 / nz)) + 360 / nz) % (360 / nz)) / (360 / nz) + 0.5) % 131072;
  const lat = -33.9;
  const r = logic.cprGlobal({ lat: enc(lat, 60), lon: 0 }, { lat: enc(lat, 59), lon: 0 }, 'even');
  near(r.latEven, lat, 0.001, 'lat_e');
  near(r.latOdd, lat, 0.001, 'lat_o');
});

test('R7 tie-break: a longitude of exactly 180 becomes −180; below 180 stays', () => {
  // NL = 59 near the equator; lat_cpr 0 in both gives lat 0 → NL 59. m = ⌊Le·58 − Lo·59 + ½⌋
  // Le = 0.5, Lo = 0 → m = 29, n = 59 (even newer), lon = 360/59 · (29 + 0.5) = 180 exactly
  const r = logic.cprGlobal({ lat: 0, lon: 65536 }, { lat: 0, lon: 0 }, 'even');
  assert.equal(r.nl, 59);
  assert.equal(r.m, 29);
  assert.equal(r.lon, -180, '180 → −180');
  const s = logic.cprGlobal({ lat: 0, lon: 65535 }, { lat: 0, lon: 0 }, 'even');
  assert.ok(s.lon > 179.99 && s.lon < 180, 'just below 180 stays positive');
});

test('R6 tie-break: NL differs between the two latitudes → no position, wait for another pair', () => {
  // even and odd latitudes on either side of the NL 36/35 boundary (≈ 53.095°), close enough for j (< 0.05° apart)
  const enc = (lat, nz) => Math.floor(131072 * (((lat % (360 / nz)) + 360 / nz) % (360 / nz)) / (360 / nz) + 0.5) % 131072;
  const r = logic.cprGlobal({ lat: enc(53.08, 60), lon: 1000 }, { lat: enc(53.11, 59), lon: 1000 }, 'even');
  assert.equal(r.j, 8);
  assert.notEqual(r.nlEven, r.nlOdd);
  assert.equal(r.ok, false);
  assert.equal(r.lat, null);
  assert.equal(r.lon, null);
  // the same pair with matching zones decodes
  assert.equal(logic.cprGlobal({ lat: enc(53.08, 60), lon: 1000 }, { lat: enc(53.09, 59), lon: 1000 }, 'even').ok, true);
});

test('R6 NL: the fixed points and known zone boundaries', () => {
  assert.equal(logic.NL(0), 59);
  assert.equal(logic.NL(87), 2);
  assert.equal(logic.NL(-87), 2);
  assert.equal(logic.NL(87.0001), 1);
  assert.equal(logic.NL(90), 1);
  // from the NL table: 59 below 10.4704713°, 58 above; 2 just below 87
  assert.equal(logic.NL(10.47), 59);
  assert.equal(logic.NL(10.48), 58);
  assert.equal(logic.NL(86.9), 2);
  assert.equal(logic.NL(52.2572), 36);
  assert.equal(logic.NL(-52.2572), 36, 'symmetric');
});

test('R7: the newer frame decides latitude, n and the lon_cpr used', () => {
  const e = { lat: 93000, lon: 51372 }, o = { lat: 74158, lon: 50194 };
  const a = logic.cprGlobal(e, o, 'even');
  const b = logic.cprGlobal(e, o, 'odd');
  assert.equal(a.n, 36);
  assert.equal(b.n, 35, 'n = NL − 1 for odd');
  assert.equal(a.lat, a.latEven);
  assert.equal(b.lat, b.latOdd);
  assert.equal(a.lon.toFixed(5), '3.91937');
  assert.equal(b.lon.toFixed(5), '3.93891');
  // n = max(NL − i, 1): at NL = 1 (|lat| > 87) an odd-newer pair still divides by 1
  const polar = logic.cprGlobal({ lat: encLat(88, 60), lon: 1000 }, { lat: encLat(88, 59), lon: 1000 }, 'odd');
  assert.equal(polar.nl, 1);
  assert.equal(polar.n, 1);
});

// ── rules ──

test('R1 frame layout: DF, CA, ICAO from preset 1', () => {
  const b = bitsOf(ID);
  assert.equal(b.length, 112);
  assert.equal(logic.field(b, 1, 5), 17);
  assert.equal(logic.field(b, 6, 8), 5);
  const d = logic.decodeFrame({ hex: ID, bits: b });
  assert.equal(d.icao, '4840D6');
  assert.equal(logic.bitsToHex(b), ID);
});

test('R1: a frame that is not DF 17 is not decoded past DF and is rejected', () => {
  const b = bitsOf(ID);
  b[4] ^= 1; // DF 17 → 16
  const d = logic.decodeFrame({ hex: logic.bitsToHex(b), bits: b });
  assert.equal(d.df, 16);
  assert.equal(d.kind, 'not-es');
  assert.equal(d.callsign, undefined);
});

test('R2 type code: 1–4 identification, 9–18 airborne position, others out of scope', () => {
  assert.equal(logic.tcKind(1), 'ident');
  assert.equal(logic.tcKind(4), 'ident');
  assert.equal(logic.tcKind(5), 'other');
  assert.equal(logic.tcKind(8), 'other');
  assert.equal(logic.tcKind(9), 'airpos');
  assert.equal(logic.tcKind(18), 'airpos');
  assert.equal(logic.tcKind(19), 'other');
  assert.equal(logic.decodeFrame({ hex: ID, bits: bitsOf(ID) }).tc, 4);
  assert.equal(logic.decodeFrame({ hex: EVEN, bits: bitsOf(EVEN) }).tc, 11);
});

test('R3 identification: the character table and KLM1023 with its padding space', () => {
  const T = logic.CHARSET;
  assert.equal(T.length, 64);
  assert.equal(T[0], '#');
  assert.equal(T[1], 'A');
  assert.equal(T[26], 'Z');
  assert.equal(T[32], ' ');
  assert.equal(T[48], '0');
  assert.equal(T[57], '9');
  assert.equal(T[27], '#');
  assert.equal(T[58], '#');
  const c = logic.callsign(bitsOf(ID));
  assert.deepEqual(c.idx, [11, 12, 13, 49, 48, 50, 51, 32]);
  assert.equal(c.chars, 'KLM1023 ');
  assert.equal(c.callsign, 'KLM1023', 'trailing space removed');
});

test('R4 altitude: Q = 1 → N × 25 − 1000; Q = 0 is not decoded', () => {
  const a = logic.altitude(bitsOf(EVEN));
  assert.equal(a.raw, '110000111000');
  assert.equal(a.q, 1);
  assert.equal(a.n, 1560);
  assert.equal(a.ft, 38000);
  const b = bitsOf(EVEN);
  b[47] = 0; // the Q bit
  const g = logic.altitude(b);
  assert.equal(g.q, 0);
  assert.equal(g.ft, null);
});

test('R5 CPR fields: F, lat_cpr and lon_cpr of both frames', () => {
  const e = logic.decodeFrame({ hex: EVEN, bits: bitsOf(EVEN) });
  const o = logic.decodeFrame({ hex: ODD, bits: bitsOf(ODD) });
  assert.equal(e.cprFormat, 'even');
  assert.equal(o.cprFormat, 'odd');
  assert.equal(e.latCpr, 93000);
  assert.equal(e.lonCpr, 51372);
  assert.equal(o.latCpr, 74158);
  assert.equal(o.lonCpr, 50194);
});

test('R6 global decoding: j = 8, lat_e 52.25720, lat_o 52.26578, NL 36 for both', () => {
  const r = logic.cprGlobal({ lat: 93000, lon: 51372 }, { lat: 74158, lon: 50194 }, 'even');
  assert.equal(r.j, 8);
  assert.equal(r.latEven.toFixed(5), '52.25720');
  assert.equal(r.latOdd.toFixed(5), '52.26578');
  assert.equal(r.nlEven, 36);
  assert.equal(r.nlOdd, 36);
  assert.equal(r.ok, true);
  assert.equal(r.m, 0);
});

test('R8 parity: remainder 0 for the book frames, 0x2B705A for the flipped bit 46', () => {
  assert.equal(logic.crcRemainder(bitsOf(ID)), 0);
  assert.equal(logic.crcRemainder(bitsOf(EVEN)), 0);
  assert.equal(logic.crcRemainder(bitsOf(ODD)), 0);
  const b = bitsOf(ID);
  b[45] ^= 1;
  assert.equal(logic.crcRemainder(b), 0x2B705A);
  assert.equal(logic.GENERATOR, parseInt('1FFF409', 16).toString(2));
});

test('R8 parity: every single-bit error is detected', () => {
  for (const hex of [ID, EVEN, ODD]) {
    for (let i = 0; i < 112; i++) {
      const b = bitsOf(hex);
      b[i] ^= 1;
      assert.notEqual(logic.crcRemainder(b), 0, `bit ${i + 1} of ${hex}`);
    }
  }
});

test('R9 verdict: identification accepted, bit-error rejected with JLM1023', () => {
  const a = end({ frame: 'identification' });
  assert.equal(a.verdict, 'accept');
  assert.equal(a.frames[0].shown.callsign.callsign, 'KLM1023');
  const b = end({ frame: 'bit-error' });
  assert.equal(b.verdict, 'reject');
  assert.equal(b.frames[0].hex, '8D4840D62028C371C32CE0576098');
  assert.deepEqual(b.frames[0].flip, [46]);
  assert.equal(b.frames[0].shown.callsign.callsign, 'JLM1023');
  assert.equal(b.frames[0].shown.pi, 0x2B705A);
});

test('presets: step counts 7, 14, 7; position decodes to 52.25720, 3.91937 at 38 000 ft', () => {
  assert.equal(steps({ frame: 'identification' }), 7);
  assert.equal(steps({ frame: 'position' }), 14);
  assert.equal(steps({ frame: 'position', newer: 'odd' }), 14);
  assert.equal(steps({ frame: 'bit-error' }), 7);
  const s = end({ frame: 'position' });
  assert.equal(s.verdict, 'accept');
  assert.equal(s.decoded.lat.toFixed(5), '52.25720');
  assert.equal(s.decoded.lon.toFixed(5), '3.91937');
  assert.equal(s.frames[0].shown.alt.ft, 38000);
  assert.equal(s.frames[1].shown.alt.ft, 38000);
  const o = end({ frame: 'position', newer: 'odd' });
  assert.equal(o.decoded.lat.toFixed(5), '52.26578');
  assert.equal(o.decoded.lon.toFixed(5), '3.93891');
});

test('receive order: the newer frame is received second and decoded last', () => {
  const a = logic.framesOf(P({ frame: 'position', newer: 'even' }));
  assert.deepEqual(a.map((f) => [f.cpr, f.rxOrder]), [['odd', 1], ['even', 2]]);
  const b = logic.framesOf(P({ frame: 'position', newer: 'odd' }));
  assert.deepEqual(b.map((f) => [f.cpr, f.rxOrder]), [['even', 1], ['odd', 2]]);
});

test('one step reveals one field in frame order (identification)', () => {
  const order = [['df'], ['ca'], ['icao'], ['tc'], ['callsign'], ['pi']];
  for (let n = 1; n <= 6; n++) {
    const s = at({}, n);
    assert.deepEqual(s.changed, order[n - 1].map((k) => '0.' + k), `step ${n}`);
    assert.deepEqual(Object.keys(s.frames[0].shown), order.slice(0, n).flat());
    assert.equal(s.verdict, null);
  }
  assert.deepEqual(at({}, 7).changed, ['verdict']);
  assert.deepEqual(at({}, 0).frames[0].shown, {});
});

test('position steps: both frames first, then j, latitudes, NL, longitude, result', () => {
  const ops = logic.plan(P({ frame: 'position' })).map((o) => o.op);
  assert.deepEqual(ops, ['header', 'tc', 'alt', 'cpr', 'pi', 'header', 'tcalt', 'cpr', 'pi', 'j', 'lats', 'nl', 'lon', 'result']);
  assert.equal(at({ frame: 'position' }, 9).decoded.j, undefined, 'no CPR before both frames are read');
  assert.equal(at({ frame: 'position' }, 10).decoded.j, 8);
  assert.equal(at({ frame: 'position' }, 12).decoded.nlOk, true);
  assert.equal(at({ frame: 'position' }, 13).decoded.lat, undefined, 'the point appears at the result');
  assert.equal(at({ frame: 'position' }, 13).verdict, null);
});


test('R6 mod: the non-negative remainder, also for −60 and −59', () => {
  assert.equal(logic.mod(-60, 60), 0);
  assert.equal(logic.mod(-59, 59), 0);
  assert.equal(logic.mod(-61, 60), 59);
});

test('R6–R7 round trip: positions encoded as even/odd pairs decode back (all signs, negative m)', () => {
  let negM = 0;
  for (let lat = -80; lat <= 80; lat += 7.3) {
    for (let lon = -175; lon <= 175; lon += 23.9) {
      const e = { lat: encLat(lat, 60), lon: encLon(lat, lon, false) };
      const o = { lat: encLat(lat, 59), lon: encLon(lat, lon, true) };
      for (const newer of ['even', 'odd']) {
        const r = logic.cprGlobal(e, o, newer);
        assert.equal(r.ok, true, `${lat},${lon}`);
        near(r.lat, lat, 0.001, `lat at ${lat},${lon} ${newer}`);
        near(r.lon, lon, 0.002, `lon at ${lat},${lon} ${newer}`);
        if (r.m < 0) negM++;
      }
    }
  }
  assert.ok(negM > 0, 'some pairs have a negative m');
});

test('R4: Q is the 8th altitude bit, the others close up around it', () => {
  const b = new Array(112).fill(0);
  // altitude bits 41–52 = 0000000 1 0000: Q = 1 at bit 48, bit 49 = 0 → N = 0 → −1000 ft
  b[47] = 1;
  assert.deepEqual(logic.altitude(b), { raw: '000000010000', q: 1, n: 0, ft: -1000 });
  b[48] = 1; // bit 49 → N = 8
  assert.equal(logic.altitude(b).n, 8);
  b[46] = 1; // bit 47, the last bit before Q → N = 16 + 8
  assert.equal(logic.altitude(b).n, 24);
});

test('R3: only trailing spaces are padding; a space inside stays', () => {
  const b = new Array(112).fill(0);
  [1, 2, 32, 3, 4, 32, 32, 32].forEach((v, i) => { for (let k = 0; k < 6; k++) b[40 + 6 * i + k] = (v >> (5 - k)) & 1; });
  assert.equal(logic.callsign(b).callsign, 'AB CD');
});

test('R1: the address keeps its leading zeros', () => {
  const hex = posFrame(0x00ABCD, 0, 1, 1);
  assert.equal(logic.decodeFrame({ hex, bits: bitsOf(hex) }).icao, '00ABCD');
});

test('R2: TC 0 and TC 19 are out of scope; at step level their ME contents stay unread', () => {
  assert.equal(logic.tcKind(0), 'other');
  const hex = makeFrame([[17, 5], [5, 3], [0x4840D6, 24], [19, 5], [0, 51]]);
  const s = withFrames('identification', [{ hex, flip: [] }], () => end({ frame: 'identification' }));
  assert.equal(s.frames[0].shown.tc, 19);
  assert.equal(s.frames[0].shown.callsign, null);
  assert.equal(s.verdict, 'accept', 'parity is fine, the frame is just not decoded further');
});

test('R1 + R9 at step level: a DF 18 frame is read no further than DF and is rejected', () => {
  const hex = makeFrame([[18, 5], [5, 3], [0x4840D6, 24], [4, 5], [0, 51]]);
  const s = withFrames('identification', [{ hex, flip: [] }], () => end({ frame: 'identification' }));
  const sh = s.frames[0].shown;
  assert.equal(sh.df, 18);
  assert.equal(sh.ca, null);
  assert.equal(sh.icao, null);
  assert.equal(sh.tc, null);
  assert.equal(sh.callsign, null);
  assert.equal(sh.pi, 0);
  assert.equal(s.verdict, 'reject');
});

test('R9 pair: one bad frame, an NL mismatch or two addresses → no accept', () => {
  // a flipped bit in the odd frame
  const flipped = withFrames('position', [{ hex: EVEN, flip: [] }, { hex: ODD, flip: [60] }], () => end({ frame: 'position' }));
  assert.equal(flipped.verdict, 'reject');
  // NL 36 / 35 across the boundary, both frames valid
  const e = posFrame(0x40621D, 0, encLat(53.08, 60), 1000), o = posFrame(0x40621D, 1, encLat(53.11, 59), 1000);
  const nl = withFrames('position', [{ hex: e, flip: [] }, { hex: o, flip: [] }], () => end({ frame: 'position' }));
  assert.equal(nl.decoded.nlOk, false);
  assert.equal(nl.decoded.lat, null);
  assert.equal(nl.decoded.lon, null);
  assert.equal(nl.verdict, 'reject');
  // the book pair, but the odd frame from another aircraft
  const other = posFrame(0x40621E, 1, 74158, 50194);
  const two = withFrames('position', [{ hex: EVEN, flip: [] }, { hex: other, flip: [] }], () => end({ frame: 'position' }));
  assert.equal(two.decoded.j, null, 'no pair, no CPR');
  assert.equal(two.decoded.lat, null);
  assert.equal(two.verdict, 'reject');
  // a rebuilt book pair decodes as before (the helper itself is right)
  const ok = withFrames('position', [{ hex: posFrame(0x40621D, 0, 93000, 51372), flip: [] }, { hex: posFrame(0x40621D, 1, 74158, 50194), flip: [] }],
    () => end({ frame: 'position' }));
  assert.equal(ok.verdict, 'accept');
  assert.equal(ok.decoded.lon.toFixed(5), '3.91937');
});

test('position steps: what each step reveals and outlines, frame by frame', () => {
  const want = [
    [['0.df', '0.ca', '0.icao'], ['header']], [['0.tc'], ['tc']], [['0.alt'], ['alt']], [['0.f', '0.lat', '0.lon'], ['f', 'lat', 'lon']], [['0.pi'], ['pi']],
    [['1.df', '1.ca', '1.icao'], ['header']], [['1.tc', '1.alt'], ['tc', 'alt']], [['1.f', '1.lat', '1.lon'], ['f', 'lat', 'lon']], [['1.pi'], ['pi']],
    [['j'], []], [['lats'], []], [['nl'], []], [['lon'], []], [['result'], []]
  ];
  want.forEach(([changed, reads], k) => {
    const s = at({ frame: 'position' }, k + 1);
    assert.deepEqual(s.changed, changed, `step ${k + 1} changed`);
    assert.deepEqual(s.reads, reads, `step ${k + 1} reads`);
  });
  const s13 = at({ frame: 'position' }, 13);
  assert.equal(s13.decoded.lon.toFixed(5), '3.91937', 'longitude at step 13');
  assert.equal(s13.decoded.n, 36);
});

// ── generic checks every sim keeps ──

test('state is JSON-safe at every step', () => {
  for (const frame of ['identification', 'position', 'bit-error']) {
    for (let n = 0; n <= steps({ frame }); n++) {
      const s = at({ frame }, n);
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    }
  }
});

test('replay is deterministic and step back equals replay', () => {
  for (const frame of ['identification', 'position', 'bit-error']) {
    const p = P({ frame, newer: 'odd' });
    const total = logic.steps(p);
    const forward = [];
    let s = logic.initial(p);
    forward.push(s);
    for (let n = 1; n <= total; n++) { s = logic.step(s, n, p); forward.push(s); }
    for (let n = total; n >= 0; n--) assert.deepEqual(kit.stateAt(logic, p, n), forward[n]);
  }
});

test('step does not mutate its input', () => {
  const p = P({ frame: 'position' });
  let s = logic.initial(p);
  for (let n = 1; n <= 14; n++) {
    const copy = structuredClone(s);
    const next = logic.step(s, n, p);
    assert.deepEqual(s, copy);
    s = next;
  }
});

test('both languages: same keys, plural forms and placeholders; every [[term]] in the glossary', () => {
  assert.deepEqual(kit.checkStrings(strings, { glossary: kit.glossaryIndex(glossary) }), []);
});

test('every preset in the page is valid for the model', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
  const meta = JSON.parse(html.match(/<script type="application\/json" id="simdeck-meta">([\s\S]*?)<\/script>/)[1]);
  assert.equal(meta.steps, logic.steps(logic.defaults), 'meta.steps matches the default preset');
  const keys = [...html.matchAll(/params:\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(\w+):/g)].map((k) => k[1]));
  assert.ok(keys.length > 0, 'found preset params');
  for (const k of keys) assert.ok(k in logic.defaults, `preset param ${k} is a model param`);
  const frames = [...html.matchAll(/frame:\s*'([\w-]+)'/g)].map((m) => m[1]);
  for (const f of frames) assert.ok(f in logic.FRAMES, `frame ${f} exists`);
});
