/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for dnssec-chain: a validating resolver holds one trust anchor (the root KSK) and checks the chain of trust
   root → hr. → grafo.hr. → the answer www.grafo.hr A, one check per step, top-down: the anchor, each zone's DNSKEY set
   (signed by a KSK the parent's DS vouches for), each DS set (signed by the parent's ZSK), and the answer's RRSIG (by
   the zone's ZSK, within its times). The first check that does not pass ends validation: bogus (SERVFAIL) or, at a
   proven absent DS, insecure (data without AD). Rules and numbers: SPEC.md.
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON. The page loads this as a classic script
   (window.SimLogic); node tests require() it. The zone walk follows sims/dns-resolution (root → TLD → authoritative);
   world() and runCheck() work on plain data with no strings, so another DNSSEC page can reuse them. */
(function (root) {
  'use strict';

  /** The resolver's clock and the signature times, in RFC 4034 §3.2 presentation format (UTC, fixed width). */
  var NOW = '20261221100000';
  var INCEPTION = '20261214100000';
  var EXPIRATION = '20270111100000';
  var YESTERDAY = '20261220100000';

  var ADDR = '203.0.113.80';
  var ADDR_TAMPERED = '203.0.113.66';

  /** Key tags (illustrative; the root KSK's is the KSK-2024 tag). */
  var TAGS = {
    '.': { ksk: 38696, zsk: 46441, alg: 8 },
    'hr.': { ksk: 12804, zsk: 55021, alg: 13 },
    'grafo.hr.': { ksk: 31406, zsk: 7392, alg: 13 }
  };
  var ROLLED_KSK = 48213;
  var NAMES = ['.', 'hr.', 'grafo.hr.'];

  function sig(by, over) {
    var s = { by: by, valid: true, inception: INCEPTION, expires: EXPIRATION };
    if (over) Object.keys(over).forEach(function (k) { s[k] = over[k]; });
    return s;
  }

  /**
   * The signed data the resolver receives for these params: three zones (keys, the RRSIG over the DNSKEY set, the DS
   * set for the child with its RRSIG) and the answer with its RRSIG. Plain data; runCheck() reads only this.
   */
  function world(p) {
    var zones = NAMES.map(function (name, i) {
      var k = TAGS[name];
      // removeDs wins: with no DS there is nothing to mismatch, so the rollover is not applied either
      var ksk = name === 'grafo.hr.' && p.dsMismatch === 'after-ksk-rollover' && !p.removeDs ? ROLLED_KSK : k.ksk;
      var child = NAMES[i + 1] || null;
      var ds = null;
      if (child) {
        var removed = child === 'grafo.hr.' && p.removeDs;
        ds = { forChild: child, present: !removed, proof: removed ? !!p.dsProof : null,
          // the DS still names the child's KSK tag it was made from (31406 even after the rollover)
          keyTag: TAGS[child].ksk, alg: TAGS[child].alg, digestOk: true,
          sig: sig(k.zsk) };
        if (removed) { ds.keyTag = null; ds.alg = null; ds.digestOk = false; }
      }
      return { name: name, ksk: { tag: ksk, alg: k.alg }, zsk: { tag: k.zsk, alg: k.alg }, dnskeySig: sig(ksk), ds: ds };
    });
    var g = TAGS['grafo.hr.'];
    return {
      zones: zones,
      answer: { rrset: { name: 'www.grafo.hr.', type: 'A', data: p.tamper ? ADDR_TAMPERED : ADDR, tampered: !!p.tamper },
        // rule 6: a changed byte breaks the signature over the data, nothing else
        sig: sig(g.zsk, { valid: !p.tamper, expires: p.expireSig ? YESTERDAY : EXPIRATION }) },
      now: NOW,
      anchor: { zone: '.', tag: TAGS['.'].ksk }
    };
  }

  /** The checks in order (SPEC "Checks"): the anchor, then per zone its DNSKEY set and the DS set for its child, then the answer. */
  function plan() {
    var out = [{ id: 'anchor', zone: '.', child: null, kind: 'anchor' }];
    NAMES.forEach(function (name, i) {
      out.push({ id: 'dnskey:' + name, zone: name, child: null, kind: 'dnskey' });
      if (NAMES[i + 1]) out.push({ id: 'ds:' + NAMES[i + 1], zone: name, child: NAMES[i + 1], kind: 'ds' });
    });
    out.push({ id: 'answer', zone: 'grafo.hr.', child: null, kind: 'answer' });
    return out.map(function (c, i) { c.n = i + 1; c.result = null; c.reason = null; return c; });
  }

  /** Rule 4: inception ≤ now ≤ expiration (fixed-width strings compare like numbers). → null or a reason. */
  function timeReason(s, now) {
    if (now < s.inception) return 'not-yet-valid';
    if (now > s.expires) return 'expired';
    return null;
  }
  /** Rule 3 and 4 for one RRSIG: made by one of the allowed keys, within its times (checked first), and verifies. */
  function sigReason(s, now, keys) {
    if (keys.indexOf(s.by) < 0) return 'unknown-key';
    var tr = timeReason(s, now);
    if (tr) return tr;
    return s.valid ? null : 'sig-invalid';
  }

  function zoneOf(w, name) { return w.zones.filter(function (z) { return z.name === name; })[0]; }
  function parentOf(w, name) { var i = NAMES.indexOf(name); return i > 0 ? zoneOf(w, NAMES[i - 1]) : null; }
  function keysOf(z) { return [z.ksk.tag, z.zsk.tag]; }

  /** One check against the world. → { result: 'pass' | 'fail' | 'insecure', reason }. */
  function runCheck(w, c) {
    var z = zoneOf(w, c.zone), r;
    switch (c.kind) {
      case 'anchor':
        // rule 1: the chain starts at the configured anchor; nothing above it is looked at
        return z.ksk.tag === w.anchor.tag ? { result: 'pass', reason: null } : { result: 'fail', reason: 'anchor-mismatch' };
      case 'dnskey': {
        // rule 2: the set is signed by a KSK the level above vouches for: the anchor for the root, else the parent's DS
        var vouched;
        if (c.zone === w.anchor.zone) vouched = w.anchor.tag;
        else {
          var ds = parentOf(w, c.zone).ds;
          vouched = ds.keyTag === z.ksk.tag && ds.digestOk ? ds.keyTag : null;
        }
        if (vouched === null) return { result: 'fail', reason: 'no-matching-key' };
        r = sigReason(z.dnskeySig, w.now, [vouched]);
        return r ? { result: 'fail', reason: r } : { result: 'pass', reason: null };
      }
      case 'ds': {
        var d = z.ds;
        // rule 5: a proven absence makes the delegation insecure; an unproven one is bogus
        if (!d.present) return d.proof ? { result: 'insecure', reason: 'no-ds' } : { result: 'fail', reason: 'no-denial-proof' };
        // rule 3: the DS set is the parent's data, signed by a key in the parent's DNSKEY set
        r = sigReason(d.sig, w.now, keysOf(z));
        return r ? { result: 'fail', reason: r } : { result: 'pass', reason: null };
      }
      default: {
        // rules 3, 4, 6: the answer's RRSIG by a key of its zone, within its times, over the data as it arrived
        r = sigReason(w.answer.sig, w.now, keysOf(z));
        return r ? { result: 'fail', reason: r } : { result: 'pass', reason: null };
      }
    }
  }

  /** The response to the client for a verdict (rule 5). */
  function response(verdict, w) {
    if (verdict === 'bogus') return { rcode: 'SERVFAIL', ad: false, data: null };
    return { rcode: 'NOERROR', ad: verdict === 'secure', data: w.answer.rrset.data };
  }

  var logic = {
    /** Parameter defaults. */
    defaults: { tamper: false, expireSig: false, removeDs: false, dsProof: true, dsMismatch: 'none' },

    NOW: NOW,
    INCEPTION: INCEPTION,
    EXPIRATION: EXPIRATION,
    YESTERDAY: YESTERDAY,
    ADDR: ADDR,
    ADDR_TAMPERED: ADDR_TAMPERED,
    TAGS: TAGS,
    ROLLED_KSK: ROLLED_KSK,
    NAMES: NAMES,

    /** Steps for these params: checks up to and including the one that ends validation (secure 7). */
    steps: function (p) {
      var s = logic.initial(p), n = 0;
      while (s.verdict === null && n < 20) { n++; s = logic.step(s, n, p); }
      return n;
    },

    /** State at step 0: the world as received, every check still open. */
    initial: function (p) {
      var w = world(p);
      return { zones: w.zones, answer: w.answer, now: w.now, anchor: w.anchor, checks: plan(), cur: -1, verdict: null, response: null };
    },

    /** State after step n: check n evaluated; a check that does not pass, or the last one, sets the verdict. */
    step: function (s0, n, p) {
      var s = JSON.parse(JSON.stringify(s0));
      s.cur = -1;
      if (s.verdict !== null) return s;
      var i = n - 1, c = s.checks[i];
      if (!c) return s;
      var r = runCheck(s, c);
      c.result = r.result;
      c.reason = r.reason;
      s.cur = i;
      if (r.result === 'fail') s.verdict = 'bogus';
      else if (r.result === 'insecure') s.verdict = 'insecure';
      else if (i === s.checks.length - 1) s.verdict = 'secure';
      if (s.verdict) s.response = response(s.verdict, s);
      return s;
    },

    // exported for the page and the tests
    world: world,
    plan: plan,
    runCheck: runCheck,
    timeReason: timeReason,
    response: response,
    zoneOf: zoneOf
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
