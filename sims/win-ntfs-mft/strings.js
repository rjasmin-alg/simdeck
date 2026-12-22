/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-ntfs-mft, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other),
   [[term]] a glossary term. NTFS names ($MFT, $DATA, Zone.Identifier), file names and numbers are data: the page puts
   them in translate="no" elements. Terms missing from the glossary (MFT record, resident, cluster, data run,
   alternate data stream, metafile) are written out in both tables (NOTES.md, "Term pairs").
   The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'MFT, otvoreni zapis datoteke i klasteri volumena',

      // params
      pSize: 'Datoteka pri stvaranju',
      pGrows: 'Dopisano (× 4 KiB)',
      pGrowBtn: 'Dopiši 4 KiB',
      pAds: 'Imenovani tok',
      optNone: 'nema',
      optZone: 'Zone.Identifier',
      optBig: '5 MiB',
      pRecord: 'Veličina zapisa',
      pFree: 'Slobodni klasteri',
      optContig: 'u komadu',
      optFrag: 'raštrkani',
      b: '{n} B',
      kib: '{n} KiB',
      mib: '{n} MiB',

      // presets
      prSmall: 'Mala datoteka',
      prSmallHint: '100 B stane u zapis: rezidentno, 0 klastera.',
      prLarge: 'Velika datoteka',
      prLargeHint: '10 000 B: niz od 3 klastera.',
      prGrow: 'Datoteka raste',
      prGrowHint: '600 B + 4 KiB: seli se van zapisa, 2 klastera.',
      prMotw: 'Preuzeta datoteka',
      prMotwHint: 'setup.exe s tokom Zone.Identifier (ZoneId=3).',
      prHidden: 'Skrivena veličina',
      prHiddenHint: 'Explorer kaže 1 KiB, tok zauzima 1280 klastera.',
      prFrag: 'Fragmentirana datoteka',
      prFragHint: 'Tri niza: (100, 2), (340, 1), (512, 4).',
      prBigRec: 'Zapis od 4 KiB',
      prBigRecHint: '2 KiB stane u veći zapis.',

      // legend
      legMeta: 'metadatoteka',
      legData: 'neimenovani tok',
      legRun: 'niz klastera',
      legNamed: 'imenovani tok',
      legOther: 'tuđi klaster',
      legFree: 'slobodan klaster',
      legChanged: 'promijenjeno',

      // MFT column
      mftTitle: 'MFT',
      mftMeta: 'zapisi po {r}',
      mftRoot: 'korijenska mapa',
      mftReserved: 'rezervirano',
      mftSelf: 'sam MFT',
      mftExample: 'broj {n} je samo primjer',

      // record
      recTitle: 'Zapis',
      recAttrs: 'atributi u zapisu',
      attrSI: 'vremena, zastavice',
      attrFN: 'ime datoteke',
      attrData: 'neimenovani tok: sadržaj datoteke',
      attrNamed: 'imenovani tok',
      resident: 'rezidentno, u zapisu',
      nonResident: 'nerezidentno, nizovi (početni klaster, duljina):',
      inRecord: '{b} B u zapisu',
      mLabel: 'zapis',
      mText: 'slobodno {free} od {r} B',
      mOther: 'zaglavlje i ostali atributi ≈ {b} B',
      modelNote: 'Bajtovi u zapisu su približni (model).',

      // what the user sees
      seeTitle: 'Što pokazuju naredbe',
      seeExplorer: 'Explorer i dir',
      seeDirR: 'dir /r ili Get-Item -Stream *',

      // cluster grid
      gridTitle: 'Klasteri volumena',
      gridMeta: 'klaster 4 KiB; … sažima dugi niz klastera',
      rowRec: 'zapis',
      rowClusters: 'klasteri',
      countNone: 'datoteka ne zauzima nijedan klaster',
      countSome: ['datoteka zauzima {n} klaster ({size})', 'datoteka zauzima {n} klastera ({size})', 'datoteka zauzima {n} klastera ({size})'],

      // captions
      cRes: 'Datoteka od {size} stane u sam zapis MFT-a: podaci su rezidentni, nijedan klaster nije zauzet. U zapisu je slobodno još {free} B.',
      cGrew: ['Datoteka je imala {size0} i bila rezidentna; nakon dopisivanja ima {size} i više ne stane u zapis. Podaci su sada nerezidentni: zapis čuva niz {runs}, ⌈{bytes} / 4096⌉ = {n} klaster.',
        'Datoteka je imala {size0} i bila rezidentna; nakon dopisivanja ima {size} i više ne stane u zapis. Podaci su sada nerezidentni: zapis čuva niz {runs}, ⌈{bytes} / 4096⌉ = {n} klastera.',
        'Datoteka je imala {size0} i bila rezidentna; nakon dopisivanja ima {size} i više ne stane u zapis. Podaci su sada nerezidentni: zapis čuva niz {runs}, ⌈{bytes} / 4096⌉ = {n} klastera.'],
      cRun: ['{size} ne stane u zapis od {r} B: podaci su nerezidentni, a zapis čuva samo niz {runs}. ⌈{bytes} / 4096⌉ = {n} klaster.',
        '{size} ne stane u zapis od {r} B: podaci su nerezidentni, a zapis čuva samo niz {runs}. ⌈{bytes} / 4096⌉ = {n} klastera.',
        '{size} ne stane u zapis od {r} B: podaci su nerezidentni, a zapis čuva samo niz {runs}. ⌈{bytes} / 4096⌉ = {n} klastera.'],
      cRuns: ['Broj klastera za {size}: {n}. Slobodni nisu u komadu, pa zapis čuva {k} niz {runs}.', 'Broj klastera za {size}: {n}. Slobodni nisu u komadu, pa zapis čuva {k} niza {runs}.', 'Broj klastera za {size}: {n}. Slobodni nisu u komadu, pa zapis čuva {k} nizova {runs}.'],
      nZone: 'Preuzeta datoteka nosi i imenovani tok Zone.Identifier ({z} B, ZoneId=3: zona Internet), rezidentan u istom zapisu. Explorer i dir pokazuju samo {size}; dir /r pokazuje i tok.',
      nZoneOut: 'Tok Zone.Identifier ({z} B) više ne stane u zapis pa je i on nerezidentan.',
      nBig: 'Imenovani tok od 5 MiB: Explorer pokazuje {size}, a na disku je zauzeto {nb} klastera samo za tok.',
      nBigIn: 'Imenovani tok stane u zapis.',

      explain: '<p>NTFS sve o datoteci drži u <em lang="en">Master File Table</em> (glavna tablica datoteka, MFT): za svaku datoteku i mapu barem jedan <em lang="en">record</em> (zapis), a i sam MFT je datoteka, zapis 0. Zapisi 0–15 pripadaju <em lang="en">metafiles</em> (metadatoteke): $MFT, $MFTMirr, $LogFile, $Volume, $AttrDef, korijenska mapa, $Bitmap, $Boot, $BadClus, $Secure, $UpCase, $Extend.</p>'
        + '<p>Zapis je niz atributa: $STANDARD_INFORMATION, $FILE_NAME, $DATA. Dok sadržaj stane u slobodan prostor zapisa nakon ostalih atributa, on je <em lang="en">resident</em> (rezidentan) i ne zauzima nijedan <em lang="en">cluster</em> (klaster). Kad ne stane, seli se u klastere izvan MFT-a, a zapis čuva samo <em lang="en">data runs</em> (nizove klastera): početni klaster i duljinu. Granica ovisi o slobodnom prostoru, a ne o fiksnoj veličini; ovdje je oko 700 B u zapisu od 1 KiB (model).</p>'
        + '<p><em lang="en">Alternate data stream</em> (alternativni tok podataka) je još jedan, imenovani atribut $DATA istog zapisa, <code>datoteka:ime:$DATA</code>. Explorer i <code>dir</code> pokazuju samo neimenovani tok; <code>dir /r</code> i <code>Get-Item -Stream *</code> pokazuju sve. Datoteka preuzeta s interneta dobiva tok Zone.Identifier („Mark of the Web”) s oznakom zone.</p>'
        + '<p>Nije prikazano: sažimanje, rijetke datoteke, popis atributa i dodatni zapisi, dnevnik $LogFile.</p>'
    },

    en: {
      stage: 'The MFT, the file\'s open record and the volume\'s clusters',

      pSize: 'File when created',
      pGrows: 'Appended (× 4 KiB)',
      pGrowBtn: 'Append 4 KiB',
      pAds: 'Named stream',
      optNone: 'none',
      optZone: 'Zone.Identifier',
      optBig: '5 MiB',
      pRecord: 'Record size',
      pFree: 'Free clusters',
      optContig: 'in one piece',
      optFrag: 'scattered',
      b: '{n} B',
      kib: '{n} KiB',
      mib: '{n} MiB',

      prSmall: 'Small file',
      prSmallHint: '100 B fits in the record: resident, 0 clusters.',
      prLarge: 'Large file',
      prLargeHint: '10,000 B: a run of 3 clusters.',
      prGrow: 'File grows',
      prGrowHint: '600 B + 4 KiB: moves out of the record, 2 clusters.',
      prMotw: 'Downloaded file',
      prMotwHint: 'setup.exe with a Zone.Identifier stream (ZoneId=3).',
      prHidden: 'Hidden size',
      prHiddenHint: 'Explorer says 1 KiB, the stream holds 1280 clusters.',
      prFrag: 'Fragmented file',
      prFragHint: 'Three runs: (100, 2), (340, 1), (512, 4).',
      prBigRec: '4 KiB record',
      prBigRecHint: '2 KiB fits in a larger record.',

      legMeta: 'metafile',
      legData: 'unnamed stream',
      legRun: 'run of clusters',
      legNamed: 'named stream',
      legOther: 'another file\'s cluster',
      legFree: 'free cluster',
      legChanged: 'changed',

      mftTitle: 'MFT',
      mftMeta: 'records of {r}',
      mftRoot: 'root folder',
      mftReserved: 'reserved',
      mftSelf: 'the MFT itself',
      mftExample: '{n} is only an example',

      recTitle: 'Record',
      recAttrs: 'attributes in the record',
      attrSI: 'times, flags',
      attrFN: 'file name',
      attrData: 'unnamed stream: the file\'s content',
      attrNamed: 'named stream',
      resident: 'resident, in the record',
      nonResident: 'non-resident, runs (start cluster, length):',
      inRecord: '{b} B in the record',
      mLabel: 'record',
      mText: '{free} of {r} B free',
      mOther: 'header and other attributes ≈ {b} B',
      modelNote: 'Bytes in the record are approximate (model).',

      seeTitle: 'What the commands show',
      seeExplorer: 'Explorer and dir',
      seeDirR: 'dir /r or Get-Item -Stream *',

      gridTitle: 'The volume\'s clusters',
      gridMeta: '4 KiB clusters; … folds a long stretch of clusters',
      rowRec: 'record',
      rowClusters: 'clusters',
      countNone: 'the file holds no cluster',
      countSome: ['the file holds {n} cluster ({size})', 'the file holds {n} clusters ({size})'],

      cRes: 'A {size} file fits in its MFT record: the data is resident, no cluster is used. The record still has {free} B free.',
      cGrew: ['The file had {size0} and was resident; after appending it has {size} and no longer fits in the record. The data is now non-resident: the record keeps the run {runs}, ⌈{bytes} / 4096⌉ = {n} cluster.',
        'The file had {size0} and was resident; after appending it has {size} and no longer fits in the record. The data is now non-resident: the record keeps the run {runs}, ⌈{bytes} / 4096⌉ = {n} clusters.'],
      cRun: ['{size} does not fit in a {r} B record: the data is non-resident, and the record keeps only the run {runs}. ⌈{bytes} / 4096⌉ = {n} cluster.',
        '{size} does not fit in a {r} B record: the data is non-resident, and the record keeps only the run {runs}. ⌈{bytes} / 4096⌉ = {n} clusters.'],
      cRuns: ['{size} needs {n} clusters, and the free ones are not in one piece: the record keeps {k} run {runs}.', '{size} needs {n} clusters, and the free ones are not in one piece: the record keeps {k} runs {runs}.'],
      nZone: 'The downloaded file also carries a named stream Zone.Identifier ({z} B, ZoneId=3: the Internet zone), resident in the same record. Explorer and dir show only {size}; dir /r shows the stream too.',
      nZoneOut: 'The Zone.Identifier stream ({z} B) no longer fits in the record, so it is non-resident too.',
      nBig: 'A 5 MiB named stream: Explorer shows {size}, while {nb} clusters are used on disk for the stream alone.',
      nBigIn: 'The named stream fits in the record.',

      explain: '<p>NTFS keeps everything about a file in the <em>Master File Table</em> (MFT): at least one <em>record</em> for every file and folder, and the MFT is itself a file, record 0. Records 0–15 belong to <em>metafiles</em>: $MFT, $MFTMirr, $LogFile, $Volume, $AttrDef, the root folder, $Bitmap, $Boot, $BadClus, $Secure, $UpCase, $Extend.</p>'
        + '<p>A record is a list of attributes: $STANDARD_INFORMATION, $FILE_NAME, $DATA. While the content fits in the record\'s free space after the other attributes, it is <em>resident</em> and uses no <em>cluster</em>. When it does not fit, it moves to clusters outside the MFT, and the record keeps only the <em>data runs</em>: start cluster and length. The limit is the free space, not a fixed size; here about 700 B in a 1 KiB record (model).</p>'
        + '<p>An <em>alternate data stream</em> is another, named $DATA attribute of the same record, <code>file:name:$DATA</code>. Explorer and <code>dir</code> show only the unnamed stream; <code>dir /r</code> and <code>Get-Item -Stream *</code> show them all. A file downloaded from the internet gets a Zone.Identifier stream ("Mark of the Web") that records its zone.</p>'
        + '<p>Not shown: compression, sparse files, the attribute list and extra records, the $LogFile journal.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof window !== 'undefined' ? window : globalThis);
