/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of lnx-policy-routing, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array plural forms (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term.
   Commands, addresses, table names and outputs are data: the page writes them with translate="no", never from here.
   The title and subtitle come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Usmjernik rt1, njegova pravila i tablice, i mreža oko njega',
      // params
      script: 'Scenarij',
      sOne: 'Jedan paket (biraš izvor i odredište)',
      source: 'Izvor',
      dst: 'Odredište',
      ruleFrom30: 'Pravilo 1000 za pc30',
      lanInTable100: 'LAN i u tablici 100',
      replyRule: 'Pravilo za 198.51.100.10',
      // presets
      pTwo: 'Dva izvora',
      pLeak: 'LAN kroz ISP-B',
      pEmpty: 'Prazna tablica',
      pReply: 'Odgovor usmjernika',
      pBlackhole: 'Blackhole',
      // legend
      legHit: 'pravilo odgovara',
      legWin: 'odlučuje',
      legEmpty: 'odgovara, tablica bez rute',
      legNo: 'ne odgovara',
      legSkip: 'ne čita se',
      legChanged: 'promijenjeno',
      // boxes
      rulesTitle: 'Pravila, po prioritetu',
      colSel: 'uvjet',
      colAction: 'radnja',
      colPrio: 'prior.',
      packetN: 'paket {n}',
      wHit: 'odgovara',
      wWin: 'odlučuje',
      wEmpty: 'nema rute',
      wSkip: 'ne čita se',
      tables: 'Tablice usmjeravanja',
      colDst: 'odredište',
      colHop: 'sljedeći skok',
      logRule: 'pravilo',
      noRouteNext: 'nema retka → dalje',
      next: 'dalje',
      localOwn: 'adrese samog rt1',
      noTable: 'tablica ne postoji',
      hereDst: 'traži se',
      outLan: 'LAN',
      outLocal: 'za rt1',
      outDrop: 'odbacuje',
      outErr: 'pogreška',
      vIspA: 'ISP-A',
      vIspB: 'ISP-B',
      packetBox: 'Paket',
      net: 'Mreža',
      noPacket: 'Još nije poslan nijedan paket.',
      fSrc: 'izvor',
      fDst: 'odredište',
      fIif: 'ušao na',
      fLocalOut: 'šalje ga sam rt1',
      askKernel: 'Pitanje jezgri',
      waiting: 'odluka još nije donesena',
      cmdBox: 'Naredba',
      logTitle: 'Poslani paketi',
      logEmpty: 'nijedan još',
      fateDelivered: 'stigao',
      fateFiltered: 'ISP ga odbacuje',
      fateLost: 'izgubljen',
      fateDropped: 'tiho odbačen',
      fateError: 'pogreška pošiljatelju',
      fateLocal: 'za rt1',
      // topology
      lan: 'LAN',
      internet: 'internet',
      router: 'usmjernik',
      ispA: 'ISP-A',
      ispB: 'ISP-B',
      bSends: 'šalje',
      bDecides: 'odlučuje',
      bGets: 'prima',
      bDropped: '✕ odbacuje',
      bLost: '✕ ne dobiva',
      bFiltered: '✕ tuđi izvor',
      bNotHere: '✕ ne usmjerava privatne',
      bForMe: 'za mene',
      // captions
      cStart: 'Prije svake rute čita se popis pravila, odozgo, po prioritetu. Pravilo koje odgovara bira tablicu; tek se u njoj traži ruta. Sljedeći korak šalje prvi paket.',
      cRule0: 'Pravilo 0 (from all) odgovara svakom paketu: prvo se gleda tablica local, s adresama samog rt1.',
      cRuleMatch: 'Pravilo {prio} ({sel}) odgovara, pa se ruta traži u tablici {table}.',
      cRuleMatchNotMain: 'Pravilo {prio} ({sel}) odgovara, pa se ruta traži u tablici {table}, a ne u main.',
      cRuleNo: 'Pravilo {prio} ne odgovara: {why}. Čita se sljedeće.',
      whyFrom: 'izvor {src} nije u {from}',
      whyTo: 'odredište {dst} nije u {to}',
      whyIif: 'paket nije ušao na {iif}',
      cBlackhole: 'Pravilo {prio} ({sel}) odgovara i kaže blackhole: paket se tiho odbacuje. Nijedna tablica se ne čita.',
      cUnreachable: 'Pravilo {prio} ({sel}) odgovara i kaže {action}: paket se odbacuje, a pošiljatelj dobiva poruku o pogrešci. Nijedna tablica se ne čita.',
      cLocalMiss: 'Tablica local ima adrese samog rt1 (i broadcast adrese), a {dst} nije među njima: nema rute, pa se čita sljedeće pravilo.',
      cLocalHit: '{dst} je adresa samog rt1: tablica local ima redak za nju, pa paket ostaje u rt1. Ostala pravila se ne čitaju.',
      cNoTable: 'Tablica {table} ne postoji: pravilo je odgovaralo, ali rute nema, pa se čita sljedeće pravilo, kao da pravila nema.',
      cTableMiss: 'U tablici {table} nijedan redak ne sadrži {dst}: nema rute, pa se čita sljedeće pravilo.',
      cOne: 'U tablici {table} jedini redak koji sadrži {dst} je {win}: {how}.',
      cOneDefault: 'Ondje je jedina ruta {win}, {how}.',
      cMany: 'U tablici {table} adresu {dst} sadrži {k}; vrijedi najdulji prefiks, {win}: {how}.',
      kRows: ['{n} redak', '{n} retka', '{n} redaka'],
      howVia: 'prema {isp}, preko {via}',
      howLan: 'izravno na LAN, kroz eth2',
      cDirect: '{dst} je na istoj mreži kao {host}: {host} ga šalje izravno po LAN-u do {to}, a rt1 se uopće ne pita. Pravila usmjernika tu ne vrijede.',
      notAsked: 'rt1 se ne pita: paket ide izravno po LAN-u',
      cNoRoute: 'Ni zadnje pravilo nije dalo rutu: Network is unreachable.',
      cFwdInet: 'Paket izlazi kroz {dev} prema {isp} i stiže do {dst}.',
      cFwdLan: 'Paket izlazi kroz eth2 i stiže do {host} na LAN-u.',
      cFwdLost: 'Paket za {dst} otišao je prema {isp}, a ISP privatnu adresu ne vraća natrag: {host} ga ne dobiva. Pravilo za izvor hvata i promet unutar LAN-a.',
      cFwdFiltered: 'Odgovor izlazi prema {isp}, ali s izvorom {src}, adresom druge vanjske veze. {isp} propušta samo izvorišne adrese koje je sam dodijelio i odbacuje ga.',
      cCompare: 'Isto odredište, različiti izvori, različite tablice: put je izabralo pravilo, ne odredište.',
      cRouteAdd: 'U tablicu {table} dodan je redak {route}. Tablica main se ne mijenja.',
      cRouteAddDup: 'Redak {route} već je u tablici {table}: jezgra odbija dodavanje (File exists). Ništa se ne mijenja.',
      cRuleAdd: 'Dodano je pravilo bez prioriteta: jezgra mu daje {prio}, jedan manje od drugog pravila na popisu (prvog iza pravila 0), pa se čita prije njega.',
      cRuleAddDup: 'Isto pravilo već postoji. Bez prioriteta dobiva novi, {prio}, pa ga jezgra prihvaća još jednom; s istim prioritetom odbila bi ga (File exists).',
      cRuleAddRefused: 'Isto pravilo s istim prioritetom već postoji: jezgra ga odbija (File exists). Ništa se ne mijenja.',
      explain:
        '<p>Obično usmjeravanje gleda samo odredište: u jednoj tablici traži redak s najduljim prefiksom koji ga sadrži. ' +
        '<i lang="en">Policy routing</i> (usmjeravanje po pravilu) dodaje korak prije toga: popis pravila (ip rule) bira <b>u kojoj</b> ' +
        'tablici će se tražiti. Pravilo može gledati izvorišnu adresu (from), odredište (to) i ulazno sučelje (iif).</p>' +
        '<p>Pravila se čitaju po prioritetu, od manjeg broja prema većem; dva s istim brojem redom kojim su dodana. Zadana su tri: ' +
        '0 → local (adrese samog usmjernika i broadcast adrese), 32766 → main, 32767 → default. Ako tablica pravila nema rutu za odredište, ili ne postoji, ' +
        'čita se sljedeće pravilo. Radnje blackhole, unreachable i prohibit završavaju odluku bez ijedne tablice. Pravilo dodano bez ' +
        'prioriteta dobiva broj za jedan manji od drugog pravila na popisu.</p>' +
        '<p>Zato ip route ne pokazuje „tablicu usmjeravanja”, nego samo tablicu main. Pravilo za izvor hvata sve s tog izvora, i promet ' +
        'unutar LAN-a: odgovor usmjernika s adrese prema ISP-B računalu na LAN-u završi kod ISP-B ako tablica 100 ima samo [[default route]]. ' +
        'I bez toga odgovor samog usmjernika prolazi pravila: bez pravila za njegovu adresu prema ISP-B odlazi kroz ISP-A, a ISP koji ' +
        'filtrira izvorišne adrese propušta samo one koje je sam dodijelio. Promet između dvaju računala istog LAN-a ne ide kroz usmjernik.</p>' +
        '<p>Pretpostavlja se da stroga provjera povratnog puta (rp_filter=1) nije uključena; uz nju bi usmjernik bez pravila za svoju adresu prema ISP-B odbacio već i zahtjev ' +
        'koji uđe kroz eth1.</p>' +
        '<p>Oznaku koju paketu daje filtar paketa (fwmark) pravilo također može gledati; to se ovdje ne prikazuje, kao ni više jednakih ' +
        'ruta, VRF i IPv6. Prevođenje adresa LAN-a na izlazu pretpostavlja se i ne crta.</p>'
    },
    en: {
      stage: 'Router rt1, its rules and tables, and the network around it',
      script: 'Scenario',
      sOne: 'One packet (pick the source and destination)',
      source: 'Source',
      dst: 'Destination',
      ruleFrom30: 'Rule 1000 for pc30',
      lanInTable100: 'LAN in table 100 too',
      replyRule: 'Rule for 198.51.100.10',
      pTwo: 'Two sources',
      pLeak: 'LAN through ISP-B',
      pEmpty: 'Empty table',
      pReply: 'The router\'s reply',
      pBlackhole: 'Blackhole',
      legHit: 'rule matches',
      legWin: 'decides',
      legEmpty: 'matches, table has no route',
      legNo: 'does not match',
      legSkip: 'not read',
      legChanged: 'changed',
      rulesTitle: 'Rules, by priority',
      colSel: 'selector',
      colAction: 'action',
      colPrio: 'prio.',
      packetN: 'packet {n}',
      wHit: 'matches',
      wWin: 'decides',
      wEmpty: 'no route',
      wSkip: 'not read',
      tables: 'Routing tables',
      colDst: 'destination',
      colHop: 'next hop',
      logRule: 'rule',
      noRouteNext: 'no row → next',
      next: 'next',
      localOwn: 'rt1\'s own addresses',
      noTable: 'the table does not exist',
      hereDst: 'looking for',
      outLan: 'LAN',
      outLocal: 'for rt1',
      outDrop: 'drops',
      outErr: 'error',
      vIspA: 'ISP-A',
      vIspB: 'ISP-B',
      packetBox: 'Packet',
      net: 'Network',
      noPacket: 'No packet sent yet.',
      fSrc: 'source',
      fDst: 'destination',
      fIif: 'came in on',
      fLocalOut: 'rt1 sends it itself',
      askKernel: 'Asking the kernel',
      waiting: 'not decided yet',
      cmdBox: 'Command',
      logTitle: 'Packets sent',
      logEmpty: 'none yet',
      fateDelivered: 'arrived',
      fateFiltered: 'the ISP drops it',
      fateLost: 'lost',
      fateDropped: 'dropped silently',
      fateError: 'error to the sender',
      fateLocal: 'for rt1',
      lan: 'LAN',
      internet: 'internet',
      router: 'router',
      ispA: 'ISP-A',
      ispB: 'ISP-B',
      bSends: 'sends',
      bDecides: 'decides',
      bGets: 'receives',
      bDropped: '✕ drops',
      bLost: '✕ never gets it',
      bFiltered: '✕ foreign source',
      bNotHere: '✕ won\'t route private',
      bForMe: 'for me',
      cStart: 'Before any route, the rule list is read, top down, by priority. The rule that matches picks a table; only there is the route looked up. The next step sends the first packet.',
      cRule0: 'Rule 0 (from all) matches every packet: the local table, with rt1\'s own addresses, is looked at first.',
      cRuleMatch: 'Rule {prio} ({sel}) matches, so the route is looked up in table {table}.',
      cRuleMatchNotMain: 'Rule {prio} ({sel}) matches, so the route is looked up in table {table}, not in main.',
      cRuleNo: 'Rule {prio} does not match: {why}. The next one is read.',
      whyFrom: 'the source {src} is not in {from}',
      whyTo: 'the destination {dst} is not in {to}',
      whyIif: 'the packet did not come in on {iif}',
      cBlackhole: 'Rule {prio} ({sel}) matches and says blackhole: the packet is dropped silently. No table is read.',
      cUnreachable: 'Rule {prio} ({sel}) matches and says {action}: the packet is dropped and the sender gets an error message. No table is read.',
      cLocalMiss: 'The local table holds rt1\'s own addresses (and the broadcast ones), and {dst} is not one of them: no route, so the next rule is read.',
      cLocalHit: '{dst} is an address of rt1 itself: the local table has a row for it, so the packet stays in rt1. The other rules are not read.',
      cNoTable: 'Table {table} does not exist: the rule matched, but there is no route, so the next rule is read, as if the rule were not there.',
      cTableMiss: 'No row in table {table} contains {dst}: no route, so the next rule is read.',
      cOne: 'The only row of table {table} that contains {dst} is {win}: {how}.',
      cOneDefault: 'Its only route is {win}, {how}.',
      cMany: 'In table {table}, {k} contain {dst}; the longest prefix wins, {win}: {how}.',
      kRows: ['{n} row', '{n} rows'],
      howVia: 'towards {isp}, via {via}',
      howLan: 'straight onto the LAN, out of eth2',
      cDirect: '{dst} is on the same network as {host}: {host} sends it straight across the LAN to {to}, and rt1 is not asked at all. The router\'s rules do not apply here.',
      notAsked: 'rt1 is not asked: the packet goes straight across the LAN',
      cNoRoute: 'Not even the last rule gave a route: Network is unreachable.',
      cFwdInet: 'The packet leaves through {dev} towards {isp} and reaches {dst}.',
      cFwdLan: 'The packet leaves through eth2 and reaches {host} on the LAN.',
      cFwdLost: 'The packet for {dst} went to {isp}, and an ISP does not route a private address back: {host} never gets it. A source rule catches traffic inside the LAN too.',
      cFwdFiltered: 'The reply leaves towards {isp}, but with the source {src}, the other uplink\'s address. {isp} only passes source addresses it assigned itself, and drops it.',
      cCompare: 'Same destination, different sources, different tables: the rule picked the path, not the destination.',
      cRouteAdd: 'The row {route} is added to table {table}. Table main does not change.',
      cRouteAddDup: 'The row {route} is in table {table} already: the kernel refuses to add it (File exists). Nothing changes.',
      cRuleAdd: 'A rule is added without a priority: the kernel gives it {prio}, one less than the second rule in the list (the first after rule 0), so it is read before that one.',
      cRuleAddDup: 'The same rule exists already. Without a priority it gets a new one, {prio}, so the kernel accepts it once more; at the same priority it would refuse it (File exists).',
      cRuleAddRefused: 'The same rule exists already at the same priority: the kernel refuses it (File exists). Nothing changes.',
      explain:
        '<p>Plain routing looks only at the destination: in one table it finds the row with the longest prefix containing it. ' +
        '<i>Policy routing</i> adds a step before that: a list of rules (ip rule) picks <b>which</b> table to look in. ' +
        'A rule can look at the source address (from), the destination (to) and the incoming interface (iif).</p>' +
        '<p>Rules are read by priority, the lower number first; two with the same number in the order they were added. There are three ' +
        'by default: 0 → local (the router\'s own and the broadcast addresses), 32766 → main, 32767 → default. If a rule\'s table has no route for the ' +
        'destination, or does not exist, the next rule is read. The actions blackhole, unreachable and prohibit end the decision without ' +
        'any table. A rule added without a priority gets one less than the second rule in the list.</p>' +
        '<p>That is why ip route does not show "the routing table", only the table main. A source rule catches everything from that source, ' +
        'traffic inside the LAN included: the router\'s reply from its ISP-B address to a LAN host ends up at ISP-B if table 100 holds only a [[default route]]. ' +
        'The router\'s own replies go through the rules too: without a rule for its ISP-B address they leave through ISP-A, and an ISP that ' +
        'filters source addresses passes only the ones it assigned. Traffic between two hosts of one LAN does not go through the router.</p>' +
        '<p>Strict reverse path checking (rp_filter=1) is assumed to be off; with it, and without a rule for its ISP-B address, the router would drop the request itself ' +
        'as it comes in on eth1.</p>' +
        '<p>A rule can also look at a mark the packet filter puts on a packet (fwmark); that is not shown here, nor multipath routes, VRFs ' +
        'or IPv6. Address translation of the LAN on the way out is assumed and not drawn.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
