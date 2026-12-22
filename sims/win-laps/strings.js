/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-laps, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). In captions, *term* is an
   English term in italics (the page turns it into <em lang="en">); the terms are not in kit/glossary.js yet, so the
   pairs are written out here (NOTES.md, "Term pairs"). Machine names, account names and password fingerprints are
   data, written by the page with translate="no". */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Red radnih stanica i imenik na kontroleru domene, s lokalnom administratorskom lozinkom svakog stroja',

      dirTitle: 'imenik (AD)',
      dirRole: 'kontroler domene',
      dirEmpty: 'Lokalne lozinke nisu u imeniku: svaki ih stroj čuva sam.',
      colMachine: 'stroj',
      colPassword: 'lozinka',
      colExpires: 'istječe',
      colReaders: 'smije čitati',
      dayN: 'dan {d}',
      today: 'danas: dan {d}',
      readTitle: 'Zahtjev za lozinkom',
      readNone: 'nitko još nije tražio lozinku',
      readAsk: '{who} traži lozinku za {node}',
      readAllowed: '✓ dopušteno',
      readDenied: '✕ odbijeno',
      auditTitle: 'Revizijski zapis',
      auditAllowed: '{who} pročitao lozinku za {node}',
      auditDenied: '{who} odbijen za {node}',

      roleWs: 'radna stanica',
      roleLaptop: 'prijenosno računalo',
      localAdmin: 'lokalni Administrator',
      notShown: '—',
      tagShared: 'ista',
      tagLaps: 'LAPS',
      expiresOn: 'istječe dan {d}',
      badgeBreached: 'probijen',
      badgeReach: 'dosegnut',
      badgeOverdue: 'zakasnio',
      badgeAway: 'izvan mreže',
      cachedLabel: 'u memoriji:',
      refusedShort: 'prijava odbijena:',
      refusedLabel: '{who}: prijavu je odbilo raslojavanje',

      sideTitle: 'Napadač',
      sideNone: 'još nijedan stroj nije probijen',
      sideAt: 'probijen: {node}',
      knownTitle: 'Poznate vjerodajnice',
      knownNone: 'još nijedna',
      credLocal: 'lokalni Administrator ({node})',
      opens: 'otvara:',
      opensNothing: 'više nigdje',
      meterTitle: 'Doseg jednog proboja',
      meterCount: 'doseže {n} od {total} strojeva',
      meterDc: '+ kontroler domene',
      meterStill: '{node} je i dalje probijen: promjena lozinke ne čisti stroj, nego samo obezvređuje procurjelu.',
      meterOverdue: '{node}: lozinka je istekla, ali nije promijenjena (zakasnio)',
      resultsTitle: 'Usporedba',
      resultShared: 'bez LAPS-a',
      resultLaps: 'uz LAPS',
      resultLapsDa: 'uz LAPS + domenski admin',
      resultDc: '{n} + DC',

      laps: 'LAPS',
      rotationDays: 'Rok lozinke',
      days: ['{n} dan', '{n} dana', '{n} dana'],
      breachMachine: 'Probijeni stroj',
      daCached: 'Domenski admin na stroju',
      tieringOn: 'Slojevi ovlasti',
      rotation: 'Vrijeme do isteka',
      reader: 'Tko traži lozinku',
      readerNone: 'nitko',
      readerAdmin: 'ovlašteni admin',
      readerUser: 'drugi korisnik',

      presetShared: 'Ista lozinka',
      presetSharedHint: 'Bez LAPS-a: jedan proboj, pet strojeva.',
      presetLapsOn: 'Uz LAPS',
      presetLapsOnHint: 'Isti proboj, a zatim isti uz LAPS: pet naspram jednog.',
      presetRotation: 'Rotacija',
      presetRotationHint: 'Na dan isteka procurjela lozinka više ne vrijedi.',
      presetRead: 'Tko čita',
      presetReadHint: 'Ovlašteni administrator čita lozinku iz imenika.',
      presetDenied: 'Odbijen',
      presetDeniedHint: 'Drugi korisnik traži lozinku i ne dobiva je.',
      presetNotEnough: 'LAPS nije sve',
      presetNotEnoughHint: 'Domenski administrator ostavio je vjerodajnicu na probijenom stroju.',

      legendShared: 'ista lozinka',
      legendOwn: 'vlastita lozinka',
      legendCred: 'domenski admin',
      legendExpiry: 'istek',
      legendStore: 'imenik',
      legendAllowed: 'dopušteno',
      legendDenied: 'odbijeno',
      legendReach: 'dosegnut',
      legendBreached: 'probijen',
      legendChanged: 'promjena',

      capStart: 'Pet strojeva u domeni. Pritisni → za prvi korak.',
      capStep: 'Korak {n}:',
      capBaseline: 'Svaki stroj ima račun *local administrator* (lokalni administrator), s lozinkom.',
      capCompare: 'Bez LAPS-a sve su lozinke iste: strojevi su nastali iz iste slike sustava. Usporedi otiske: svih {n} je jednako.',
      capBreach: 'Stroj {node} je probijen. Kako, nije tema ove simulacije.',
      capKnown: 'Lozinka lokalnog administratora stroja {node} sada je poznata napadaču.',
      capReach: 'Ista lokalna administratorska lozinka na svima: jedan proboj vrijedi na svakom stroju.',
      capLapsOn: 'Uključen je LAPS: svaki stroj dobiva svoju nasumičnu lozinku, sprema je u imenik, a lozinka vrijedi {d}.',
      capBreachAgain: 'Isti stroj, {node}, probijen je ponovno. Napadač zna njegovu lozinku.',
      capReachAgain: 'Uz LAPS svaki stroj ima svoju lozinku: isti proboj doseže samo taj jedan stroj.',
      capCachedYes: 'Ali na stroju {node} prijavio se domenski administrator: njegova vjerodajnica vrijedi svuda, i na kontroleru domene. LAPS štiti samo lokalni račun; potrebni su slojevi ovlasti.',
      capCachedNo: 'Domenski administrator htio se prijaviti na {node}, ali slojevi ovlasti to ne dopuštaju: na stroju nema njegove vjerodajnice, doseg ostaje jedan stroj.',
      capRotate: 'Dan {d}: lozinke su istekle i promijenjene. Procurjela lozinka za {node} više nigdje ne vrijedi.',
      capRotateOverdue: 'Dan {d}: lozinke su istekle. {node} je bio izvan mreže i još nije promijenio lozinku: stara i dalje vrijedi dok je ne promijeni.',
      capRotateDa: 'Dan {d}: lokalne lozinke su istekle, ali vjerodajnica domenskog administratora ne mijenja se s njima: doseg ostaje isti.',
      capReadAllowed: '{who} ima pravo čitanja: dobiva trenutačnu lozinku za {node}. Uz uključenu reviziju čitanje je zapisano.',
      capReadDenied: '{who} nema pravo čitanja: imenik ne vraća lozinku za {node}, kao da je nema. Uz uključenu reviziju neuspjeha zapisan je i pokušaj.',

      explain: '<p>Bez LAPS-a lokalni administratorski račun na svim strojevima često ima istu lozinku, jer svi nastaju iz ' +
        'iste slike sustava. Tko probije jedan stroj, zna lozinku koja vrijedi na svima: to je put za <em lang="en">lateral ' +
        'movement</em> (bočno kretanje).</p>' +
        '<p><abbr title="Local Administrator Password Solution">LAPS</abbr> svakom stroju daje nasumičnu ' +
        '<em lang="en">unique password</em> (jedinstvenu lozinku) i sprema je u imenik (AD). Proboj jednog stroja doseže samo ' +
        'taj stroj: to je <em lang="en">containment</em> (ograničavanje štete). Lozinka se mijenja kad istekne (zadano ' +
        'nakon 30 dana) i nakon što je netko upotrijebi; to je <em lang="en">password rotation</em> (rotacija lozinke), ' +
        'pa procurjela vrijednost ne vrijedi zauvijek.</p>' +
        '<p>Lozinku iz imenika smiju pročitati samo imenovani, ovlašteni računi po načelu <em lang="en">least ' +
        'privilege</em> (najmanja ovlast). Članovi grupe Domain Admins imaju to pravo unaprijed. Čitanja se zapisuju tek kad se za OU uključi ' +
        'revizija, a odbijeni pokušaji uz reviziju neuspjeha.</p>' +
        '<p><b>Česte zablude.</b> „LAPS šifrira lozinku pa je nitko ne može pročitati”: ovlašteni je mogu pročitati, tako je ' +
        'zamišljeno. „LAPS zaustavlja svako bočno kretanje”: uklanja samo put kroz zajedničku lokalnu lozinku, ne i ' +
        '<em lang="en">credential reuse</em> (ponovnu uporabu vjerodajnice) domenskog administratora koja je ostala u memoriji; za to ' +
        'trebaju slojevi ovlasti. „Jedna jaka zajednička lozinka je dovoljna”: problem je što je zajednička, a ne što je slaba.</p>'
    },
    en: {
      stage: 'A row of workstations and the directory on the domain controller, with each machine\'s local administrator password',

      dirTitle: 'directory (AD)',
      dirRole: 'domain controller',
      dirEmpty: 'No local passwords in the directory: each machine keeps its own.',
      colMachine: 'machine',
      colPassword: 'password',
      colExpires: 'expires',
      colReaders: 'may read',
      dayN: 'day {d}',
      today: 'today: day {d}',
      readTitle: 'Password request',
      readNone: 'no one has asked for a password yet',
      readAsk: '{who} asks for the password of {node}',
      readAllowed: '✓ allowed',
      readDenied: '✕ denied',
      auditTitle: 'Audit log',
      auditAllowed: '{who} read the password of {node}',
      auditDenied: '{who} denied for {node}',

      roleWs: 'workstation',
      roleLaptop: 'laptop',
      localAdmin: 'local Administrator',
      notShown: '—',
      tagShared: 'same',
      tagLaps: 'LAPS',
      expiresOn: 'expires day {d}',
      badgeBreached: 'breached',
      badgeReach: 'reachable',
      badgeOverdue: 'overdue',
      badgeAway: 'off the network',
      cachedLabel: 'in memory:',
      refusedShort: 'logon refused:',
      refusedLabel: '{who}: logon refused by tiering',

      sideTitle: 'Attacker',
      sideNone: 'no machine breached yet',
      sideAt: 'breached: {node}',
      knownTitle: 'Known credentials',
      knownNone: 'none yet',
      credLocal: 'local Administrator ({node})',
      opens: 'opens:',
      opensNothing: 'nowhere any more',
      meterTitle: 'Reach of one breach',
      meterCount: 'reaches {n} of {total} machines',
      meterDc: '+ the domain controller',
      meterStill: '{node} is still breached: a new password does not clean the machine, it only makes the leaked one useless.',
      meterOverdue: '{node}: the password has expired but not changed (overdue)',
      resultsTitle: 'Comparison',
      resultShared: 'without LAPS',
      resultLaps: 'with LAPS',
      resultLapsDa: 'with LAPS + Domain Admin',
      resultDc: '{n} + DC',

      laps: 'LAPS',
      rotationDays: 'Password age',
      days: ['{n} day', '{n} days'],
      breachMachine: 'Breached machine',
      daCached: 'Domain Admin logged on',
      tieringOn: 'Tiering',
      rotation: 'Time passes to expiry',
      reader: 'Who asks for the password',
      readerNone: 'no one',
      readerAdmin: 'authorized admin',
      readerUser: 'other user',

      presetShared: 'One password',
      presetSharedHint: 'Without LAPS: one breach, five machines.',
      presetLapsOn: 'With LAPS',
      presetLapsOnHint: 'The same breach, then the same with LAPS: five against one.',
      presetRotation: 'Rotation',
      presetRotationHint: 'On the expiry day the leaked password stops working.',
      presetRead: 'Who may read',
      presetReadHint: 'An authorized admin reads the password from the directory.',
      presetDenied: 'Denied',
      presetDeniedHint: 'Another user asks for the password and does not get it.',
      presetNotEnough: 'Not enough',
      presetNotEnoughHint: 'A Domain Admin left a credential on the breached machine.',

      legendShared: 'same password',
      legendOwn: 'own password',
      legendCred: 'Domain Admin',
      legendExpiry: 'expiry',
      legendStore: 'directory',
      legendAllowed: 'allowed',
      legendDenied: 'denied',
      legendReach: 'reachable',
      legendBreached: 'breached',
      legendChanged: 'changed',

      capStart: 'Five machines in a domain. Press → for the first step.',
      capStep: 'Step {n}:',
      capBaseline: 'Every machine has a *local administrator* account, with a password.',
      capCompare: 'Without LAPS every password is the same: the machines were built from one system image. Compare the fingerprints: all {n} match.',
      capBreach: 'Machine {node} is breached. How is not the subject of this simulation.',
      capKnown: 'The local administrator password of {node} is now known to the attacker.',
      capReach: 'The same local administrator password everywhere: one breach is valid on every machine.',
      capLapsOn: 'LAPS is on: each machine gets its own random password and stores it in the directory; the password is valid for {d}.',
      capBreachAgain: 'The same machine, {node}, is breached again. The attacker knows its password.',
      capReachAgain: 'With LAPS each machine has its own password: the same breach reaches only that one machine.',
      capCachedYes: 'But a Domain Admin had logged on to {node}: that credential is valid everywhere, the domain controller included. LAPS protects only the local account; tiering is needed.',
      capCachedNo: 'A Domain Admin wanted to log on to {node}, but tiering does not allow it: no credential of theirs is on the machine, and the reach stays one machine.',
      capRotate: 'Day {d}: the passwords have expired and changed. The leaked password of {node} works nowhere any more.',
      capRotateOverdue: 'Day {d}: the passwords have expired. {node} was off the network and has not changed its password yet: the old one stays valid until it does.',
      capRotateDa: 'Day {d}: the local passwords have expired, but the Domain Admin\'s credential does not change with them: the reach stays the same.',
      capReadAllowed: '{who} has the read right: they get the current password of {node}. With auditing on, the read is logged.',
      capReadDenied: '{who} has no read right: the directory returns no password for {node}, as if none were stored. With failure auditing on, the attempt is logged too.',

      explain: '<p>Without LAPS the local administrator account often has the same password on every machine, because they ' +
        'were all built from one system image. Whoever breaches one machine knows a password that works on all of them: ' +
        'the path for <em>lateral movement</em>.</p>' +
        '<p><abbr title="Local Administrator Password Solution">LAPS</abbr> gives each machine a <em>unique</em> random ' +
        'password and stores it in the directory (AD). A breach of one machine reaches only that machine: ' +
        '<em>containment</em>. The password changes when it expires (after 30 days by default) and after someone uses ' +
        'it; this <em>password rotation</em> means a leaked value does not work for ever.</p>' +
        '<p>Only named, authorized accounts may read a password from the directory (<em>least privilege</em>). ' +
        'Members of Domain Admins have this right by default. Reads are logged only once auditing is switched on for the OU, ' +
        'and refused attempts only with failure auditing.</p>' +
        '<p><b>Common misconceptions.</b> "LAPS encrypts the password so no one can read it": authorized accounts can, by ' +
        'design. "LAPS stops all lateral movement": it removes the shared local password path, not the ' +
        '<em>credential reuse</em> of a Domain Admin left in memory; that needs tiering. "One strong shared password is ' +
        'fine": the problem is that it is shared, not that it is weak.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
