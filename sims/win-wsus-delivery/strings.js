/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-wsus-delivery, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, an array is plural
   forms (hr: 1 / 2–4 / 5+, en: 1 / other). The title and subtitle come from sim.json (title, concept).
   Term pairs not in kit/glossary.js are written out (NOTES.md, "Term pairs"). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Središnji WSUS, WAN veza i podružnica s klijentima',

      // params
      clients: 'Klijenti u podružnici',
      wanMbps: 'WAN veza',
      express: 'Express datoteke',
      peerCache: 'Dijeljenje među klijentima',
      branchServer: 'WSUS u podružnici',
      throttle: 'BITS ograničen na {v}',
      updateFullMB: 'Puna zakrpa',

      // units (the decimal separator is the language's)
      unitMB: '{v} MB',
      unitGB: '{v} GB',
      unitMbps: '{v} Mbit/s',
      decimal: ',',
      timeHM: '{h} h {min} min',
      timeM: '{min} min',
      timeS: '{s} s',

      // presets
      'preset_full-from-hq': 'Pune datoteke iz središnjice',
      'hint_full-from-hq': '50 klijenata × 600 MB preko 10 Mbit/s.',
      'preset_express-from-hq': 'Express iz središnjice',
      'hint_express-from-hq': 'Svaki klijent vuče razliku od 100 MB.',
      'preset_peer-cache': 'Dijeljenje među klijentima',
      'hint_peer-cache': 'Prvi klijent vuče preko WAN-a, ostali od susjeda.',
      'preset_branch-server-express': 'WSUS u podružnici, express',
      'hint_branch-server-express': 'WSUS-BR jednom povuče cijeli express skup: 4 × 600 MB.',
      preset_throttled: 'WSUS u podružnici, BITS 2 Mbit/s',
      hint_throttled: 'WSUS-BR vuče sam, ograničen na 2 Mbit/s: isti bajtovi, ali sporije.',

      // legend
      leg_wan: 'preko WAN-a',
      leg_server: 's WSUS-BR (LAN)',
      leg_peer: 'od susjeda (LAN)',
      leg_changed: 'promijenjeno',

      // scene
      hqRole: 'nadređeni poslužitelj, središnjica',
      brRole: 'podređeni poslužitelj, podružnica',
      brOff: 'nema poslužitelja u podružnici',
      stores: 'čuva {v}',
      storesFull: 'pune datoteke',
      storesExpress: 'express skup',
      linkHead: 'WAN veza',
      capActive: 'BITS ≤ {v} po računalu',
      capIdle: 'BITS ≤ {v} po računalu: bez učinka',
      branchHead: ['Podružnica: {n} klijent', 'Podružnica: {n} klijenta', 'Podružnica: {n} klijenata'],
      lan: 'LAN',
      src_wan: ['{n} preko WAN-a', '{n} preko WAN-a', '{n} preko WAN-a'],
      src_server: ['{n} s WSUS-BR', '{n} s WSUS-BR', '{n} s WSUS-BR'],
      src_peer: ['{n} od susjeda', '{n} od susjeda', '{n} od susjeda'],
      barScale: 'visina stupca: dio pune zakrpe koji klijent preuzme',

      // totals
      totWan: 'Preko WAN-a',
      totWanOf: '{p} % od {base}, kad bi svatko vukao punu zakrpu',
      totTime: 'Vrijeme na {rate}',
      totTimeNote: 'bez režije protokola i drugog prometa',
      totClient: 'Svaki klijent preuzme',
      totClientShare: 'WAN ukupno po klijentu: {v}',
      totStore: 'Na poslužiteljima',

      // captions ({ex} is the word "express" in italics)
      cap_wan_full: '{n}, svaki po {size}, preko veze od {link}: {wan} i {time}. Problem nije zakrpa, nego to što svatko vuče svoju.',
      cap_wan_express: 'S {ex} datotekama (ekspresnim datotekama) klijent vuče samo razliku, {delta} umjesto {size}: {wan} i {time}. Ali poslužitelj mora čuvati četiri puta više: {store}.',
      cap_peer: 'Prvi klijent povuče {each} preko WAN-a, a {rest} od susjeda na LAN-u: {wan} preko WAN-a i {time}.',
      peerRest: ['ostali {n} klijent uzima', 'ostala {n} klijenta uzimaju', 'ostalih {n} klijenata uzima'],
      cap_server_full: 'WSUS-BR jednom povuče zakrpu preko WAN-a ({wan}, {time}); klijenti je preuzimaju s njega na LAN-u.',
      cap_server_express: 'WSUS-BR mora povući cijeli {ex} skup, četiri puta veći od pune zakrpe: {wan} i {time}. Klijentu treba samo {delta}, ali preko WAN-a ide više nego s punim datotekama.',
      cap_peerIdle: 'Dijeljenje među klijentima ovdje ništa ne dodaje: zakrpa već dolazi s LAN-a.',
      cap_capActive: 'BITS je ograničen na {cap} po računalu, a preko WAN-a vuče samo jedno računalo: isti bajtovi, ali {time} umjesto {free}.',
      cap_capActiveN: ['BITS je ograničen na {cap} po računalu; {n} klijent zajedno dobiva {rate}: isti bajtovi, ali {time} umjesto {free}.', 'BITS je ograničen na {cap} po računalu; {n} klijenta zajedno dobivaju {rate}: isti bajtovi, ali {time} umjesto {free}.', 'BITS je ograničen na {cap} po računalu; {n} klijenata zajedno dobiva {rate}: isti bajtovi, ali {time} umjesto {free}.'],
      cap_capIdleLink: 'Ograničenje od {cap} po računalu nije manje od veze: ništa ne mijenja.',
      cap_capIdleMany: ['{n} klijent vuče istodobno, svaki do {cap}: zajedno i dalje pune vezu od {link}. Ograničenje vrijedi po računalu, WAN ne štiti.', '{n} klijenta vuku istodobno, svaki do {cap}: zajedno i dalje pune vezu od {link}. Ograničenje vrijedi po računalu, WAN ne štiti.', '{n} klijenata vuče istodobno, svaki do {cap}: zajedno i dalje pune vezu od {link}. Ograničenje vrijedi po računalu, WAN ne štiti.'],
      exWord: 'express',
      clientsN: ['{n} klijent', '{n} klijenta', '{n} klijenata'],

      explain: '<p><b>Zašto.</b> Zakrpu iz središnjice treba dobiti svaki klijent podružnice, a WAN veza je usko grlo. ' +
        'Ovdje se broje samo megabajti preko WAN-a i vrijeme na brzini veze (1 MB = 8 Mbit, 1 GB = 1000 MB), ' +
        'bez režije protokola i drugog prometa.</p>' +
        '<p><b>Pune ili ekspresne datoteke.</b> S punim datotekama svaki klijent vuče cijelu zakrpu. ' +
        'S <i>express installation files</i> (ekspresnim instalacijskim datotekama) klijent vuče samo <i>delta</i> (razliku) ' +
        'koja mu treba (ovdje šestina), ali poslužitelj mora čuvati cijeli <i>express</i> skup, ovdje četiri puta punu zakrpu. ' +
        'Štede vezu do klijenta, a koštaju poslužitelj.</p>' +
        '<p><b>WSUS u podružnici.</b> Podređeni WSUS-BR jednom povuče ono što čuva, a klijenti preuzimaju s njega na LAN-u. ' +
        'S <i>express</i> datotekama to je cijeli skup, pa WAN nosi više nego s punim datotekama.</p>' +
        '<p><b>Dijeljenje među klijentima.</b> <i>Peer caching</i> (dijeljenje među susjednim računalima): prvi klijent povuče ' +
        'sadržaj preko WAN-a, ostali ga uzimaju od njega na LAN-u (ovdje jedan za drugim; klijenti koji pitaju istodobno, prije ' +
        'nego što je prva kopija spremljena, svi idu preko WAN-a).</p>' +
        '<p><b>BITS.</b> Klijenti i poslužitelji preuzimaju zakrpe kao <i>background transfer</i> (prijenos u pozadini), ' +
        'koji koristi slobodni dio veze samog računala; zagušenje WAN-a iza njega ne vidi. Zato postavka u pravilima grupe može ' +
        'ograničiti BITS: <i>bandwidth throttling</i> (ograničenje propusnosti). Ograničenje vrijedi za svako računalo posebno: ' +
        'kad vuče jedno računalo (WSUS-BR ili prvi klijent), prijenos traje dulje; kad vuku svi, zajedno dobivaju broj ' +
        'računala × ograničenje i i dalje mogu napuniti vezu. Vrijeme = MB × 8 / najmanje od veze i toga zbroja.</p>' +
        '<p><b>Na današnjim Windowsima.</b> Od Windowsa 10 klijenti i s WSUS-a unaprijed preuzimaju preko Delivery Optimizationa, a ne ' +
        'preko BITS-a. On sam dijeli sadržaj među klijentima na LAN-u (za to im treba veza s Microsoftovom uslugom u oblaku) i ima ' +
        'svoja ograničenja propusnosti, pa ograničenje BITS-a vrijedi za poslužitelje i za klijente koji još koriste BITS. Takvi ' +
        'klijenti dijele sadržaj preko BranchCachea. Kumulativna ažuriranja novijih Windowsa (od 1809) dolaze u jednom malom ' +
        'paketu umjesto ekspresnih datoteka.</p>' +
        '<p><b>Česte zablude.</b> „<i>Express</i> datoteke štede prostor posvuda”: štede vezu, a koštaju poslužitelj. ' +
        '„Poslužitelj u podružnici uvijek je rješenje”: dijeljenje među klijentima može biti bolje. ' +
        '„Ograničenje pojeftinjuje zakrpe”: isti bajtovi, samo dulje.</p>'
    },

    en: {
      stage: 'The HQ WSUS server, the WAN link and the branch with its clients',

      clients: 'Clients at the branch',
      wanMbps: 'WAN link',
      express: 'Express files',
      peerCache: 'Peer cache between clients',
      branchServer: 'WSUS at the branch',
      throttle: 'BITS capped at {v}',
      updateFullMB: 'Full update',

      unitMB: '{v} MB',
      unitGB: '{v} GB',
      unitMbps: '{v} Mbit/s',
      decimal: '.',
      timeHM: '{h} h {min} min',
      timeM: '{min} min',
      timeS: '{s} s',

      'preset_full-from-hq': 'Full files from HQ',
      'hint_full-from-hq': '50 clients × 600 MB over 10 Mbit/s.',
      'preset_express-from-hq': 'Express from HQ',
      'hint_express-from-hq': 'Each client pulls a 100 MB delta.',
      'preset_peer-cache': 'Peer cache',
      'hint_peer-cache': 'The first client pulls over the WAN, the others from peers.',
      'preset_branch-server-express': 'Branch WSUS, express',
      'hint_branch-server-express': 'WSUS-BR pulls the whole express set once: 4 × 600 MB.',
      preset_throttled: 'Branch WSUS, BITS 2 Mbit/s',
      hint_throttled: 'WSUS-BR pulls alone, capped at 2 Mbit/s: the same bytes, only slower.',

      leg_wan: 'over the WAN',
      leg_server: 'from WSUS-BR (LAN)',
      leg_peer: 'from a peer (LAN)',
      leg_changed: 'changed',

      hqRole: 'upstream server, HQ',
      brRole: 'downstream server, branch',
      brOff: 'no server at the branch',
      stores: 'stores {v}',
      storesFull: 'full files',
      storesExpress: 'express set',
      linkHead: 'WAN link',
      capActive: 'BITS ≤ {v} per computer',
      capIdle: 'BITS ≤ {v} per computer: no effect',
      branchHead: ['Branch: {n} client', 'Branch: {n} clients'],
      lan: 'LAN',
      src_wan: ['{n} over the WAN', '{n} over the WAN'],
      src_server: ['{n} from WSUS-BR', '{n} from WSUS-BR'],
      src_peer: ['{n} from a peer', '{n} from peers'],
      barScale: 'bar height: share of the full update downloaded',

      totWan: 'Over the WAN',
      totWanOf: '{p} % of {base}, if everyone pulled the full update',
      totTime: 'Time at {rate}',
      totTimeNote: 'no protocol overhead, no other traffic',
      totClient: 'Each client downloads',
      totClientShare: 'WAN total per client: {v}',
      totStore: 'On the servers',

      cap_wan_full: '{n}, {size} each, over a {link} link: {wan} and {time}. The problem isn\'t the patch, it\'s that everyone pulls their own copy.',
      cap_wan_express: 'With {ex} files the client pulls only the difference, {delta} instead of {size}: {wan} and {time}. But the server has to store four times as much: {store}.',
      cap_peer: 'The first client pulls {each} over the WAN; {rest} from peers on the LAN: {wan} over the WAN and {time}.',
      peerRest: ['the other {n} client loads it', 'the other {n} clients load it'],
      cap_server_full: 'WSUS-BR pulls the update over the WAN once ({wan}, {time}); the clients download it from there on the LAN.',
      cap_server_express: 'WSUS-BR has to pull the whole {ex} set, four times the full update: {wan} and {time}. A client needs only {delta}, but the WAN carries more than with full files.',
      cap_peerIdle: 'The peer cache adds nothing here: the update already comes over the LAN.',
      cap_capActive: 'BITS is capped at {cap} per computer, and only one computer pulls over the WAN: the same bytes, but {time} instead of {free}.',
      cap_capActiveN: ['BITS is capped at {cap} per computer; {n} client gets {rate} in all: the same bytes, but {time} instead of {free}.', 'BITS is capped at {cap} per computer; {n} clients get {rate} together: the same bytes, but {time} instead of {free}.'],
      cap_capIdleLink: 'A cap of {cap} per computer is not below the link: it changes nothing.',
      cap_capIdleMany: ['{n} client pulls at once, each at up to {cap}: together they still fill the {link} link. The cap is per computer; it does not protect the WAN.', '{n} clients pull at once, each at up to {cap}: together they still fill the {link} link. The cap is per computer; it does not protect the WAN.'],
      exWord: 'express',
      clientsN: ['{n} client', '{n} clients'],

      explain: '<p><b>Why.</b> Every client at the branch needs the update from HQ, and the WAN link is the bottleneck. ' +
        'The page counts only the megabytes over the WAN and the time at link speed (1 MB = 8 Mbit, 1 GB = 1000 MB), ' +
        'with no protocol overhead and no other traffic.</p>' +
        '<p><b>Full and express files.</b> With full files every client pulls the whole update. ' +
        'With <i>express installation files</i> the client pulls only the <i>delta</i> it needs (here one sixth), ' +
        'but the server has to store the whole express set, here four times the full update. ' +
        'They save the link to the client and cost the server.</p>' +
        '<p><b>WSUS at the branch.</b> The downstream WSUS-BR pulls what it stores once, and the clients download from it on ' +
        'the LAN. With express files that is the whole set, so the WAN carries more than with full files.</p>' +
        '<p><b>Peer cache.</b> With <i>peer caching</i> the first client pulls the content over the WAN and the others load ' +
        'it from that client on the LAN (here one after another; clients that ask at the same time, before the first copy is ' +
        'cached, all go over the WAN).</p>' +
        '<p><b>BITS.</b> Clients and servers download updates as a <i>background transfer</i> that uses the idle part of the ' +
        'computer\'s own connection; it cannot see congestion on the WAN beyond it. That is why Group Policy can cap BITS ' +
        '(<i>bandwidth throttling</i>). The cap is per computer: when one computer pulls (WSUS-BR or the first peer) the ' +
        'transfer takes longer; when every client pulls, together they get clients × cap and can still fill the link. ' +
        'Time = MB × 8 / the lower of the link and that sum.</p>' +
        '<p><b>On current Windows.</b> Since Windows 10, clients download through Delivery Optimization by default, from WSUS too, ' +
        'not through BITS. It shares content between clients on the LAN by itself (for that they need to reach Microsoft\'s cloud ' +
        'service) and has its own bandwidth limits, so the BITS cap holds for servers and for clients that still use BITS. Those ' +
        'clients share content through BranchCache. Cumulative updates for newer Windows (1809 and later) come as one small ' +
        'package instead of express files.</p>' +
        '<p><b>Common mistakes.</b> "Express files save space everywhere": they save the link and cost the server. ' +
        '"A branch server is always the answer": a peer cache may beat it. ' +
        '"A cap makes updates cheaper": the same bytes, only longer.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
