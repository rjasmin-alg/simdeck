/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of dnssec-chain, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page looks
   them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, [[term]] a glossary term.
   Names, key tags, record types, times and response codes are data: the page puts them in translate="no" elements.
   The title and subtitle come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Lanac povjerenja DNSSEC-a od korijena do odgovora',

      // resolver and verdict
      resTitle: 'Rezolver koji provjerava',
      resAsks: 'pita',
      anchorLabel: 'sidro povjerenja',
      clockLabel: 'sat rezolvera',
      verdictTitle: 'Ishod',
      vPending: 'provjera u tijeku',
      vSecure: 'sigurno (secure)',
      vBogus: 'neispravno (bogus)',
      vInsecure: 'nezaštićeno (insecure)',
      clientGets: 'Klijent dobiva',
      noAd: 'bez AD',
      noData: 'bez podataka',
      checksDone: 'provjera: {n} od {all}',

      // zones
      zoneTitle: 'Zona',
      sigBy: 'potpisao {tag}, vrijedi do {exp}',
      dsFor: 'za {child}: oznaka {tag}',
      dsNone: 'nema zapisa DS za {child}',
      proofYes: 'dokaz nepostojanja: potpisan',
      proofNo: 'dokaz nepostojanja: nema',
      answerTitle: 'Odgovor',
      tamperedTag: 'promijenjeno na putu',
      expiredTag: 'isteklo',

      // links between zones
      linkWait: 'karika čeka provjeru',
      linkOk: 'karika vrijedi',
      linkBroken: 'karika je pukla',
      linkNone: 'nema karike: nezaštićeno',
      linkOff: 'nije provjereno',
      signsAnswer: 'ZSK potpisuje odgovor',

      // checks
      checksTitle: 'Provjere',
      kAnchor: 'Sidro povjerenja = KSK korijena?',
      kDnskeyRoot: 'KSK je potpisao skup DNSKEY',
      kDs: 'DS za {child}: postoji i potpisan ZSK-om?',
      kDnskeyChild: 'DS odgovara KSK-u, a KSK je potpisao DNSKEY?',
      kAnswer: 'RRSIG odgovora: ZSK i vrijeme valjanosti?',
      rPass: 'prolazi',
      rFail: 'ne prolazi',
      rInsecure: 'nezaštićeno',
      rWait: 'čeka',
      rOff: 'nije provjereno',
      why_expired: 'potpis je istekao',
      'why_not-yet-valid': 'potpis još ne vrijedi',
      'why_sig-invalid': 'potpis se ne slaže s podacima',
      'why_unknown-key': 'potpisao nepoznat ključ',
      'why_no-matching-key': 'nijedan KSK ne odgovara DS-u',
      'why_anchor-mismatch': 'KSK ne odgovara sidru',
      'why_no-denial-proof': 'nema DS-a ni dokaza',
      'why_no-ds': 'nema DS-a, dokazano',

      // params, presets, legend
      tamper: 'Odgovor promijenjen na putu',
      tamperHint: 'Tipka T. Mijenja se jedan bajt adrese.',
      keyTamper: 'Promijeni odgovor na putu',
      expireSig: 'Potpis odgovora istekao',
      removeDs: 'hr. bez DS-a za grafo.hr',
      dsProof: 'Odsutnost DS-a dokazana',
      dsProofOff: 'Vrijedi samo kad nema zapisa DS.',
      dsMismatch: 'Zapis DS za grafo.hr',
      dsMatch: 'odgovara',
      dsRolled: 'stari, nakon zamjene KSK-a',
      dsMismatchOff: 'Nema zapisa DS za usporedbu.',
      pSecure: 'Cijeli lanac vrijedi',
      pTampered: 'Promijenjen odgovor',
      pExpired: 'Istekao potpis',
      pUnsigned: 'Nepotpisana zona',
      pRollover: 'Zamjena KSK-a, stari DS',
      legKsk: 'KSK, potpisuje ključeve',
      legZsk: 'ZSK, potpisuje zonu',
      legPass: 'prolazi',
      legFail: 'ne prolazi',
      legInsecure: 'nezaštićeno',
      legChanged: 'provjereno u ovom koraku',

      // captions
      c0: 'Rezolver koji provjerava traži {q} i uz zapise dobiva njihove potpise. Vjeruje samo jednom ključu, a to je [[trust anchor]]: ključ KSK korijena s oznakom {tag}. Pritisni → za prvu provjeru.',
      cAnchor: 'Provjera 1: skup DNSKEY korijena sadrži KSK s oznakom {tag}, isti ključ kao [[=trust anchor]]. Lanac počinje ovdje; iznad korijena ne provjerava se ništa.',
      cAnchorFail: 'Provjera 1: nijedan KSK korijena ne odgovara sidru ({tag}). Lanac nema početka: neispravno, klijent dobiva SERVFAIL.',
      cDnskeyRoot: 'Provjera 2: skup DNSKEY korijena (KSK {ksk} i ZSK {zsk}) potpisan je ključem KSK {ksk}, a potpis vrijedi do {exp}. Sad rezolver vjeruje i ključu ZSK korijena.',
      cDs: 'Provjera {n}: zona {parent} objavljuje zapis DS za {child} (oznaka ključa {tag}), a skup DS potpisan je ključem ZSK zone {parent} ({zsk}). Zapis DS je vjerodostojan.',
      cDsInsecure: 'Provjera {n}: zona {parent} nema zapis DS za {child}, a potpisani dokaz nepostojanja to potvrđuje. Delegacija je nezaštićena, što nije pogreška: rezolver vraća {addr} bez zastavice AD.',
      cDsInsecureTampered: 'Promijenjena adresa stiže do klijenta: nepotpisanu zonu DNSSEC ne štiti.',
      cDsNoProof: 'Provjera {n}: zona {parent} nema zapis DS za {child}, a dokaza nepostojanja nema. DS je mogao ukloniti napadač, pa to nije nezaštićena zona nego neispravan odgovor: klijent dobiva SERVFAIL.',
      cDnskeyChild: 'Provjera {n}: zapis DS u zoni {parent} odgovara ključu KSK zone {child} (oznaka {tag}), a skup DS potpisan je ključem ZSK zone {parent} ({zsk}). Taj KSK potpisao je skup DNSKEY. Karika vrijedi.',
      cDnskeyMismatch: 'Provjera {n}: zapis DS u zoni {parent} i dalje nosi oznaku {old}, a zona {child} sad ima KSK {tag}. Nijedan ključ ne odgovara zapisu DS: karika je pukla, cijela zona {child} je neispravna i svako ime u njoj dobiva SERVFAIL.',
      cFail: 'Provjera {n} ne prolazi: {why}. Neispravno: klijent dobiva SERVFAIL.',
      cAnswer: 'Provjera 7: potpis RRSIG nad {rr} provjeren je ključem ZSK zone {zone} ({zsk}) i vrijedi do {exp}. Svih sedam provjera prolazi: sigurno, rezolver postavlja zastavicu AD i vraća {addr}.',
      cAnswerTampered: 'Provjera 7: odgovor je promijenjen na putu ({addr}), pa se potpis RRSIG više ne slaže s podacima. Provjere 1–6 i dalje vrijede: prekinuta je točno jedna karika. Neispravno: klijent dobiva SERVFAIL, a ne lažnu adresu.',
      cAnswerExpiredTampered: 'Provjera 7: potpis RRSIG nad odgovorom istekao je {exp}, a sat rezolvera pokazuje {now}. Vrijeme se provjerava prije samog potpisa, pa je razlog istek, iako je odgovor i promijenjen: klijent dobiva SERVFAIL.',
      cAnswerExpired: 'Provjera 7: potpis RRSIG nad odgovorom istekao je {exp}, a sat rezolvera pokazuje {now}. Podaci nisu mijenjani, a odgovor je ipak neispravan: klijent dobiva SERVFAIL.',

      explain: '<p>DNSSEC ne skriva ništa: zapisi putuju otvoreno, ali uz svaki skup zapisa stoji <em lang="en">signature</em> ' +
        '(potpis), zapis RRSIG. <em lang="en">Validating resolver</em> (rezolver koji provjerava) vjeruje samo jednom ključu koji ' +
        'ima unaprijed: [[trust anchor]], ključu KSK korijena.</p>' +
        '<p>Zona obično ima dva ključa; neke zone imaju jedan ključ za oboje. <em lang="en">Key signing key</em> (ključ za potpisivanje ključeva, KSK) potpisuje samo ' +
        'skup DNSKEY svoje zone; <em lang="en">zone signing key</em> (ključ za potpisivanje zone, ZSK) potpisuje sve ostale ' +
        'zapise. Roditelj jamči za dijete zapisom DS, sažetkom djetetova ključa KSK, a skup DS potpisuje svojim ključem ZSK. ' +
        'Tako nastaje <em lang="en">chain of trust</em> (lanac povjerenja): sidro → DNSKEY korijena → DS za hr. → DNSKEY zone ' +
        'hr. → DS za grafo.hr → DNSKEY zone grafo.hr → RRSIG odgovora.</p>' +
        '<p>Potpis vrijedi samo od početka do isteka, po satu rezolvera. Ako ijedna provjera ne prođe, odgovor je ' +
        '<em lang="en">bogus</em> (neispravan): klijent ne dobiva upozorenje, nego SERVFAIL bez podataka. Zona za koju roditelj dokazano ' +
        'nema DS je <em lang="en">insecure</em> (nezaštićena). To nije pogreška: odgovor stiže, samo bez zastavice AD i bez ' +
        'zaštite. DS koji nedostaje bez potpisanog dokaza ipak je neispravan, jer bi ga inače napadač mogao samo ukloniti.</p>' +
        '<p>Pri zamjeni ključa KSK roditelj mora objaviti novi DS dok stari ključ još potpisuje; zaboravljeni stari DS ' +
        'ruši cijelu zonu.</p>'
    },
    en: {
      stage: 'The DNSSEC chain of trust from the root to the answer',

      resTitle: 'Validating resolver',
      resAsks: 'asks',
      anchorLabel: 'trust anchor',
      clockLabel: 'resolver clock',
      verdictTitle: 'Verdict',
      vPending: 'validating',
      vSecure: 'secure',
      vBogus: 'bogus',
      vInsecure: 'insecure',
      clientGets: 'The client gets',
      noAd: 'no AD',
      noData: 'no data',
      checksDone: 'checks: {n} of {all}',

      zoneTitle: 'Zone',
      sigBy: 'by {tag}, valid until {exp}',
      dsFor: 'for {child}: key tag {tag}',
      dsNone: 'no DS record for {child}',
      proofYes: 'denial of existence: signed',
      proofNo: 'denial of existence: none',
      answerTitle: 'Answer',
      tamperedTag: 'changed in transit',
      expiredTag: 'expired',

      linkWait: 'link not checked yet',
      linkOk: 'the link holds',
      linkBroken: 'the link is broken',
      linkNone: 'no link: insecure',
      linkOff: 'not checked',
      signsAnswer: 'the ZSK signs the answer',

      checksTitle: 'Checks',
      kAnchor: 'Trust anchor = root KSK?',
      kDnskeyRoot: 'The KSK signed the DNSKEY set?',
      kDs: 'DS for {child}: present, signed by the ZSK?',
      kDnskeyChild: 'DS matches the KSK, which signed DNSKEY?',
      kAnswer: 'Answer RRSIG: ZSK and validity period?',
      rPass: 'passes',
      rFail: 'fails',
      rInsecure: 'insecure',
      rWait: 'waiting',
      rOff: 'not checked',
      why_expired: 'the signature expired',
      'why_not-yet-valid': 'the signature is not valid yet',
      'why_sig-invalid': 'the signature does not match the data',
      'why_unknown-key': 'signed by an unknown key',
      'why_no-matching-key': 'no KSK matches the DS',
      'why_anchor-mismatch': 'the KSK does not match the anchor',
      'why_no-denial-proof': 'no DS and no proof',
      'why_no-ds': 'no DS, proven',

      tamper: 'Answer changed in transit',
      tamperHint: 'Key T. One byte of the address changes.',
      keyTamper: 'Change the answer in transit',
      expireSig: 'Answer signature expired',
      removeDs: 'hr. publishes no DS for grafo.hr',
      dsProof: 'Absence of the DS proven',
      dsProofOff: 'Applies only when there is no DS record.',
      dsMismatch: 'The DS record for grafo.hr',
      dsMatch: 'matches',
      dsRolled: 'stale, after a KSK rollover',
      dsMismatchOff: 'There is no DS record to compare.',
      pSecure: 'The whole chain holds',
      pTampered: 'Tampered answer',
      pExpired: 'Expired signature',
      pUnsigned: 'Unsigned child zone',
      pRollover: 'KSK rollover, stale DS',
      legKsk: 'KSK, signs keys',
      legZsk: 'ZSK, signs the zone',
      legPass: 'passes',
      legFail: 'fails',
      legInsecure: 'insecure',
      legChanged: 'checked in this step',

      c0: 'The validating resolver asks for {q} and receives the records with their signatures. It trusts only its [[trust anchor]]: the root KSK with key tag {tag}. Press → for the first check.',
      cAnchor: 'Check 1: the root\'s DNSKEY set contains the KSK with key tag {tag}, the same key as the [[=trust anchor]]. The chain starts here; nothing above the root is checked.',
      cAnchorFail: 'Check 1: no root KSK matches the anchor ({tag}). The chain has no start: bogus, the client gets SERVFAIL.',
      cDnskeyRoot: 'Check 2: the root\'s DNSKEY set (KSK {ksk} and ZSK {zsk}) is signed by KSK {ksk}, and the signature is valid until {exp}. Now the resolver trusts the root\'s ZSK too.',
      cDs: 'Check {n}: zone {parent} publishes a DS record for {child} (key tag {tag}), and the DS set is signed by the ZSK of zone {parent} ({zsk}). The DS record is authentic.',
      cDsInsecure: 'Check {n}: zone {parent} has no DS record for {child}, and a signed denial of existence proves it. The delegation is insecure, which is not an error: the resolver returns {addr} without the AD flag.',
      cDsInsecureTampered: 'The changed address reaches the client: DNSSEC does not protect an unsigned zone.',
      cDsNoProof: 'Check {n}: zone {parent} has no DS record for {child}, and there is no proof of its absence. An attacker could have removed the DS, so this is not an unsigned zone but a bogus answer: the client gets SERVFAIL.',
      cDnskeyChild: 'Check {n}: the DS record in zone {parent} matches the KSK of {child} (key tag {tag}), and the DS set is signed by the ZSK of zone {parent} ({zsk}). That KSK signed the DNSKEY set. The link holds.',
      cDnskeyMismatch: 'Check {n}: the DS record in {parent} still names key tag {old}, but {child} now has KSK {tag}. No key matches the DS: the link is broken, the whole zone {child} is bogus and every name in it gets SERVFAIL.',
      cFail: 'Check {n} fails: {why}. Bogus: the client gets SERVFAIL.',
      cAnswer: 'Check 7: the RRSIG over {rr} verifies with {zone}\'s ZSK ({zsk}) and is valid until {exp}. All seven checks pass: secure, the resolver sets the AD flag and returns {addr}.',
      cAnswerTampered: 'Check 7: the answer was changed in transit ({addr}), so the RRSIG no longer matches the data. Checks 1–6 still hold: exactly one link is broken. Bogus: the client gets SERVFAIL, not the forged address.',
      cAnswerExpiredTampered: 'Check 7: the RRSIG over the answer expired on {exp}, and the resolver\'s clock says {now}. The times are checked before the signature itself, so expiry is the reason, although the answer was changed too: the client gets SERVFAIL.',
      cAnswerExpired: 'Check 7: the RRSIG over the answer expired on {exp}, and the resolver\'s clock says {now}. No data was changed, yet the answer is bogus: the client gets SERVFAIL.',

      explain: '<p>DNSSEC hides nothing: the records travel in the clear, but every record set carries a signature, an RRSIG ' +
        'record. A validating resolver trusts only one key it holds in advance: the [[trust anchor]], the root\'s KSK.</p>' +
        '<p>A zone usually has two keys; some zones use one key for both. The key signing key (KSK) signs only its zone\'s DNSKEY set; the zone signing key (ZSK) ' +
        'signs all the other records. A parent vouches for its child with a DS record, a digest of the child\'s KSK, and ' +
        'signs the DS set with its own ZSK. That makes the chain of trust: anchor → root DNSKEY → DS for hr. → hr. DNSKEY → ' +
        'DS for grafo.hr → grafo.hr DNSKEY → the answer\'s RRSIG.</p>' +
        '<p>A signature is valid only from its inception to its expiration, by the resolver\'s clock. If any check fails, ' +
        'the answer is bogus: the client gets no warning, just SERVFAIL and no data. A zone whose parent provably has no DS ' +
        'for it is insecure. That is not an error: the answer arrives, only without the AD flag and without protection. A ' +
        'missing DS without a signed proof is still bogus, or an attacker could simply remove it.</p>' +
        '<p>During a KSK rollover the parent must publish the new DS while the old key still signs; a forgotten stale DS ' +
        'takes the whole zone down.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
