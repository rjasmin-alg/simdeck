/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of dns-poisoning, in both languages (docs/sim-ui.md §9). Same keys in hr and en. {name} is a
   placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other; picked by n, shown as {v} where the number
   is formatted), [[term]] a glossary term. *word* is an English term in italics on the Croatian page (the page's rich()
   turns it into <em lang="en">). Names, addresses, IDs and ports are data and come from the page, not from here. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Utrka lažiranih odgovora',
      dec: ',',
      group: '.',
      laneC: 'Klijent',
      roleC: 'pita rezolver',
      laneR: 'Rezolver',
      roleR: 'pamti odgovore',
      laneF: 'Lažni pošiljatelj',
      roleF: 'izvan puta: ne vidi upit',
      laneA: 'Autoritativni',
      roleA: 'zona grafo.hr',
      kAsk: 'upit',
      kQuery: 'upit',
      kForged: ['{v} lažirani', '{v} lažirana', '{v} lažiranih'],
      kAnswer: 'odgovor',
      reDiscarded: 'svi odbačeni',
      reMatch: '#{w} pogađa',
      reLate: 'kasno, odbačen',
      reTook: 'prihvaćen',
      reCache: 'iz predmemorije',
      noteNoMatch: 'nijedan ne odgovara',
      noteMatch: 'lažirani prihvaćen',
      noteBogus: 'potpis ne valja',
      noteLater: '60 s kasnije',
      chartEmpty: 'Još nema poruka.',
      earlier: ['↑ {n} ranija poruka', '↑ {n} ranije poruke', '↑ {n} ranijih poruka'],
      qTitle: 'Upit i lažirani odgovori',
      qOpen: 'čeka odgovor',
      qClosed: 'zatvoren',
      qNone: 'još nije poslan',
      colField: 'polje',
      colQuery: 'upit',
      colForged: 'lažirani',
      fQuestion: 'pitanje',
      fFrom: 'od poslužitelja',
      fPort: 'na port',
      fId: 'oznaka (ID)',
      fSig: 'potpis',
      portFixed: 'stalan',
      portRandom: 'nasumičan',
      eg: 'npr.',
      spoofed: 'lažirana adresa',
      guessOf: 'pogađa: {k} od {all}',
      oddsTitle: 'Izgledi lažiranog odgovora',
      colIdOnly: 'samo ID',
      colIdPort: 'ID + port',
      rowSpace: 'mogućnosti',
      rowBits: 'entropija',
      bitsVal: '{v} bita',
      rowRace: ['snop od {v}', 'snop od {v}', 'snop od {v}'],
      rowRaces: 'očekivano utrka',
      rowTime: 'jedna utrka na TTL {ttl}',
      chosen: 'odabrano',
      hours: ['{v} sat', '{v} sata', '{v} sati'],
      days: ['{v} dan', '{v} dana', '{v} dana'],
      years: ['{v} godina', '{v} godine', '{v} godina'],
      sec: '{v} s',
      cacheTitle: 'Predmemorija rezolvera',
      cacheEmpty: 'Prazna: ime još nije razriješeno.',
      cacheNone: 'Ništa nije spremljeno: klijent je dobio SERVFAIL.',
      cachePoisoned: 'otrovano',
      cacheReal: 'pravi',
      cacheLeft: 'još {left} od {ttl}',
      cacheExpired: 'isteklo',
      entropy: 'Nasumično: 16 ili ≈32 bita',
      entId: 'Samo ID',
      entIdPort: 'ID + port',
      forgedPerRace: 'Lažiranih odgovora po utrci',
      ttl: 'TTL pravog zapisa',
      dnssec: 'DNSSEC provjera',
      lucky: 'Pretpostavi pogodak',
      later: 'Klijent pita opet nakon 60 s',
      seed: 'Sjeme slučajnosti',
      presetIdOnly: 'Samo ID',
      presetIdOnlyHint: '100 lažiranih, 16 bita: oko 0,15 % po utrci.',
      presetRandomPort: 'ID + port',
      presetRandomPortHint: 'Isto, uz nasumičan izvorišni port.',
      presetTtl: 'TTL i utrke',
      presetTtlHint: 'Korak 6: dok zapis vrijedi, nema utrke.',
      presetDnssec: 'DNSSEC',
      presetDnssecHint: 'Lažirani pogađa, ali potpis ne prolazi.',
      presetForged: 'Pogodak',
      presetForgedHint: 'Otrovan zapis traje koliko lažni TTL.',
      legendReal: 'upit i pravi odgovor',
      legendForged: 'snop lažiranih odgovora',
      legendSig: 'potpis (DNSSEC)',
      legendChanged: 'uspoređeno ili zapisano u ovom koraku',
      capStart: 'Rezolver prihvaća samo odgovor s istim pitanjem, istom *transaction ID* (oznakom transakcije), od poslužitelja kojega je pitao i na isti izvorišni port. ' +
        'Uz 16 bita za oznaku i nasumičan port, jedan lažirani odgovor pogađa s vjerojatnošću oko 1 : 4,2 milijarde. ' +
        'Klijent pita za {name}; predmemorija je prazna. Pritisni →.',
      capQueryFixed: 'Korak 1: rezolver šalje upit poslužitelju {server}, s oznakom {id} i s izvorišnog porta {port}. ' +
        'Port je stalan, pa ga lažni pošiljatelj zna: pogađa samo oznaku, jednu od {all}.',
      capQueryRandom: 'Korak 1: rezolver šalje upit poslužitelju {server}, s oznakom {id} i s nasumičnog izvorišnog porta {port}. ' +
        'Lažni pošiljatelj pogađa oboje: jednu od {all} kombinacija.',
      capForged: ['Korak 2: prije pravog odgovora stiže {v} *forged answer* (lažirani odgovor) koji se predstavlja kao {server}. ' +
        'Svaki lažirani nosi svoju pretpostavku; pogodak ima vjerojatnost {p}.',
        'Korak 2: prije pravog odgovora stižu {v} *forged answers* (lažirana odgovora) koji se predstavljaju kao {server}. ' +
        'Svaki nosi drugu pretpostavku; jedan pogađa s vjerojatnošću {p}.',
        'Korak 2: prije pravog odgovora stiže {v} *forged answers* (lažiranih odgovora) koji se predstavljaju kao {server}. ' +
        'Svaki nosi drugu pretpostavku; jedan pogađa s vjerojatnošću {p}.'],
      capNoMatch: 'Korak 3: rezolver uspoređuje pitanje, adresu, port i oznaku. Nijedan lažirani nema oznaku {id}{andPort}: ' +
        'svi su odbačeni, a upit i dalje čeka. Vjerojatnost pogotka bila je {p}.',
      andPort: ' i port {port}',
      capMatch: 'Korak 3: lažirani odgovor #{w} nosi oznaku {id}{andPort}. Sva četiri polja odgovaraju: rezolver ga prihvaća i zatvara upit.',
      capBogus: 'Korak 3: lažirani odgovor #{w} odgovara u sva četiri polja, ali nema valjan potpis zone grafo.hr: ' +
        '*validation* (provjera) ne prolazi. Upit je zatvoren, odgovor odbačen.',
      capLucky: 'Pogodak je ovdje pretpostavljen za prikaz; stvarna vjerojatnost je {p}.',
      capHonest: 'To se događa s vjerojatnošću {p}.',
      capTook: 'Korak 4: pravi odgovor stiže nakon 40 ms. Upit još čeka i sva polja odgovaraju: rezolver ga prihvaća.',
      capTookSig: 'Potpis je valjan.',
      capLate: 'Korak 4: pravi odgovor stiže nakon 40 ms, ali upit je već zatvoren pa ga rezolver odbacuje. Pobjeđuje prvi odgovor koji odgovara.',
      capReplyReal: 'Korak 5: rezolver klijentu vraća {addr} i sprema zapis na {ttl}. Dok vrijedi, nema novog upita, pa ni nove utrke.',
      capReplyForged: 'Korak 5: rezolver klijentu vraća lažnu adresu {addr} i sprema je na {ttl}, koliko piše u lažiranom odgovoru. ' +
        'To je *cache poisoning* (trovanje predmemorije): svi klijenti tog rezolvera dobivaju istu lažnu adresu.',
      capServfail: 'Korak 5: klijent dobiva SERVFAIL i u predmemoriju ne ulazi ništa. DNSSEC nije spriječio utrku, nego prihvaćanje lažiranog odgovora.',
      capLaterHit: 'Korak 6: 60 s kasnije klijent pita isto. Odgovor dolazi iz predmemorije (još {left}), bez upita i bez utrke. ' +
        'Uz jednu utrku na {ttl}: samo s oznakom očekivani broj utrka je {races}, oko {time}; s nasumičnim portom {races2}, oko {time2}.',
      capLaterPoisoned: 'Korak 6: 60 s kasnije klijent pita isto i iz predmemorije dobiva lažnu adresu (još {left}). ' +
        'Pravi poslužitelj se ne pita: otrovan zapis živi onoliko koliko piše u lažiranom odgovoru, ma kakav bio pravi TTL.',
      capLaterMiss: 'Korak 6: 60 s kasnije klijent pita isto. Valjanog zapisa nema, pa rezolver mora pitati ponovno i otvara novu utrku.',
      explain: '<p>Odgovor na DNS upit preko UDP-a nema veze koja bi ga vezala uz upit. Zato [[resolver]] prihvaća samo odgovor ' +
        'koji se poklapa u četiri polja: isto pitanje, ista <em lang="en">transaction ID</em> (oznaka transakcije), od poslužitelja ' +
        'kojega je pitao, na izvorišni port s kojega je pitao. Prvi takav odgovor pobjeđuje, kasniji se odbacuju.</p>' +
        '<p>Lažni pošiljatelj izvan puta ne vidi upit. Pitanje i adresu poslužitelja zna, stalan port 53 također; mora ' +
        'pogoditi oznaku: 65.536 mogućnosti. Uz <em lang="en">source port randomisation</em> (nasumičan izvorišni port) iz ' +
        'raspona 1024–65535 (64.512 portova) pogađa i port: oko 4,2 milijarde kombinacija, oko 32 bita ' +
        '<em lang="en">entropy</em> (entropije). Sa 100 lažiranih odgovora to je oko 1 : 655 po utrci samo s oznakom, a oko ' +
        '1 : 42 milijuna s nasumičnim portom.</p>' +
        '<p>Utrka se otvara samo kad rezolver pita, a pita tek kad istekne zapis koji drži [[cache]]: jedna utrka po imenu na svaki TTL. ' +
        'Dug TTL zato usporava napad na jedno ime, ali otrovan zapis živi onoliko koliko piše u lažiranom odgovoru. ' +
        'TTL ne štiti kad se pita za imena kojih još nema u predmemoriji: svaki takav upit otvara novu utrku. Zato je ' +
        'nasumičan izvorišni port postao obvezan; on vrijedi za svaki upit.</p>' +
        '<p>Uz DNSSEC rezolver provjerava potpis zone. Lažirani odgovor može pogoditi sva četiri polja, ali ne i potpis: ' +
        'klijent dobiva SERVFAIL umjesto lažne adrese. Utrka se i dalje događa; DNSSEC sprječava prihvaćanje, ne utrku.</p>' +
        '<p>Ishod utrke ovisi o sjemenu slučajnosti: isto sjeme daje istu utrku. Sa 100 lažiranih odgovora i samo oznakom, sjeme 98 ' +
        'donosi pravi pogodak; prekidač „Pretpostavi pogodak” pokazuje pogodak uz bilo koje sjeme.</p>'
    },
    en: {
      stage: 'Race of forged answers',
      dec: '.',
      group: ',',
      laneC: 'Client',
      roleC: 'asks the resolver',
      laneR: 'Resolver',
      roleR: 'caches answers',
      laneF: 'Forger',
      roleF: 'off path: sees no query',
      laneA: 'Authoritative',
      roleA: 'zone grafo.hr',
      kAsk: 'query',
      kQuery: 'query',
      kForged: ['{v} forged', '{v} forged'],
      kAnswer: 'answer',
      reDiscarded: 'all discarded',
      reMatch: '#{w} matches',
      reLate: 'late, discarded',
      reTook: 'accepted',
      reCache: 'from the cache',
      noteNoMatch: 'none matches',
      noteMatch: 'forged accepted',
      noteBogus: 'signature fails',
      noteLater: '60 s later',
      chartEmpty: 'No messages yet.',
      earlier: ['↑ {n} earlier message', '↑ {n} earlier messages'],
      qTitle: 'Query and forged answers',
      qOpen: 'waiting',
      qClosed: 'closed',
      qNone: 'not sent yet',
      colField: 'field',
      colQuery: 'query',
      colForged: 'forged',
      fQuestion: 'question',
      fFrom: 'from server',
      fPort: 'to port',
      fId: 'ID',
      fSig: 'signature',
      portFixed: 'fixed',
      portRandom: 'random',
      eg: 'e.g.',
      spoofed: 'forged address',
      guessOf: 'guesses {k} of {all}',
      oddsTitle: 'Odds of a forged answer',
      colIdOnly: 'ID only',
      colIdPort: 'ID + port',
      rowSpace: 'possibilities',
      rowBits: 'entropy',
      bitsVal: '{v} bits',
      rowRace: ['bundle of {v}', 'bundle of {v}'],
      rowRaces: 'expected races',
      rowTime: 'one race per TTL {ttl}',
      chosen: 'chosen',
      hours: ['{v} hour', '{v} hours'],
      days: ['{v} day', '{v} days'],
      years: ['{v} year', '{v} years'],
      sec: '{v} s',
      cacheTitle: 'Resolver cache',
      cacheEmpty: 'Empty: the name has not been resolved yet.',
      cacheNone: 'Nothing stored: the client got SERVFAIL.',
      cachePoisoned: 'poisoned',
      cacheReal: 'genuine',
      cacheLeft: '{left} of {ttl} left',
      cacheExpired: 'expired',
      entropy: 'Randomised: 16 or ≈32 bits',
      entId: 'ID only',
      entIdPort: 'ID + port',
      forgedPerRace: 'Forged answers per race',
      ttl: 'TTL of the genuine record',
      dnssec: 'DNSSEC validation',
      lucky: 'Assume a hit',
      later: 'The client asks again after 60 s',
      seed: 'Random seed',
      presetIdOnly: 'ID only',
      presetIdOnlyHint: '100 forged, 16 bits: about 0.15 % per race.',
      presetRandomPort: 'ID + port',
      presetRandomPortHint: 'The same, with a random source port.',
      presetTtl: 'TTL and races',
      presetTtlHint: 'Step 6: while the record lasts, no race.',
      presetDnssec: 'DNSSEC',
      presetDnssecHint: 'A forged answer matches, but its signature fails.',
      presetForged: 'Forged wins',
      presetForgedHint: 'A poisoned entry lasts as long as the forged TTL.',
      legendReal: 'query and genuine answer',
      legendForged: 'bundle of forged answers',
      legendSig: 'signature (DNSSEC)',
      legendChanged: 'compared or written this step',
      capStart: 'The resolver accepts only an answer with the same question and transaction ID, from the server it asked, to the source port it used. ' +
        'With a 16-bit ID and a random port, one forged answer matches with a probability of about 1 in 4.2 billion. ' +
        'The client asks for {name}; the cache is empty. Press →.',
      capQueryFixed: 'Step 1: the resolver sends the query to {server}, with ID {id}, from source port {port}. ' +
        'The port is fixed, so the forger knows it: it guesses only the ID, one of {all}.',
      capQueryRandom: 'Step 1: the resolver sends the query to {server}, with ID {id}, from the random source port {port}. ' +
        'The forger has to guess both: one of {all} combinations.',
      capForged: ['Step 2: before the genuine answer, {v} forged answer arrives, posing as {server}. ' +
        'It carries a guess; it matches with a probability of {p}.',
        'Step 2: before the genuine answer, {v} forged answers arrive, posing as {server}. ' +
        'Each carries a different guess; one matches with a probability of {p}.'],
      capNoMatch: 'Step 3: the resolver compares question, address, port and ID. No forged answer has ID {id}{andPort}: ' +
        'all are discarded and the query is still waiting. The chance of a hit was {p}.',
      andPort: ' and port {port}',
      capMatch: 'Step 3: forged answer #{w} carries ID {id}{andPort}. All four fields match: the resolver accepts it and closes the query.',
      capBogus: 'Step 3: forged answer #{w} matches all four fields, but has no valid signature of the zone grafo.hr: ' +
        'validation fails. The query is closed and the answer discarded.',
      capLucky: 'The hit is assumed here for the demo; the real probability is {p}.',
      capHonest: 'This happens with a probability of {p}.',
      capTook: 'Step 4: the genuine answer arrives after 40 ms. The query is still waiting and every field matches: the resolver accepts it.',
      capTookSig: 'Its signature is valid.',
      capLate: 'Step 4: the genuine answer arrives after 40 ms, but the query is already closed, so the resolver discards it. The first matching answer wins.',
      capReplyReal: 'Step 5: the resolver returns {addr} to the client and caches the record for {ttl}. While it lasts there is no new query, so no new race.',
      capReplyForged: 'Step 5: the resolver returns the forged address {addr} to the client and caches it for {ttl}, as the forged answer says. ' +
        'This is cache poisoning: every client of this resolver gets the same forged address.',
      capServfail: 'Step 5: the client gets SERVFAIL and nothing enters the cache. DNSSEC did not stop the race; it stopped the forged answer from being accepted.',
      capLaterHit: 'Step 6: 60 s later the client asks the same. The answer comes from the cache ({left} left), with no query and no race. ' +
        'At one race per {ttl}: with the ID only the expected number of races is {races}, about {time}; with a random port {races2}, about {time2}.',
      capLaterPoisoned: 'Step 6: 60 s later the client asks the same and gets the forged address from the cache ({left} left). ' +
        'The real server is not asked: a poisoned entry lives as long as the forged answer says, whatever the genuine TTL.',
      capLaterMiss: 'Step 6: 60 s later the client asks the same. There is no valid record, so the resolver has to ask again and opens a new race.',
      explain: '<p>A DNS answer over UDP has no connection tying it to its query. The [[resolver]] therefore accepts only an answer ' +
        'that matches in four fields: the same question, the same <b>transaction ID</b>, from the server it asked, to the source ' +
        'port it asked from. The first such answer wins; later ones are discarded.</p>' +
        '<p>An off-path forger does not see the query. It knows the question and the server\'s address, and a fixed port 53 ' +
        'as well; it has to guess the ID: 65,536 possibilities. With <b>source port randomisation</b> over 1024–65535 (64,512 ' +
        'ports) it has to guess the port too: about 4.2 billion combinations, about 32 bits of <b>entropy</b>. With 100 forged ' +
        'answers that is about 1 in 655 per race with the ID only, and about 1 in 42 million with a random port.</p>' +
        '<p>A race opens only when the resolver asks, and it asks only when the record in its [[cache]] expires: one race per ' +
        'name per TTL. A long TTL therefore slows an attack on one name down, but a poisoned entry lives as long as the forged ' +
        'answer says. The TTL does not help when the questions are for names not yet in the cache: each such query opens a new ' +
        'race. That is why a random source port became mandatory; it counts for every query.</p>' +
        '<p>With DNSSEC the resolver checks the zone\'s signature. A forged answer can match all four fields, but not the ' +
        'signature: the client gets SERVFAIL instead of a forged address. The race still happens; DNSSEC prevents acceptance, ' +
        'not the race.</p>' +
        '<p>The outcome of a race depends on the random seed: the same seed gives the same race. With 100 forged answers and the ' +
        'ID only, seed 98 gives a real hit; the switch "Assume a hit" shows a hit with any seed.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
