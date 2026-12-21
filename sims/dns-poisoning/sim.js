/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for dns-poisoning: one race between an off-path forger's answers and the genuine answer to a caching
   resolver's query. Rules and numbers: SPEC.md (RFC 5452 §3, §4, §7.2, §9.1; RFC 4035 §5.5).
   Pure: no DOM, no Math.random, no Date, no timers; the only randomness is the kit's seeded generator
   (Simdeck.rng in the page, kit.js's rng under node). State is plain JSON.
   The lanes and addresses follow sims/dns-resolution (client, resolver, authoritative server); nothing of its model
   is needed here, so nothing is copied (NOTES.md). */
(function (root) {
  'use strict';
  var seeded = typeof module === 'object' && module.exports ? require('../../kit/kit.js').rng : root.Simdeck.rng;

  var IDS = 65536;          // 16-bit transaction ID (RFC 5452 §4.3)
  var PORTS = 64512;        // random source port from 1024–65535 (RFC 5452 §4.5)
  var FIXED_PORT = 53;      // a fixed source port, known to anyone (RFC 5452 §4.5)
  var FORGED_TTL = 86400;   // the TTL the forger writes into its answer (SPEC, rule 4)
  var LATER = 60;           // seconds until the client asks again (step 6)
  var T_REAL = 40;          // ms: the genuine answer's arrival; forged answers arrive 1–39 ms

  var HOSTS = {
    C: { ip: '192.168.1.5' },
    R: { ip: '192.168.1.99' },
    F: { ip: '198.51.100.66' },
    A: { ip: '203.0.113.53', name: 'ns1.grafo.hr' }
  };
  var QNAME = 'www.grafo.hr';
  var REAL_ADDR = '203.0.113.80';
  var FORGED_ADDR = '198.51.100.66';

  /** Size of the guessing space: IDs × ports (rule 3). */
  function space(entropy) { return IDS * (entropy === 'idport' ? PORTS : 1); }
  /** Bits of that space, for the label (16, ≈ 31.98). */
  function bits(entropy) { return Math.log2(space(entropy)); }
  /** Chance that one of k distinct forged guesses matches (rule 3); never above 1. */
  function pRace(entropy, k) { var n = space(entropy); return Math.min(k, n) / n; }
  /** Expected races until the first match: the mean of a geometric distribution, 1 / P. */
  function expectedRaces(entropy, k) { return 1 / pRace(entropy, k); }
  /** Expected time to a match at one race per TTL (rule 4), in seconds. */
  function secondsToMatch(entropy, k, ttl) { return expectedRaces(entropy, k) * ttl; }

  /** Rule 1: which of the four acceptance fields an answer matches against the outstanding query. */
  function matchFields(q, a) {
    var f = {
      question: a.name === q.name && a.type === q.type,
      id: a.id === q.id,
      from: a.src === q.dst,
      port: a.dport === q.sport
    };
    f.ok = f.question && f.id && f.from && f.port;
    return f;
  }
  /** Rule 2: the index of the first matching answer in arrival order, or -1. Later ones are discarded. */
  function firstMatch(q, answers) {
    for (var i = 0; i < answers.length; i++) if (matchFields(q, answers[i]).ok) return i;
    return -1;
  }
  /** Rule 5: with validation on, only a validly signed answer passes. Without validation everything passes. */
  function validates(a, dnssec) { return !dnssec || a.sig === true; }
  /** Rule 4: a cache entry answers while it has time left; at 0 s left it has expired. now and at in seconds. */
  function cacheValid(entry, now) { return !!entry && now < entry.at + entry.ttl; }
  function cacheLeft(entry, now) { return entry ? Math.max(0, entry.at + entry.ttl - now) : 0; }

  /** The seeded draw for one race (SPEC, "Outcome draw"). Same seed and params, same race. */
  function draw(p) {
    var r = seeded(p.seed);
    var k = p.forgedPerRace;
    var id = r.int(IDS);
    var port = p.entropy === 'idport' ? 1024 + r.int(PORTS) : FIXED_PORT;
    var u = r();
    var P = pRace(p.entropy, k);
    var matched = !!p.lucky || u < P;
    var winner = 1 + r.int(k);
    var examples = [];
    while (examples.length < Math.min(3, k)) {
      var gid = r.int(IDS);
      var gport = p.entropy === 'idport' ? 1024 + r.int(PORTS) : FIXED_PORT;
      if (gid === id && gport === port) continue; // an example shows a miss
      examples.push({ id: gid, port: gport });
    }
    return { id: id, port: port, u: u, p: P, matched: matched, lucky: !!p.lucky && !(u < P), winner: winner, examples: examples };
  }

  function query(d) {
    return { name: QNAME, type: 'A', id: d.id, sport: d.port, src: HOSTS.R.ip, dst: HOSTS.A.ip };
  }
  /** The forged answer the check is shown for: the winner when one matched, else the first example. */
  function forgedAnswer(d) {
    var g = d.matched ? { id: d.id, port: d.port } : d.examples[0];
    return { name: QNAME, type: 'A', id: g.id, dport: g.port, src: HOSTS.A.ip, addr: FORGED_ADDR, ttl: FORGED_TTL, sig: false, forged: true };
  }
  function genuineAnswer(d, p) {
    return { name: QNAME, type: 'A', id: d.id, dport: d.port, src: HOSTS.A.ip, addr: REAL_ADDR, ttl: p.ttl, sig: true, forged: false };
  }

  var logic = {
    defaults: { entropy: 'id', forgedPerRace: 100, ttl: 3600, dnssec: false, lucky: false, later: false, seed: 7 },

    /** Five steps per race, six with the later question (SPEC, "Steps"). */
    steps: function (p) { return 5 + (p.later ? 1 : 0); },

    initial: function (p) {
      return {
        phase: 0,
        now: 0,
        entropy: { ids: IDS, ports: p.entropy === 'idport' ? PORTS : 1, bits: bits(p.entropy) },
        forgedPerRace: p.forgedPerRace,
        races: 0,
        p: pRace(p.entropy, p.forgedPerRace),
        query: null,
        open: false,
        forged: null,
        check: null,
        accepted: null,
        valid: null,
        rcode: null,
        cache: null,
        dnssec: !!p.dnssec,
        again: null,
        changed: [],
        log: [{ n: 0, kind: 'ask', from: 'C', to: 'R', t: 0 }]
      };
    },

    step: function (prev, n, p) {
      var s = JSON.parse(JSON.stringify(prev));
      var d = draw(p);
      var q = query(d);
      s.phase = n;
      s.changed = [];
      if (n === 1) {
        // (1) the resolver sends the query: the race opens
        s.query = q;
        s.open = true;
        s.races = 1;
        s.changed = ['id', 'port'];
        s.log.push({ n: n, kind: 'query', from: 'R', to: 'A', t: 0 });
      } else if (n === 2) {
        // (2) the forged bundle arrives before the genuine answer
        s.now = T_REAL - 1;
        s.forged = { count: p.forgedPerRace, matched: d.matched, lucky: d.lucky, winner: d.matched ? d.winner : null,
          examples: d.examples, answer: forgedAnswer(d) };
        s.changed = ['forged'];
        s.log.push({ n: n, kind: 'forged', from: 'F', to: 'R', t: 1, t2: T_REAL - 1, count: p.forgedPerRace });
      } else if (n === 3) {
        // (3) the resolver checks the bundle against the open query (rules 1, 2, 5)
        var fa = s.forged.answer;
        var fields = matchFields(s.query, fa);
        s.check = { fields: fields, matched: fields.ok, valid: null };
        s.changed = ['question', 'from', 'port', 'id'];
        if (fields.ok) {
          s.open = false; // the first match closes the query (rule 2)
          if (validates(fa, s.dnssec)) {
            s.accepted = 'forged';
            s.valid = s.dnssec ? true : null;
          } else {
            s.check.valid = false;
            s.valid = false;
            s.rcode = 'SERVFAIL';
            s.changed.push('sig');
          }
        }
        s.log.push({ n: n, kind: 'check', lane: 'R', t: T_REAL - 1, matched: fields.ok, valid: s.check.valid });
      } else if (n === 4) {
        // (4) the genuine answer arrives on the long arrow
        var ga = genuineAnswer(d, p);
        s.now = T_REAL;
        var took = s.open && firstMatch(s.query, [ga]) === 0;
        if (took) {
          s.open = false;
          s.accepted = 'real';
          s.valid = s.dnssec ? validates(ga, true) : null;
        }
        s.changed = ['real'];
        s.log.push({ n: n, kind: 'answer', from: 'A', to: 'R', t: T_REAL, took: took, sig: ga.sig });
      } else if (n === 5) {
        // (5) the reply to the client and the cache (rule 4)
        if (s.accepted === 'forged') s.cache = { name: QNAME, addr: FORGED_ADDR, ttl: FORGED_TTL, at: 0, poisoned: true };
        else if (s.accepted === 'real') s.cache = { name: QNAME, addr: REAL_ADDR, ttl: p.ttl, at: 0, poisoned: false };
        s.rcode = s.rcode || 'NOERROR';
        s.changed = ['cache'];
        s.log.push({ n: n, kind: 'reply', from: 'R', to: 'C', t: T_REAL, rcode: s.rcode, addr: s.cache ? s.cache.addr : null });
      } else if (n === 6) {
        // (6) 60 s later the same question: from the cache while it lasts, no query, no race (rule 4)
        var now = LATER;
        var hit = cacheValid(s.cache, now);
        s.again = { now: now, hit: hit, left: cacheLeft(s.cache, now) };
        s.changed = ['again'];
        s.log.push({ n: n, kind: 'ask', from: 'C', to: 'R', t: now, later: true });
        if (hit) s.log.push({ n: n, kind: 'reply', from: 'R', to: 'C', t: now, later: true, rcode: 'NOERROR', addr: s.cache.addr, fromCache: true });
      }
      return s;
    },

    IDS: IDS, PORTS: PORTS, FIXED_PORT: FIXED_PORT, FORGED_TTL: FORGED_TTL, LATER: LATER, T_REAL: T_REAL,
    HOSTS: HOSTS, QNAME: QNAME, REAL_ADDR: REAL_ADDR, FORGED_ADDR: FORGED_ADDR,
    space: space, bits: bits, pRace: pRace, expectedRaces: expectedRaces, secondsToMatch: secondsToMatch,
    matchFields: matchFields, firstMatch: firstMatch, validates: validates, cacheValid: cacheValid, cacheLeft: cacheLeft,
    draw: draw, query: query, forgedAnswer: forgedAnswer, genuineAnswer: genuineAnswer
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
