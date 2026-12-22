/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-wsus-supersedence, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). Keys ending in Html are
   markup (italic English terms on the Croatian page, COMMON.md §4); the page renders them with t.html.
   None of the terms is in kit/glossary.js yet: they are written out (NOTES.md, "Term pairs"). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Godina ažuriranja na WSUS poslužitelju',
      dec: ',',
      month: 'Mjesec',
      monthOf: 'Mjesec {m} od 12',
      monthZero: 'Početak',
      released: 'Objavljeno ovaj mjesec',
      nothingYet: 'Još ništa nije objavljeno.',
      famClient: 'CU klijentskog OS-a',
      famServer: 'CU poslužiteljskog OS-a',
      famFramework: 'okvir (framework)',
      famDefs: '90 definicija',
      supersedes: 'zamjenjuje {old}',
      first: 'prvo u godini',
      defsChain: 'svaka zamjenjuje prethodnu',
      reported: ['Javio se {n} klijent', 'Javila su se {n} klijenta', 'Javilo se {n} klijenata'],
      away: 'odsutni: {list}',
      back: 'vratili su se: {list}',
      catTitle: 'Katalog poslužitelja',
      catUnit: 'ažuriranja',
      diskTitle: 'Sadržaj na disku',
      scanTitle: 'Provjera klijenta',
      active: 'aktivna',
      open: 'zamijenjena, neodbijena',
      declined: 'odbijena',
      runTitle: 'Čišćenje ovaj mjesec',
      runOff: 'nije pokrenuto',
      runDeclined: 'odbijeno: {n}',
      runHeld: 'zadržano: {n}',
      runFreed: 'oslobođeno: {gb} GB',
      runNoDecline: 'bez odbijanja',
      runNew: 'premlada (< 30 dana): {n}',
      scanCount: ['ažuriranje za provjeru', 'ažuriranja za provjeru', 'ažuriranja za provjeru'],
      scanRel: '×{x} u odnosu na 1. mjesec',
      scanNone: 'još nema provjere',
      gb: '{v} GB',
      legendActive: 'aktivno',
      legendOpen: 'zamijenjeno, neodbijeno',
      legendDeclined: 'odbijeno',
      legendChanged: 'ovaj mjesec i ovomjesečna odbijanja',
      monthlyCleanup: 'Čišćenje svaki mjesec',
      monthlyCleanupHint: 'Čarobnjak za čišćenje poslužitelja nakon objava u mjesecu.',
      declineSuperseded: 'Odbij zamijenjena ažuriranja',
      declineHint: 'Na poslužitelju barem 30 dana, nijedan klijent ih ne treba.',
      deleteFiles: 'Obriši nepotrebne datoteke',
      deleteHint: 'Briše datoteke odbijenih ažuriranja.',
      needsCleanup: 'Radi samo kad je čišćenje uključeno.',
      offlinePcs: 'Odsutna prijenosna računala',
      offlineHint: 'U 1. mjesecu jave što trebaju i odu prije instalacije; vraćaju se u 5.',
      presetNo: 'Bez čišćenja',
      presetNoHint: 'Godina bez ikakvog čišćenja',
      presetMonthly: 'Čišćenje svaki mjesec',
      presetMonthlyHint: 'Odbijanje i brisanje datoteka svaki mjesec',
      presetNoDelete: 'Odbijanje bez brisanja',
      presetNoDeleteHint: 'Katalog se smanjuje, disk ne',
      presetOffline: 'Odsutna računala',
      presetOfflineHint: 'Dva prijenosna računala odsutna tri mjeseca',
      captionStartHtml: 'Novi WSUS poslužitelj, prazan katalog. Svaki korak je jedan mjesec: objave, <i>supersedence</i> ' +
        '(zamjena ažuriranja), odobrenja, provjera klijenata i, ako je uključeno, čišćenje.',
      capMonth1Html: '1. mjesec: 93 ažuriranja, dva kumulativna, jedno za okvir i 90 definicija. Svaka definicija zamjenjuje ' +
        'prethodnu, pa je 89 njih već <i>superseded</i> (zamijenjeno). Klijenti instaliraju najnovije.',
      capSupersedeHtml: 'Novo kumulativno ažuriranje zamjenjuje (<i>supersedes</i>) prošlomjesečno. Staro ostaje u katalogu ' +
        'sve dok ga netko ne odbije.',
      capOpen: ['{n} zamijenjeno ažuriranje nitko nije odbio.', '{n} zamijenjena ažuriranja nitko nije odbio.',
        '{n} zamijenjenih ažuriranja nitko nije odbio.'],
      capDeclined: ['Čišćenje je odbilo {n} zamijenjeno ažuriranje.', 'Čišćenje je odbilo {n} zamijenjena ažuriranja.',
        'Čišćenje je odbilo {n} zamijenjenih ažuriranja.'],
      capFreed: 'Brisanje nepotrebnih datoteka oslobodilo je {gb} GB.',
      capKept: 'Ovomjesečnih 89 definicija ostaje do idućeg čišćenja: na poslužitelju su manje od 30 dana.',
      capNoDelete: 'Odbijanje je smanjilo katalog koji klijenti provjeravaju, ali disk je i dalje {gb} GB: datoteke briše tek „uklanjanje nepotrebnih datoteka”.',
      capNoDecline: 'Čišćenje radi, ali bez odbijanja zamijenjenih ažuriranja nema odbijenih, pa nema ni datoteka za brisanje.',
      capHeld: ['{n} ažuriranje ostaje: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ga trebaju.',
        '{n} ažuriranja ostaju: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ih trebaju.',
        '{n} ažuriranja ostaje: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ih trebaju.'],
      capHeldOne: ['{n} ažuriranje ostaje: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ga treba.',
        '{n} ažuriranja ostaju: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ih treba.',
        '{n} ažuriranja ostaje: zadnji izvještaj računala {list} iz 1. mjeseca kaže da ih treba.'],
      capLeft: ['{list} javilo je što treba i otišlo prije instalacije.', '{list} javila su što trebaju i otišla prije instalacije.',
        '{list} javila su što trebaju i otišla prije instalacije.'],
      capBack: ['{list} se vratilo: javlja da treba ažuriranja iz 1. i 4. mjeseca, a zatim instalira najnovije. Zato ta ' +
        'ažuriranja čekaju iduće čišćenje.', '{list} su se vratila: javljaju da trebaju ažuriranja iz 1. i 4. mjeseca, a zatim ' +
        'instaliraju najnovije. Zato ta ažuriranja čekaju iduće čišćenje.', '{list} su se vratila: javljaju da trebaju ' +
        'ažuriranja iz 1. i 4. mjeseca, a zatim instaliraju najnovije. Zato ta ažuriranja čekaju iduće čišćenje.'],
      capYear: 'Nakon godine: {open} zamijenjenih neodbijenih, {gb} GB na disku, a svaka provjera klijenta prolazi {scan} ' +
        'ažuriranja (×{x} u odnosu na 1. mjesec).',
      explainHtml: '<p>Svaki mjesec stiže novo <i>cumulative update</i> (kumulativno ažuriranje, CU) za klijentski i za ' +
        'poslužiteljski OS: sadrži sve prethodne popravke, pa <i>supersedes</i> (zamjenjuje) prošlomjesečno. Isto rade ' +
        'okvir i definicije (oko 90 mjesečno). Zamijenjeno ažuriranje ostaje u <i>catalogue</i> (katalogu) dok ga netko ne ' +
        'odbije (<i>decline</i>), a svaka <i>scan</i> (provjera) klijenta prolazi kroz sve neodbijene.</p>' +
        '<p><b>Čišćenje</b> (čarobnjak za čišćenje poslužitelja) odbija zamijenjeno ažuriranje kad je zamjensko odobreno, ' +
        'kad je na poslužitelju barem 30 dana i kad ga nijedan klijent u zadnjem izvještaju ne traži. Odbijanje ne briše ' +
        'datoteke: to radi zasebna opcija „uklanjanje nepotrebnih datoteka”.</p>' +
        '<p>Računalo koje se dugo ne javi drži svoj stari izvještaj: ažuriranja koja je tada trebalo ne odbijaju se dok se ' +
        'ne vrati i javi da ima novije. Prijenosna računala ovdje su javila što trebaju i otišla prije instalacije.</p>' +
        '<p><b>Zablude.</b> „Odbijanje zamijenjenih ostavlja računala nezakrpana”: ne za kumulativna, najnovije sadrži sve. ' +
        '„WSUS se sam čisti”: ne, čišćenje treba pokretati. „Odbijanje oslobađa disk”: ne, tek brisanje datoteka.</p>' +
        '<p><b>Pojednostavljeno.</b> U pravom čarobnjaku ažuriranje koje je odobrilo automatsko pravilo ostaje odobreno i ' +
        'čarobnjak ga preskače dok ga administrator ne postavi na „nije odobreno”, a uz to ne odbija ažuriranje odobreno u zadnjih 90 dana. Upute proizvođača za ' +
        'održavanje upozoravaju na probleme kad zamijenjenih neodbijenih ima više od 1500. Ovdje su brojevi igračka: 0,7 GB po CU, ' +
        'trošak provjere razmjeran broju ažuriranja.</p>'
    },
    en: {
      stage: 'A year of updates on a WSUS server',
      dec: '.',
      month: 'Month',
      monthOf: 'Month {m} of 12',
      monthZero: 'Start',
      released: 'Released this month',
      nothingYet: 'Nothing released yet.',
      famClient: 'client OS CU',
      famServer: 'server OS CU',
      famFramework: 'framework',
      famDefs: '90 definitions',
      supersedes: 'supersedes {old}',
      first: 'first of the year',
      defsChain: 'each supersedes the one before',
      reported: ['{n} client reported', '{n} clients reported'],
      away: 'away: {list}',
      back: 'back: {list}',
      catTitle: 'The server\'s catalogue',
      catUnit: 'updates',
      diskTitle: 'Content on disk',
      scanTitle: 'Client scan',
      active: 'active',
      open: 'superseded, not declined',
      declined: 'declined',
      runTitle: 'This month\'s cleanup',
      runOff: 'not run',
      runDeclined: 'declined: {n}',
      runHeld: 'held: {n}',
      runFreed: 'freed: {gb} GB',
      runNoDecline: 'no declining',
      runNew: 'too new (< 30 days): {n}',
      scanCount: ['update to evaluate', 'updates to evaluate'],
      scanRel: '×{x} vs month 1',
      scanNone: 'no scan yet',
      gb: '{v} GB',
      legendActive: 'active',
      legendOpen: 'superseded, not declined',
      legendDeclined: 'declined',
      legendChanged: 'this month and its declines',
      monthlyCleanup: 'Cleanup every month',
      monthlyCleanupHint: 'The Server Cleanup Wizard, after the month\'s releases.',
      declineSuperseded: 'Decline superseded updates',
      declineHint: 'On the server 30 days or more, needed by no client.',
      deleteFiles: 'Delete unneeded update files',
      deleteHint: 'Deletes the files of declined updates.',
      needsCleanup: 'Works only when the cleanup is on.',
      offlinePcs: 'Laptops away',
      offlineHint: 'In month 1 they report what they need and leave before installing; back in month 5.',
      presetNo: 'No cleanup',
      presetNoHint: 'A year without any cleanup',
      presetMonthly: 'Monthly cleanup',
      presetMonthlyHint: 'Decline and delete files every month',
      presetNoDelete: 'Decline, no delete',
      presetNoDeleteHint: 'The catalogue shrinks, the disk does not',
      presetOffline: 'Machines away',
      presetOfflineHint: 'Two laptops away for three months',
      captionStartHtml: 'A new WSUS server, an empty catalogue. Each step is a month: releases, <i>supersedence</i>, ' +
        'approvals, client scans and, if switched on, a cleanup.',
      capMonth1Html: 'Month 1: 93 updates, two cumulative, one framework and 90 definitions. Each definition supersedes the ' +
        'one before, so 89 of them are already <i>superseded</i>. Clients install the newest.',
      capSupersedeHtml: 'The new cumulative update <i>supersedes</i> last month\'s. The old one stays in the catalogue until ' +
        'someone declines it.',
      capOpen: ['{n} superseded update has not been declined by anyone.', '{n} superseded updates have not been declined by anyone.'],
      capDeclined: ['The cleanup declined {n} superseded update.', 'The cleanup declined {n} superseded updates.'],
      capFreed: 'Deleting unneeded update files freed {gb} GB.',
      capKept: 'This month\'s 89 definitions stay until the next cleanup: they have been on the server less than 30 days.',
      capNoDelete: 'Declining shrank the catalogue clients scan, but the disk is still at {gb} GB: only "delete unneeded update files" removes files.',
      capNoDecline: 'The cleanup runs, but without declining superseded updates nothing is declined, so there are no files to delete.',
      capHeld: ['{n} update stays: the last report of {list}, from month 1, says they need it.',
        '{n} updates stay: the last report of {list}, from month 1, says they need them.'],
      capHeldOne: ['{n} update stays: the last report of {list}, from month 1, says it needs it.',
        '{n} updates stay: the last report of {list}, from month 1, says it needs them.'],
      capLeft: ['{list} reported what it needs and left before installing.', '{list} reported what they need and left before installing.'],
      capBack: ['{list} is back: it reports that it needs the updates of months 1 and 4, then installs the newest. So those ' +
        'updates wait for the next cleanup.', '{list} are back: they report that they need the updates of months 1 and 4, then ' +
        'install the newest. So those updates wait for the next cleanup.'],
      capYear: 'After a year: {open} superseded and not declined, {gb} GB on disk, and each client scan evaluates {scan} ' +
        'updates (×{x} vs month 1).',
      explainHtml: '<p>Every month brings a new <i>cumulative update</i> (CU) for the client and for the server OS: it holds every ' +
        'earlier fix, so it <i>supersedes</i> last month\'s. The framework and the definitions (about 90 a month) do the ' +
        'same. A superseded update stays in the <i>catalogue</i> until someone <i>declines</i> it, and every client ' +
        '<i>scan</i> evaluates all updates that are not declined.</p>' +
        '<p>The <b>cleanup</b> (the Server Cleanup Wizard) declines a superseded update when its superseding update is ' +
        'approved, it has been on the server 30 days or more, and no client\'s last report says it is needed. Declining ' +
        'deletes no files: a separate option, "delete unneeded update files", does.</p>' +
        '<p>A machine that does not report for a long time keeps its old report: the updates it needed then are not ' +
        'declined until it comes back and reports that it has a newer one. The laptops here reported what they need and left ' +
        'before installing.</p>' +
        '<p><b>Misconceptions.</b> "Declining superseded updates leaves machines unpatched": not for cumulative ones, the ' +
        'newest holds everything. "WSUS cleans itself": no, the cleanup must be run. "Declining frees disk space": no, ' +
        'only deleting the files does.</p>' +
        '<p><b>Simplified.</b> In the real wizard an update approved by an automatic rule stays approved, and the wizard ' +
        'skips it until the admin sets it to "not approved", and it does not decline an update approved in the last 90 days. The vendor\'s ' +
        'maintenance guidance warns of problems above 1500 superseded, not declined updates. The numbers here are a toy: 0.7 GB per CU, scan cost proportional to the count.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
