/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-dhcp-superscope, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other).
   *text* is an English term, set in italics by the page (the Croatian term rule, COMMON.md §4). Host names, scope
   letters, addresses, message names and field names (giaddr, yiaddr) are data, not words. The title and subtitle come
   from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Segment s klijentima, usmjernik R1 kao posrednik i DHCP poslužitelj s opsezima adresa',

      // params
      scopeB: 'Drugi opseg 10.0.31.0/24',
      superscope: 'Superscope (nadopseg)',
      secondary: 'Sekundarna adresa R1 10.0.31.1',
      clients: 'Klijenti na segmentu',
      wide: 'Umjesto toga jedna podmreža /23',

      // presets
      presetFull: 'Opseg je pun',
      presetFullHint: 'Šesti klijent ne dobiva ponudu.',
      presetAlone: 'Drugi opseg bez superscope-a',
      presetAloneHint: 'Opseg 10.0.31.0/24 postoji, ali ne pomaže.',
      presetSuper: 'Superscope',
      presetSuperHint: 'Šesti klijent dobiva 10.0.31.10 i dolazi do poslužitelja.',
      presetNoSec: 'Bez sekundarne adrese',
      presetNoSecHint: 'Adresa postoji, ali pristupnik ne odgovara.',
      presetWide: 'Bolje rješenje: /23',
      presetWideHint: 'Jedna veća podmreža, bez superscope-a.',

      // legend
      legLeased: 'zauzeta adresa',
      legFree: 'slobodna adresa',
      legSuper: 'superscope (nadopseg)',
      legReach: 'dolazi do poslužitelja',
      legNoReach: 'ne dolazi do njega',
      legChanged: 'upravo promijenjeno',

      // scene: segment
      segTitle: 'Segment: jedan preklopnik',
      cWait: 'čeka',
      cNoAddr: 'nema adrese',
      cGw: 'pristupnik',
      // scene: R1
      r1Role: 'posrednik',
      ifPrimary: 'primarna',
      ifSecondary: 'sekundarna',
      ifNoSecondary: 'nema sekundarne adrese',
      ifUplink: 'prema DHCP1',
      // scene: DHCP1
      dhcpRole: 'DHCP poslužitelj',
      scopeHead: '*scope* (opseg) {subnet}',
      scopeInfo: 'pristupnik (003) {gw}',
      scopeExcl: 'isključeno {range}',
      serves: 'služi segmentu',
      notServes: 'ne služi segmentu',
      superHead: '*superscope* (nadopseg)',
      noScope: 'nema opsega',

      // chart (K1)
      chartEmpty: 'Još nema poruka.',
      earlier: ['{n} raniji red', '{n} ranija reda', '{n} ranijih redova'],
      laneIdle: 'klijent',
      arpYes: 'R1 odgovara',
      arpNo: 'nitko ne odgovara',
      noteNoOffer: 'nema slobodne adrese: nema ponude',
      noteAddScope: '+ opseg {subnet}',
      noteSuper: '+ *superscope* {list}',
      noteSecondary: '+ sekundarna {ip}',

      // captions
      capStart: ['Na segmentu je {n} klijent, a *scope* (opseg adresa) {subnet} ima {size} adresa (skraćeni raspon). Pritisni →.',
        'Na segmentu su {n} klijenta, a *scope* (opseg adresa) {subnet} ima {size} adresa (skraćeni raspon). Pritisni →.',
        'Na segmentu je {n} klijenata, a *scope* (opseg adresa) {subnet} ima {size} adresa (skraćeni raspon). Pritisni →.'],
      capStartWide: ['Jedna veća podmreža {subnet}: {n} klijent, a opseg ima {size} adresa (skraćeni raspon). Pritisni →.',
        'Jedna veća podmreža {subnet}: {n} klijenta, a opseg ima {size} adresa (skraćeni raspon). Pritisni →.',
        'Jedna veća podmreža {subnet}: {n} klijenata, a opseg ima {size} adresa (skraćeni raspon). Pritisni →.'],
      capPlan: 'Kad se opseg napuni, administrator {list}.',
      capPlanEnd: 'Nakon klijenata administrator {list}.',
      actAdd: 'dodaje opseg {subnet}',
      actSuper: 'spaja oba u *superscope* (nadopseg)',
      actSecondary: 'daje usmjerniku R1 sekundarnu adresu {ip}',
      and: ' i ',
      listSep: ', ',
      capServed: '{name} šalje DHCPDISCOVER kao *broadcast*; posrednik R1 prosljeđuje ga s giaddr {giaddr}, a poslužitelj bira opseg {subnet} i nudi {ip}.',
      capGwPrimary: 'Pristupnik {gw} je primarna adresa R1.',
      capSuper: 'giaddr je i dalje {giaddr}, a opseg {home} je pun. U *superscope*-u (nadopsegu) oba opsega služe istom segmentu, pa {name} dobiva {ip} iz {subnet}, s pristupnikom {gw}.',
      capReachSec: 'R1 ima i adresu {gw}, pa {name} dolazi do mreže poslužitelja.',
      capNoReach: 'Ali R1 nema adresu {gw}: nitko ne odgovara na ARP za pristupnik, pa {name} ima adresu, a ne može izaći iz svoje podmreže, ni do {other} na istom preklopniku.',
      capWide: 'Adresa {ip} i pristupnik {gw} su u istoj podmreži {subnet}: ne trebaju ni *superscope* ni sekundarna adresa.',
      capNoOffer: 'Posrednik u giaddr upisuje svoju primarnu adresu {giaddr}, pa poslužitelj bira samo opseg {subnet}, koji je pun. {name} ne dobiva ponudu.',
      capUnused: 'Opseg {subnet} ima {free}, ali bez *superscope*-a ne služi ovom segmentu.',
      freeN: ['{n} slobodnu adresu', '{n} slobodne adrese', '{n} slobodnih adresa'],
      capAllFull: 'Svi opsezi *superscope*-a su puni: {name} ne dobiva ponudu.',
      capAddScope: 'Administrator na DHCP1 dodaje opseg {subnet} (raspon {range}, pristupnik {gw}). R1 i dalje u giaddr upisuje {giaddr}.',
      capMakeSuper: 'Administrator spaja opsege {list} u *superscope* (nadopseg): sada svi služe segmentu iza giaddr {giaddr}. To su i dalje dvije podmreže.',
      capAddSecondary: 'R1 dobiva sekundarnu adresu {ip} na istom sučelju. giaddr ostaje primarna adresa {giaddr}.',

      explain: '<p>Na jednom fizičkom segmentu može biti <b>više logičkih podmreža</b> (<em lang="en">multinet</em>), najčešće ' +
        'zato što je prva ostala bez adresa. Posrednik (usmjernik) u polje <code translate="no">giaddr</code> upisuje ' +
        '<b>primarnu</b> adresu sučelja na kojem je primio upit, a DHCP poslužitelj bira opseg adresa (<em lang="en">scope</em>) ' +
        'čija podmreža sadrži tu adresu, ne po MAC adresi klijenta. Drugi opseg za drugu podmrežu na istom poslužitelju zato se ' +
        'za taj segment ne koristi: dodati opseg ne znači dodati adrese segmentu.</p>' +
        '<p><em lang="en">Superscope</em> (nadopseg) spaja opsege: svi opsezi u njemu služe segmentu iza istog ' +
        '<code translate="no">giaddr</code>, pa kad je prvi pun, poslužitelj nudi adresu iz sljedećeg. To su i dalje ' +
        '<b>dvije podmreže</b>: klijent iz druge dobiva pristupnik iz svog opsega, a usmjernik mora imati tu adresu kao ' +
        '<b>sekundarnu</b>. Bez nje klijent ima adresu, ali ne dolazi izvan svoje podmreže; računala iz dviju podmreža na ' +
        'istom preklopniku razgovaraju samo preko usmjernika.</p>' +
        '<p>Klijent koji nakon ponovnog pokretanja (ili kad obnova izravno kod poslužitelja ne uspije, pa šalje <em lang="en">broadcast</em>) ' +
        'traži adresu iz podmreže koju opsezi tog segmenta (ili <em lang="en">superscope</em>) ne sadrže dobiva ' +
        '<code translate="no">DHCPNAK</code> i kreće ispočetka s <code translate="no">DHCPDISCOVER</code>.</p>' +
        '<p><em lang="en">Superscope</em> je zaobilazno rješenje. Bolja je jedna veća podmreža (npr. /23) s jednim opsegom: jedan pristupnik, ' +
        'nikakve sekundarne adrese. Usporedi s <em translate="no">dhcp-relay</em> (put poruka i <code translate="no">giaddr</code>) ' +
        'i <em translate="no">win-dhcp-scope-options</em> (opsezi, rezervacije i opcije).</p>'
    },
    en: {
      stage: 'A segment with clients, router R1 as the relay, and the DHCP server with its scopes',

      // params
      scopeB: 'Second scope 10.0.31.0/24',
      superscope: 'Superscope',
      secondary: 'R1 secondary address 10.0.31.1',
      clients: 'Clients on the segment',
      wide: 'One /23 subnet instead',

      // presets
      presetFull: 'Scope full',
      presetFullHint: 'The sixth client gets no offer.',
      presetAlone: 'Second scope alone',
      presetAloneHint: 'Scope 10.0.31.0/24 exists but does not help.',
      presetSuper: 'Superscope',
      presetSuperHint: 'The sixth client gets 10.0.31.10 and reaches the server.',
      presetNoSec: 'No secondary address',
      presetNoSecHint: 'An address, but the gateway does not answer.',
      presetWide: 'Better fix: /23',
      presetWideHint: 'One bigger subnet, no superscope.',

      // legend
      legLeased: 'leased address',
      legFree: 'free address',
      legSuper: 'superscope',
      legReach: 'reaches the server',
      legNoReach: 'does not reach it',
      legChanged: 'just changed',

      // scene: segment
      segTitle: 'Segment: one switch',
      cWait: 'waiting',
      cNoAddr: 'no address',
      cGw: 'gateway',
      // scene: R1
      r1Role: 'relay',
      ifPrimary: 'primary',
      ifSecondary: 'secondary',
      ifNoSecondary: 'no secondary address',
      ifUplink: 'to DHCP1',
      // scene: DHCP1
      dhcpRole: 'DHCP server',
      scopeHead: 'scope {subnet}',
      scopeInfo: 'gateway (003) {gw}',
      scopeExcl: 'excluded {range}',
      serves: 'serves the segment',
      notServes: 'does not serve the segment',
      superHead: 'superscope',
      noScope: 'no scope',

      // chart (K1)
      chartEmpty: 'No messages yet.',
      earlier: ['{n} earlier row', '{n} earlier rows'],
      laneIdle: 'client',
      arpYes: 'R1 answers',
      arpNo: 'nobody answers',
      noteNoOffer: 'no free address: no offer',
      noteAddScope: '+ scope {subnet}',
      noteSuper: '+ superscope {list}',
      noteSecondary: '+ secondary {ip}',

      // captions
      capStart: ['{n} client on the segment, and scope {subnet} has {size} addresses (a cut-down range). Press →.',
        '{n} clients on the segment, and scope {subnet} has {size} addresses (a cut-down range). Press →.'],
      capStartWide: ['One bigger subnet {subnet}: {n} client, and the scope has {size} addresses (a cut-down range). Press →.',
        'One bigger subnet {subnet}: {n} clients, and the scope has {size} addresses (a cut-down range). Press →.'],
      capPlan: 'When the scope is full, the administrator {list}.',
      capPlanEnd: 'After the clients, the administrator {list}.',
      actAdd: 'adds scope {subnet}',
      actSuper: 'groups both into a superscope',
      actSecondary: 'gives R1 the secondary address {ip}',
      and: ' and ',
      listSep: ', ',
      capServed: '{name} broadcasts DHCPDISCOVER; relay R1 forwards it with giaddr {giaddr}, and the server picks scope {subnet} and offers {ip}.',
      capGwPrimary: 'Its gateway {gw} is R1\'s primary address.',
      capSuper: 'giaddr is still {giaddr}, and scope {home} is full. In a superscope both scopes serve the same segment, so {name} gets {ip} from {subnet}, with gateway {gw}.',
      capReachSec: 'R1 also has {gw}, so {name} reaches the server network.',
      capNoReach: 'But R1 does not have {gw}: nobody answers the ARP for the gateway, so {name} has an address and no way off its subnet, not even to {other} on the same switch.',
      capWide: 'Address {ip} and gateway {gw} are in the same subnet {subnet}: no superscope and no secondary address needed.',
      capNoOffer: 'The relay writes its primary address {giaddr} into giaddr, so the server picks only the {subnet} scope, which is full. {name} gets no offer.',
      capUnused: 'Scope {subnet} has {free}, but without a superscope it does not serve this segment.',
      freeN: ['{n} free address', '{n} free addresses'],
      capAllFull: 'Every scope of the superscope is full: {name} gets no offer.',
      capAddScope: 'The administrator adds scope {subnet} on DHCP1 (range {range}, gateway {gw}). R1 still writes {giaddr} into giaddr.',
      capMakeSuper: 'The administrator groups scopes {list} into a superscope: now all of them serve the segment behind giaddr {giaddr}. They are still two subnets.',
      capAddSecondary: 'R1 gets the secondary address {ip} on the same interface. giaddr stays the primary address {giaddr}.',

      explain: '<p>One physical segment can carry <b>several logical subnets</b> (a <b>multinet</b>), usually because the ' +
        'first one ran out of addresses. The relay (the router) writes the <b>primary</b> address of the interface the ' +
        'request came in on into <code translate="no">giaddr</code>, and the DHCP server picks the <b>scope</b> whose subnet ' +
        'contains that address, not the client\'s MAC address. A second scope for another subnet on the same server is ' +
        'therefore not used for that segment: adding a scope does not add addresses to the segment.</p>' +
        '<p>A <b>superscope</b> groups scopes: every scope in it serves the segment behind the same ' +
        '<code translate="no">giaddr</code>, so when the first is full the server offers from the next. They are still ' +
        '<b>two subnets</b>: a client from the second gets the gateway of its own scope, and the router must have that ' +
        'address as a <b>secondary</b> address. Without it the client has an address but cannot leave its subnet; hosts of ' +
        'the two subnets on one switch talk only through the router.</p>' +
        '<p>A client that, after a reboot (or after renewing with the server directly has failed, so it broadcasts), asks ' +
        'for an address from a subnet that the segment\'s scopes (or superscope) do not contain gets <code translate="no">DHCPNAK</code> and starts over with <code translate="no">DHCPDISCOVER</code>.</p>' +
        '<p>A superscope is a workaround. The better fix is one bigger subnet (say a /23) with one scope: one gateway, no ' +
        'secondary addresses. Compare <em translate="no">dhcp-relay</em> (the path of the messages and ' +
        '<code translate="no">giaddr</code>) and <em translate="no">win-dhcp-scope-options</em> (scopes, reservations and options).</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
