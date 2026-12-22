/* SPDX-License-Identifier: AGPL-3.0-or-later
   adsb-frame: every visible string of the page, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   Field abbreviations (DF, CA, ICAO, ME, PI, TC), bits, hex and numbers are data and live in the page with
   translate="no". The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'ADS-B okvir od 112 bitova',
      frame: 'Okvir',
      optIdent: 'Identifikacija',
      optPos: 'Položaj',
      optErr: 'Pogrešan bit',
      newer: 'Noviji okvir',
      newerEven: 'parni',
      newerOdd: 'neparni',
      newerHint: 'Koji je okvir stigao zadnji: njegova širina i njegove zone dužine daju položaj.',
      presetIdent: 'Identifikacija',
      presetIdentHint: 'Okvir s pozivnim znakom, 7 koraka',
      presetPos: 'Položaj iz para okvira',
      presetPosHint: 'Parni i neparni okvir, CPR, 14 koraka',
      presetErr: 'Pogrešan bit',
      presetErrHint: 'Bit 46 promijenjen: paritet ga hvata',

      legBand: 'polje okvira (traka i oznaka)',
      legDecoded: 'dekodirano polje',
      legReading: 'bitovi koji se upravo čitaju',
      legFlip: 'promijenjen bit',
      legZoneEven: 'granice parnih zona',
      legZoneOdd: 'granice neparnih zona',
      legChanged: 'novo u ovom koraku',

      rxFirst: 'primljen prvi',
      rxSecond: 'primljen drugi · noviji',
      cprEven: 'parni (F = 0)',
      cprOdd: 'neparni (F = 1)',
      frameN: '{n}. okvir',
      oneFrame: 'Okvir',
      notRead: 'ne čita se',
      flipMark: 'promijenjen bit {b}',
      working: 'Račun',
      workingEmpty: 'Polja se dekodiraju jedno po jedno: pritisni →.',
      chartable: 'Tablica znakova: 6 bitova = broj 0–63',
      chartableNote: '# = nekorišteno mjesto, ␣ = razmak',
      mapTitle: 'CPR zone geografske širine i dužine',
      mapZone: 'zona j = {j}',
      mapPoint: 'položaj',
      accept: 'prihvaćen',
      reject: 'odbačen',
      north: '{v}° sjeverno',
      east: '{v}° istočno',
      south: '{v}° južno',
      west: '{v}° zapadno',

      wDf: 'DF = {bits}₂ = {v}: proširena poruka (ADS-B)',
      wDfOther: 'DF = {bits}₂ = {v}: nije ADS-B poruka, ostatak se ne čita',
      wCa: 'CA = {bits}₂ = {v}: mogućnosti transpondera',
      wIcao: 'adresa zrakoplova = {hex} (24 bita)',
      wHeader: 'DF {df} · CA {ca} · adresa {hex}',
      wTcIdent: 'TC = {bits}₂ = {v}: identifikacija',
      wTcPos: 'TC = {bits}₂ = {v}: položaj u zraku',
      wTcOther: 'TC = {bits}₂ = {v}: izvan opsega ove simulacije',
      wCallsign: '8 × 6 bitova → {chars} → pozivni znak {cs}',
      wAlt: 'visina {raw}: Q = 1, N = {n}; {n2} × 25 − 1000 = {ft} ft',
      wAltGillham: 'visina {raw}: Q = 0, kod u koracima od 100 ft (ne dekodira se ovdje)',
      wCpr: 'F = {f} ({fmt}); lat_cpr = {lat} / 2¹⁷ = {latf}; lon_cpr = {lon} / 2¹⁷ = {lonf}',
      wPiOk: 'PI: ostatak dijeljenja = {rem} → pogreška nije otkrivena',
      wPiBad: 'PI: ostatak dijeljenja = {rem} ≠ 0 → pogreška',
      wJ: 'j = ⌊59 · {le} − 60 · {lo} + ½⌋ = {j}',
      wLats: 'lat_e = 6 · ({je} + {le}) = {late}°;  lat_o = 360/59 · ({jo} + {lo}) = {lato}°',
      wNlOk: 'NL({late}) = {a}, NL({lato}) = {b}: isti pojas zona',
      wNlBad: 'NL({late}) = {a}, NL({lato}) = {b}: različiti pojasevi, čeka se novi par',
      wLon: 'm = {m}, n = {n}; lon = 360/{n2} · ({mm} + {lonf}) = {lon}°',
      wResult: 'položaj: {lat}, {lon}; visina {ft} ft',
      wNoResult: 'nema položaja: čeka se novi par',
      wAccept: 'okvir prihvaćen: {icao} = let {cs}',
      wReject: 'okvir odbačen: ostatak ≠ 0',
      evenWord: 'parni',
      oddWord: 'neparni',

      capStartIdent: 'Jedan [[frame]] od 112 bitova primljen na 1090 MHz: 28 heksadekadskih znamenki, svaka nosi 4 bita. Polja se čitaju slijeva nadesno. Pritisni →.',
      capStartErr: 'Isti okvir kao u identifikaciji, ali je putem promijenjen jedan bit (✕, bit 46). Prijamnik ne zna koji. Pritisni →.',
      capStartPos: 'Dva okvira s položajem od zrakoplova {icao}: prvo je primljen {first}, zatim {second} (noviji). Ni jedan sam ne daje položaj.',
      capDf: 'Bitovi 1–5 su DF (format poruke) = {v}: proširena poruka (extended squitter), ADS-B poruka koju zrakoplov šalje sam, bez upita.',
      capDfOther: 'Bitovi 1–5 su DF = {v}: to nije proširena ADS-B poruka, pa se ostatak ovdje ne čita.',
      capCa: 'Bitovi 6–8 su CA (mogućnosti transpondera) = {v}. Za ime ni položaj ne trebaju.',
      capIcao: 'Bitovi 9–32 su adresa zrakoplova: 24 bita, 6 heksadekadskih znamenki, {hex}. Pripada transponderu zrakoplova, ne letu.',
      capTcIdent: 'Bitovi 33–37 su kod vrste (type code) {v}: identifikacija. Ostatak poruke ME čita se po rasporedu te vrste.',
      capTcPos: 'Bitovi 33–37 su kod vrste (type code) {v}: položaj u zraku s barometarskom visinom.',
      capTcOther: 'Bitovi 33–37 su kod vrste (type code) {v}: ta vrsta poruke je izvan opsega ove simulacije.',
      capCallsign: 'Šest po šest bitova daje znakove {list}: let {cs}. Pozivni znak je drugo polje od adrese {icao}.',
      capCallsignErr: 'Šest po šest bitova daje znakove {list}: let {cs}. Izgleda jednako uvjerljivo kao pravi.',
      capPiOk: 'Bitovi 89–112 su [[parity]]: dijeljenje svih 112 bitova generatorom CRC-24 ostavlja ostatak 0. Pogreška nije otkrivena.',
      capPiBad: 'Bitovi 89–112 su [[parity]]: dijeljenje svih 112 bitova generatorom CRC-24 ostavlja {rem}, a ne 0. Neki bit je pogrešan.',
      capAccept: 'Okvir je prihvaćen: zrakoplov {icao} je let {cs}. Ovo može pročitati svatko: ADS-B nije ni šifriran ni autentificiran.',
      capReject: 'Okvir je odbačen jer ostatak nije 0. Bez pariteta bi se povjerovalo da je to let {cs}.',
      capHeader1: 'Bitovi 1–32: DF {df} (proširena poruka), CA {ca}, adresa zrakoplova {icao}.',
      capHeader2: 'Drugi okvir: DF {df} i ista adresa {icao}. Isti zrakoplov, pa se okviri mogu spariti.',
      capAlt: 'Bitovi 41–52 su visina, {raw}. Osmi bit, Q = 1 (u zagradi), znači korake od 25 ft: izbaci ga, N = {n}, {n2} × 25 − 1000 = {ft} ft.',
      capAltGillham: 'Bitovi 41–52 su visina, {raw}. Q = 0: stari kod u koracima od 100 ft, ovdje se ne dekodira.',
      capTcAlt: 'Opet kod vrste {v} i visina {ft} ft.',
      capCpr: 'Bit 54, F = {f}: {fmt} okvir. Bitovi 55–71 i 72–88 su CPR širina {lat} i dužina {lon}: dijelovi zone, {latf} i {lonf}, a ne stupnjevi.',
      capPiPair: 'Paritet: ostatak {rem}. Pogreška nije otkrivena ({fmt} okvir).',
      capPiPairBad: 'Paritet: ostatak {rem}, a ne 0. Okvir je pogrešan ({fmt}).',
      capJ: 'Jedan okvir kaže gdje je zrakoplov unutar zone, ali ne u kojoj zoni. Parni dijele širinu na 60 zona, neparni na 59; zajedno daju indeks zone j = {j}.',
      capLats: 'Širina iz svakog okvira: parni {late}°, neparni {lato}°. Zrakoplov se između dva okvira malo pomaknuo.',
      capNlOk: 'NL, broj zona dužine na toj širini, za oba je {nl}: par je u istom pojasu, pa se dužina može dekodirati.',
      capNlBad: 'NL je {a} za parni i {b} za neparni: okviri su u različitim pojasevima. Treba pričekati novi par.',
      capLon: 'Indeks zone dužine m = {m}. Noviji je {fmt} okvir, pa ima n = {n} zona od {w}°: dužina = {lon}°.',
      capResult: 'Položaj: {lat}, {lon}, na {ft} ft. Dva okvira za jednu točku: CPR štedi bitove, pa svaki okvir nosi samo dio odgovora.',
      capResultBad: 'Nema položaja iz ovog para.',

      explain: '<p>Zrakoplov u letu sam, bez upita, šalje ADS-B poruke na 1090 MHz: položaj i brzinu po dvaput u sekundi, a identifikaciju otprilike svakih 5 sekundi. Svaki [[=frame]] (okvir) ima ' +
        '112 bitova u istim poljima: <span translate="no">DF</span> (5), <span translate="no">CA</span> (3), adresa zrakoplova (24), ' +
        'poruka <span translate="no">ME</span> (56) i [[parity]] <span translate="no">PI</span> (24). Adresa je vezana uz ' +
        'transponder zrakoplova; pozivni znak leta je drugo polje, u poruci identifikacije.</p>' +
        '<p>Prvih 5 bitova poruke <span translate="no">ME</span> su <em lang="en">type code</em> (kod vrste): on kaže kako ' +
        'čitati ostatak. Identifikacija nosi 8 znakova po 6 bitova. Položaj u zraku nosi visinu i ' +
        '<em lang="en">compact position reporting</em> (kompaktno kodiranje položaja, CPR): samo 17 bitova za širinu i 17 za ' +
        'dužinu, kao dio jedne zone. Parni okviri dijele širinu na 60 zona, neparni na 59; tek par okvira (ili poznati ' +
        'približni položaj) kaže u kojoj je zoni zrakoplov.</p>' +
        '<p>Paritet je CRC-24 preko cijelog okvira, kao FCS na kraju Ethernet okvira: ostatak 0 znači da pogreška nije ' +
        'otkrivena. ADS-B nije ni šifriran ni autentificiran: svatko ga može primiti i pročitati.</p>' +
        '<p class="ad-credit">Primjeri okvira i postupak: J. Sun, <em>The 1090 Megahertz Riddle</em>, 2. izd., CC BY-NC-SA 4.0. ' +
        'Okvir s promijenjenim bitom je izveden.</p>'
    },
    en: {
      stage: 'An ADS-B frame of 112 bits',
      frame: 'Frame',
      optIdent: 'Identification',
      optPos: 'Position',
      optErr: 'Wrong bit',
      newer: 'Newer frame',
      newerEven: 'even',
      newerOdd: 'odd',
      newerHint: 'Which frame arrived last: its latitude and its longitude zones give the position.',
      presetIdent: 'Identification',
      presetIdentHint: 'A frame with a callsign, 7 steps',
      presetPos: 'Position from a pair',
      presetPosHint: 'An even and an odd frame, CPR, 14 steps',
      presetErr: 'A wrong bit',
      presetErrHint: 'Bit 46 flipped: the parity catches it',

      legBand: 'frame field (band and label)',
      legDecoded: 'decoded field',
      legReading: 'bits being read',
      legFlip: 'flipped bit',
      legZoneEven: 'even zone borders',
      legZoneOdd: 'odd zone borders',
      legChanged: 'new in this step',

      rxFirst: 'received first',
      rxSecond: 'received second · newer',
      cprEven: 'even (F = 0)',
      cprOdd: 'odd (F = 1)',
      frameN: 'Frame {n}',
      oneFrame: 'Frame',
      notRead: 'not read',
      flipMark: 'flipped bit {b}',
      working: 'Working',
      workingEmpty: 'The fields are decoded one at a time: press →.',
      chartable: 'Character table: 6 bits = a number 0–63',
      chartableNote: '# = unused, ␣ = space',
      mapTitle: 'CPR zones of latitude and longitude',
      mapZone: 'zone j = {j}',
      mapPoint: 'position',
      accept: 'accepted',
      reject: 'rejected',
      north: '{v}° N',
      east: '{v}° E',
      south: '{v}° S',
      west: '{v}° W',

      wDf: 'DF = {bits}₂ = {v}: extended squitter (ADS-B)',
      wDfOther: 'DF = {bits}₂ = {v}: not an ADS-B message, the rest is not read',
      wCa: 'CA = {bits}₂ = {v}: transponder capability',
      wIcao: 'aircraft address = {hex} (24 bits)',
      wHeader: 'DF {df} · CA {ca} · address {hex}',
      wTcIdent: 'TC = {bits}₂ = {v}: identification',
      wTcPos: 'TC = {bits}₂ = {v}: airborne position',
      wTcOther: 'TC = {bits}₂ = {v}: outside this simulation',
      wCallsign: '8 × 6 bits → {chars} → callsign {cs}',
      wAlt: 'altitude {raw}: Q = 1, N = {n}; {n2} × 25 − 1000 = {ft} ft',
      wAltGillham: 'altitude {raw}: Q = 0, a code in 100 ft steps (not decoded here)',
      wCpr: 'F = {f} ({fmt}); lat_cpr = {lat} / 2¹⁷ = {latf}; lon_cpr = {lon} / 2¹⁷ = {lonf}',
      wPiOk: 'PI: remainder of the division = {rem} → no error detected',
      wPiBad: 'PI: remainder of the division = {rem} ≠ 0 → error',
      wJ: 'j = ⌊59 · {le} − 60 · {lo} + ½⌋ = {j}',
      wLats: 'lat_e = 6 · ({je} + {le}) = {late}°;  lat_o = 360/59 · ({jo} + {lo}) = {lato}°',
      wNlOk: 'NL({late}) = {a}, NL({lato}) = {b}: the same zone band',
      wNlBad: 'NL({late}) = {a}, NL({lato}) = {b}: different bands, wait for a new pair',
      wLon: 'm = {m}, n = {n}; lon = 360/{n2} · ({mm} + {lonf}) = {lon}°',
      wResult: 'position: {lat}, {lon}; altitude {ft} ft',
      wNoResult: 'no position: wait for a new pair',
      wAccept: 'frame accepted: {icao} = flight {cs}',
      wReject: 'frame rejected: remainder ≠ 0',
      evenWord: 'even',
      oddWord: 'odd',

      capStartIdent: 'One [[frame]] of 112 bits received at 1090 MHz: 28 hex digits, each carrying 4 bits. The fields are read from left to right. Press →.',
      capStartErr: 'The same frame as in identification, but one bit was flipped on the way (✕, bit 46). The receiver does not know which. Press →.',
      capStartPos: 'Two position frames from aircraft {icao}: the {first} one was received first, then the {second} one (the newer). Neither alone gives the position.',
      capDf: 'Bits 1–5 are DF (downlink format) = {v}: an extended squitter, the ADS-B message an aircraft sends by itself, without being asked.',
      capDfOther: 'Bits 1–5 are DF = {v}: not an ADS-B extended squitter, so the rest is not read here.',
      capCa: 'Bits 6–8 are CA (transponder capability) = {v}. Neither the name nor the position needs it.',
      capIcao: 'Bits 9–32 are the aircraft address: 24 bits, 6 hex digits, {hex}. It belongs to the aircraft\'s transponder, not to the flight.',
      capTcIdent: 'Bits 33–37 are type code {v}: identification. The rest of the ME message is read in that type\'s layout.',
      capTcPos: 'Bits 33–37 are type code {v}: airborne position with barometric altitude.',
      capTcOther: 'Bits 33–37 are type code {v}: that kind of message is outside this simulation.',
      capCallsign: 'Six bits at a time give {list}: flight {cs}. The callsign is a different field from the address {icao}.',
      capCallsignErr: 'Six bits at a time give {list}: flight {cs}. It looks just as believable as the real one.',
      capPiOk: 'Bits 89–112 are the [[parity]]: dividing all 112 bits by the CRC-24 generator leaves 0. No error detected.',
      capPiBad: 'Bits 89–112 are the [[parity]]: dividing all 112 bits by the CRC-24 generator leaves {rem}, not 0. Some bit is wrong.',
      capAccept: 'The frame is accepted: aircraft {icao} is flight {cs}. Anyone can read this: ADS-B is neither encrypted nor authenticated.',
      capReject: 'The frame is rejected because the remainder is not 0. Without the parity, flight {cs} would have been believed.',
      capHeader1: 'Bits 1–32: DF {df} (extended squitter), CA {ca}, aircraft address {icao}.',
      capHeader2: 'The second frame: DF {df} and the same address {icao}. The same aircraft, so the frames can be paired.',
      capAlt: 'Bits 41–52 are the altitude, {raw}. The 8th bit, Q = 1 (in brackets), means 25 ft steps: drop it, N = {n}, {n2} × 25 − 1000 = {ft} ft.',
      capAltGillham: 'Bits 41–52 are the altitude, {raw}. Q = 0: an older code in 100 ft steps, not decoded here.',
      capTcAlt: 'Type code {v} again, and altitude {ft} ft.',
      capCpr: 'Bit 54, F = {f}: an {fmt} frame. Bits 55–71 and 72–88 are the CPR latitude {lat} and longitude {lon}: fractions of a zone, {latf} and {lonf}, not degrees.',
      capPiPair: 'Parity: remainder {rem}. No error detected ({fmt} frame).',
      capPiPairBad: 'Parity: remainder {rem}, not 0. The frame is wrong ({fmt}).',
      capJ: 'One frame says where the aircraft is inside a zone, not in which zone. Even frames divide latitude into 60 zones, odd ones into 59; together they give the zone index j = {j}.',
      capLats: 'Latitude from each frame: even {late}°, odd {lato}°. The aircraft moved a little between the two frames.',
      capNlOk: 'NL, the number of longitude zones at that latitude, is {nl} for both: the pair is in the same band, so longitude can be decoded.',
      capNlBad: 'NL is {a} for the even and {b} for the odd frame: they lie in different bands. Wait for a new pair.',
      capLon: 'Longitude zone index m = {m}. The newer frame is {fmt}, so there are n = {n} zones of {w}°: longitude = {lon}°.',
      capResult: 'Position: {lat}, {lon}, at {ft} ft. Two frames for one point: CPR saves bits, so each frame carries only part of the answer.',
      capResultBad: 'No position from this pair.',

      explain: '<p>An aircraft in flight sends ADS-B messages on 1090 MHz by itself, without being asked: position and velocity about twice a second each, identification about once every 5 seconds. Every ' +
        '[[=frame]] has 112 bits in the same fields: <span translate="no">DF</span> (5), <span translate="no">CA</span> (3), the ' +
        'aircraft address (24), the <span translate="no">ME</span> message (56) and the [[parity]] <span translate="no">PI</span> ' +
        '(24). The address belongs to the aircraft\'s transponder; the flight\'s callsign is a different field, in the ' +
        'identification message.</p>' +
        '<p>The first 5 bits of <span translate="no">ME</span> are the <em>type code</em>: it says how to read the rest. ' +
        'Identification carries 8 characters of 6 bits. Airborne position carries the altitude and <em>compact position ' +
        'reporting</em> (CPR): only 17 bits for latitude and 17 for longitude, as a fraction of one zone. Even frames divide ' +
        'latitude into 60 zones, odd ones into 59; only a pair of frames (or a known rough position) says which zone the ' +
        'aircraft is in.</p>' +
        '<p>The parity is a CRC-24 over the whole frame, like the FCS at the end of an Ethernet frame: remainder 0 means no ' +
        'error detected. ADS-B is neither encrypted nor authenticated: anyone can receive and read it.</p>' +
        '<p class="ad-credit">Example frames and procedure: J. Sun, <em>The 1090 Megahertz Riddle</em>, 2nd ed., CC BY-NC-SA 4.0. ' +
        'The frame with the flipped bit is derived.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
