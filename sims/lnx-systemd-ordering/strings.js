/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of the page, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page looks
   them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, an array is plural forms
   (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term (first mention; [[=term]] later ones).
   `text` between backticks is drawn as code by the page (unit names and directives; not words to translate).
   The title and subtitle are not here: they come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Graf jedinica i vremenska crta podizanja',

      // params
      appToDb: 'app → db: zahtjev',
      appAfterDb: 'app čeka db (After=)',
      appToNet: 'app → mreža: zahtjev',
      appAfterNet: 'app čeka mrežu (After=)',
      dbFails: 'db ne uspije',
      dbEnabled: 'db je uključen (enable)',
      optNone: 'ništa',
      optWants: 'Wants=',
      optRequires: 'Requires=',
      boot: 'Podigni sustav',
      bootHint: 'Odigraj vremensku crtu korak po korak.',

      // presets
      presetNet: 'Wants= + After= na mrežu',
      presetNetHint: 'Dva retka, ne jedan: app kreće korak nakon mreže.',
      presetReqNoAfter: 'Requires= bez After=',
      presetReqNoAfterHint: 'db ne uspije, a app svejedno radi.',
      presetReqAfter: 'Requires= + After=',
      presetReqAfterHint: 'db ne uspije, pa app nikad ne krene.',
      presetWantsAfter: 'Wants= + After=',
      presetWantsAfterHint: 'db ne uspije, app čeka pa ipak radi.',
      presetAfterOnly: 'Samo After=',
      presetAfterOnlyHint: 'After= ništa ne povlači.',

      // legend
      legendWants: 'Wants=: povlači, slabo',
      legendRequires: 'Requires=: povlači, jako',
      legendAfter: 'After=: čeka (redoslijed)',
      legendActive: 'aktivna',
      legendFailed: 'nije uspjela',
      legendDependency: 'ovisnost nije uspjela',
      legendNone: 'nije u transakciji',
      legendChanged: 'promijenjeno zadnjom izmjenom',

      // stage
      graphTitle: 'Jedinice i veze',
      timeTitle: 'Podizanje',
      unitFile: 'datoteka koju uređuješ',
      defaultTarget: 'zadani cilj',
      enabled: 'uključen',
      disabled: 'isključen',
      willFail: 'ne uspijeva',
      auto: 'automatski',
      lane: 'jedinica',
      slot: 'korak {n}',
      result: 'stanje',
      waiting: 'čeka…',
      stActive: 'aktivna',
      stFailed: 'nije uspjela',
      stDependency: 'ovisnost nije uspjela',
      stNone: 'nije u transakciji',
      cycleBanner: 'Ciklus u redoslijedu: raspored se ne računa.',
      unitLabel: '{unit}: {state}',

      // captions
      cOrdered: '`app` čeka `db` (`After=`): `db` kreće u koraku {db}, a `app` tek u koraku {app}, kad `db` završi.',
      cNoOrder: '`{rel}` bez `After=` ne određuje redoslijed: ništa ne tjera `app` da čeka `db` (`db`: korak {db}, `app`: korak {app}).',
      cIndependent: '`app` i `db` nisu povezani: svaki kreće kad je spreman (`db`: korak {db}, `app`: korak {app}).',
      cDbOut: 'Ništa ne povlači `db`: nije u transakciji i ne pokreće se.',
      cAfterOnly: '`After=` ništa ne povlači: `db` nije u transakciji, a `app` kreće bez njega.',
      cDepFailed: '`Requires=` i `After=`: `app` čeka `db`, `db` ne uspije u koraku {db}, pa se `app` uopće ne pokreće (ovisnost nije uspjela).',
      cReqNoAfter: '`Requires=` bez `After=`: obje jedinice kreću istodobno, pa `app` radi iako `db` nije uspio.',
      cReqNoAfterApart: '`Requires=` bez `After=`: `app` ne čeka `db`, pa radi iako `db` nije uspio.',
      cWantsAfterFailed: '`Wants=` i `After=`: `app` čeka da `db` završi (neuspjehom, u koraku {db}), pa kreće u koraku {app} i radi: slaba ovisnost ga ne zaustavlja.',
      cWantsFailed: '`Wants=`: `db` nije uspio, a `app` svejedno radi; bez `After=` ga nije ni čekao.',
      cAfterFailed: '`db` je uključen, pa ga povlači cilj; `app` ga samo čeka (`After=`) i kreće u koraku {app}, iako `db` nije uspio.',
      cUnrelatedFailed: '`db` nije uspio, ali `app` ga ne treba i ne čeka: radi.',
      cNetOrdered: 'Dva retka, ne jedan: `Wants=` povlači `network-online.target`, a `After=` tjera `app` da ga čeka (mreža: korak {net}, `app`: korak {app}).',
      cNetNoOrder: '`Wants=` bez `After=`: mreža je u transakciji, ali `app` je ne čeka (mreža: korak {net}, `app`: korak {app}).',
      cNetAfterOnly: '`After=` bez `Wants=`: ništa ne povlači `network-online.target`, pa `app` kreće bez mreže, u koraku {app}.',
      cNetNone: '`app` ne povlači mrežu i ne čeka je: `network-online.target` nije u transakciji.',
      cCycle: 'Ciklus u redoslijedu ({units}): nijedna jedinica ne može krenuti prva. Pravi systemd tada izbacuje jedan posao iz transakcije; ovdje se raspored ne računa.',
      cReplay: ['Korak {k} od {total}: kreće {units}.', 'Korak {k} od {total}: kreću {units}.', 'Korak {k} od {total}: kreću {units}.'],

      // ── the Windows scene (preset task win-services) ──
      os: 'Sustav',
      osLnx: 'systemd',
      osWin: 'Windows',
      wStage: 'Usluge sustava Windows, njihove ovisnosti i vremenska crta podizanja',
      wApp: 'AppSvc: način pokretanja',
      wDb: 'DbSvc: način pokretanja',
      wDep: 'AppSvc ovisi o DbSvc',
      wFault: 'Kvar DbSvc',
      faultNone: 'nema kvara',
      faultStart: 'ne pokrene se',
      faultCrash: ['padne jednom nakon pokretanja', 'padne {n} puta nakon pokretanja', 'padne {n} puta nakon pokretanja'],
      wNoCrash: '`DbSvc` ne radi nakon podizanja, pa ne može ni pasti.',
      wRecovery: 'Oporavak DbSvc',
      legendStart: 'način pokretanja',
      optRecNone: 'ništa',
      optRecTwice: '2× ponovno',
      optRecAlways: 'uvijek ponovno',

      presetWinManual: 'Ručna ovisnost',
      presetWinManualHint: 'Upravitelj usluga pokreće ručnu DbSvc prvu, jer o njoj ovisi automatska AppSvc.',
      presetWinDisabled: 'Onemogućena ovisnost',
      presetWinDisabledHint: 'DbSvc je onemogućena, pa se ni AppSvc ne pokreće (1068).',
      presetWinDelayed: 'Odgođeno pokretanje',
      presetWinDelayedHint: 'AppSvc kreće tek nakon svih automatskih usluga.',
      presetWinRecovery: 'Tri pada',
      presetWinRecoveryHint: 'Dva puta ponovno pokreni, treći put ništa.',
      presetWinContrast: 'Ovisnost je redoslijed',
      presetWinContrastHint: 'Isti graf kao Requires= bez After=: na Windowsima AppSvc čeka i ne pokreće se.',

      legendDepends: 'ovisnost: povlači i čeka',
      legendRunning: 'radi',
      legendWFailed: 'nije se pokrenula / pala',
      legendWDependency: 'ovisnost nije uspjela',
      legendWDisabled: 'onemogućena',
      legendStopped: 'zaustavljena',
      badgeAuto: 'A',
      badgeDelayed: 'A⏱',
      badgeManual: 'R',
      badgeDisabled: 'O',
      startAuto: 'Automatski',
      startDelayed: 'Automatski (odgođeno pokretanje)',
      startManual: 'Ručno',
      startDisabled: 'Onemogućeno',

      wGraphTitle: 'Usluge i ovisnosti',
      wSubApp: 'tvoja usluga',
      wSubDb: 'njezina baza podataka',
      wSubSrv: 'dijeljenje mapa',
      wSubWks: 'pristup dijeljenim mapama',
      wSubSpl: 'red ispisa',
      wRegistry: 'vrijednosti u registru',
      wRecHead: 'oporavak:',
      wRecN: '{n}. pad: {a}',
      wRecLater: 'sljedeći: {a}',
      actRestart: 'ponovno pokreni',
      actNone: 'ništa',
      actRestartLong: '„Ponovno pokreni uslugu“ (nakon 1 min)',
      actNoneLong: '„Ne poduzimaj ništa“',
      wDepLabel: 'ovisnost',
      wOrderLabel: 'redoslijed',
      wLane: 'usluga',
      slotDelayed: 'korak {n} · nakon odgode',
      crashCol: 'pad {n}',
      stRunning: 'radi',
      stWFailed: 'nije se pokrenula',
      stWDependency: 'ovisnost nije uspjela (1068)',
      stWDisabled: 'onemogućena (1058)',
      stStopped: 'zaustavljena',
      stCrashed: 'pala, zaustavljena',
      restarted: 'ponovno pokrenuta',
      wNote: 'Upravitelj usluga ovisnosti pokreće prve; usluga koja padne ne zaustavlja one koje o njoj ovise.',

      cWinManualDep: '`DbSvc` je ručna usluga, ali ovisi o njoj automatska `AppSvc`: upravitelj usluga je pokreće prvu (`DbSvc`: korak {db}, `AppSvc`: korak {app}).',
      cWinDepFailed: 'Na Windowsima ovisnost znači i redoslijed: nema `Requires=` bez `After=`. `AppSvc` čeka `DbSvc`, koja se ne pokrene u koraku {db}, pa se `AppSvc` uopće ne pokreće (pogreška 1068).',
      cWinDisabledDep: '`DbSvc` je onemogućena: ne pokreće se ni kad je traži ovisna usluga (1058), pa se ni `AppSvc` ne pokreće (1068). Ručna bi se pokrenula; onemogućena nikad.',
      cWinDelayed: '`AppSvc` ima odgođeno pokretanje: kreće tek nakon svih automatskih usluga i kratke odgode, u koraku {app}; `DbSvc`, o kojoj ovisi, upravitelj pokreće neposredno prije nje (korak {db}).',
      cWinDelayedPulled: '`DbSvc` ima odgođeno pokretanje, ali o njoj ovisi automatska `AppSvc`: upravitelj je pokreće odmah, u koraku {db}, prije `AppSvc` (korak {app}).',
      cWinOrdered: '`AppSvc` ovisi o `DbSvc`: upravitelj usluga prvo pokreće `DbSvc` (korak {db}), a `AppSvc` tek kad ona krene (korak {app}).',
      cWinNoDep: 'Bez ovisnosti `AppSvc` ne čeka `DbSvc`: svaka kreće sama (`DbSvc`: korak {db}, `AppSvc`: korak {app}).',
      cWinNoDepFailed: '`DbSvc` se ne pokrene, ali `AppSvc` ne ovisi o njoj: radi.',
      cWinNoDepDbOff: '`DbSvc` nije automatska i ništa o njoj ne ovisi: ostaje zaustavljena, a `AppSvc` kreće bez nje (korak {app}).',
      cWinAppManual: '`AppSvc` je ručna: pokreće je korisnik, program ili usluga koja o njoj ovisi. Pri podizanju to nitko ne čini, pa ostaje zaustavljena.',
      cWinAppDisabled: '`AppSvc` je onemogućena: upravitelj je ne pokreće pri podizanju, a ne može je pokrenuti ni korisnik (pogreška 1058).',
      cWinRestarted: 'Pad {n}: radnja oporavka je „Ponovno pokreni uslugu“, pa upravitelj nakon 1 minute ponovno pokreće `DbSvc` i ona radi. Upravitelj broji padove dok brojač ne poništi (ovdje nakon 1 dana).',
      cWinGaveUp: 'Pad {n}: radnja oporavka je „Ne poduzimaj ništa“, pa `DbSvc` ostaje zaustavljena. `AppSvc` i dalje radi bez svoje baze: pad usluge ne zaustavlja usluge koje o njoj ovise.',
      cWinGaveUpAlone: 'Pad {n}: radnja oporavka je „Ne poduzimaj ništa“, pa `DbSvc` ostaje zaustavljena.',
      cWinDelayedAuto: '`AppSvc` ima odgođeno pokretanje: kreće tek nakon svih automatskih usluga i kratke odgode, u koraku {app}; `DbSvc`, o kojoj ovisi, automatska je i već radi od koraka {db}.',
      cReplayCrash: 'Pad {n}: `DbSvc` pada; radnja oporavka: {action}.',

      explain: '<p>Pri podizanju systemd pokreće zadani [[target]] (ovdje <code>multi-user.target</code>) i u ' +
        '[[transaction]] skuplja sve do čega se od njega dolazi zahtjevima: <code>Wants=</code> i <code>Requires=</code> ' +
        'u datotekama jedinica, te poveznicama u <code>multi-user.target.wants/</code> koje naredba ' +
        '<code>systemctl enable</code> stvara iz <code>WantedBy=</code> u odjeljku <code>[Install]</code>.</p>' +
        '<p><b>Zahtjev i redoslijed dvije su odvojene stvari.</b> <code>Wants=</code> povlači drugu [[unit]], ali ako ona ' +
        'ne uspije, jedinica koja ju je navela svejedno se pokreće. <code>Requires=</code> je jača [[dependency]]: ako ' +
        'druga jedinica ne uspije <i>i</i> postavljen je <code>After=</code> na nju, ova se ne pokreće (ovisnost nije ' +
        'uspjela). Bez <code>After=</code> nijedna ne čeka drugu. Redoslijed daju samo <code>After=</code> i ' +
        '<code>Before=</code>, a oni ništa ne povlače: ako druga jedinica nije u transakciji, redoslijed se ne gleda.</p>' +
        '<p>Jedinica koja čeka kreće tek kad druga završi s pokretanjem, uspješno ili neuspješno. Jedinice bez ' +
        'redoslijeda među sobom ne čekaju jedna drugu: svaka kreće u koraku nakon zadnje jedinice koju čeka. Svaki [[=target]] ' +
        'sam dodaje <code>After=</code> na jedinice koje povlači, pa je dosegnut tek kad one završe. Zaustavljanje ide obrnutim redoslijedom.</p>' +
        '<p>Česte zablude: da <code>Requires=</code> znači i „kreni poslije“; da <code>After=</code> pokreće drugu ' +
        'jedinicu; da neuspjeh jedinice iz <code>Wants=</code> zaustavlja onu koja ju je tražila.</p>',
      explainWin: '<p>Na Windowsima usluge pokreće upravitelj usluga (<i>Service Control Manager</i>). Svaka usluga ima ' +
        'način pokretanja: <b>Automatski</b> (upravitelj je pokreće pri podizanju), <b>Automatski (odgođeno pokretanje)</b> ' +
        '(pokreće je tek nakon svih automatskih i kratke odgode, bez zajamčenog trenutka), <b>Ručno</b> (pokreće je korisnik, program ili usluga ' +
        'koja o njoj ovisi) i <b>Onemogućeno</b> (ne pokreće se nikako). U registru je to vrijednost <code>Start</code>: ' +
        '2, 3 ili 4, a odgođeno je 2 uz <code>DelayedAutostart</code> = 1.</p>' +
        '<p>Usluga navodi svoje ovisnosti u vrijednosti <code>DependOnService</code>. Takva [[dependency]] je zahtjev i redoslijed u jednom: prije usluge upravitelj pokreće ' +
        'usluge o kojima ona ovisi, čak i kad su ručne, i čeka da krenu. Ako se jedna ne pokrene ili je onemogućena (1058), ' +
        'ni ovisna se ne pokreće (1068). Za razliku od systemda, nema „zahtjeva bez redoslijeda“. Zaustavljanje ide ' +
        'obrnuto: prije usluge treba zaustaviti one koje o njoj ovise.</p>' +
        '<p>Radnje oporavka kažu što učiniti kad usluga padne: za prvi, drugi i svaki sljedeći pad ' +
        'ne poduzimaj ništa, ponovno pokreni uslugu, pokreni program ili ponovno pokreni računalo; upravitelj broji padove ' +
        'i poništava brojač nakon zadanog broja dana. Pad usluge ne zaustavlja usluge koje o njoj ovise. U systemdu istu ' +
        'ulogu ima <code>Restart=</code> u datoteci jedinice.</p>' +
        '<p>Česte zablude: da se ručna usluga nikad ne pokreće sama; da ovisnost samo određuje redoslijed, a drugu uslugu ' +
        'ne pokreće; da se onemogućeno i ručno razlikuju samo pri podizanju.</p>'
    },
    en: {
      stage: 'Unit graph and boot timeline',

      appToDb: 'app → db: requirement',
      appAfterDb: 'app waits for db (After=)',
      appToNet: 'app → network: requirement',
      appAfterNet: 'app waits for the network (After=)',
      dbFails: 'db fails',
      dbEnabled: 'db is enabled',
      optNone: 'none',
      optWants: 'Wants=',
      optRequires: 'Requires=',
      boot: 'Boot',
      bootHint: 'Play the timeline slot by slot.',

      presetNet: 'Wants= + After= on the network',
      presetNetHint: 'Two lines, not one: app starts one slot after the network.',
      presetReqNoAfter: 'Requires= without After=',
      presetReqNoAfterHint: 'db fails, and app runs anyway.',
      presetReqAfter: 'Requires= + After=',
      presetReqAfterHint: 'db fails, so app never starts.',
      presetWantsAfter: 'Wants= + After=',
      presetWantsAfterHint: 'db fails; app waits, then runs anyway.',
      presetAfterOnly: 'After= only',
      presetAfterOnlyHint: 'After= pulls nothing in.',

      legendWants: 'Wants=: pulls in, weak',
      legendRequires: 'Requires=: pulls in, strong',
      legendAfter: 'After=: waits (ordering)',
      legendActive: 'active',
      legendFailed: 'failed',
      legendDependency: 'dependency failed',
      legendNone: 'not in transaction',
      legendChanged: 'changed by the last edit',

      graphTitle: 'Units and relations',
      timeTitle: 'Boot',
      unitFile: 'the file you edit',
      defaultTarget: 'default target',
      enabled: 'enabled',
      disabled: 'disabled',
      willFail: 'fails',
      auto: 'automatic',
      lane: 'unit',
      slot: 'slot {n}',
      result: 'state',
      waiting: 'waiting…',
      stActive: 'active',
      stFailed: 'failed',
      stDependency: 'dependency failed',
      stNone: 'not in transaction',
      cycleBanner: 'Ordering cycle: no schedule is computed.',
      unitLabel: '{unit}: {state}',

      cOrdered: '`app` waits for `db` (`After=`): `db` starts in slot {db}, and `app` only in slot {app}, once `db` has finished.',
      cNoOrder: '`{rel}` without `After=` sets no order: nothing makes `app` wait for `db` (`db`: slot {db}, `app`: slot {app}).',
      cIndependent: '`app` and `db` are not related: each starts when it is ready (`db`: slot {db}, `app`: slot {app}).',
      cDbOut: 'Nothing pulls `db` in: it is not in the transaction and does not start.',
      cAfterOnly: '`After=` pulls nothing in: `db` isn\'t in the transaction, and `app` starts without it.',
      cDepFailed: '`Requires=` and `After=`: `app` waits for `db`, `db` fails in slot {db}, so `app` never starts (dependency failed).',
      cReqNoAfter: '`Requires=` without `After=`: both start at once, so `app` runs although `db` failed.',
      cReqNoAfterApart: '`Requires=` without `After=`: `app` does not wait for `db`, so it runs although `db` failed.',
      cWantsAfterFailed: '`Wants=` and `After=`: `app` waits for `db` to finish (by failing, in slot {db}), then starts in slot {app} and runs: a weak dependency does not stop it.',
      cWantsFailed: '`Wants=`: `db` failed, and `app` runs anyway; without `After=` it did not even wait for it.',
      cAfterFailed: '`db` is enabled, so the target pulls it in; `app` only waits for it (`After=`) and starts in slot {app} although `db` failed.',
      cUnrelatedFailed: '`db` failed, but `app` neither needs it nor waits for it: it runs.',
      cNetOrdered: 'Two lines, not one: `Wants=` pulls `network-online.target` in, and `After=` makes `app` wait for it (network: slot {net}, `app`: slot {app}).',
      cNetNoOrder: '`Wants=` without `After=`: the network is in the transaction, but `app` does not wait for it (network: slot {net}, `app`: slot {app}).',
      cNetAfterOnly: '`After=` without `Wants=`: nothing pulls `network-online.target` in, so `app` starts without the network, in slot {app}.',
      cNetNone: '`app` neither pulls in the network nor waits for it: `network-online.target` is not in the transaction.',
      cCycle: 'Ordering cycle ({units}): no unit can go first. Real systemd then drops a job from the transaction; here no schedule is computed.',
      cReplay: ['Slot {k} of {total}: {units} starts.', 'Slot {k} of {total}: {units} start.'],

      // ── the Windows scene (preset task win-services) ──
      os: 'System',
      osLnx: 'systemd',
      osWin: 'Windows',
      wStage: 'Windows services, their dependencies and the boot timeline',
      wApp: 'AppSvc: start type',
      wDb: 'DbSvc: start type',
      wDep: 'AppSvc depends on DbSvc',
      wFault: 'DbSvc fault',
      faultNone: 'no fault',
      faultStart: 'fails to start',
      faultCrash: ['crashes once after starting', 'crashes {n} times after starting'],
      wNoCrash: '`DbSvc` is not running after the boot, so it cannot crash.',
      wRecovery: 'DbSvc recovery',
      legendStart: 'start type',
      optRecNone: 'none',
      optRecTwice: 'restart 2×',
      optRecAlways: 'always restart',

      presetWinManual: 'A manual dependency',
      presetWinManualHint: 'The service manager starts the manual DbSvc first, because the automatic AppSvc depends on it.',
      presetWinDisabled: 'A disabled dependency',
      presetWinDisabledHint: 'DbSvc is disabled, so AppSvc does not start either (1068).',
      presetWinDelayed: 'Delayed start',
      presetWinDelayedHint: 'AppSvc starts only after all automatic services.',
      presetWinRecovery: 'Three crashes',
      presetWinRecoveryHint: 'Restart twice, then take no action.',
      presetWinContrast: 'A dependency is order',
      presetWinContrastHint: 'The same graph as Requires= without After=: on Windows AppSvc waits and does not start.',

      legendDepends: 'dependency: pulls in and waits',
      legendRunning: 'running',
      legendWFailed: 'failed to start / crashed',
      legendWDependency: 'dependency failed',
      legendWDisabled: 'disabled',
      legendStopped: 'stopped',
      badgeAuto: 'A',
      badgeDelayed: 'A⏱',
      badgeManual: 'M',
      badgeDisabled: 'D',
      startAuto: 'Automatic',
      startDelayed: 'Automatic (Delayed Start)',
      startManual: 'Manual',
      startDisabled: 'Disabled',

      wGraphTitle: 'Services and dependencies',
      wSubApp: 'your service',
      wSubDb: 'its database',
      wSubSrv: 'shares folders',
      wSubWks: 'opens shared folders',
      wSubSpl: 'print queue',
      wRegistry: 'values in the registry',
      wRecHead: 'recovery:',
      wRecN: 'crash {n}: {a}',
      wRecLater: 'later: {a}',
      actRestart: 'restart',
      actNone: 'no action',
      actRestartLong: '“Restart the Service” (after 1 min)',
      actNoneLong: '“Take No Action”',
      wDepLabel: 'dependency',
      wOrderLabel: 'order',
      wLane: 'service',
      slotDelayed: 'slot {n} · after the delay',
      crashCol: 'crash {n}',
      stRunning: 'running',
      stWFailed: 'failed to start',
      stWDependency: 'dependency failed (1068)',
      stWDisabled: 'disabled (1058)',
      stStopped: 'stopped',
      stCrashed: 'crashed, stopped',
      restarted: 'restarted',
      wNote: 'The service manager starts dependencies first; a service that crashes does not stop the ones that depend on it.',

      cWinManualDep: '`DbSvc` is a manual service, but the automatic `AppSvc` depends on it: the service manager starts it first (`DbSvc`: slot {db}, `AppSvc`: slot {app}).',
      cWinDepFailed: 'On Windows a dependency also means order: there is no `Requires=` without `After=`. `AppSvc` waits for `DbSvc`, which fails to start in slot {db}, so `AppSvc` does not start at all (error 1068).',
      cWinDisabledDep: '`DbSvc` is disabled: it does not start even when a dependent service asks for it (1058), so `AppSvc` does not start either (1068). A manual one would start; a disabled one never does.',
      cWinDelayed: '`AppSvc` has a delayed start: it starts only after all automatic services and a short delay, in slot {app}; the service manager starts `DbSvc`, which it depends on, just before it (slot {db}).',
      cWinDelayedPulled: '`DbSvc` has a delayed start, but the automatic `AppSvc` depends on it: the service manager starts it at once, in slot {db}, before `AppSvc` (slot {app}).',
      cWinOrdered: '`AppSvc` depends on `DbSvc`: the service manager starts `DbSvc` first (slot {db}), and `AppSvc` only once it is running (slot {app}).',
      cWinNoDep: 'Without a dependency `AppSvc` does not wait for `DbSvc`: each starts by itself (`DbSvc`: slot {db}, `AppSvc`: slot {app}).',
      cWinNoDepFailed: '`DbSvc` fails to start, but `AppSvc` does not depend on it: it runs.',
      cWinNoDepDbOff: '`DbSvc` is not automatic and nothing depends on it: it stays stopped, and `AppSvc` starts without it (slot {app}).',
      cWinAppManual: '`AppSvc` is manual: a user, a program or a service that depends on it starts it. Nothing does at boot, so it stays stopped.',
      cWinAppDisabled: '`AppSvc` is disabled: the service manager does not start it at boot, and a user cannot start it either (error 1058).',
      cWinRestarted: 'Crash {n}: the recovery action is “Restart the Service”, so after 1 minute the service manager starts `DbSvc` again and it runs. The service manager counts the crashes until it resets the count (here after 1 day).',
      cWinGaveUp: 'Crash {n}: the recovery action is “Take No Action”, so `DbSvc` stays stopped. `AppSvc` keeps running without its database: a crash does not stop the services that depend on it.',
      cWinGaveUpAlone: 'Crash {n}: the recovery action is “Take No Action”, so `DbSvc` stays stopped.',
      cWinDelayedAuto: '`AppSvc` has a delayed start: it starts only after all automatic services and a short delay, in slot {app}; `DbSvc`, which it depends on, is automatic and has been running since slot {db}.',
      cReplayCrash: 'Crash {n}: `DbSvc` crashes; recovery action: {action}.',

      explain: '<p>At boot, systemd starts the default [[target]] (here <code>multi-user.target</code>) and gathers into a ' +
        '[[transaction]] everything reachable from it through requirements: <code>Wants=</code> and <code>Requires=</code> ' +
        'in the unit files, and the links in <code>multi-user.target.wants/</code> that <code>systemctl enable</code> ' +
        'creates from <code>WantedBy=</code> in the <code>[Install]</code> section.</p>' +
        '<p><b>Requirement and ordering are two separate things.</b> <code>Wants=</code> pulls in another [[unit]], but if ' +
        'it fails, the unit that named it still starts. <code>Requires=</code> is a stronger [[dependency]]: if the other ' +
        'unit fails <i>and</i> <code>After=</code> on it is set, this one is not started (dependency failed). Without ' +
        '<code>After=</code> neither waits for the other. Order comes only from <code>After=</code> and <code>Before=</code>, and ' +
        'they pull nothing in: if the other unit is not in the transaction, the ordering is ignored.</p>' +
        '<p>A unit that waits starts only once the other has finished starting up, successfully or not. Units with no ' +
        'ordering between them do not wait for each other: each starts in the slot after the last unit it waits for. A ' +
        '[[=target]] by itself adds <code>After=</code> on the units it pulls in, so it is reached only once they are done. Stopping runs in the reverse order.</p>' +
        '<p>Common mistakes: that <code>Requires=</code> also means “start after”; that <code>After=</code> starts the other ' +
        'unit; that a failed <code>Wants=</code> unit stops the unit that asked for it.</p>',
      explainWin: '<p>On Windows the Service Control Manager starts the services. Each service has a start type: ' +
        '<b>Automatic</b> (the service manager starts it at boot), <b>Automatic (Delayed Start)</b> (started only after all ' +
        'the automatic ones and a short delay, with no guaranteed moment), <b>Manual</b> (started by a user, a program or a service that depends ' +
        'on it) and <b>Disabled</b> (never started). In the registry it is the value <code>Start</code>: 2, 3 or 4, and ' +
        'delayed is 2 with <code>DelayedAutostart</code> = 1.</p>' +
        '<p>A service lists what it depends on in the value <code>DependOnService</code>. Such a [[dependency]] is requirement and order in one: before a service, the ' +
        'service manager starts the services it depends on, even manual ones, and waits for them. If one fails to start or ' +
        'is disabled (1058), the dependent does not start either (1068). Unlike systemd, there is no “requirement without ' +
        'order”. Stopping runs the other way: the services that depend on a service are stopped before it.</p>' +
        '<p>Recovery actions say what to do when a service crashes: for the first, second and every ' +
        'later crash, take no action, restart the service, run a program or restart the computer; the service manager ' +
        'counts the crashes and resets the count after a set number of days. A crash does not stop the services that ' +
        'depend on it. In systemd, <code>Restart=</code> in the unit file plays this part.</p>' +
        '<p>Common mistakes: that a manual service never starts by itself; that a dependency only sets the order and does ' +
        'not start the other service; that Disabled and Manual differ only at boot.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
