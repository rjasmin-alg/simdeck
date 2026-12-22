/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-dhcp-policies, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other).
   *text* is an English term, set in italics by the page (the Croatian term rule, COMMON.md §4). Policy names, class
   values, MAC and IP addresses are data, not words. The title and subtitle come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Pravila DHCP poslužitelja i klijenti koji traže adresu',

      // params
      phonesPolicy: 'Pravilo 1: klasa proizvođača',
      macPolicy: 'Pravilo 2: MAC adresa',
      guestPolicy: 'Pravilo 3: korisnička klasa',
      phones: 'Telefoni',
      laptops: 'Prijenosnici',
      extra: 'Još jedan klijent',
      extraNone: 'nitko',
      extraGuest: 'gost',
      extraPrinter: 'pisač',
      swapOrder: 'Zamijeni redoslijed 1 i 2',

      // presets
      presetPhones: 'Telefoni po klasi',
      presetPhonesHint: 'Telefoni dobivaju .200–.204 i opciju 066, prijenosnici ne.',
      presetTwo: 'Dva pravila',
      presetTwoHint: 'Opcije se zbrajaju; zamijeni redoslijed i usporedi.',
      presetFull: 'Pun raspon',
      presetFullHint: 'Šesti telefon ne dobiva adresu.',
      presetGuests: 'Gost',
      presetGuestsHint: 'Korisnička klasa Guests: drugi raspon, DNS i zakup.',
      presetNoMatch: 'Bez pravila',
      presetNoMatchHint: 'Pisač bez klase: opći raspon i opcije opsega.',

      // legend
      legWin: 'odgovara i daje adresu',
      legHit: 'odgovara: samo opcije',
      legNo: 'ne odgovara',
      legRange: 'adresa iz raspona pravila',
      legGeneral: 'adresa iz općeg raspona',
      legNone: 'bez adrese',
      legChanged: 'upravo poslužen',

      // clients
      nm_phone: 'telefon {n}',
      nm_laptop: 'prijenosnik {n}',
      nm_guest: 'gost',
      nm_printer: 'pisač',
      fieldVendor: 'klasa proizvođača',
      fieldUser: 'korisnička klasa',
      fieldMac: 'MAC',
      fieldClientId: 'ID klijenta',
      fieldFqdn: 'FQDN',
      fieldRelay: 'podaci posrednika',
      noClass: 'ne šalje klasu',

      // policy table (K4)
      rtTitle: 'Pravila (*policies*) *scope*-a (opsega adresa) {subnet}, redoslijedom obrade',
      colCond: 'Uvjeti',
      colLogic: 'Logika',
      colRange: 'IP raspon',
      colOptions: 'Opcije',
      markIdle: 'klijent',
      logicAND: 'I',
      logicOR: 'ILI',
      noRange: 'bez raspona',
      used: '{used}/{size} zauzeto',
      full: 'pun',
      implicit: 'nijedno pravilo s rasponom ne odgovara → opći raspon {ranges}',
      wHit: 'odgovara',
      wSkip: 'nije potrebno',
      outFull: 'raspon pun: nema adrese',
      outPoolFull: 'opći raspon pun: nema adrese',
      sends: 'šalje {v}',
      sendsNothing: 'ne šalje',
      serverLevel: 'poslužitelj',
      and: ' i ',

      // exchange (K1)
      chartEmpty: 'Još nitko nije stigao.',
      earlier: ['{n} raniji red', '{n} ranija reda', '{n} ranijih redova'],
      noteNoOffer: 'nema ponude: raspon pun',
      noteNoPool: 'nema ponude: opći raspon pun',

      // options box
      optTitle: 'Što {name} dobiva',
      optIdle: 'Što klijent dobiva',
      optNone: 'Što bi {name} dobio: nema ponude',
      colOpt: 'Opcija',
      colValue: 'Vrijednost',
      colFrom: 'Odakle',
      notSent: 'ne šalje se',
      noAddress: 'nema adrese',
      opt003: 'Usmjernik',
      opt006: 'Poslužitelji imena',
      opt015: 'Ime domene DNS',
      opt051: 'Trajanje zakupa',
      opt066: 'Poslužitelj TFTP',
      lvl_server: 'poslužitelj',
      lvl_serverPolicy: 'pravilo poslužitelja',
      lvl_scope: '*scope*',
      lvl_scopePolicy: 'pravilo',
      lvl_reservation: 'rezervacija',
      days: ['{n} dan', '{n} dana', '{n} dana'],
      hours: '{n} h',

      // client list
      listTitle: 'Klijenti po redu dolaska',
      waiting: 'čeka',

      // captions
      capStart: ['Stiže {n} klijent. Pritisni → i prvi traži adresu.', 'Stižu {n} klijenta. Pritisni → i prvi traži adresu.', 'Stiže {n} klijenata. Pritisni → i prvi traži adresu.'],
      capEmpty: 'Nema klijenata: dodaj telefone ili prijenosnike.',
      capSends: '{name} šalje {sends}.',
      sendVendor: '*vendor class* (klasu proizvođača) {v}',
      sendUser: '*user class* (korisničku klasu) {v}',
      sendMac: 'MAC adresu {v}',
      sendOnlyMac: 'samo svoju MAC adresu {v}',
      capMatch0: 'Nijedno pravilo ne odgovara',
      capMatch1: 'Pravilo {list} odgovara',
      capMatchN: 'Pravila {list} odgovaraju',
      polRef: '{order} ({pol})',
      capAddrPolicy: ', pa dobiva adresu {ip} iz raspona {range}.',
      capAddrGeneral: ': dobiva {ip} iz općeg raspona.',
      capAddrNoRange: ', ali nijedno nema raspon: {ip} je iz općeg raspona.',
      capAddrNoRange1: ', ali nema raspon: {ip} je iz općeg raspona.',
      capFull: '. Raspon pravila {pol} je pun. {name} ne dobiva adresu, iako u općem rasponu ima {free}.',
      capPoolFull: ', ali je opći raspon pun: {name} ne dobiva adresu.',
      freeN: ['{n} slobodna', '{n} slobodne', '{n} slobodnih'],
      capOpts: 'Od pravila dobiva još {list}.',
      capOnlyScope: 'Dobiva samo opcije *scope*-a i poslužitelja.',
      capOrder: 'Opciju {code} postavljaju pravila {a} i {b}: pobjeđuje {win}, jer je prvo po redoslijedu obrade.',
      optItem: '{code} = {v} ({pol})',
      listSep: ', ',

      explain: '<p>Pravilo (<em lang="en">policy</em>) na DHCP poslužitelju ima <b>uvjete</b> o onome što klijent šalje: ' +
        '<em lang="en">vendor class</em> (klasu proizvođača, opcija 60) šalje sam DHCP klijent uređaja, ' +
        '<em lang="en">user class</em> (korisničku klasu, opcija 77) postavlja administrator na klijentu, a MAC adresa ' +
        'smije završiti zamjenskim znakom <code translate="no">*</code>. Uvjeti se spajaju s I ili ILI. Pravilo može imati ' +
        'svoj podraspon adresa i svoje opcije.</p>' +
        '<p>Poslužitelj provjerava <b>sva</b> pravila <em lang="en">scope</em>-a (opsega adresa) redoslijedom obrade, zatim pravila ' +
        'poslužitelja. <b>Adresu</b> daje prvo pravilo koje odgovara i ima raspon; ako je taj raspon pun, poslužitelj ' +
        'prelazi na sljedeće pravilo koje odgovara i ima raspon. Ako nijedno nema slobodnu adresu, klijent je ne dobiva i ne ' +
        'prelazi u opći raspon. Klijent kojemu ne odgovara nijedno pravilo s rasponom dobiva adresu iz općeg ' +
        'raspona, izvan svih raspona pravila.</p>' +
        '<p><b>Opcije</b> se zbrajaju: klijent dobiva opcije svih pravila koja mu odgovaraju. Za istu opciju vrijedi ' +
        'zadnja postavljena razina: poslužitelj → <em lang="en">scope</em> → pravilo poslužitelja → pravilo <em lang="en">scope</em>-a → ' +
        'rezervacija; između dvaju pravila iste razine pobjeđuje ono koje je ranije po redoslijedu obrade, a ne ono s ' +
        'specifičnijim uvjetom. Isti redoslijed dvaju pravila nije dopušten.</p>' +
        '<p>Usporedi s <em translate="no">win-dhcp-scope-options</em> (prednost razina opcija bez pravila) i <em translate="no">rule-first-match</em> ' +
        '(prvo pravilo koje odgovara odlučuje o svemu).</p>'
    },
    en: {
      stage: 'DHCP server policies and the clients asking for an address',

      // params
      phonesPolicy: 'Policy 1: vendor class',
      macPolicy: 'Policy 2: MAC address',
      guestPolicy: 'Policy 3: user class',
      phones: 'Phones',
      laptops: 'Laptops',
      extra: 'One more client',
      extraNone: 'none',
      extraGuest: 'guest',
      extraPrinter: 'printer',
      swapOrder: 'Swap orders 1 and 2',

      // presets
      presetPhones: 'Phones by class',
      presetPhonesHint: 'Phones get .200–.204 and option 066, laptops do not.',
      presetTwo: 'Two policies',
      presetTwoHint: 'Options add up; swap the order and compare.',
      presetFull: 'Range full',
      presetFullHint: 'The sixth phone gets no address.',
      presetGuests: 'Guest',
      presetGuestsHint: 'User class Guests: another range, DNS and lease.',
      presetNoMatch: 'No match',
      presetNoMatchHint: 'A printer without a class: general range and scope options.',

      // legend
      legWin: 'matches, gives the address',
      legHit: 'matches: options only',
      legNo: 'no match',
      legRange: 'address from a policy range',
      legGeneral: 'address from the general range',
      legNone: 'no address',
      legChanged: 'just served',

      // clients
      nm_phone: 'phone {n}',
      nm_laptop: 'laptop {n}',
      nm_guest: 'guest',
      nm_printer: 'printer',
      fieldVendor: 'vendor class',
      fieldUser: 'user class',
      fieldMac: 'MAC',
      fieldClientId: 'client ID',
      fieldFqdn: 'FQDN',
      fieldRelay: 'relay agent information',
      noClass: 'sends no class',

      // policy table (K4)
      rtTitle: 'Policies of scope {subnet}, in processing order',
      colCond: 'Conditions',
      colLogic: 'Logic',
      colRange: 'IP range',
      colOptions: 'Options',
      markIdle: 'client',
      logicAND: 'AND',
      logicOR: 'OR',
      noRange: 'no range',
      used: '{used}/{size} used',
      full: 'full',
      implicit: 'no policy with a range matches → general range {ranges}',
      wHit: 'matches',
      wSkip: 'not needed',
      outFull: 'range full: no address',
      outPoolFull: 'general range full: no address',
      sends: 'sends {v}',
      sendsNothing: 'sends none',
      serverLevel: 'server',
      and: ' and ',

      // exchange (K1)
      chartEmpty: 'Nobody has arrived yet.',
      earlier: ['{n} earlier row', '{n} earlier rows'],
      noteNoOffer: 'no offer: range full',
      noteNoPool: 'no offer: general range full',

      // options box
      optTitle: 'What {name} gets',
      optIdle: 'What the client gets',
      optNone: 'What {name} would get: no offer',
      colOpt: 'Option',
      colValue: 'Value',
      colFrom: 'From',
      notSent: 'not sent',
      noAddress: 'no address',
      opt003: 'Router',
      opt006: 'DNS servers',
      opt015: 'DNS domain name',
      opt051: 'Lease time',
      opt066: 'TFTP server',
      lvl_server: 'server',
      lvl_serverPolicy: 'server policy',
      lvl_scope: 'scope',
      lvl_scopePolicy: 'policy',
      lvl_reservation: 'reservation',
      days: ['{n} day', '{n} days'],
      hours: '{n} h',

      // client list
      listTitle: 'Clients in order of arrival',
      waiting: 'waiting',

      // captions
      capStart: ['{n} client arrives. Press → and the first asks for an address.', '{n} clients arrive. Press → and the first asks for an address.'],
      capEmpty: 'No clients: add phones or laptops.',
      capSends: '{name} sends {sends}.',
      sendVendor: 'vendor class {v}',
      sendUser: 'user class {v}',
      sendMac: 'MAC address {v}',
      sendOnlyMac: 'only its MAC address {v}',
      capMatch0: 'No policy matches',
      capMatch1: 'Policy {list} matches',
      capMatchN: 'Policies {list} match',
      polRef: '{order} ({pol})',
      capAddrPolicy: ', so it gets {ip} from {range}.',
      capAddrGeneral: ': it gets {ip} from the general range.',
      capAddrNoRange: ', but none has a range: {ip} comes from the general range.',
      capAddrNoRange1: ', but it has no range: {ip} comes from the general range.',
      capFull: '. The range of policy {pol} is full. {name} gets no address, although {free} in the general range.',
      capPoolFull: ', but the general range is full: {name} gets no address.',
      freeN: ['{n} is free', '{n} are free'],
      capOpts: 'The policies add {list}.',
      capOnlyScope: 'It gets the scope and server options only.',
      capOrder: 'Policies {a} and {b} both set option {code}: {win} wins, as it comes first in processing order.',
      optItem: '{code} = {v} ({pol})',
      listSep: ', ',

      explain: '<p>A DHCP <b>policy</b> has <b>conditions</b> on what the client sends: the <b>vendor class</b> (option 60) is ' +
        'sent by the device\'s own DHCP client, the <b>user class</b> (option 77) is set on the client by its administrator, ' +
        'and a MAC address may end in the wildcard <code translate="no">*</code>. Conditions are joined with AND or OR. A ' +
        'policy may have its own sub-range of addresses and its own options.</p>' +
        '<p>The server evaluates <b>every</b> policy of the scope in processing order, then the server\'s policies. The ' +
        '<b>address</b> comes from the first matching policy that has a range; if that range is full, the server goes ' +
        'on to the next matching policy that has a range. If none has a free address, the client gets none and does not ' +
        'fall back to the general range. A client that matches no policy with a range gets an address ' +
        'from the general range, outside every policy range.</p>' +
        '<p><b>Options</b> add up: the client gets the options of every policy it matches. For the same option the last ' +
        'level that sets it wins: server → scope → server policy → scope policy → reservation; between two policies of one level the one earlier ' +
        'in processing order wins, not the one with the more specific condition. Two policies may not share an order.</p>' +
        '<p>Compare <em translate="no">win-dhcp-scope-options</em> (option levels without policies) and <em translate="no">rule-first-match</em> (the ' +
        'first matching rule decides everything).</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
