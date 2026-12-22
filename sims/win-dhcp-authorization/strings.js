/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-dhcp-authorization, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). *word* is an English term in
   italics on the Croatian page (the page's rich() turns it into <em lang="en">). Terms missing from kit/glossary.js
   are written out (NOTES.md, "Term pairs").
   Server names, addresses, times, event numbers, message names and the domain are data: the page writes them with
   translate="no". */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'DHCP poslužitelji, AD i klijent: poruke korak po korak',

      // lane cards
      laneClient: 'klijent',
      laneAd: 'AD',
      kindDomain: 'Windows, član domene',
      kindWorkgroup: 'Windows, radna grupa',
      kindOther: 'nije Windows',
      noAsk: 'ne pita AD',
      authYes: 'ovlašten',
      authNo: 'nije ovlašten',
      authNull: 'nije provjerio',
      authFound: 'našao domenu',
      authNone: 'nije našao domenu',
      serving: 'služi',
      silent: 'šuti',
      checked: 'provjera {at}',
      nextCheck: 'sljedeća {at}',
      notStarted: 'usluga još ne radi',
      eventLine: 'događaj {ev}',
      scope: 'opseg',
      clOff: 'isključen',
      clSelecting: 'bira ponudu',
      clRequesting: 'traži adresu',
      clBound: 'ima adresu',
      clInit: 'bez adrese',
      clAddr: 'adresa',
      clGw: 'pristupnik',
      clNone: 'nema',
      clWrong: 'nije mreža tvrtke',
      adList: 'ovlašteni DHCP poslužitelji',
      adEmpty: 'nijedan',
      clock: 'vrijeme',

      // chart
      chipAsk: 'ovlašten?',
      chipListed: 'na popisu ✓',
      chipNotListed: 'nije na popisu ✕',
      noDomainField: 'bez domene',
      chartEmpty: 'Još nema poruka: usluga DHCP kreće u 0:00.',
      earlier: ['↑ još {n} redak', '↑ još {n} retka', '↑ još {n} redaka'],
      reServes: 'služi',
      reSilent1046: 'šuti · 1046',
      reSilent: 'nije ovlašten, šuti',
      reSilentShort: 'šuti',
      reStopped: 'stao je, šuti',
      reTakes: 'uzima',
      reLate: 'kasni, ignorira',
      reFrees: 'oslobađa ponudu',
      reBound: 'ima adresu',
      reWrongNet: 'kriva mreža!',
      reDomain: 'domena!',
      reNoDomain: 'bez domene',
      noteAuth: '+ {srv} (admin)',
      noteUnauth: '− {srv} (admin)',
      noteStops: 'staje · 1045',
      noteServes: 'služi',
      noteServesNone: 'nitko ne odgovara: služi',
      noteNoOffer: 'nema ponude',
      causeCheck: 'provjera',
      causeStart: 'start',
      causeAdmin: 'admin',

      // captions
      capStart: '0:00. Usluga DHCP kreće na DHCP1 i DHCP2, Windows poslužiteljima u domeni {domain}. U AD-u je popis ovlaštenih DHCP poslužitelja; na njemu je {list}.',
      capStartWg: 'WG1 je Windows poslužitelj u radnoj grupi: AD ne može pitati.',
      capStartRogue: 'ROGUE je DHCP poslužitelj koji nije Windows (drugi DHCP softver ili mali usmjernik) na klijentovu segmentu.',
      and: ' i ',
      capAsk: '{srv} pokreće uslugu i prije prvog odgovora klijentu pita AD je li ovlašten: traži svoju adresu {ip} na popisu.',
      capAskAgain: '{time}: prošlo je 60 minuta od zadnje provjere, pa {srv} opet pita AD je li ovlašten.',
      capListed: '{srv} je na popisu: *authorized* (ovlašten) je i odgovara klijentima.',
      capListedNow: '{srv} je sad na popisu, pa od ove provjere odgovara klijentima.',
      capOverlap: 'Pazi: sad dva poslužitelja dijele isti opseg {net}. Takvi poslužitelji trebaju *failover* ili podijeljene raspone, inače mogu dati istu adresu dvama klijentima.',
      capNotListed: '{srv} nije na popisu, pa ne odgovara klijentima i zapisuje događaj {ev} u dnevnik događaja: *unauthorized* (neovlašteni) poslužitelj šuti.',
      capNotListedNow: '{srv} više nije na popisu: od ove provjere šuti i zapisuje događaj {ev}. Klijent koji već ima adresu od njega zadržava je, ali ga {srv} više neće obnoviti.',
      capInform: 'WG1 je u radnoj grupi i ne može pitati AD. Zato šalje DHCPINFORM svima na segmentu: odgovara li ovdje poslužitelj iz domene?',
      capInformAgain: '{time}: WG1 opet šalje DHCPINFORM; i u radnoj grupi provjera se ponavlja svakih 60 minuta.',
      capFound: '{list} odgovara porukom DHCPACK s domenom {domain}: na segmentu je poslužitelj domene. WG1 prestaje služiti i zapisuje događaj {ev}.',
      capFoundMany: '{list} odgovaraju porukom DHCPACK s domenom {domain}: na segmentu su poslužitelji domene. WG1 prestaje služiti i zapisuje događaj {ev}.',
      capSilentNoCount: '{list} šuti i ne odgovara ni na DHCPINFORM.',
      capSilentNoCountMany: '{list} šute i ne odgovaraju ni na DHCPINFORM.',
      capRogueNoDomain: 'ROGUE odgovara bez domene; to se ne računa.',
      capNone: 'Nijedan odgovor ne navodi domenu: WG1 ne vidi poslužitelja domene, pa služi klijentima.',
      capAuth: 'Administrator (član grupe Enterprise Admins) ovlašćuje DHCP2: njegova adresa ulazi na popis u AD-u. DHCP2 to još ne zna i šuti do sljedeće provjere u {next}.',
      capAuthEarly: 'Administrator (član grupe Enterprise Admins) ovlašćuje DHCP2 prije nego što se njegova usluga pokrene: pri prvoj provjeri već će biti na popisu.',
      capUnauth: 'Administrator uklanja DHCP1 s popisa ovlaštenih. DHCP1 i dalje služi: to saznaje tek pri sljedećoj provjeri, u {next}.',
      capUnauthEarly: 'Administrator uklanja DHCP1 s popisa prije nego što se njegova usluga pokrene.',
      capDiscover: '{time}: klijent se uključuje i šalje DHCPDISCOVER svima na segmentu.',
      capDiscoverSilent: '{list} šuti.',
      capDiscoverSilentMany: '{list} šute.',
      capOffer: '{srv} nudi {addr}. Klijent uzima prvu ponudu.',
      capOfferStill: '{srv} više nije na popisu u AD-u, ali to još ne zna, pa i dalje nudi {addr}.',
      capOfferRogue: 'Poslužitelj koji nije Windows ne zna za AD i odgovara prvi: nudi {addr}. Klijent uzima prvu ponudu — ovlaštenje ga ne štiti.',
      capOfferMany: '{first} odgovara prvi i nudi {addr}. Klijent uzima prvu ponudu.',
      capOfferLate: 'Ponudu od {late} prima kasnije i ignorira je.',
      capNoOffer: 'Nitko ne nudi adresu: nijedan poslužitelj ne služi. Klijent ostaje bez adrese i pokušavat će ponovno.',
      capRequest: 'Klijent šalje DHCPREQUEST svima, s oznakom poslužitelja koji je odabrao ({sid}).',
      capFreed: '{list} oslobađa svoju ponudu.',
      capFreedMany: '{list} oslobađaju svoje ponude.',
      capAck: '{srv} potvrđuje: klijent ima adresu {addr} i pristupnik {gw}.',
      capAckRogue: 'ROGUE potvrđuje: klijent ima {addr} i pristupnik {gw}, ali to nije mreža tvrtke, pa ne dolazi do kontrolera domene ni do ičega u {net}.',
      capRogueHelpless: 'DHCP1 je ovlašten i služi cijelo vrijeme, a ne može ništa.',
      capSnooping: 'Obrana od lažnih poslužitelja je *DHCP snooping* na preklopniku.',

      // controls
      pDhcp2: 'DHCP2 ovlašten od početka',
      pWg1: 'WG1 (radna grupa)',
      pRogue: 'ROGUE (nije Windows)',
      bAuth: 'Ovlasti DHCP2',
      bAuthHint: 'DHCP2 ulazi na popis u AD-u nakon poruka koje su u tijeku',
      bAuthDone: 'DHCP2 je na popisu ili upravo ide na njega (R vraća)',
      bUnauth: 'Ukloni ovlaštenje DHCP1',
      bUnauthHint: 'DHCP1 izlazi s popisa u AD-u nakon poruka koje su u tijeku',
      bUnauthDone: 'DHCP1 je uklonjen ili upravo izlazi s popisa (R vraća)',

      // presets
      presetSilent: 'Neovlašteni šuti',
      presetSilentHint: 'DHCP2 nije na popisu: pita AD, šuti i zapisuje događaj; klijent dobiva adresu od DHCP1.',
      presetAuth: 'Ovlasti DHCP2',
      presetAuthHint: 'Administrator dodaje DHCP2 u 0:10; DHCP2 počinje služiti tek pri provjeri u 1:00.',
      presetWg: 'Radna grupa',
      presetWgHint: 'WG1 šalje DHCPINFORM, DHCP1 odgovara s domenom, WG1 prestaje služiti.',
      presetRogue: 'Lažni poslužitelj',
      presetRogueHint: 'ROGUE odgovara prvi: klijent dobiva 192.168.88.23, a ovlašteni DHCP1 ne može ništa.',
      presetUnauth: 'Ukloni DHCP1',
      presetUnauthHint: 'DHCP1 izlazi s popisa u 0:10, a služi do provjere u 1:00.',

      // legend
      legUnicast: 'unicast',
      legBroadcast: '*broadcast*',
      legLookup: 'upit AD-u',
      legAuth: '✓ ovlašten · ✕ nije · ? nije provjerio',
      legService: '▶ služi · ■ šuti',
      legChanged: 'promijenjeno u ovom koraku',

      explain:
        '<p>U domeni Windows DHCP poslužitelj ne služi samo zato što je usluga instalirana. Pri pokretanju, a zatim ' +
        'svakih 60 minuta, pita Active Directory je li na popisu ovlaštenih DHCP poslužitelja (u particiji ' +
        'Configuration, pod <span translate="no">CN=NetServices</span>). Ako jest, odgovara klijentima. Ako nije, šuti i ' +
        'u dnevnik događaja zapisuje događaj 1046. Na popis ga stavlja član grupe Enterprise Admins.</p>' +
        '<p>Promjena popisa ne djeluje odmah: poslužitelj je saznaje pri sljedećoj provjeri. Uklonjeni poslužitelj ' +
        'zato još služi do svoje provjere, a tek ovlašteni još šuti.</p>' +
        '<p>Windows poslužitelj u radnoj grupi ne može pitati AD. Umjesto toga šalje DHCPINFORM na svoj segment; ako ' +
        'odgovori poslužitelj koji navodi domenu, prestaje služiti (događaj 1045).</p>' +
        '<p>DHCP poslužitelj koji nije Windows (drugi softver ili mali usmjernik) ne zna ništa o AD-u i odgovara na ' +
        'svaki DHCPDISCOVER. Klijent uzima prvu ponudu, pa dobiva adresu i [[gateway]] tuđe mreže. Ovlaštenje samo ' +
        'drži Windows poslužitelje pristojnima; od lažnih poslužitelja štiti <em lang="en">DHCP snooping</em> na ' +
        'preklopniku.</p>' +
        '<p>Česte zablude: „ovlaštenje zaustavlja lažne DHCP poslužitelje” (samo Windows), „klijenti koriste samo ' +
        'ovlašteni poslužitelj”, „uklanjanje ovlaštenja djeluje odmah”.</p>'
    },
    en: {
      stage: 'DHCP servers, AD and a client: the messages step by step',

      laneClient: 'client',
      laneAd: 'AD',
      kindDomain: 'Windows, domain member',
      kindWorkgroup: 'Windows, workgroup',
      kindOther: 'not Windows',
      noAsk: 'does not ask AD',
      authYes: 'authorized',
      authNo: 'not authorized',
      authNull: 'not checked',
      authFound: 'found a domain',
      authNone: 'found no domain',
      serving: 'serving',
      silent: 'silent',
      checked: 'checked {at}',
      nextCheck: 'next {at}',
      notStarted: 'service not started',
      eventLine: 'event {ev}',
      scope: 'scope',
      clOff: 'switched off',
      clSelecting: 'choosing an offer',
      clRequesting: 'requesting',
      clBound: 'has an address',
      clInit: 'no address',
      clAddr: 'address',
      clGw: 'gateway',
      clNone: 'none',
      clWrong: 'not the company network',
      adList: 'authorized DHCP servers',
      adEmpty: 'none',
      clock: 'time',

      chipAsk: 'authorized?',
      chipListed: 'listed ✓',
      chipNotListed: 'not listed ✕',
      noDomainField: 'no domain',
      chartEmpty: 'No messages yet: the DHCP service starts at 0:00.',
      earlier: ['↑ {n} earlier row', '↑ {n} earlier rows'],
      reServes: 'serves',
      reSilent1046: 'silent · 1046',
      reSilent: 'not authorized, silent',
      reSilentShort: 'silent',
      reStopped: 'stopped, silent',
      reTakes: 'takes it',
      reLate: 'late, ignored',
      reFrees: 'frees its offer',
      reBound: 'has an address',
      reWrongNet: 'wrong network!',
      reDomain: 'a domain!',
      reNoDomain: 'no domain',
      noteAuth: '+ {srv} (admin)',
      noteUnauth: '− {srv} (admin)',
      noteStops: 'stops · 1045',
      noteServes: 'serves',
      noteServesNone: 'nobody answers: serves',
      noteNoOffer: 'no offer',
      causeCheck: 'check',
      causeStart: 'start',
      causeAdmin: 'admin',

      capStart: '0:00. The DHCP service starts on DHCP1 and DHCP2, Windows servers in the domain {domain}. AD holds the list of authorized DHCP servers; on it: {list}.',
      capStartWg: 'WG1 is a Windows server in a workgroup: it cannot ask AD.',
      capStartRogue: 'ROGUE is a DHCP server that isn\'t Windows (other DHCP software or a small router) on the client\'s segment.',
      and: ' and ',
      capAsk: '{srv} starts its service and, before it answers any client, asks AD whether it is authorized: it looks for its address {ip} on the list.',
      capAskAgain: '{time}: 60 minutes since its last check, so {srv} asks AD again whether it is authorized.',
      capListed: '{srv} is on the list: it is authorized and answers clients.',
      capListedNow: '{srv} is on the list now, so from this check on it answers clients.',
      capOverlap: 'Careful: two servers now hand out the same scope {net}. Such servers need failover or split ranges, or they may give one address to two clients.',
      capNotListed: '{srv} isn\'t on the list, so it doesn\'t answer clients and logs event {ev} in the event log: an unauthorized server stays silent.',
      capNotListedNow: '{srv} is no longer on the list: from this check on it stays silent and logs event {ev}. A client that already has an address from it keeps it, but {srv} won\'t renew it.',
      capInform: 'WG1 is in a workgroup and cannot ask AD. So it sends DHCPINFORM to everyone on the segment: is there a server from a domain here?',
      capInformAgain: '{time}: WG1 sends DHCPINFORM again; in a workgroup, too, the check repeats every 60 minutes.',
      capFound: '{list} answers with a DHCPACK naming the domain {domain}: a domain server is on the segment. WG1 stops serving and logs event {ev}.',
      capFoundMany: '{list} answer with a DHCPACK naming the domain {domain}: domain servers are on the segment. WG1 stops serving and logs event {ev}.',
      capSilentNoCount: '{list} is silent and doesn\'t answer DHCPINFORM either.',
      capSilentNoCountMany: '{list} are silent and don\'t answer DHCPINFORM either.',
      capRogueNoDomain: 'ROGUE answers without a domain; that doesn\'t count.',
      capNone: 'No answer names a domain: WG1 sees no domain server, so it serves clients.',
      capAuth: 'An administrator (a member of Enterprise Admins) authorizes DHCP2: its address goes on the list in AD. DHCP2 doesn\'t know yet and stays silent until its next check at {next}.',
      capAuthEarly: 'An administrator (a member of Enterprise Admins) authorizes DHCP2 before its service starts: at its first check it will be on the list.',
      capUnauth: 'An administrator removes DHCP1 from the list of authorized servers. DHCP1 keeps serving: it finds out only at its next check, at {next}.',
      capUnauthEarly: 'An administrator removes DHCP1 from the list before its service starts.',
      capDiscover: '{time}: the client switches on and sends DHCPDISCOVER to everyone on the segment.',
      capDiscoverSilent: '{list} stays silent.',
      capDiscoverSilentMany: '{list} stay silent.',
      capOffer: '{srv} offers {addr}. The client takes the first offer.',
      capOfferStill: '{srv} is no longer on the list in AD but doesn\'t know yet, so it still offers {addr}.',
      capOfferRogue: 'A server that isn\'t Windows knows nothing about AD and answers first: it offers {addr}. The client takes the first offer, and authorization doesn\'t protect it.',
      capOfferMany: '{first} answers first and offers {addr}. The client takes the first offer.',
      capOfferLate: 'The offer from {late} arrives later and is ignored.',
      capNoOffer: 'Nobody offers an address: no server is serving. The client stays without an address and will keep trying.',
      capRequest: 'The client sends DHCPREQUEST to everyone, naming the server it chose ({sid}).',
      capFreed: '{list} frees its offer.',
      capFreedMany: '{list} free their offers.',
      capAck: '{srv} acknowledges: the client has the address {addr} and the gateway {gw}.',
      capAckRogue: 'ROGUE acknowledges: the client has {addr} and the gateway {gw}, but that isn\'t the company network, so it can\'t reach the domain controller or anything in {net}.',
      capRogueHelpless: 'DHCP1 is authorized and serving all along, and it is helpless.',
      capSnooping: 'The defence against rogue servers is DHCP snooping on the switch.',

      pDhcp2: 'DHCP2 authorized from the start',
      pWg1: 'WG1 (workgroup)',
      pRogue: 'ROGUE (not Windows)',
      bAuth: 'Authorize DHCP2',
      bAuthHint: 'DHCP2 goes on the list in AD after the messages under way',
      bAuthDone: 'DHCP2 is on the list or about to be (R resets)',
      bUnauth: 'Unauthorize DHCP1',
      bUnauthHint: 'DHCP1 comes off the list in AD after the messages under way',
      bUnauthDone: 'DHCP1 is off the list or about to be (R resets)',

      presetSilent: 'Unauthorized stays silent',
      presetSilentHint: 'DHCP2 isn\'t on the list: it asks AD, stays silent and logs an event; the client gets its address from DHCP1.',
      presetAuth: 'Authorize DHCP2',
      presetAuthHint: 'The administrator adds DHCP2 at 0:10; DHCP2 starts serving only at its check at 1:00.',
      presetWg: 'Workgroup',
      presetWgHint: 'WG1 sends DHCPINFORM, DHCP1 answers naming its domain, WG1 stops serving.',
      presetRogue: 'Rogue server',
      presetRogueHint: 'ROGUE answers first: the client gets 192.168.88.23, and the authorized DHCP1 is helpless.',
      presetUnauth: 'Unauthorize DHCP1',
      presetUnauthHint: 'DHCP1 comes off the list at 0:10 and serves until its check at 1:00.',

      legUnicast: 'unicast',
      legBroadcast: 'broadcast',
      legLookup: 'AD lookup',
      legAuth: '✓ authorized · ✕ not · ? not checked',
      legService: '▶ serving · ■ silent',
      legChanged: 'changed in this step',

      explain:
        '<p>In a domain, a Windows DHCP server doesn\'t serve just because the service is installed. At start, and then ' +
        'every 60 minutes, it asks Active Directory whether it is on the list of authorized DHCP servers (in the ' +
        'Configuration partition, under <span translate="no">CN=NetServices</span>). If it is, it answers clients. If not, ' +
        'it stays silent and logs event 1046 in the event log. A member of Enterprise Admins puts it on the list.</p>' +
        '<p>A change to the list doesn\'t act at once: the server finds out at its next check. A server just removed ' +
        'keeps serving until its check, and one just authorized stays silent until then.</p>' +
        '<p>A Windows server in a workgroup cannot ask AD. Instead it sends DHCPINFORM on its segment; if a server that ' +
        'names a domain answers, it stops serving (event 1045).</p>' +
        '<p>A DHCP server that isn\'t Windows (other software or a small router) knows nothing about AD and answers ' +
        'every DHCPDISCOVER. The client takes the first offer, so it gets an address and a [[gateway]] from another ' +
        'network. Authorization only keeps Windows servers polite; the defence against rogue servers is DHCP snooping on ' +
        'the switch.</p>' +
        '<p>Common mistakes: "authorization stops rogue DHCP servers" (only Windows ones), "clients use only the ' +
        'authorized server", "unauthorizing takes effect at once".</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
