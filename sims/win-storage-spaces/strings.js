/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-storage-spaces, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, an array is plural
   forms (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term (first mention; [[=term]] later ones).
   The title and subtitle are not here: they come from sim.json (title, concept).
   Terms missing from the glossary are written out in both tables (NOTES.md, "Term pairs"). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Skup diskova i jedan virtualni disk u osam odsječaka',

      // controls
      disks: 'Diskovi u skupu',
      resiliency: 'Otpornost',
      resTooFew: 'Premalo diskova za: {list}.',
      resNeed: '{res} ({min})',
      res_simple: 'jednostavno',
      res_mirror2: 'zrcalo 2×',
      res_mirror3: 'zrcalo 3×',
      res_parity1: 'parnost',
      res_parity2: 'parnost 2×',
      columns: 'Stupci',
      colsBlocked: 'Stupci čekaju otpornost koja stane u skup.',
      sizeGB: 'Veličina diska',
      failedCtl: 'Otkazani diskovi',
      resDisabled: ['treba barem {min} disk', 'treba barem {min} diska', 'treba barem {min} diskova'],

      // full names, at the start of a sentence
      name_simple: 'Jednostavno (bez otpornosti)',
      name_mirror2: 'Dvostruko zrcaljenje',
      name_mirror3: 'Trostruko zrcaljenje',
      name_parity1: 'Jednostruka parnost',
      name_parity2: 'Dvostruka parnost',

      // presets
      pMirrorOne: 'Zrcalo, 1 kvar',
      pMirrorOneHint: '4 diska, dvostruko zrcaljenje, 2 stupca, otkazao Disk 0: oslabljeno, 2000 od 4000 GB.',
      pWhichTwo: 'Koja dva?',
      pWhichTwoHint: 'Disk 0 i Disk 1 nose obje kopije stupca 0. Vrati Disk 1 i sruši Disk 2.',
      pParity3: 'Parnost na 3',
      pParity3Hint: '66,7 % prostora; jedan kvar oslabi, drugi sve izgubi.',
      pDual7: 'Parnost 2×, 7',
      pDual7Hint: '71,4 % prostora; Disk 2 i Disk 5 su otkazali. Sruši i treći.',
      pSimple: 'Jednostavno',
      pSimpleHint: '100 % prostora i nijedan dopušten kvar.',
      pThreeWay: 'Zrcalo 3× na 5',
      pThreeWayHint: '33,3 % prostora; bilo koja dva kvara samo oslabe.',

      // legend
      legData: 'podatkovni dio (redni broj)',
      legCopy: 'kopija (šrafirano)',
      legParity: 'dio parnosti (P, Q)',
      legFailed: 'otkazani disk',
      legLost: 'izgubljen odsječak',
      legChanged: 'promijenjeno klikom',

      // grid
      gridTitle: 'Virtualni disk',
      metaCols: ['{cols} stupac', '{cols} stupca', '{cols} stupaca'],
      metaWidth: ['pruga na {w} disku', 'pruga na {w} diska', 'pruga na {w} diskova'],
      diskHead: 'Disk {n}',
      diskDown: '✕ Disk {n}',
      diskAria: 'Disk {n}: {state}. Klikni za kvar ili povratak.',
      stateUp: 'radi',
      stateDown: 'otkazao',
      slabLabel: 'odsječak {n}',
      asideOk: 'zdrav',
      asideDegraded: 'oslabljen',
      asideLost: '✕ izgubljen',
      vdHealthy: 'Virtualni disk: zdrav',
      vdDegraded: 'Virtualni disk: oslabljen',
      vdFailed: 'Virtualni disk: izgubljen',
      blockedTitle: 'Ova otpornost ne stane u skup',

      // summary line
      sumRes: 'Otpornost',
      sumCols: 'Stupci',
      sumUsable: 'Iskoristivo',
      usableVal: '{usable} od {raw}',
      sumEff: 'Učinkovitost',
      sumSurvive: 'Preživljava gubitak',
      survDisk0: 'nijednog diska',
      survDisk1: 'bilo kojeg jednog diska',
      survDisk2: 'bilo koja dva diska',
      survBest: 'najviše {b} (ovisi koji)',

      // numbers
      gb: '{n} GB',
      pct: '{n} %',
      listAnd: ' i ',
      listComma: ', ',

      // captions
      cBlocked: ['{res} treba barem {min} disk; skup ih ima {n}.', '{res} treba barem {min} diska; skup ih ima {n}.', '{res} treba barem {min} diskova; skup ih ima {n}.'],
      cHealthy: '{pool}: {eff} prostora ({usable} od {raw}), {surv}.',
      pool: ['{res} na {n} disku', '{res} na {n} diska', '{res} na {n} diskova'],
      surv0: 'ne preživljava nijedan kvar',
      surv1: 'preživljava jedan bilo koji kvar',
      surv2: 'preživljava dva bilo koja kvara',
      who: ['Otkazao je {list}', 'Otkazali su {list}', 'Otkazali su {list}'],
      cDegradedMirror: '{who}: svaki stupac još ima barem jednu kopiju, pa virtualni disk radi oslabljeno.',
      cDegradedParity: '{who}: nijedna pruga nije izgubila više dijelova nego što ima parnosti, pa virtualni disk radi oslabljeno.',
      cLostMirror: '{who} — {copies} stupca {col}{where}: {lostN}, virtualni disk je izgubljen.',
      copies2: 'obje kopije',
      copies3: 'sve tri kopije',
      inSlab: ' u odsječku {slab}',
      cLostParity: ['{who} — odsječak {slab} izgubio je {hit} dio, a parnost pokriva {p}: {lostN}, virtualni disk je izgubljen.', '{who} — odsječak {slab} izgubio je {hit} dijela, a parnost pokriva {p}: {lostN}, virtualni disk je izgubljen.', '{who} — odsječak {slab} izgubio je {hit} dijelova, a parnost pokriva {p}: {lostN}, virtualni disk je izgubljen.'],
      cLostSimple: '{who} — bez otpornosti svaki dio postoji samo jednom: {lostN}, virtualni disk je izgubljen.',
      lostN: ['izgubljen je {n} odsječak od 8', 'izgubljena su {n} odsječka od 8', 'izgubljeno je {n} odsječaka od 8'],
      nLucky: ['{f} kvar je prošao samo zato što je pogodio prave diskove; zajamčeno je {g}.', '{f} kvara su prošla samo zato što su pogodila prave diskove; zajamčeno je {g}.', '{f} kvarova je prošlo samo zato što su pogodili prave diskove; zajamčeno je {g}.'],
      nOther: ['Drugi izbor od {f} diska bi preživio: ovisi koji diskovi otkažu.', 'Drugi izbor od {f} diska bi preživio: ovisi koji diskovi otkažu.', 'Drugi izbor od {f} diskova bi preživio: ovisi koji diskovi otkažu.'],
      nBest: ['Uz sreću prođe i {b} kvar (npr. {list}), ali zajamčeno je samo {g}.', 'Uz sreću prođu i {b} kvara (npr. {list}), ali zajamčeno je samo {g}.', 'Uz sreću prođe i {b} kvarova (npr. {list}), ali zajamčeno je samo {g}.'],
      nParityCost: 'Parnost nije besplatan prostor: {cost} od {raw} drži parnost.',
      nRejected: ['{res} ne može: treba barem {min} disk, a skup ih ima {n}.', '{res} ne može: treba barem {min} diska, a skup ih ima {n}.', '{res} ne može: treba barem {min} diskova, a skup ih ima {n}.'],

      explain: '<p><em lang="en">Storage pool</em> (skup za pohranu) okuplja fizičke diskove; iz njega se rade <em lang="en">virtual disks</em> (virtualni diskovi). Virtualni disk se slaže od odsječaka (<em lang="en">slabs</em>), jedinica u kojima se dodjeljuje prostor, a podaci se u njih upisuju u prugama (<em lang="en">stripes</em>) preko nekoliko diskova. Ovdje je svaki odsječak nacrtan kao jedna pruga. <em lang="en">Column</em> (stupac) je jedan dio pruge: koliko stupaca, preko toliko diskova ide jedna pruga podataka.</p>' +
        '<p><em lang="en">Resiliency</em> (otpornost) kaže što još ide uz podatke. Uz [[mirroring]] svaki stupac ima 2 ili 3 kopije, na različitim diskovima: iskoristivo je 50 % ili 33,3 %. <em lang="en">Parity</em> (parnost) drži 1 ili 2 dijela parnosti po pruzi: od c stupaca iskoristivo je (c − 1)/c ili (c − 2)/c, pa parnost nije besplatna, samo jeftinija. Odsječak je izgubljen kad nijedna kopija nekog stupca ne preživi, ili kad pruga izgubi više dijelova nego što ima parnosti; jedan izgubljen odsječak gubi cijeli virtualni disk. Kvar koji ništa ne izgubi ostavlja ga <em lang="en">degraded</em> (oslabljen).</p>' +
        '<p>Zajamčeno je samo <i>kopije − 1</i> ili broj dijelova parnosti, ma koji diskovi otkazali. Više kvarova ponekad prođe, ali samo ako pogode prave diskove. Više stupaca daje širu prugu i brže čitanje, a ne više dopuštenih kvarova.</p>' +
        '<p><b>Pojednostavljenje:</b> odsječak s ide redom po diskovima, (s·w + j) mod N; pravi raspored bira diskove prema slobodnom prostoru. Ne prikazuje se ni kvorum skupa: skup računa na većinu svojih diskova, pa ni uz sretan izbor kvarova nije zajamčeno da cijeli skup ostaje dostupan. Nema ovdje popravka i obnove, slojeva, predmemorije ni rada na više poslužitelja.</p>'
    },
    en: {
      stage: 'A pool of disks and one virtual disk in eight slabs',

      disks: 'Disks in the pool',
      resiliency: 'Resiliency',
      resTooFew: 'Too few disks for: {list}.',
      resNeed: '{res} ({min})',
      res_simple: 'simple',
      res_mirror2: '2-way mirror',
      res_mirror3: '3-way mirror',
      res_parity1: 'parity',
      res_parity2: 'dual parity',
      columns: 'Columns',
      colsBlocked: 'Columns wait for a resiliency that fits the pool.',
      sizeGB: 'Disk size',
      failedCtl: 'Failed disks',
      resDisabled: ['needs at least {min} disk', 'needs at least {min} disks'],

      name_simple: 'Simple (no resiliency)',
      name_mirror2: 'Two-way mirror',
      name_mirror3: 'Three-way mirror',
      name_parity1: 'Single parity',
      name_parity2: 'Dual parity',

      pMirrorOne: 'Mirror, 1 down',
      pMirrorOneHint: '4 disks, two-way mirror, 2 columns, Disk 0 failed: degraded, 2000 of 4000 GB.',
      pWhichTwo: 'Which two?',
      pWhichTwoHint: 'Disk 0 and Disk 1 hold both copies of column 0. Restore Disk 1 and fail Disk 2.',
      pParity3: 'Parity on 3',
      pParity3Hint: '66.7% of the space; one failure degrades it, a second loses it all.',
      pDual7: 'Dual parity, 7',
      pDual7Hint: '71.4% of the space; Disk 2 and Disk 5 have failed. Fail a third.',
      pSimple: 'Simple',
      pSimpleHint: '100% of the space and no failure allowed.',
      pThreeWay: '3-way on 5',
      pThreeWayHint: '33.3% of the space; any two failures only degrade it.',

      legData: 'data piece (numbered)',
      legCopy: 'mirror copy (hatched)',
      legParity: 'parity piece (P, Q)',
      legFailed: 'failed disk',
      legLost: 'lost slab',
      legChanged: 'changed by the click',

      gridTitle: 'Virtual disk',
      metaCols: ['{cols} column', '{cols} columns'],
      metaWidth: ['stripe across {w} disk', 'stripe across {w} disks'],
      diskHead: 'Disk {n}',
      diskDown: '✕ Disk {n}',
      diskAria: 'Disk {n}: {state}. Click to fail or restore it.',
      stateUp: 'working',
      stateDown: 'failed',
      slabLabel: 'slab {n}',
      asideOk: 'healthy',
      asideDegraded: 'degraded',
      asideLost: '✕ lost',
      vdHealthy: 'Virtual disk: healthy',
      vdDegraded: 'Virtual disk: degraded',
      vdFailed: 'Virtual disk: lost',
      blockedTitle: 'This resiliency does not fit the pool',

      sumRes: 'Resiliency',
      sumCols: 'Columns',
      sumUsable: 'Usable',
      usableVal: '{usable} of {raw}',
      sumEff: 'Efficiency',
      sumSurvive: 'Survives losing',
      survDisk0: 'no disk',
      survDisk1: 'any one disk',
      survDisk2: 'any two disks',
      survBest: 'at most {b} (depends which)',

      gb: '{n} GB',
      pct: '{n}%',
      listAnd: ' and ',
      listComma: ', ',

      cBlocked: ['{res} needs at least {min} disk; the pool has {n}.', '{res} needs at least {min} disks; the pool has {n}.'],
      cHealthy: '{pool}: {eff} of the space ({usable} of {raw}), {surv}.',
      pool: ['{res} on {n} disk', '{res} on {n} disks'],
      surv0: 'survives no failure',
      surv1: 'survives any one failure',
      surv2: 'survives any two failures',
      who: ['{list} failed', '{list} failed'],
      cDegradedMirror: '{who}: every column still has at least one copy, so the virtual disk runs degraded.',
      cDegradedParity: '{who}: no stripe lost more pieces than it has parity, so the virtual disk runs degraded.',
      cLostMirror: '{who} — {copies} of column {col}{where}: {lostN}, the virtual disk is lost.',
      copies2: 'both copies',
      copies3: 'all three copies',
      inSlab: ' in slab {slab}',
      cLostParity: ['{who} — slab {slab} lost {hit} piece and parity covers {p}: {lostN}, the virtual disk is lost.', '{who} — slab {slab} lost {hit} pieces and parity covers {p}: {lostN}, the virtual disk is lost.'],
      cLostSimple: '{who} — with no resiliency every piece exists once: {lostN}, the virtual disk is lost.',
      lostN: ['{n} slab of 8 lost', '{n} slabs of 8 lost'],
      nLucky: ['{f} failure got through only because it hit the right disks; {g} is guaranteed.', '{f} failures got through only because they hit the right disks; {g} is guaranteed.'],
      nOther: ['Another choice of {f} disk would have survived: it depends which disks fail.', 'Another choice of {f} disks would have survived: it depends which disks fail.'],
      nBest: ['With luck {b} failure gets through (e.g. {list}), but only {g} is guaranteed.', 'With luck {b} failures get through (e.g. {list}), but only {g} is guaranteed.'],
      nParityCost: 'Parity is not free space: {cost} of {raw} holds parity.',
      nRejected: ['{res} is not possible: it needs at least {min} disk and the pool has {n}.', '{res} is not possible: it needs at least {min} disks and the pool has {n}.'],

      explain: '<p>A storage pool gathers physical disks; virtual disks are made from it. A virtual disk is built from slabs, the units in which space is allocated, and data is written into them in stripes across several disks. Here each slab is drawn as one stripe. A column is one part of a stripe: a stripe of data spans as many disks as there are columns.</p>' +
        '<p>Resiliency says what goes along with the data. With [[mirroring]], every column has 2 or 3 copies, on different disks: 50% or 33.3% is usable. Parity keeps 1 or 2 parity pieces per stripe: of c columns, (c − 1)/c or (c − 2)/c is usable, so parity is not free, only cheaper. A slab is lost when no copy of some column survives, or when a stripe loses more pieces than it has parity; one lost slab loses the whole virtual disk. A failure that loses nothing leaves it degraded.</p>' +
        '<p>Only <i>copies − 1</i> or the number of parity pieces is guaranteed, whichever disks fail. More failures sometimes get through, but only when they hit the right disks. More columns give a wider stripe and faster reads, not more failures allowed.</p>' +
        '<p><b>Simplification:</b> slab s goes round the disks in order, (s·w + j) mod N; the real placement picks disks by free space. Pool quorum is not shown either: a pool counts on a majority of its disks, so even a lucky choice of failures does not guarantee that the whole pool stays available. Not shown here: repair and rebuild, tiers, cache, and pools across several servers.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
