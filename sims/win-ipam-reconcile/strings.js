/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-ipam-reconcile, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). *word* is an English term in
   italics on the Croatian page (the page's rich() turns it into <em lang="en">). Terms missing from kit/glossary.js
   are written out (NOTES.md, "Term pairs").
   Addresses, host and server names, record types (A, PTR) and times are data: the page writes them with
   translate="no". */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'IPAM, DHCP i DNS za raspon 10.0.10.0/24, red po red, korak po korak',

      // top bar
      clock: 'vrijeme',
      day: 'dan {d}',
      lastRun: 'IPAM prikupio u',
      nextRun: 'sljedeće u',
      inUse: 'IPAM: zauzeto',
      dirSrv: 'usklađivanje: poslužitelj → IPAM',
      dirIpam: 'usklađivanje: IPAM → poslužitelj',

      // table
      thAddr: 'adresa',
      thIpam: 'IPAM bilježi',
      thCheck: 'usporedba',
      thDhcp: 'DHCP poslužitelji',
      thDns: 'DNS',
      thNet: 'na mreži',
      secRanges: 'rasponi',
      secAddrs: 'adrese',
      rangeOf: 'opseg na',
      excl: 'isključeno',
      noScope: 'DHCP2: nema opsega u ovom rasponu',
      static: 'statička',
      reserved: 'rezervirana',
      notInIpam: 'nema zapisa',
      chkDns: 'DNS',
      chkRes: 'rezervacija',
      chkRange: 'raspon',
      consistent: 'slaže se',
      mismatch: 'neslaganje',
      notfound: 'nije nađeno',
      overlap: 'preklapanje',
      pending: 'još nije prikupljeno',
      resv: 'rezervacija',
      lease: 'zakup',
      leaseOld: 'zakup istekao, zadnji put dan {d}',
      staleMark: 'zastarjela',
      up: 'odgovara',
      retired: 'povučen',
      nobody: 'nitko',
      twoDevices: 'dvije naprave',
      none: '–',

      // params
      pAction: 'Promjena izvan IPAM-a',
      actReservation: 'Rezervacija',
      actDns: 'A zapis',
      actOverlap: 'Novi opseg',
      actRetire: 'Povučen pisač',
      pIpamToo: 'I IPAM daje .45 (SRV-7)',
      pDir: 'Usklađivanje (izvor istine)',
      dirServer: 'poslužitelj → IPAM',
      dirIpamShort: 'IPAM → poslužitelj',
      pDirRetire: 'Nema neslaganja koje bi se uskladilo',
      bCollect: 'Prikupi podatke odmah',
      bCollectHint: 'Administrator pokreće prikupljanje čim završi trenutni korak',
      bCollectDone: 'Već zatraženo',

      // presets
      presetOutside: 'Promjena izvan IPAM-a',
      presetOutsideHint: 'Rezervacija dodana izravno na DHCP1; IPAM je vidi tek u 12:00',
      presetDns: 'DNS neslaganje',
      presetDnsHint: 'prn-2 ručno premješten na .21; usklađivanje IPAM → DNS vraća .20',
      presetOverlap: 'Preklapajući opsezi',
      presetOverlapHint: 'DHCP2 dijeli .100–.150 unutar opsega DHCP1; dvije naprave dobiju istu adresu',
      presetStale: 'Zastarjela rezervacija',
      presetStaleHint: 'Pisač PRN-9 povučen; rezervacija .30 ostaje i nitko je ne označava',
      presetWrong: 'Krivi smjer',
      presetWrongHint: 'Isto DNS neslaganje, usklađeno poslužitelj → IPAM: sve je ✓, pisač nedostupan',
      presetBoth: 'Obje strane promijenjene',
      presetBothHint: 'DHCP1 rezervira .45, a IPAM je daje drugome: IPAM ne mijenja ništa dok administrator ne odabere',

      // legend
      legStatus: '✓ slaže se · ≠ neslaganje · ? nije nađeno',
      legOverlap: '⧉ preklapanje',
      legPending: '⌛ još nije prikupljeno',
      legStale: '∅ zastarjela rezervacija',
      legChanged: 'promijenjeno u ovom koraku',

      and: ' i ',
      listSep: ', ',

      // captions
      capStart: '{time}. U {last} IPAM je prikupio podatke s DHCP i DNS poslužitelja i sve se slagalo. Sljedeće prikupljanje je u {next}. Ono što se u međuvremenu promijeni izravno na poslužiteljima, IPAM ne vidi.',
      capChangeReservation: '{time}: tehničar izravno na DHCP1 dodaje rezervaciju {ip} za kameru CAM-1.',
      capChangeReservation2: 'Rezervacija je dodana izravno na DHCP1. IPAM to ne zna sve do sljedećeg prikupljanja podataka u {next}.',
      capChangeDns: '{time}: netko na DNS poslužitelju ručno premješta zapise A i PTR za prn-2 na {ip}. Pisač je i dalje na {old}.',
      capChangeDns2: 'IPAM i dalje pokazuje ✓: zna samo ono što je prikupio u {last}.',
      capChangeOverlap: '{time}: administrator izravno na DHCP2 stvara opseg {range}, a DHCP1 već dijeli adrese od .50 do .200. Nisu u odnosu *failover* (preuzimanje), pa svaki dijeli adrese ne znajući za drugoga.',
      capChangeRetire: '{time}: pisač PRN-9 je isključen i povučen. Nitko ne dira DHCP, DNS ni IPAM: rezervacija {ip} i zapisi A i PTR ostaju.',
      capLeaseReservation: '{time}: CAM-1 dobiva svoju rezerviranu adresu {ip}, a DHCP1 upisuje njezino ime u DNS. Ni to IPAM još ne zna.',
      capLeaseOverlap: '{time}: DHCP2 daje {ip} računalu LAPTOP-B. DHCP1 je istu adresu već dao računalu LAPTOP-A: dvije naprave rade na istoj adresi. Provjera sukoba adresa na DHCP poslužitelju je po zadanom isključena.',
      capIpamEdit: '{time}: administrator u IPAM-u vidi da je {ip} slobodna i bilježi je kao statičku adresu za novi poslužitelj SRV-7. Rezervaciju na DHCP1 IPAM još ne vidi.',
      capPrintFail: '{time}: korisnik ispisuje na prn-2. DNS vraća {ip}, a na toj adresi nitko ne odgovara: ispis ne uspijeva. U IPAM-u je prn-2 i dalje ✓.',
      capPrintOk: '{time}: korisnik ponovno ispisuje na prn-2: DNS vraća {ip}, pisač odgovara.',
      capPrintOkNew: '{time}: korisnik ispisuje na prn-2: DNS vraća {ip}, pisač odgovara.',
      capPrintStillFailNew: '{time}: korisnik ispisuje na prn-2: DNS vraća {ip}, a tamo nitko ne odgovara. IPAM i DNS se slažu i sve je ✓, a pisač je po imenu nedostupan posvuda.',
      capPrintStillFail: '{time}: korisnik ponovno ispisuje na prn-2: DNS vraća {ip}, a tamo nitko ne odgovara. IPAM i DNS se slažu i sve je ✓, a pisač je po imenu nedostupan posvuda.',
      capDays: 'Prošlo je 60 dana. Ostali klijenti su obnovili zakupe; PRN-9 se zadnji put javio na dan 0, a njegov je zakup istekao nakon 8 dana. IPAM je prikupljao podatke svakih 6 sati, a usporedba ne pokazuje nijednu razliku.',
      capCollect: '{time}: *data collection* (prikupljanje podataka). IPAM čita DHCP i DNS poslužitelje, a stupac s usporedbom stavlja ih uz njegove zapise.',
      capCollectManual: '{time}: administrator ručno pokreće *data collection* (prikupljanje podataka). IPAM čita DHCP i DNS poslužitelje, a stupac s usporedbom stavlja ih uz njegove zapise.',
      capAddedRange: 'Opseg {range} na {srv} IPAM nema pa ga sam dodaje kao raspon.',
      capAddedAddr: 'Rezervaciju {ip} IPAM nema. Zakazana skripta administratora uvozi je kao rezerviranu adresu.',
      capFlag: '{ip}: {list}.',
      capFlagOverlap: 'Rasponi {a} i {b} se preklapaju: dva poslužitelja mogu dati istu adresu.',
      capBoth: '{ip} su od prošlog prikupljanja promijenili i IPAM i DHCP1. Usporedba pokazuje neslaganje, a IPAM ne mijenja ništa dok administrator ne odabere stranu.',
      capAllOk: 'Sve se slaže.',
      capUsed: ['IPAM broji {count} zauzetu adresu, i to {ip}.', 'IPAM broji {count} zauzete adrese, među njima i {ip}.', 'IPAM broji {count} zauzetih adresa, među njima i {ip}.'],
      capReconcile: '*Reconcile* (usklađivanje) ne zna što je točno: kopira jednu stranu na drugu, a stranu bira administrator.',
      capReconcileDir: '{time}: administrator usklađuje, smjer {dir}.',
      capRecDnsIpam: 'IPAM vraća zapise A i PTR za prn-2 na {ip}.',
      capRecDnsSrv: 'IPAM sad bilježi prn-2 na {ip}. Status je ✓, a krivu je promjenu upravo prihvatio kao točnu.',
      capRecResSrv: 'IPAM sad bilježi {ip} kao rezervaciju za cam-1. SRV-7 treba drugu adresu.',
      capRecResIpam: 'IPAM briše rezervaciju na DHCP1 i upisuje zapise A i PTR za srv-7. CAM-1 zadržava {ip} do isteka zakupa, a SRV-7 će doći na istu adresu.',
      capRecOverlap: 'Za *overlapping ranges* (preklapajući rasponi) nema što kopirati: IPAM i DHCP2 slažu se da oba opsega postoje. ⧉ ostaje; ispravak je odluka koji poslužitelj dijeli koje adrese.',
      capRecNothing: 'DNS nema zapisa za {ip} koji bi IPAM mogao kopirati: ? ostaje.',
      capRecWrote: 'IPAM upisuje zapise A i PTR za {host} na {ip}.',
      capCompare: ['{time}: administrator uspoređuje rezervacije s poviješću zakupa. MAC adresa rezervacije {ip} nije viđena {days} dan.', '{time}: administrator uspoređuje rezervacije s poviješću zakupa. MAC adresa rezervacije {ip} nije viđena {days} dana.', '{time}: administrator uspoređuje rezervacije s poviješću zakupa. MAC adresa rezervacije {ip} nije viđena {days} dana.'],
      capCompare2: 'To je *stale reservation* (zastarjela rezervacija). Stupac s usporedbom je ne označava jer se sve strane slažu: vidi se tek iz povijesti zakupa.',
      capCompareNone: '{time}: administrator uspoređuje rezervacije s poviješću zakupa: nijedna nije zastarjela.',

      explain:
        '<p><b>IPAM nije živ.</b> On je periodična kopija: podatke s DHCP i DNS poslužitelja prikuplja po rasporedu ' +
        '(ovdje svakih 6 sati). Promjena napravljena izravno na poslužitelju do sljedećeg prikupljanja za IPAM ne postoji, a IPAM ' +
        'pokazuje staro stanje kao da je točno.</p>' +
        '<p><b>Nakon prikupljanja.</b> Novi DHCP opseg IPAM sam dodaje kao raspon; pojedine adrese i rezervacije ne ' +
        'dodaje sam, nego ih uvozi skripta koju je administrator zakazao. Zapis koji već ima nikad ne ' +
        'mijenja prema poslužitelju, bez obzira na to koja ga je strana promijenila. Stupac s usporedbom je simulatorov: DNS ili rezervacija ' +
        '≠ (neslaganje) ili ? (nije nađeno), a rasponi koji se preklapaju ⧉.</p>' +
        '<p><b>Usklađivanje ne popravlja grešku.</b> Ono kopira jednu stranu na drugu, a koja je strana točna zna samo ' +
        'administrator. Smjer IPAM → poslužitelj poništava i ispravnu promjenu na poslužitelju. Smjer poslužitelj → IPAM ' +
        'upisuje i pogrešnu. Ovdje je to jedna radnja; u IPAM-u se radi ručno (izmjena zapisa, stvaranje rezervacije ili ' +
        'DNS zapisa), a nazivi statusa su simulatorovi.</p>' +
        '<p><b>Bez oznake ne znači bez problema.</b> Rezervacija povučenog uređaja slaže se svugdje i broji kao zauzeta. ' +
        'Vidi se tek kad administrator usporedi rezervacije s poviješću zakupa.</p>'
    },
    en: {
      stage: 'IPAM, DHCP and DNS for the range 10.0.10.0/24, row by row, step by step',

      clock: 'time',
      day: 'day {d}',
      lastRun: 'IPAM collected at',
      nextRun: 'next at',
      inUse: 'IPAM: in use',
      dirSrv: 'reconcile: server → IPAM',
      dirIpam: 'reconcile: IPAM → server',

      thAddr: 'address',
      thIpam: 'IPAM records',
      thCheck: 'comparison',
      thDhcp: 'DHCP servers',
      thDns: 'DNS',
      thNet: 'on the network',
      secRanges: 'ranges',
      secAddrs: 'addresses',
      rangeOf: 'scope on',
      excl: 'excluded',
      noScope: 'DHCP2: no scope in this range',
      static: 'static',
      reserved: 'reserved',
      notInIpam: 'no record',
      chkDns: 'DNS',
      chkRes: 'reservation',
      chkRange: 'range',
      consistent: 'consistent',
      mismatch: 'mismatch',
      notfound: 'not found',
      overlap: 'overlap',
      pending: 'not yet collected',
      resv: 'reservation',
      lease: 'lease',
      leaseOld: 'lease expired, last seen day {d}',
      staleMark: 'stale',
      up: 'answers',
      retired: 'retired',
      nobody: 'nobody',
      twoDevices: 'two devices',
      none: '–',

      pAction: 'Change outside IPAM',
      actReservation: 'Reservation',
      actDns: 'A record',
      actOverlap: 'New scope',
      actRetire: 'Retired printer',
      pIpamToo: 'IPAM gives .45 out too (SRV-7)',
      pDir: 'Reconcile (source of truth)',
      dirServer: 'server → IPAM',
      dirIpamShort: 'IPAM → server',
      pDirRetire: 'No mismatch to reconcile',
      bCollect: 'Run collection now',
      bCollectHint: 'The admin starts a collection run as soon as the current step is done',
      bCollectDone: 'Already requested',

      presetOutside: 'Change outside IPAM',
      presetOutsideHint: 'A reservation added directly on DHCP1; IPAM sees it only at 12:00',
      presetDns: 'DNS mismatch',
      presetDnsHint: 'prn-2 moved to .21 by hand; reconciling IPAM → DNS restores .20',
      presetOverlap: 'Overlapping scopes',
      presetOverlapHint: 'DHCP2 hands out .100–.150 inside DHCP1\'s scope; two devices get one address',
      presetStale: 'Stale reservation',
      presetStaleHint: 'Printer PRN-9 retired; reservation .30 stays and nothing flags it',
      presetWrong: 'Wrong direction',
      presetWrongHint: 'The same DNS mismatch, reconciled server → IPAM: all ✓, printer unreachable',
      presetBoth: 'Both sides changed',
      presetBothHint: 'DHCP1 reserves .45 and IPAM gives it to someone else: IPAM changes nothing until the admin picks',

      legStatus: '✓ consistent · ≠ mismatch · ? not found',
      legOverlap: '⧉ overlap',
      legPending: '⌛ not yet collected',
      legStale: '∅ stale reservation',
      legChanged: 'changed in this step',

      and: ' and ',
      listSep: ', ',

      capStart: '{time}. At {last} IPAM collected data from the DHCP and DNS servers and everything matched. The next collection is at {next}. Whatever changes directly on the servers in the meantime, IPAM does not see.',
      capChangeReservation: '{time}: a technician adds reservation {ip} for camera CAM-1 directly on DHCP1.',
      capChangeReservation2: 'The reservation was added directly on DHCP1. IPAM doesn\'t know until its next data collection at {next}.',
      capChangeDns: '{time}: someone moves prn-2\'s A and PTR records to {ip} by hand on the DNS server. The printer is still at {old}.',
      capChangeDns2: 'IPAM still shows ✓: it knows only what it collected at {last}.',
      capChangeOverlap: '{time}: an admin creates scope {range} directly on DHCP2, while DHCP1 already hands out .50 to .200. They are not in a failover relationship, so each hands out addresses without knowing about the other.',
      capChangeRetire: '{time}: printer PRN-9 is unplugged and retired. Nobody touches DHCP, DNS or IPAM: reservation {ip} and the A and PTR records stay.',
      capLeaseReservation: '{time}: CAM-1 takes its reserved address {ip}, and DHCP1 registers its name in DNS. IPAM doesn\'t know this either yet.',
      capLeaseOverlap: '{time}: DHCP2 gives {ip} to LAPTOP-B. DHCP1 had already given the same address to LAPTOP-A: two devices now work on one address. The DHCP server\'s address conflict detection is off by default.',
      capIpamEdit: '{time}: an admin sees in IPAM that {ip} is free and records it as a static address for the new server SRV-7. IPAM doesn\'t see the reservation on DHCP1 yet.',
      capPrintFail: '{time}: a user prints to prn-2. DNS answers {ip}, and nothing answers at that address: the print fails. In IPAM prn-2 is still ✓.',
      capPrintOk: '{time}: the user prints to prn-2 again: DNS answers {ip}, and the printer answers.',
      capPrintOkNew: '{time}: a user prints to prn-2: DNS answers {ip}, and the printer answers.',
      capPrintStillFailNew: '{time}: a user prints to prn-2: DNS answers {ip}, and nothing answers there. IPAM and DNS agree and everything is ✓, yet the printer is unreachable by name everywhere.',
      capPrintStillFail: '{time}: the user prints to prn-2 again: DNS answers {ip}, and nothing answers there. IPAM and DNS agree and everything is ✓, yet the printer is unreachable by name everywhere.',
      capDays: '60 days later. The other clients have renewed their leases; PRN-9 was last seen on day 0, and its lease expired after 8 days. IPAM collected every 6 hours, and the comparison shows no difference.',
      capCollect: '{time}: data collection. IPAM reads the DHCP and DNS servers; the comparison column sets them against its records.',
      capCollectManual: '{time}: the admin starts a data collection run by hand. IPAM reads the DHCP and DNS servers; the comparison column sets them against its records.',
      capAddedRange: 'IPAM has no record of scope {range} on {srv}, so it adds it as a range by itself.',
      capAddedAddr: 'IPAM has no record of reservation {ip}. The admin\'s scheduled script imports it as a reserved address.',
      capFlag: '{ip}: {list}.',
      capFlagOverlap: 'Ranges {a} and {b} overlap: two servers may hand out the same address.',
      capBoth: 'Both IPAM and DHCP1 changed {ip} since the last run. The comparison shows a mismatch, and IPAM changes nothing until the admin picks a side.',
      capAllOk: 'Everything is consistent.',
      capUsed: ['IPAM counts {count} address in use: {ip}.', 'IPAM counts {count} addresses in use, {ip} among them.'],
      capReconcile: 'Reconcile doesn\'t know which side is right: it copies one side onto the other, and the admin picks the side.',
      capReconcileDir: '{time}: the admin reconciles, direction {dir}.',
      capRecDnsIpam: 'IPAM puts prn-2\'s A and PTR records back to {ip}.',
      capRecDnsSrv: 'IPAM now records prn-2 at {ip}. The status is ✓, and it has just accepted the wrong change as correct.',
      capRecResSrv: 'IPAM now records {ip} as cam-1\'s reservation. SRV-7 needs another address.',
      capRecResIpam: 'IPAM deletes the reservation on DHCP1 and writes A and PTR records for srv-7. CAM-1 keeps {ip} until its lease runs out, and SRV-7 will come up on the same address.',
      capRecOverlap: 'Overlapping ranges have nothing to copy: IPAM and DHCP2 agree that both scopes exist. ⧉ stays; the fix is deciding which server hands out which addresses.',
      capRecNothing: 'DNS has no record for {ip} that IPAM could copy: ? stays.',
      capRecWrote: 'IPAM writes the A and PTR records for {host} at {ip}.',
      capCompare: ['{time}: the admin compares the reservations with the lease history. The MAC address of reservation {ip} has not been seen for {days} day.', '{time}: the admin compares the reservations with the lease history. The MAC address of reservation {ip} has not been seen for {days} days.'],
      capCompare2: 'That is a stale reservation. The comparison column doesn\'t flag it because every side agrees: only the lease history shows it.',
      capCompareNone: '{time}: the admin compares the reservations with the lease history: none is stale.',

      explain:
        '<p><b>IPAM is not live.</b> It is a periodic copy: it collects data from the DHCP and DNS servers on a schedule ' +
        '(here every 6 hours). A change made directly on a server does not exist for IPAM until the next run, and IPAM ' +
        'shows the old state as if it were true.</p>' +
        '<p><b>After a run.</b> A new DHCP scope IPAM adds as a range by itself; single addresses and reservations it ' +
        'does not: a script the admin has scheduled imports them. A record it already has it ' +
        'never changes to match a server, whichever side changed it. The comparison column is the simulator\'s own: DNS or reservation ≠ (mismatch) ' +
        'or ? (not found), and overlapping ranges ⧉.</p>' +
        '<p><b>Reconcile doesn\'t fix the error.</b> It copies one side onto the other, and only the admin knows which ' +
        'side is right. IPAM → server also undoes a correct change on the server. Server → IPAM also records a wrong ' +
        'one. Here it is one action; in IPAM it is done by hand (editing the record, creating a reservation or DNS ' +
        'records), and the status names are the simulator\'s.</p>' +
        '<p><b>No flag doesn\'t mean no problem.</b> A retired device\'s reservation agrees everywhere and counts as in ' +
        'use. It shows only when the admin compares the reservations with the lease history.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
