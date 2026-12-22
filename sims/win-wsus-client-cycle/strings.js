/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-wsus-client-cycle, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). *term* marks an English term
   the page sets in italics (*=term* a later mention); none of this sim's terms is in kit/glossary.js yet, so the
   Croatian pairs are written out here (NOTES.md, "Term pairs"). Names (DESK-1, LAP-1, KB-A, WSUS) and times are data,
   filled in by the page. The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Tjedan dvaju klijenata: provjera, preuzimanje, instalacija, ponovno pokretanje',
      d0: 'pon', d1: 'uto', d2: 'sri', d3: 'čet', d4: 'pet', d5: 'sub',
      dA0: 'ponedjeljak', dA1: 'utorak', dA2: 'srijedu', dA3: 'četvrtak', dA4: 'petak', dA5: 'subotu',

      // params
      au: 'Automatsko ažuriranje (AU)',
      au2: '2 obavijest',
      au3: '3 preuzmi',
      au4: '4 zakaži',
      detection: 'Učestalost provjere',
      detectionFmt: '{n} h',
      activeHours: 'Aktivni sati',
      active0817: '08–17',
      active0623: '06–23',
      deadline: 'Rok (WSUS)',
      deadlineNone: 'bez roka',
      deadlineThu: 'čet 12:00',
      laptopOff: 'LAP-1 ugašen noću (18–08)',
      userClicks: 'Korisnik odgovara na obavijest',
      userNoEffect: 'AU 4 ne čeka korisnika.',

      // presets
      presetDesktop: 'Zakazano 03:00',
      presetDesktopHint: 'Oba računala upaljena noću: instalacija i ponovno pokretanje u uto 03:00.',
      presetLaptop: 'Laptop ugašen',
      presetLaptopHint: 'LAP-1 propusti 03:00: instalacija nakon paljenja, ponovno pokretanje u 17:00.',
      presetIgnored: 'Bez odgovora',
      presetIgnoredHint: 'AU 3 i rok u čet 12:00: preuzeto i čeka do roka.',
      presetNotifyOnly: 'Samo obavijest',
      presetNotifyOnlyHint: 'Bez korisnika se ništa ne preuzme do subote.',
      presetShort: 'Provjera 4 h',
      presetShortHint: 'Klijenti nađu KB-A brže, ali instalacija i dalje čeka 03:00.',

      // legend
      legendActive: 'aktivni sati',
      legendOff: 'ugašeno',
      legendScan: 'provjera',
      legendDownload: 'preuzimanje',
      legendInstall: 'instalacija (□ propuštena)',
      legendRestart: 'ponovno pokretanje',
      legendChanged: 'u ovom koraku',

      // stage
      clockNow: 'Prozor od 6 sati',
      clockStart: 'Početak tjedna',
      approved: 'odobreno',
      notApproved: 'nije još odobreno',
      deadlineAt: 'rok',
      rowWsus: 'WSUS',
      alwaysOn: 'uvijek upaljen',
      offNight: 'ugašen 18–08',
      scanEvery: 'provjera svakih {t}',
      stIdle: 'ništa novo',
      stDetected: 'nađeno, obavijest',
      stDownloading: 'preuzima',
      stReady: 'spremno za instalaciju',
      stPending: 'čeka ponovno pokretanje',
      stDone: 'ažurirano',
      stgFound: 'nađeno',
      stgDownloaded: 'preuzeto',
      stgInstalled: 'instalirano',
      stgRestarted: 'ponovno pokrenuto',
      waitsFor: 'Čeka:',
      wScan: 'sljedeću provjeru, {t}',
      wUser: 'korisnika da odgovori na obavijest',
      wUserDeadline: 'korisnika ili rok, {t}',
      wDownload: 'kraj preuzimanja',
      wInstall: 'zakazanu instalaciju, {t}',
      wStartup: 'paljenje, {t}',
      wRestart: 'kraj aktivnih sati, {t}',
      wShutdown: 'gašenje, {t}',
      wNone: 'ništa, ažurirano je',
      windowTitle: 'U ovom prozoru',
      windowEmpty: 'Ništa se ne događa.',
      winStart: 'Pritisni → za sljedećih 6 sati.',
      evOn: 'paljenje',
      evOff: 'gašenje',
      evApprove: 'administrator odobrava KB-A',
      evDeadline: 'rok za KB-A',
      evScanNew: 'provjera: nađen KB-A',
      evScanNone: ['provjera: ništa novo', '{n} provjere: ništa novo', '{n} provjera: ništa novo'],
      evScanLate: 'provjera nakon paljenja',
      evUser: 'korisnik odgovara na obavijest',
      evDownloaded: 'preuzimanje gotovo',
      evMissed: 'ugašen u 03:00: instalacija propuštena',
      evInstallScheduled: 'zakazana instalacija',
      evInstallMissed: 'propuštena instalacija nakon paljenja',
      evInstallUser: 'instalacija na zahtjev korisnika',
      evInstallDeadline: 'instalacija zbog roka',
      evRestartOutside: 'ponovno pokretanje izvan aktivnih sati',
      evRestartDeadline: 'ponovno pokretanje zbog roka',
      evRestartShutdown: 'gašenje dovršava ažuriranje',

      // captions
      capStart: 'Ponedjeljak 00:00. KB-A je na WSUS-u, ali još nije odobren. {desk} je uvijek upaljen, {lap} {lapPower}. Pritisni → za sljedećih 6 sati.',
      capLapNight: 'je ugašen od 18:00 do 08:00',
      capLapOn: 'je također uvijek upaljen',
      capWindow: '{w}:',
      capApprove: 'Administrator odobrava {kb} u {t}. Klijenti to saznaju tek pri sljedećoj *detection* (provjeri ažuriranja).',
      capScanAu4: '{pc} u {t} nalazi {kb}, preuzima ga do {dl} i čeka *scheduled install* (zakazanu instalaciju) u 03:00.',
      capScanAu4Dl: '{pc} u {t} nalazi {kb} i počinje ga preuzimati.',
      capScanAu3: '{pc} u {t} nalazi {kb}, preuzima ga do {dl} i pokazuje obavijest „Instalirati?”.',
      capScanAu2: '{pc} u {t} nalazi {kb} i samo pokazuje obavijest „Preuzeti?”: bez odgovora se dalje ništa ne događa.',
      capNobody: 'Nitko ne odgovara.',
      capNobodyDeadline: 'Nitko ne odgovara: čeka se rok, {d}.',
      capScanAu2Wait: '{pc} u {t} nalazi {kb} i samo pokazuje obavijest „Preuzeti?”.',
      capDownloaded: '{pc} završava preuzimanje u {t}.',
      capMissed: '{pc} je u 03:00 ugašen: zakazana instalacija je propuštena i čeka paljenje.',
      capMissedInstall: '{pc} je u 03:00 bio ugašen. Zakazana instalacija pokreće se nakon paljenja, u {t}, ali ponovno pokretanje čeka kraj *active hours* (aktivnih sati) u {end}.',
      capMissedInstallShut: '{pc} je u 03:00 bio ugašen. Zakazana instalacija pokreće se nakon paljenja, u {t}; ponovno pokretanje čeka kraj *active hours* (aktivnih sati), ali {pc} se prije toga gasi u {end}.',
      capScheduled: '{pc} instalira {kb} u zakazano vrijeme, {t}, i odmah se ponovno pokreće: {t} je izvan aktivnih sati.',
      capScheduledWait: '{pc} instalira {kb} u zakazano vrijeme, {t}; ponovno pokretanje čeka {what}.',
      capUser: 'Korisnik na {pc} odgovara u {u}; {kb} se instalira u {t}, a ponovno pokretanje čeka {what}.',
      capUserDone: 'Korisnik na {pc} odgovara u {u}; {kb} se instalira u {t}, a ponovno pokretanje dolazi u {r}, nakon aktivnih sati.',
      capUserDl: 'Korisnik na {pc} odgovara na obavijest u {t}: počinje preuzimanje.',
      capRestart: '{pc} se ponovno pokreće u {t}, izvan aktivnih sati: {kb} je instaliran.',
      capShutdown: '{pc} se gasi u {t} s ponovnim pokretanjem na čekanju: ažuriranje se dovršava pri gašenju.',
      capDeadline: 'Rok je u {day} u {t}: na {pcs} se ažuriranje instalira i računalo se ponovno pokreće, iako je usred radnog dana.',
      capDeadlineBoth: 'Rok je u {day} u {t}: na {pcs} se ažuriranje instalira i računala se ponovno pokreću, iako je usred radnog dana.',
      capDeadlineAtBoth: 'Rok je prošao: {pcs} u {t} instaliraju {kb} i odmah se ponovno pokreću, iako je unutar aktivnih sati.',
      capDeadlineArrives: 'U {t} stiže rok: za {pcs} više se ne čeka korisnik, preuzimanje počinje odmah.',
      capDeadlineNothing: 'U {t} stiže rok; nema više ništa za instalirati.',
      capDeadlineAt: 'Rok je prošao: {pc} u {t} instalira {kb} i odmah se ponovno pokreće, iako je unutar aktivnih sati.',
      capQuiet: 'Ništa se ne mijenja.',
      capWaits: '{pc} čeka {what}.',
      capAllDone: 'Oba računala su ažurirana.',
      and: ' i ',

      explain: '<p>Klijent sam pita WSUS ima li novih ažuriranja. Ta <em lang="en">detection</em> (provjera ažuriranja) događa se svakih ' +
        '22 sata (<em lang="en">detection frequency</em>, učestalost provjere) umanjeno za nasumičnih 0–20 %. Odobreno ažuriranje zato ' +
        'ne stiže za sat vremena: klijent ga vidi tek pri sljedećoj provjeri.</p>' +
        '<p>Što slijedi, određuje <em lang="en">Automatic Updates</em> (automatsko ažuriranje): opcija 2 samo obavijesti, 3 preuzme i ' +
        'obavijesti, 4 preuzme i instalira u <em lang="en">scheduled install</em> (zakazanu instalaciju), ovdje svaki dan u 03:00. ' +
        'Ugašeno računalo ne radi ništa; propuštena instalacija pokreće se nakon paljenja.</p>' +
        '<p>Nakon instalacije potreban je <em lang="en">restart</em> (ponovno pokretanje). <em lang="en">Active hours</em> (aktivni sati) ne sprečavaju ' +
        'instalaciju, nego samo odgađaju ponovno pokretanje do njihova kraja. <em lang="en">Deadline</em> (rok) zadan pri odobravanju ' +
        'na WSUS-u nadjačava i korisnika i aktivne sate.</p>' +
        '<p><b>Pojednostavljeno.</b> Propuštena instalacija ovdje kreće pet minuta nakon paljenja; bez posebne postavke kreće nakon ' +
        'jedne. Računalo se ovdje ponovno pokreće odmah; pravi klijent prije toga upozori korisnika i pričeka, nakon zakazane ' +
        'instalacije 15 minuta. Zakazani sat Microsoft opisuje kao stariju postavku koja ne vrijedi za Windows 11.</p>'
    },
    en: {
      stage: 'A week of two clients: scan, download, install, restart',
      d0: 'Mon', d1: 'Tue', d2: 'Wed', d3: 'Thu', d4: 'Fri', d5: 'Sat',
      dA0: 'Monday', dA1: 'Tuesday', dA2: 'Wednesday', dA3: 'Thursday', dA4: 'Friday', dA5: 'Saturday',

      au: 'Automatic Updates (AU)',
      au2: '2 notify',
      au3: '3 download',
      au4: '4 schedule',
      detection: 'Detection frequency',
      detectionFmt: '{n} h',
      activeHours: 'Active hours',
      active0817: '08–17',
      active0623: '06–23',
      deadline: 'Deadline (WSUS)',
      deadlineNone: 'none',
      deadlineThu: 'Thu 12:00',
      laptopOff: 'LAP-1 off at night (18–08)',
      userClicks: 'The user answers the notice',
      userNoEffect: 'AU 4 does not wait for the user.',

      presetDesktop: 'Scheduled 03:00',
      presetDesktopHint: 'Both computers on at night: install and restart Tue 03:00.',
      presetLaptop: 'Laptop off',
      presetLaptopHint: 'LAP-1 misses 03:00: install after start-up, restart at 17:00.',
      presetIgnored: 'Notice ignored',
      presetIgnoredHint: 'AU 3 and a deadline Thu 12:00: downloaded, waiting until the deadline.',
      presetNotifyOnly: 'Notify only',
      presetNotifyOnlyHint: 'Without the user nothing is downloaded by Saturday.',
      presetShort: 'Scan 4 h',
      presetShortHint: 'The clients find KB-A sooner, but the install still waits for 03:00.',

      legendActive: 'active hours',
      legendOff: 'off',
      legendScan: 'scan',
      legendDownload: 'download',
      legendInstall: 'install (□ missed)',
      legendRestart: 'restart',
      legendChanged: 'in this step',

      clockNow: 'A 6-hour window',
      clockStart: 'Start of the week',
      approved: 'approved',
      notApproved: 'not approved yet',
      deadlineAt: 'deadline',
      rowWsus: 'WSUS',
      alwaysOn: 'always on',
      offNight: 'off 18–08',
      scanEvery: 'scans every {t}',
      stIdle: 'nothing new',
      stDetected: 'found, notice',
      stDownloading: 'downloading',
      stReady: 'ready to install',
      stPending: 'restart pending',
      stDone: 'up to date',
      stgFound: 'found',
      stgDownloaded: 'downloaded',
      stgInstalled: 'installed',
      stgRestarted: 'restarted',
      waitsFor: 'Waits for:',
      wScan: 'its next scan, {t}',
      wUser: 'the user to answer the notice',
      wUserDeadline: 'the user or the deadline, {t}',
      wDownload: 'the download to finish',
      wInstall: 'the scheduled install, {t}',
      wStartup: 'start-up, {t}',
      wRestart: 'the end of active hours, {t}',
      wShutdown: 'shut-down, {t}',
      wNone: 'nothing, it is up to date',
      windowTitle: 'In this window',
      windowEmpty: 'Nothing happens.',
      winStart: 'Press → for the next 6 hours.',
      evOn: 'start-up',
      evOff: 'shut-down',
      evApprove: 'the admin approves KB-A',
      evDeadline: 'deadline for KB-A',
      evScanNew: 'scan: KB-A found',
      evScanNone: ['scan: nothing new', '{n} scans: nothing new'],
      evScanLate: 'scan after start-up',
      evUser: 'the user answers the notice',
      evDownloaded: 'download done',
      evMissed: 'off at 03:00: install missed',
      evInstallScheduled: 'scheduled install',
      evInstallMissed: 'missed install after start-up',
      evInstallUser: 'install at the user\'s request',
      evInstallDeadline: 'install for the deadline',
      evRestartOutside: 'restart outside active hours',
      evRestartDeadline: 'restart for the deadline',
      evRestartShutdown: 'shut-down completes the update',

      capStart: 'Monday 00:00. KB-A is on WSUS but not approved yet. {desk} is always on, {lap} {lapPower}. Press → for the next 6 hours.',
      capLapNight: 'is off from 18:00 to 08:00',
      capLapOn: 'is always on too',
      capWindow: '{w}:',
      capApprove: 'The admin approves {kb} at {t}. The clients learn of it only at their next *detection* (scan).',
      capScanAu4: '{pc} finds {kb} at {t}, downloads it by {dl} and waits for the *scheduled install* at 03:00.',
      capScanAu4Dl: '{pc} finds {kb} at {t} and starts the download.',
      capScanAu3: '{pc} finds {kb} at {t}, downloads it by {dl} and shows a notice: “Install?”.',
      capScanAu2: '{pc} finds {kb} at {t} and only shows a notice: “Download?”. Without an answer nothing more happens.',
      capNobody: 'Nobody answers.',
      capNobodyDeadline: 'Nobody answers: it waits for the deadline, {d}.',
      capScanAu2Wait: '{pc} finds {kb} at {t} and only shows a notice: “Download?”.',
      capDownloaded: '{pc} finishes the download at {t}.',
      capMissed: '{pc} is off at 03:00: the scheduled install is missed and waits for start-up.',
      capMissedInstall: '{pc} was off at 03:00. The scheduled install runs after start-up, at {t}, but the restart waits for the end of *active hours* at {end}.',
      capMissedInstallShut: '{pc} was off at 03:00. The scheduled install runs after start-up, at {t}; the restart waits for the end of *active hours*, but {pc} shuts down first, at {end}.',
      capScheduled: '{pc} installs {kb} at the scheduled time, {t}, and restarts at once: {t} is outside active hours.',
      capScheduledWait: '{pc} installs {kb} at the scheduled time, {t}; the restart waits for {what}.',
      capUser: 'The user on {pc} answers at {u}; {kb} installs at {t}, and the restart waits for {what}.',
      capUserDone: 'The user on {pc} answers at {u}; {kb} installs at {t}, and the restart follows at {r}, after active hours.',
      capUserDl: 'The user on {pc} answers the notice at {t}: the download starts.',
      capRestart: '{pc} restarts at {t}, outside active hours: {kb} is installed.',
      capShutdown: '{pc} shuts down at {t} with a restart pending: the update completes as it shuts down.',
      capDeadline: 'The deadline is {day} {t}: on {pcs} the update installs and the computer restarts, although it is the middle of the working day.',
      capDeadlineBoth: 'The deadline is {day} {t}: on {pcs} the update installs and the computers restart, although it is the middle of the working day.',
      capDeadlineAtBoth: 'The deadline has passed: {pcs} install {kb} at {t} and restart at once, although it is inside active hours.',
      capDeadlineArrives: 'At {t} the deadline arrives: on {pcs} nobody is asked any more, and the download starts at once.',
      capDeadlineNothing: 'At {t} the deadline arrives; nothing is left to install.',
      capDeadlineAt: 'The deadline has passed: {pc} installs {kb} at {t} and restarts at once, although it is inside active hours.',
      capQuiet: 'Nothing changes.',
      capWaits: '{pc} waits for {what}.',
      capAllDone: 'Both computers are up to date.',
      and: ' and ',

      explain: '<p>A client asks WSUS for new updates on its own. This <em lang="en">detection</em> (scan) runs every 22 hours (the ' +
        '<em lang="en">detection frequency</em>) minus a random 0–20 %. So an approved update does not arrive within the hour: the client ' +
        'sees it only at its next scan.</p>' +
        '<p>What follows is set by <em lang="en">Automatic Updates</em>: option 2 only notifies, 3 downloads and notifies, 4 downloads ' +
        'and installs at the <em lang="en">scheduled install</em> time, here every day at 03:00. A computer that is off does nothing; a ' +
        'missed install runs after start-up.</p>' +
        '<p>After the install a <em lang="en">restart</em> is needed. <em lang="en">Active hours</em> do not prevent the install; they only defer the ' +
        'restart until they end. A <em lang="en">deadline</em> set with the approval on WSUS overrides both the user and active ' +
        'hours.</p>' +
        '<p><b>Simplified.</b> A missed install starts five minutes after start-up here; without a policy it starts after one. The computer ' +
        'restarts at once here; a real client first warns the user and waits, 15 minutes after a scheduled install. Microsoft describes ' +
        'the scheduled time as a legacy setting that does not apply to Windows 11.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
