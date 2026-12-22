/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-dns-policies, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other).
   *text* is an English term, set in italics by the page (the Croatian term rule, COMMON.md §4). Policy, subnet and
   scope names, addresses and record data are data, not words. The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'DNS poslužitelji s opsezima zone, pravila i upit klijenta',

      // params
      client: 'Klijent',
      cOffice: 'ured',
      cBranch: 'podružnica',
      cVpn: 'VPN',
      cInternet: 'internet',
      server: 'Pita poslužitelja',
      branchPolicy: 'Pravilo za podružnicu',
      swapOrder: 'Zamijeni redoslijed 1 i 2',
      vpnInInternal: 'Dodaj VpnNet u pravilo',
      policyOnDns2: 'Pravila i na DNS2',
      blockPolicy: 'Pravilo za ExternalNet',
      blockOff: 'nema',
      then: 'Drugi upit',
      thenNone: 'nema drugog upita',
      thenOffice: 'pita klijent u uredu',
      thenBranch: 'pita klijent u podružnici',
      thenVpn: 'pita VPN klijent',
      thenInternet: 'pita klijent na internetu',
      thenVpnInInternal: 'isti, s promijenjenim „Dodaj VpnNet”',
      thenSwapOrder: 'isti, sa zamijenjenim redoslijedom',
      thenPolicyOnDns2: 'isti, s promijenjenim „Pravila i na DNS2”',
      thenBlockAction: 'isti, IGNORE ↔ DENY',

      // presets
      presetSplit: 'Dva odgovora',
      presetSplitHint: 'Ured dobiva 10.0.0.80, internet 203.0.113.80.',
      presetVpn: 'Bez VPN-a',
      presetVpnHint: 'VPN klijent dobiva javnu adresu; dodaj VpnNet.',
      presetOrder: 'Redoslijed',
      presetOrderHint: 'Podružnica je i u InternalNet: prvo pravilo pobjeđuje.',
      presetSecond: 'Drugi DNS',
      presetSecondHint: 'DNS2 nema pravila dok ih ne postaviš i na njemu.',
      presetIgnore: 'IGNORE/DENY',
      presetIgnoreHint: 'Bez odgovora ili odmah REFUSED.',

      // legend
      legWin: 'prvo koje se podudara: odlučuje',
      legNo: 'ne podudara se',
      legSkip: 'ne čita se',
      legScope: 'opseg koji daje odgovor',
      legChanged: 'promijenjeno u ovom koraku',

      // clients (nominative, in captions)
      cl_office: 'klijent u uredu',
      cl_branch: 'klijent u podružnici',
      cl_vpn: 'VPN klijent',
      cl_internet: 'klijent na internetu',

      // server cards
      zoneLine: 'zona {zone}, u AD-u',
      scopesTitle: '*Zone scopes* (opsezi zone)',
      scopeDefault: 'zadani',
      subnetsTitle: 'Podmreže klijenata',
      noSubnets: 'nema podmreža klijenata',
      policiesTitle: 'Pravila',
      noPolicies: 'nema pravila',
      tagChanged: 'izmijenjeno za upit 2',
      notHere: 'AD replicira zonu s njezinim opsezima, ali ne podmreže klijenata ni pravila.',
      asked: 'prima upit',
      contains: 'sadrži adresu klijenta',

      // policy table (K4)
      rtTitle: '*Policies* (pravila) za upite na {server}, redoslijedom obrade',
      colCrit: 'uvjeti',
      colAction: 'akcija → opseg',
      lvlServer: 'poslužitelj',
      lvlZone: 'zona',
      markQuery: 'upit {n}',
      implicit: 'nijedno pravilo se ne podudara → zadani opseg',
      wWin: 'prvo se podudara',
      wSkip: 'ne čita se',
      outDeny: 'REFUSED',
      outIgnore: 'odbačen',
      noteIn: 'u: {list}',
      noteInNone: 'ni u jednoj podmreži',
      crit_ClientSubnet: 'podmreža klijenta',
      crit_ServerInterfaceIP: 'adresa poslužitelja',
      crit_QType: 'vrsta upita',
      crit_FQDN: 'ime',
      crit_TimeOfDay: 'doba dana',
      cond_AND: 'i',
      cond_OR: 'ili',

      // trace
      traceTitle: 'Upit {n}',
      ph_send: 'upit',
      ph_server: 'poslužitelj',
      ph_zone: 'zona',
      ph_decide: 'odluka',
      ph_answer: 'odgovor',
      trIn: 'u: {list}',
      trInNone: 'ni u jednoj podmreži',
      trNoPolicies: 'nema pravila',
      trNoMatch: 'nijedno se pravilo ne podudara',
      trMatch: '{order}. {pol} se podudara',
      trSkipped: 'pravila se ne čitaju',
      trDefault: 'nijedno pravilo',
      trDrop: 'odbaci upit',
      trRefuse: 'odbij upit',
      ansNoReply: 'nema odgovora, istek vremena',
      answersTitle: 'Odgovori',
      ansWaiting: 'čeka',
      noChange: 'ništa se ne mijenja',

      // captions
      capStart1: 'Upit: {client} ({ip}) pita {server} za {name}. Korak naprijed prolazi pet faza.',
      capStart2: 'Dva upita: najprije {client} ({ip}) pita {server} za {name}, a zatim — {change}.',
      capQ: 'Upit {n}: ',
      capSend: '{client} ({ip}) šalje upit za {name} poslužitelju {server}.',
      capIn: 'Adresa je u podmreži {list}.',
      capInMany: 'Adresa je u podmrežama {list}.',
      capInNone: '{server} nema nijedne podmreže klijenata koja sadrži {ip}.',
      capNoSubnets: '{server} nema definiranih podmreža klijenata.',
      capServerNone: '{server} nema pravila na razini poslužitelja.',
      capServerNo: 'Nijedno se pravilo na razini poslužitelja ne podudara.',
      capServerHit: 'Pravilo poslužitelja {pol} (redoslijed {order}) se podudara: ono odlučuje, a pravila zone se ne čitaju.',
      capZoneSkipped: 'Pravila zone se ne čitaju: već se podudaralo pravilo poslužitelja.',
      capZoneNone: '{server} nema pravila za zonu {zone}.',
      capZoneNo: 'Nijedno se pravilo zone ne podudara s adresom {ip}.',
      capZoneHit: 'Pravilo {pol} (redoslijed {order}) prvo se podudara; ostala se ne čitaju.',
      capOrder: 'I {other} bi se podudaralo, ali je kasnije: odlučuje redoslijed obrade, a ne koja je podmreža uža.',
      capDecideAllow: 'Akcija ALLOW: odgovor daje *zone scope* (opseg zone) {scope}.',
      capDecideDefault: 'Nijedno se pravilo nije podudaralo: odgovor daje *default scope* (zadani opseg).',
      capDecideDeny: 'Akcija DENY: poslužitelj odbija upit.',
      capDecideIgnore: 'Akcija IGNORE: poslužitelj odbacuje upit i ništa ne šalje.',
      capAnsPolicy: 'Upit dolazi iz {ip}, a to je {subnet}: prvo pravilo koje se podudara daje odgovor iz *zone scope* (opsega zone) {scope} — {addr}.',
      capAnsDns2: '{server} nema ta pravila: pravila se postavljaju na svakom poslužitelju posebno, pa isti klijent dobiva javnu adresu {addr}.',
      capAnsUnnamed: '{ip} je u {subnet}, ali je nijedno pravilo ne navodi: dobiva javnu adresu {addr}, pa promet ide van kroz vatrozid i natrag unutra (*hairpin*).',
      capAnsNone: '{ip} nije ni u jednoj podmreži klijenata: nijedno se pravilo ne podudara, pa odgovor daje zadani opseg — {addr}.',
      capAnsRefused: 'Odgovor REFUSED stiže odmah: klijent zna da je odbijen.',
      capAnsIgnore: 'Odgovora nema: klijent ponavlja upit pa odustaje kad istekne vrijeme (*timeout*).',
      capAnsNx: 'Opseg {scope} nema taj zapis: NXDOMAIN.',
      capCompare: 'Upit 1: {a}; upit 2: {b}.',
      capSame: 'Isti odgovor kao u upitu 1.',
      listSep: ', ',
      and: ' i ',

      explain: '<p><b>Razdvojeni DNS</b> (<i>split-brain</i>, <i>split-horizon</i>): isto ime daje unutarnjim klijentima ' +
        'unutarnju adresu, a ostalima javnu. Na Windows Serveru (od 2016.) za to ne trebaju dvije zone: jedna zona ima više ' +
        '<i>zone scopes</i> (<b>opsega zone</b>), svaki sa svojim zapisima, a zadani opseg su zapisi same zone.</p>' +
        '<p><i>Client subnets</i> (<b>podmreže klijenata</b>) imenuju raspone adresa. <i>Query resolution policies</i> ' +
        '(<b>pravila za razlučivanje upita</b>) imaju uvjete (podmreža klijenta, adresa poslužitelja, vrsta upita, ime, doba ' +
        'dana; EQ ili NE, spojeni s AND ili OR) i akciju: ALLOW daje odgovor iz navedenog opsega, DENY vraća REFUSED, IGNORE ' +
        'ne šalje ništa. Na razini poslužitelja smije samo DENY ili IGNORE.</p>' +
        '<p>Pravila se čitaju <b>redoslijedom obrade</b>, najprije ona na razini poslužitelja, zatim ona zone. <b>Prvo</b> koje ' +
        'se podudara odlučuje, ostala se ne čitaju; ako se nijedno ne podudara, odgovor daje zadani opseg. Kad se podmreže preklapaju, ' +
        'pobjeđuje pravilo s manjim brojem, a ne ono s užom podmrežom.</p>' +
        '<p>Podmreže klijenata i pravila postavljaju se na <b>svakom poslužitelju</b>: AD replicira zonu zajedno s njezinim ' +
        'opsezima, ali ne i njih. ' +
        'Drugi DNS poslužitelji imaju isto pod imenom <i>views</i>. Razdvojeni DNS složen od dvije odvojene zone radi isto, ' +
        'ali se dvije kopije zapisa s vremenom nehotice razilaze. Isti se izraz ' +
        '<i>split-brain</i> rabi i za kvar, kad dva primarna poslužitelja nehotice drže različite zone istog imena. ' +
        'Usporedi simulator „Odlučuje prvi pogodak”.</p>'
    },

    en: {
      stage: 'DNS servers with zone scopes, policies and a client\'s query',

      client: 'Client',
      cOffice: 'office',
      cBranch: 'branch',
      cVpn: 'VPN',
      cInternet: 'internet',
      server: 'Asks the server',
      branchPolicy: 'Branch policy',
      swapOrder: 'Swap the order of 1 and 2',
      vpnInInternal: 'Add VpnNet to the policy',
      policyOnDns2: 'Policies on DNS2 too',
      blockPolicy: 'Policy for ExternalNet',
      blockOff: 'none',
      then: 'Second query',
      thenNone: 'no second query',
      thenOffice: 'the office client asks',
      thenBranch: 'the branch client asks',
      thenVpn: 'the VPN client asks',
      thenInternet: 'the internet client asks',
      thenVpnInInternal: 'the same, “Add VpnNet” switched',
      thenSwapOrder: 'the same, with the order swapped',
      thenPolicyOnDns2: 'the same, “Policies on DNS2 too” switched',
      thenBlockAction: 'the same, IGNORE ↔ DENY',

      presetSplit: 'Split-brain',
      presetSplitHint: 'The office gets 10.0.0.80, the internet 203.0.113.80.',
      presetVpn: 'VPN left out',
      presetVpnHint: 'The VPN client gets the public address; add VpnNet.',
      presetOrder: 'Order wins',
      presetOrderHint: 'The branch is in InternalNet too: the first policy wins.',
      presetSecond: 'Second server',
      presetSecondHint: 'DNS2 has no policies until you set them there too.',
      presetIgnore: 'IGNORE/DENY',
      presetIgnoreHint: 'No answer, or REFUSED at once.',

      legWin: 'first match: decides',
      legNo: 'does not match',
      legSkip: 'not evaluated',
      legScope: 'scope that answers',
      legChanged: 'changed in this step',

      cl_office: 'the office client',
      cl_branch: 'the branch client',
      cl_vpn: 'the VPN client',
      cl_internet: 'the internet client',

      zoneLine: 'zone {zone}, in AD',
      scopesTitle: 'Zone scopes',
      scopeDefault: 'default',
      subnetsTitle: 'Client subnets',
      noSubnets: 'no client subnets',
      policiesTitle: 'Policies',
      noPolicies: 'no policies',
      tagChanged: 'changed for query 2',
      notHere: 'AD replicates the zone with its scopes, not the client subnets or policies.',
      asked: 'gets the query',
      contains: 'contains the client\'s address',

      rtTitle: 'Policies for queries to {server}, in processing order',
      colCrit: 'criteria',
      colAction: 'action → scope',
      lvlServer: 'server',
      lvlZone: 'zone',
      markQuery: 'query {n}',
      implicit: 'no policy matches → default scope',
      wWin: 'first match',
      wSkip: 'not evaluated',
      outDeny: 'REFUSED',
      outIgnore: 'dropped',
      noteIn: 'in: {list}',
      noteInNone: 'in no subnet',
      crit_ClientSubnet: 'client subnet',
      crit_ServerInterfaceIP: 'server address',
      crit_QType: 'query type',
      crit_FQDN: 'name',
      crit_TimeOfDay: 'time of day',
      cond_AND: 'and',
      cond_OR: 'or',

      traceTitle: 'Query {n}',
      ph_send: 'query',
      ph_server: 'server',
      ph_zone: 'zone',
      ph_decide: 'decision',
      ph_answer: 'answer',
      trIn: 'in: {list}',
      trInNone: 'in no subnet',
      trNoPolicies: 'no policies',
      trNoMatch: 'no policy matches',
      trMatch: '{order}. {pol} matches',
      trSkipped: 'policies not evaluated',
      trDefault: 'no policy',
      trDrop: 'drop the query',
      trRefuse: 'refuse the query',
      ansNoReply: 'no answer, timeout',
      answersTitle: 'Answers',
      ansWaiting: 'waiting',
      noChange: 'nothing changes',

      capStart1: 'A query: {client} ({ip}) asks {server} for {name}. Each step is one of five phases.',
      capStart2: 'Two queries: first {client} ({ip}) asks {server} for {name}, then — {change}.',
      capQ: 'Query {n}: ',
      capSend: '{client} ({ip}) sends a query for {name} to {server}.',
      capIn: 'The address is in subnet {list}.',
      capInMany: 'The address is in subnets {list}.',
      capInNone: '{server} has no client subnet that contains {ip}.',
      capNoSubnets: '{server} has no client subnets defined.',
      capServerNone: '{server} has no server-level policies.',
      capServerNo: 'No server-level policy matches.',
      capServerHit: 'Server policy {pol} (order {order}) matches: it decides, and the zone policies are not evaluated.',
      capZoneSkipped: 'The zone policies are not evaluated: a server policy has already matched.',
      capZoneNone: '{server} has no policies for zone {zone}.',
      capZoneNo: 'No zone policy matches {ip}.',
      capZoneHit: 'Policy {pol} (order {order}) is the first to match; the rest are not evaluated.',
      capOrder: '{other} would match too, but it comes later: processing order decides, not which subnet is narrower.',
      capDecideAllow: 'Action ALLOW: the answer comes from the *zone scope* {scope}.',
      capDecideDefault: 'No policy matched: the answer comes from the *default scope*.',
      capDecideDeny: 'Action DENY: the server refuses the query.',
      capDecideIgnore: 'Action IGNORE: the server drops the query and sends nothing.',
      capAnsPolicy: 'The query comes from {ip}, which is {subnet}: the first matching policy answers from the {scope} *zone scope*, {addr}.',
      capAnsDns2: '{server} has no such policy: policies are set on each server, so the same client gets the public address {addr}.',
      capAnsUnnamed: '{ip} is in {subnet}, but no policy names it: it gets the public address {addr}, so its traffic goes out through the firewall and back in (*hairpin*).',
      capAnsNone: '{ip} is in no client subnet: no policy matches, so the default scope answers — {addr}.',
      capAnsRefused: 'REFUSED arrives at once: the client knows it was refused.',
      capAnsIgnore: 'No answer: the client asks again, then gives up when its time runs out (*timeout*).',
      capAnsNx: 'Scope {scope} has no such record: NXDOMAIN.',
      capCompare: 'Query 1: {a}; query 2: {b}.',
      capSame: 'The same answer as query 1.',
      listSep: ', ',
      and: ' and ',

      explain: '<p><b>Split-brain</b> (split-horizon) DNS: the same name gives internal clients an internal address and ' +
        'everyone else a public one. On Windows Server (2016 and later) this needs no second zone: one zone has several ' +
        '<b>zone scopes</b>, each with its own records, and the default scope is the zone\'s own records.</p>' +
        '<p><b>Client subnets</b> name address ranges. <b>Query resolution policies</b> have criteria (client subnet, ' +
        'server address, query type, name, time of day; EQ or NE, joined with AND or OR) and an action: ALLOW answers from ' +
        'the named scope, DENY answers REFUSED, IGNORE sends nothing. At server level only DENY or IGNORE is allowed.</p>' +
        '<p>Policies are evaluated in <b>processing order</b>, the server-level ones first, then the zone\'s. The ' +
        '<b>first</b> that matches decides and the rest are not read; if none matches, the default scope answers. When ' +
        'subnets overlap, the policy with the lower number wins, not the one with the narrower subnet.</p>' +
        '<p>Client subnets and policies are set on <b>each server</b>: AD replicates the zone with its scopes, not these. Other ' +
        'DNS servers offer the same as <i>views</i>. A split-brain built from two separate zones does the same, but its two ' +
        'copies of the records drift apart by accident. The same term, split-brain, is also used for a fault: two primaries that ' +
        'hold different zones of one name by accident. Compare the simulator "First match wins".</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
