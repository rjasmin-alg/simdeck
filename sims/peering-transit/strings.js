/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of peering-transit, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, an array is plural
   forms (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term (first mention; [[=term]] later ones).
   The title and subtitle are not here: they come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Šest AS-ova: tranzit, peering i IXP',

      // numbers and money
      thou: '.',
      dec: ',',
      eur: '{v} €',
      priceVal: '{v} € po Mbit/s',
      arrow: ' → ',
      listSep: ', ',
      andSep: ' i ',

      // params
      pIxp: 'R1 i R2: peering na IXP-u',
      pDest: 'Promet L1 ↔',
      pMbps: 'Promet u svakom smjeru',
      pPrice: 'Cijena tranzita, mjesečno',
      pFail: 'Prekinuta veza',
      failNone: 'nijedna',
      failIxp: 'R1–R2 (priključak na IXP)',
      pLeak: 'R2: curenje puteva prema R1',

      // presets
      'preset_transit-only': 'Samo tranzit',
      'preset_ixp-peering': 'Peering na IXP-u',
      'preset_no-free-transit': 'Peer nije besplatni tranzit',
      'preset_peering-down': 'Peering u prekidu',
      'hint_transit-only': 'L1 ↔ L2 ide preko T1 i T2; četiri mreže plaćaju tranzit.',
      'hint_ixp-peering': 'R1 i R2 se izravno povezuju; više ne plaćaju tranzit za taj promet.',
      'hint_no-free-transit': 'Promet prema T2: R2 ne najavljuje R1 puteve svog pružatelja. Uključi curenje puteva i vidi tko plaća.',
      'hint_peering-down': 'Priključak na IXP padne: promet se vraća na tranzit, troškovi također.',

      // legend
      legAs: 'AS (mreža)',
      legPay: 'korisnik → pružatelj: plaća tranzit',
      legPeer: 'peering, besplatan',
      legIxp: 'IXP, zajednički komutator',
      legPath: 'put prometa',
      legChanged: '◆ promijenjen promet ili plaćanje',

      // the drawing
      roleTier1: 'mreža razine 1',
      roleRegional: 'regionalni ISP',
      roleAccess: 'pristupni ISP',
      ixpName: 'IXP',
      bPays: 'plaća {v}',
      bPaysNothing: 'ne plaća ništa',

      // the side column
      hTraffic: 'Promet L1 ↔ {d}, {mbps} Mbit/s u svakom smjeru',
      noRoute: 'nema puta',
      hMoney: 'Novac za taj promet, mjesečno ({price})',
      thLink: 'veza',
      thKind: 'odnos',
      thMbps: 'Mbit/s',
      thPays: 'tko kome plaća',
      kindTransit: 'tranzit',
      kindPeering: 'peering',
      linkIxp: 'R1–R2 (IXP)',
      free: 'besplatno',
      linkDown: 'u prekidu',
      total: 'ukupno za tranzit',
      hRib: 'R1: putevi prema {d}',
      rel_customer: 'od korisnika',
      rel_peer: 'od peera',
      rel_provider: 'od pružatelja',
      byOnly: 'jedini put',
      byLp: 'odlučila lokalna prednost',
      byLen: 'odlučila duljina puta',
      byRid: 'odlučio ID usmjernika',
      hIxp: 'IXP: što R1 i R2 najavljuju jedan drugome',
      why_own: 'vlastiti prefiks: najavljuje se svima',
      why_customer: 'naučen od korisnika: najavljuje se svima',
      why_toCustomer: 'najavljuje se korisniku',
      why_blocked: 'naučen od pružatelja ili peera: samo korisnicima',
      why_leak: 'curenje puteva: najavljen protivno pravilu izvoza',
      why_none: 'nema puta',
      leakMark: '⚠ curenje',
      ixpNoSession: 'R1 i R2 su na IXP-u, ali nemaju peering: ništa si ne najavljuju.',
      ixpPortDown: 'Priključak na IXP je u prekidu: sesija je pala, najave su povučene.',

      // captions
      causeMany: 'Promijenilo se više postavki odjednom.',
      causeIxpOn: 'R1 i R2 uspostavili su peering na IXP-u.',
      causeIxpOff: 'R1 i R2 prekinuli su peering na IXP-u.',
      causeIxpUp: 'Priključak na IXP opet radi.',
      causeIxpDown: 'Priključak na IXP je u prekidu: peering R1–R2 je pao.',
      causeIxpDownNoSession: 'Priključak na IXP je u prekidu; R1 i R2 ionako nemaju peering.',
      causeIxpOnPortDown: 'R1 i R2 dogovorili su peering, ali priključak na IXP je u prekidu: sesije nema.',
      causeLeakNoSession: 'R2 bi peeru R1 najavio i puteve svog pružatelja, ali među njima nema sesije: nema se što najaviti.',
      causeLinkDown: 'Veza {l} je u prekidu.',
      causeLinkUp: 'Veza {l} opet radi.',
      causeDest: 'L1 sada razmjenjuje promet s {d}.',
      causeLeakOn: 'R2 sada najavljuje peeru R1 i puteve naučene od svog pružatelja T2.',
      causeLeakOff: 'R2 opet poštuje pravilo izvoza.',
      causeMbps: 'Promet je sada {v} Mbit/s u svakom smjeru.',
      causePrice: 'Tranzit sada stoji {v}.',
      capIxpOn: 'R1 i R2 sada se izravno povezuju na IXP-u. Promet L1 ↔ L2 više ne ide kroz T1 i T2, pa R1 i R2 za njega ne plaćaju tranzit.',
      capPath: 'Promet L1 ↔ {d} ide {route}.',
      capPathTwo: 'Promet prema {d} ide {out}, a natrag {back}.',
      capNoRoute: 'L1 i {d} nemaju put jedan do drugog.',
      capOneWayOut: 'Promet prema {d} ide {out}, ali natrag ne može: {d2} nema put do L1.',
      capOneWayBack: 'Promet od {d} ide {back}, ali L1 nema put do {d2}.',
      capPays: 'Tranzit plaćaju {list}; ukupno {total} mjesečno.',
      capPeerFree: 'Peering {list} ne stoji ništa.',
      capNobodyPays: 'Za taj promet nitko ne plaća tranzit.',
      capBills: 'Računi za taj promet: {list}.',
      capBillsSame: 'Nitko ne plaća ni više ni manje.',
      whyLp: 'R1 ima više puteva prema {d} i bira put {r}: lokalna prednost {lp} je veća od {lp2} ({r2}).',
      whyLpLonger: 'R1 bira put {r} prema {d} iako je dulji: lokalna prednost {lp} veća je od {lp2} ({r2}) i odlučuje prije duljine.',
      whyExport: 'R2 je puteve prema {d} naučio od svog pružatelja T2 pa ih najavljuje samo korisniku L2, ne i peeru R1. R1 zato ide preko T1 i plaća.',
      whyLeak: 'Zbog curenja R1 bira put preko peera R2 (peer je ispred pružatelja), pa promet prema {d} ide kroz R2, koji za njega plaća T2 {v}.',
      whySplit: 'T1 i T2 ne kupuju tranzit: bez peeringa između njih nijedan nema put do korisnika drugoga i Internet se raspada na dva dijela.',

      explain: '<p>Internet je mreža neovisnih mreža, <i>autonomous systems</i> (autonomni sustavi, AS). Između dva AS-a ' +
        'vrijedi jedan od dva poslovna odnosa:</p>' +
        '<ul><li><i>transit</i> (tranzit): <i>customer</i> (korisnik) plaća svom <i>provider</i>-u (pružatelju usluge) i ' +
        'zauzvrat dobiva dostupnost cijelog Interneta; pružatelj korisnikove puteve najavljuje svima. Na crtežu strelica ' +
        's € ide od korisnika prema pružatelju.</li>' +
        '<li><i>peering</i> (izravno povezivanje): dvije mreže razmjenjuju promet <em>samo između svojih korisnika</em>, ' +
        'obično bez plaćanja. Na crtežu znak „=”.</li></ul>' +
        '<p><b>Pravilo izvoza</b> (<i>valley-free</i>): put naučen od korisnika najavljuje se svima; put naučen od peera ' +
        'ili od pružatelja samo korisnicima. Zato peer nije besplatan tranzit: R2 ne daje R1 puteve koje plaća svom ' +
        'pružatelju T2. Najava protivna tom pravilu je <i>route leak</i> (curenje puteva).</p>' +
        '<p><b>Odabir puta:</b> AS najveću <i>local preference</i> (lokalnu prednost) daje putu od korisnika (200: na ' +
        'njemu zarađuje), zatim od peera (150: besplatan), a najmanju od pružatelja (100: za njega plaća). Tek onda ' +
        'gleda duljinu AS puta. Promet ne ide nužno najkraćim putem, nego prvo prema poslovnom odnosu.</p>' +
        '<p><i>Tier-1 network</i> (mreža razine 1) nije nužno najveća mreža: to je mreža koja ne kupuje tranzit, a do ' +
        'svakog odredišta stiže preko svojih korisnika i peera. Zato T1 i T2 moraju biti peeri: bez te veze Internet ' +
        'se raspada na dva dijela.</p>' +
        '<p><i>Internet exchange point</i> (IXP, točka razmjene internetskog prometa) je zajednički komutator na koji se ' +
        'spajaju mnoge mreže i na kojem dogovaraju peering. Kad R1 i R2 tamo uspostave peering, promet L1 ↔ L2 ne ide ' +
        'kroz T1 i T2 i nitko za njega ne plaća tranzit iznad R1 i R2.</p>' +
        '<p>Model troška je pojednostavljen: korisnik mjesečno plaća cijenu × Mbit/s koje veza nosi (u jačem smjeru); ' +
        'peering ne stoji ništa po Mbit/s, a priključak i članarina IXP-a su izostavljeni. Stvarni tranzit često se ' +
        'naplaćuje po 95. percentilu prometa, a cijene se jako razlikuju.</p>'
    },

    en: {
      stage: 'Six ASes: transit, peering and an IXP',

      thou: ',',
      dec: '.',
      eur: '€{v}',
      priceVal: '€{v} per Mbit/s',
      arrow: ' → ',
      listSep: ', ',
      andSep: ' and ',

      pIxp: 'R1 and R2: peering at the IXP',
      pDest: 'Traffic L1 ↔',
      pMbps: 'Traffic each way',
      pPrice: 'Transit price, per month',
      pFail: 'Failed link',
      failNone: 'none',
      failIxp: 'R1–R2 (IXP port)',
      pLeak: 'R2 leaks routes to R1',

      'preset_transit-only': 'Transit only',
      'preset_ixp-peering': 'Peering at the IXP',
      'preset_no-free-transit': 'A peer is not free transit',
      'preset_peering-down': 'Peering down',
      'hint_transit-only': 'L1 ↔ L2 goes through T1 and T2; four networks pay for transit.',
      'hint_ixp-peering': 'R1 and R2 connect directly; they no longer pay transit for that traffic.',
      'hint_no-free-transit': 'Traffic to T2: R2 does not announce its provider\'s routes to R1. Turn on the leak and see who pays.',
      'hint_peering-down': 'The IXP port fails: the traffic falls back to transit, and so do the costs.',

      legAs: 'AS (network)',
      legPay: 'customer → provider: pays for transit',
      legPeer: 'peering, free',
      legIxp: 'IXP, a shared switch',
      legPath: 'traffic path',
      legChanged: '◆ traffic or payment changed',

      roleTier1: 'tier-1 network',
      roleRegional: 'regional ISP',
      roleAccess: 'access ISP',
      ixpName: 'IXP',
      bPays: 'pays {v}',
      bPaysNothing: 'pays nothing',

      hTraffic: 'Traffic L1 ↔ {d}, {mbps} Mbit/s each way',
      noRoute: 'no route',
      hMoney: 'Money for that traffic, per month ({price})',
      thLink: 'link',
      thKind: 'relationship',
      thMbps: 'Mbit/s',
      thPays: 'who pays whom',
      kindTransit: 'transit',
      kindPeering: 'peering',
      linkIxp: 'R1–R2 (IXP)',
      free: 'free',
      linkDown: 'down',
      total: 'total for transit',
      hRib: 'R1: routes to {d}',
      rel_customer: 'from a customer',
      rel_peer: 'from a peer',
      rel_provider: 'from a provider',
      byOnly: 'only route',
      byLp: 'local preference decided',
      byLen: 'path length decided',
      byRid: 'router ID decided',
      hIxp: 'IXP: what R1 and R2 announce to each other',
      why_own: 'own prefix: announced to everyone',
      why_customer: 'learned from a customer: announced to everyone',
      why_toCustomer: 'announced to a customer',
      why_blocked: 'learned from a provider or peer: customers only',
      why_leak: 'route leak: announced against the export rule',
      why_none: 'no route',
      leakMark: '⚠ leak',
      ixpNoSession: 'R1 and R2 are both at the IXP, but do not peer: they announce nothing to each other.',
      ixpPortDown: 'The IXP port is down: the session dropped and its routes are withdrawn.',

      causeMany: 'Several settings changed at once.',
      causeIxpOn: 'R1 and R2 now peer at the IXP.',
      causeIxpOff: 'R1 and R2 stopped peering at the IXP.',
      causeIxpUp: 'The IXP port is up again.',
      causeIxpDown: 'The IXP port is down: the R1–R2 peering dropped.',
      causeIxpDownNoSession: 'The IXP port is down; R1 and R2 were not peering anyway.',
      causeIxpOnPortDown: 'R1 and R2 agreed to peer, but the IXP port is down: there is no session.',
      causeLeakNoSession: 'R2 would announce its provider\'s routes to its peer R1, but there is no session between them: nothing is sent.',
      causeLinkDown: 'Link {l} is down.',
      causeLinkUp: 'Link {l} is up again.',
      causeDest: 'L1 now exchanges traffic with {d}.',
      causeLeakOn: 'R2 now also announces the routes it learned from its provider T2 to its peer R1.',
      causeLeakOff: 'R2 follows the export rule again.',
      causeMbps: 'Traffic is now {v} Mbit/s each way.',
      causePrice: 'Transit now costs {v}.',
      capIxpOn: 'R1 and R2 now peer directly at the IXP. L1 ↔ L2 traffic no longer goes through T1 and T2, so R1 and R2 no longer pay transit for it.',
      capPath: 'L1 ↔ {d} traffic goes {route}.',
      capPathTwo: 'Traffic to {d} goes {out}, and comes back {back}.',
      capNoRoute: 'L1 and {d} have no route to each other.',
      capOneWayOut: 'Traffic to {d} goes {out}, but nothing comes back: {d2} has no route to L1.',
      capOneWayBack: 'Traffic from {d} goes {back}, but L1 has no route to {d2}.',
      capPays: 'Transit is paid by {list}; {total} a month in all.',
      capPeerFree: 'The {list} peering costs nothing.',
      capNobodyPays: 'Nobody pays transit for that traffic.',
      capBills: 'Bills for that traffic: {list}.',
      capBillsSame: 'Nobody pays more or less.',
      whyLp: 'R1 has more than one route to {d} and picks the one {r}: local preference {lp} beats {lp2} ({r2}).',
      whyLpLonger: 'R1 picks the route {r} to {d} although it is longer: local preference {lp} beats {lp2} ({r2}) before length counts.',
      whyExport: 'R2 learned its routes to {d} from its provider T2, so it announces them only to its customer L2, not to its peer R1. R1 goes via T1 and pays.',
      whyLeak: 'Because of the leak R1 takes the route via its peer R2 (a peer ranks above a provider), so traffic to {d} runs through R2, which pays T2 {v} for it.',
      whySplit: 'T1 and T2 buy no transit: without their peering neither has a route to the other\'s customers, and the Internet splits in two.',

      explain: '<p>The Internet is a network of independent networks, <i>autonomous systems</i> (ASes). Between two ' +
        'ASes there is one of two business relationships:</p>' +
        '<ul><li><i>transit</i>: the <i>customer</i> pays its <i>provider</i> and in return reaches the whole Internet; ' +
        'the provider announces the customer\'s routes to everyone. In the drawing the arrow with € runs from the ' +
        'customer to the provider.</li>' +
        '<li><i>peering</i>: two networks exchange traffic <em>only between their own customers</em>, usually without ' +
        'payment (settlement-free). In the drawing an "=".</li></ul>' +
        '<p><b>The export rule</b> (<i>valley-free</i>): a route learned from a customer is announced to everyone; a route ' +
        'learned from a peer or a provider only to customers. That is why a peer is not free transit: R2 does not give ' +
        'R1 the routes it pays its provider T2 for. An announcement against this rule is a <i>route leak</i>.</p>' +
        '<p><b>Choosing a route:</b> an AS gives the highest <i>local preference</i> to a route from a customer (200: it ' +
        'earns money on it), then from a peer (150: free), and the lowest from a provider (100: it pays for it). Only ' +
        'then does it look at the AS path length. Traffic does not necessarily take the shortest path; business comes first.</p>' +
        '<p>A <i>tier-1 network</i> is not necessarily the biggest one: it is a network that buys no transit and reaches ' +
        'every destination through its customers and peers. That is why T1 and T2 must peer: without that link the ' +
        'Internet splits in two.</p>' +
        '<p>An <i>Internet exchange point</i> (IXP) is a shared switch that many networks connect to and where they ' +
        'agree on peering. Once R1 and R2 peer there, L1 ↔ L2 traffic stays off T1 and T2, and nobody above R1 and R2 ' +
        'pays transit for it.</p>' +
        '<p>The cost model is simplified: a customer pays price × Mbit/s that the link carries (in the busier direction), ' +
        'per month; peering costs nothing per Mbit/s, and the IXP port and membership fees are left out. Real transit ' +
        'is often billed at the 95th percentile of traffic, and prices vary widely.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
