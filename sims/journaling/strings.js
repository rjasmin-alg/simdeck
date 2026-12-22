/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of the journaling page, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key) from Simdeck.useStrings(window.SimStrings). {name} is a placeholder, an array is plural
   forms (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term (first mention; [[=term]] later ones).
   Block names (TxB, TxE, I, B, Db, X, JS, I′, B′) are data: the page passes them as nodes with translate="no".
   *word* in a caption is an English term in italics (the Croatian term rule, for terms the glossary lacks).
   The title and subtitle are not here: they come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Disk i redoslijed zapisa',

      // params
      mode: 'Način',
      modeNone: 'bez dnevnika',
      modeWriteback: 'writeback',
      modeOrdered: 'ordered',
      modeData: 'data',
      modeCow: 'CoW',
      order: 'Redoslijed bez dnevnika',
      orderData: 'prvo podaci',
      orderMeta: 'prvo metapodaci',
      orderHint: 'Disk smije izvesti zapise jedne skupine bilo kojim redom.',
      crash: 'Struja nestaje nakon zapisa',
      crash0: 'prije prvog',
      noCrash: 'ne nestaje',
      disk: 'Veličina diska (za provjeru)',
      disk1g: '1 GiB',
      disk100g: '100 GiB',
      disk10t: '10 TiB',

      // presets
      presetNoneLeak: 'Bez dnevnika: izgubljen blok',
      presetNoneLeakHint: 'Prvo podaci, pad nakon 2. zapisa: bit 5 je postavljen, inode nije upisan.',
      presetNoneGarbage: 'Bez dnevnika: tuđi podaci',
      presetNoneGarbageHint: 'Prvo metapodaci, pad nakon 1. zapisa: inode pokazuje na blok 5 sa starim sadržajem.',
      presetDataTorn: 'data: bez TxE',
      presetDataTornHint: 'Sve četiri kopije su u dnevniku, kraj transakcije nije.',
      presetDataCommitted: 'data: potvrđeno',
      presetDataCommittedHint: 'Pad odmah nakon kraja transakcije, prije kontrolne točke.',
      presetOrderedCommitted: 'ordered: potvrđeno',
      presetOrderedCommittedHint: 'Podaci su već na mjestu; ponovno se pišu inode i bitmapa.',
      presetWritebackStale: 'writeback: stari podaci',
      presetWritebackStaleHint: 'Potvrđeno prije nego što su podaci stigli na disk.',
      presetCowBeforeRoot: 'CoW: prije korijena',
      presetCowBeforeRootHint: 'Nove kopije su upisane, korijenski pokazivač se nije pomaknuo.',
      presetNoCrash: 'ordered: bez pada',
      presetNoCrashHint: 'Cijeli niz zapisa i njegova cijena.',

      // legend
      legWritten: 'upisan u ovom koraku',
      legOnDisk: 'na disku',
      legPending: 'samo u memoriji',
      legStale: 'tuđi stari podaci X',
      legRecord: 'zapis u dnevniku',
      legCommitted: 'potvrđeno (TxE)',
      legDiscarded: 'odbačeno',
      legBad: 'bitmapa i inode se ne slažu',
      legBarrier: 'barijera',

      // the disk
      gridTitle: 'Disk',
      metaNone: 'bez dnevnika · npr. ext2, FAT, exFAT',
      metaWriteback: 'dnevnik metapodataka, podaci nisu poredani · ext3/ext4 data=writeback',
      metaOrdered: 'dnevnik metapodataka, podaci prvi · ext3/ext4 data=ordered (zadano)',
      metaData: 'dnevnik podataka i metapodataka · ext3/ext4 data=journal',
      metaCow: 'kopiranje pri pisanju · npr. ZFS, Btrfs, APFS',
      count: 'na disku: {k} od {n}',
      rowSuper: 'superblok',
      rowRoot: 'korijen',
      rowJournal: 'dnevnik',
      rowBitmap: 'bitmapa',
      rowBitmapNew: 'nova bitmapa',
      rowInodes: 'inodei',
      rowData: 'podaci',
      asideCommitted: 'potvrđena',
      asideDiscarded: 'odbačena',
      asideRootOld: 'staro stablo',
      asideRootNew: 'novo stablo',
      asideFreed: 'slobodno',
      asideInForce: 'vrijedi',

      // the write strip
      stripTitle: 'Zapisi redom: dok ne stignu na disk, postoje samo u memoriji',
      crashMark: 'pad',
      barrierLabel: 'barijera',

      // the checks card
      cardTitle: 'Provjere',
      colNow: 'na disku sada',
      colCrash: 'pri padu',
      colUnmount: 'pri odvajanju',
      colAfter: 'nakon oporavka',
      chkConsistent: 'metapodaci konzistentni',
      chkAppended: 'dodani blok preživio',
      chkNoStale: 'bez tuđih starih podataka',
      chkNoLeak: 'bez izgubljenog bloka',
      yes: 'da',
      no: 'ne',
      lineReads: 'Oporavak pročitao',
      lineRough: 'grubo {time}',
      lineCost: 'Zapisa za jedan blok podataka',
      lineCostData: 'podaci dvaput',
      lineOutcome: 'Ishod',
      outNew: 'nova datoteka',
      outOld: 'stara datoteka',
      outStale: 'datoteka završava tuđim starim podacima',
      blocks: ['{s} blok', '{s} bloka', '{s} blokova'],
      writesN: ['{n} zapis', '{n} zapisa', '{n} zapisa'],
      timeSub: 'manje od 1 s',
      timeSec: '{n} s',
      timeMin: '{n} min',

      // captions: the start
      capStart: 'Datoteka {f} ima jedan blok (4). Dodajemo joj drugi: na disku se moraju promijeniti tri bloka, inode ({I}), bitmapa ({B}) i blok podataka ({Db}). Ovaj način za to izdaje {n}.',
      capStartNone: 'Bez dnevnika blokovi idu ravno na svoja mjesta, ovim redom: {list}.',
      capStartWriteback: 'Inode i bitmapa prvo idu u *journal* (dnevnik); podaci nisu poredani s njim.',
      capStartOrdered: 'Inode i bitmapa prvo idu u *journal* (dnevnik), a podaci na svoje mjesto prije potvrde transakcije, ovdje i prije dnevnika.',
      capStartData: 'Sve tri nove kopije idu prvo u *journal* (dnevnik), a tek onda na svoja mjesta.',
      capStartCow: '*Copy-on-write* (kopiranje pri pisanju): ništa na što pokazuje trenutačni korijen ne prepisuje se, nove kopije idu u slobodne blokove.',
      capPlan: 'Struja će nestati nakon zapisa {k}.',
      capPlan0: 'Struja će nestati prije prvog zapisa.',
      capPlanNone: 'Struja ne nestaje.',

      // captions: one write
      capWrite: 'Zapis {k} od {n}:',
      wjTxB: 'početak transakcije {TxB} u dnevnik.',
      wjI: 'kopija novog inodea u dnevnik.',
      wjB: 'kopija nove bitmape u dnevnik.',
      wjDb: 'kopija novog bloka podataka u dnevnik.',
      wjTxE: 'kraj transakcije {TxE}: transakcija je potvrđena. Od sada je oporavak primjenjuje ponovno.',
      wINone: 'novi inode na svoje mjesto: pokazuje na blokove 4 i 5.',
      wICp: 'kontrolna točka: novi inode na svoje mjesto (pokazuje na blokove 4 i 5).',
      wBNone: 'nova bitmapa na svoje mjesto: bit 5 je postavljen.',
      wBCp: 'kontrolna točka: nova bitmapa na svoje mjesto (bit 5 postavljen).',
      wDbNone: 'blok podataka {Db} u blok 5.',
      wDbOrdered: 'blok podataka {Db} na svoje mjesto (blok 5); ondje mora biti prije potvrde (TxE).',
      wDbWriteback: 'blok podataka {Db} tek sada na svoje mjesto (blok 5). Dotad je potvrđena transakcija pokazivala na blok sa starim sadržajem.',
      wDbData: 'kontrolna točka: blok podataka {Db} na svoje mjesto, drugi put.',
      wDbCow: 'blok podataka {Db} u slobodni blok 5; staro stablo ga ne vidi.',
      wfree: 'transakcija je dovršena: zaglavlje dnevnika {JS} je oslobađa i dnevnik je opet prazan.',
      wcI: 'nova kopija inodea {Ip} u slobodno mjesto 2; stari inode ostaje.',
      wcB: 'nova kopija bitmape {Bp} u slobodan blok; stara bitmapa ostaje.',
      wroot: 'korijenski pokazivač prelazi na novo stablo, jednim atomarnim upisom sektora. Od sada vrijedi nova verzija.',
      wrelease: 'stari inode i stara bitmapa više nisu dio stabla: postaju slobodan prostor.',
      capBarrier: 'Barijera: disk je prije ovoga potvrdio sve prethodne zapise.',
      capNowBad: 'Da struja nestane sada, bitmapa i inodei se ne bi slagali.',
      capNowStale: 'Datoteka sada pokazuje na tuđe stare podatke.',

      // captions: the crash
      capCrash: 'Struja je nestala nakon zapisa {k} ({w}). Ono što je bilo samo u memoriji je izgubljeno: {lost}.',
      capCrash0: 'Struja je nestala prije prvog zapisa. Izgubljeno je sve: {lost}.',
      capCrashAll: 'Struja je nestala nakon posljednjeg zapisa ({w}). U memoriji nije ostalo ništa.',

      // captions: mount and recover
      capClean: 'Datotečni sustav je bio uredno odvojen. Pri priključivanju superblok kaže da je čist: pročitan je jedan blok i nema se što oporavljati.',
      capFsck: 'Pri priključivanju: bez dnevnika datotečni sustav ne zna je li neka promjena bila u tijeku, pa provjera (fsck, chkdsk) čita sve metapodatke. Na disku od {size} to je {reads}.',
      capFixLeak: 'Bit {b} je postavljen, a nijedan inode ne pokazuje na blok {b}: bit se briše.',
      capFixDangling: 'Inode pokazuje na blok {b}, a bitmapa ga vodi kao slobodan: bit se postavlja.',
      capFixNone: 'Bitmapa i inodei se slažu: nema se što popraviti.',
      capFsckStale: 'Što je u bloku 5, provjera ne može znati: datoteka sada završava tuđim starim sadržajem, a disk je konzistentan.',
      capReplay: 'Pri priključivanju dnevnik ima potvrđenu transakciju ({TxB} i {TxE}), pa se {list} ponovno zapisuju na svoja mjesta. Pročitano je {reads}.',
      capListIB: 'inode i bitmapa',
      capListIBD: 'inode, bitmapa i blok podataka',
      capReplayIdem: 'Ponovna primjena je idempotentna: pad usred nje samo je ponovi.',
      capReplayStale: 'Blok 5 nikad nije dobio nove podatke: datoteka sada završava tuđim starim sadržajem.',
      capDiscard: 'Pri priključivanju transakcija u dnevniku nema {TxE}: nije potvrđena i odbacuje se. Kontrolna točka počinje tek nakon {TxE}, pa stalna mjesta nisu ni dirnuta: disk pokazuje staru datoteku. Pročitano je {reads}.',
      capDiscardDb: 'Blok 5 već drži {Db}, ali ga bitmapa vodi kao slobodan: to je samo slobodan prostor.',
      capEmpty: 'Pri priključivanju u dnevniku nema ni {TxB}: nema se što ponoviti. Pročitano je {reads}.',
      capFreed: 'Pri priključivanju zaglavlje dnevnika kaže da je transakcija dovršena: nema se što ponoviti. Pročitano je {reads}.',
      capRootOld: 'Pri priključivanju korijenski pokazivač još pokazuje na staro stablo: ono je netaknuto, a nove kopije su samo slobodan prostor. Ni provjere ni ponovne primjene: pročitan je jedan blok.',
      capRootNew: 'Pri priključivanju korijenski pokazivač pokazuje na novo stablo: vrijedi nova verzija. Ni provjere ni ponovne primjene: pročitan je jedan blok.',

      // captions: the result
      resNew: 'Ishod: nova datoteka s oba bloka i konzistentan disk. Cijena: {n} za jedan blok podataka.',
      resNewData: 'Ishod: nova datoteka s oba bloka i konzistentan disk. Cijena: {n} za jedan blok podataka, a sam blok podataka zapisan je dvaput.',
      resOld: 'Ishod: stara datoteka, netaknuta. Promjena se nije dogodila ni napola: sve ili ništa.',
      resOldFsck: 'Ishod: stara datoteka i konzistentan disk, ali tek nakon što je provjera pročitala {reads}. Dnevnik bi pročitao nekoliko blokova.',
      resStaleWriteback: 'Ishod: metapodaci su konzistentni, ali datoteka završava tuđim starim podacima. Dnevnik metapodataka štiti metapodatke, ne podatke: zato postoji ordered.',
      resStaleNone: 'Ishod: konzistentno nije isto što i ispravno. Provjera je zadovoljna, a datoteka završava tuđim starim podacima.',

      explain:
        '<p>Dodati jedan blok datoteci znači promijeniti tri bloka na disku: inode, bitmapu slobodnog prostora i sam blok ' +
        'podataka. Disk ih upisuje jedan po jedan. Ako struja nestane između dva zapisa, disk ostaje u stanju koje nije ni ' +
        'staro ni novo: bit zauzet bez vlasnika (izgubljen blok) ili inode koji pokazuje na blok s tuđim starim sadržajem.</p>' +
        '<p><b>Bez dnevnika</b> (ext2, FAT, exFAT) datotečni sustav nakon pada ne zna što je bilo u tijeku, pa provjera ' +
        '(fsck, chkdsk) čita sve inodee i bitmape. Trajanje raste s veličinom diska. Provjera vjeruje inodeima i ' +
        'usklađuje bitmapu: disk postaje konzistentan, ali ne nužno ispravan.</p>' +
        '<p>Uz [[journaling]] datotečni sustav najprije upiše namjeru u <em lang="en">journal</em> (dnevnik): [[transaction]] počinje zapisom ' +
        'TxB, slijede kopije blokova, a TxE je potvrđuje. Tek tada [[checkpoint]] piše blokove na njihova mjesta. Pri ' +
        'priključivanju se potvrđena transakcija primijeni ponovno, a nepotvrđena odbaci; čita se nekoliko blokova, ne svi ' +
        'metapodaci. To radi samo uz <em lang="en">write barrier</em> (barijera pisanja): TxE smije stići na disk tek kad je sve ' +
        'prije njega na disku. Predmemorija koja laže o tome ruši cijelu ideju.</p>' +
        '<p>ext3 i ext4 imaju tri načina. <b>data</b> (data=journal) piše i podatke u dnevnik, pa svaki blok podataka ' +
        'piše dvaput. <b>ordered</b> (zadano) u dnevnik piše samo metapodatke, a podatke na mjesto prije potvrde. ' +
        '<b>writeback</b> podatke ne poreda: nakon pada datoteka može pokazivati na <em lang="en">stale data</em> ' +
        '(zastarjele podatke). Dnevnik metapodataka dakle štiti metapodatke, ne podatke. NTFS ($LogFile), XFS i JFS ' +
        'dnevnikom vode samo metapodatke; XFS svoj dnevnik oporavlja pri priključivanju, zato fsck.xfs samo izađe s ' +
        'nulom.</p>' +
        '<p><b><em lang="en">Copy-on-write</em></b> (kopiranje pri pisanju; ZFS, Btrfs, APFS, a ReFS za metapodatke) ' +
        'ne prepisuje ništa na što pokazuje trenutačni korijen. Nove kopije idu u slobodne blokove, a onda se korijenski ' +
        'pokazivač pomakne jednim atomarnim upisom. Pad prije toga ostavlja staro stablo, pad poslije novo: za ' +
        'konzistentnost ne treba ni dnevnik ni provjera. Treći put, <em lang="en">soft updates</em> (UFS), poreda zapise ' +
        'tako da disk nikad ne pokazuje na neupisan blok.</p>' +
        '<p>Pojednostavljenja: upis bloka je cijeli ili ga nema (napola upisan sektor nije prikazan); unutar jedne skupine ' +
        'između dviju barijera pravi disk smije zapise izvesti bilo kojim redom, a ovdje idu redom kojim su navedeni; u ' +
        'dnevniku je samo jedna transakcija.</p>'
    },
    en: {
      stage: 'Disk and write order',

      mode: 'Mode',
      modeNone: 'no journal',
      modeWriteback: 'writeback',
      modeOrdered: 'ordered',
      modeData: 'data',
      modeCow: 'CoW',
      order: 'Order without a journal',
      orderData: 'data first',
      orderMeta: 'metadata first',
      orderHint: 'The disk may complete the writes of one group in any order.',
      crash: 'Power fails after write',
      crash0: 'before the first',
      noCrash: 'never',
      disk: 'Disk size (for the check)',
      disk1g: '1 GiB',
      disk100g: '100 GiB',
      disk10t: '10 TiB',

      presetNoneLeak: 'No journal: a leaked block',
      presetNoneLeakHint: 'Data first, crash after write 2: bit 5 is set, the inode is not written.',
      presetNoneGarbage: 'No journal: old data',
      presetNoneGarbageHint: 'Metadata first, crash after write 1: the inode points at block 5 with old contents.',
      presetDataTorn: 'data: no TxE',
      presetDataTornHint: 'All four copies are in the journal, the end of the transaction is not.',
      presetDataCommitted: 'data: committed',
      presetDataCommittedHint: 'Crash right after the end of the transaction, before the checkpoint.',
      presetOrderedCommitted: 'ordered: committed',
      presetOrderedCommittedHint: 'The data is already home; the inode and the bitmap are written again.',
      presetWritebackStale: 'writeback: stale data',
      presetWritebackStaleHint: 'Committed before the data reached the disk.',
      presetCowBeforeRoot: 'CoW: before the root',
      presetCowBeforeRootHint: 'The new copies are written, the root pointer has not moved.',
      presetNoCrash: 'ordered: no crash',
      presetNoCrashHint: 'The whole sequence of writes and its cost.',

      legWritten: 'written this step',
      legOnDisk: 'on disk',
      legPending: 'only in memory',
      legStale: 'someone else\'s old data X',
      legRecord: 'journal record',
      legCommitted: 'committed (TxE)',
      legDiscarded: 'discarded',
      legBad: 'bitmap and inode disagree',
      legBarrier: 'barrier',

      gridTitle: 'Disk',
      metaNone: 'no journal · e.g. ext2, FAT, exFAT',
      metaWriteback: 'metadata journal, data not ordered · ext3/ext4 data=writeback',
      metaOrdered: 'metadata journal, data first · ext3/ext4 data=ordered (default)',
      metaData: 'data and metadata journal · ext3/ext4 data=journal',
      metaCow: 'copy-on-write · e.g. ZFS, Btrfs, APFS',
      count: 'on disk: {k} of {n}',
      rowSuper: 'superblock',
      rowRoot: 'root',
      rowJournal: 'journal',
      rowBitmap: 'bitmap',
      rowBitmapNew: 'new bitmap',
      rowInodes: 'inodes',
      rowData: 'data',
      asideCommitted: 'committed',
      asideDiscarded: 'discarded',
      asideRootOld: 'old tree',
      asideRootNew: 'new tree',
      asideFreed: 'free',
      asideInForce: 'in force',

      stripTitle: 'The writes in order: until they reach the disk, they exist only in memory',
      crashMark: 'crash',
      barrierLabel: 'barrier',

      cardTitle: 'Checks',
      colNow: 'on disk now',
      colCrash: 'at the crash',
      colUnmount: 'at unmount',
      colAfter: 'after recovery',
      chkConsistent: 'metadata consistent',
      chkAppended: 'the new block survived',
      chkNoStale: 'no one else\'s old data',
      chkNoLeak: 'no leaked block',
      yes: 'yes',
      no: 'no',
      lineReads: 'Recovery read',
      lineRough: 'roughly {time}',
      lineCost: 'Writes for one block of data',
      lineCostData: 'data twice',
      lineOutcome: 'Outcome',
      outNew: 'the new file',
      outOld: 'the old file',
      outStale: 'the file ends with someone else\'s old data',
      blocks: ['{s} block', '{s} blocks'],
      writesN: ['{n} write', '{n} writes'],
      timeSub: 'under 1 s',
      timeSec: '{n} s',
      timeMin: '{n} min',

      capStart: 'File {f} has one block (4). We append a second one: three blocks on disk must change, the inode ({I}), the bitmap ({B}) and the data block ({Db}). This mode issues {n} for it.',
      capStartNone: 'Without a journal the blocks go straight to their home locations, in this order: {list}.',
      capStartWriteback: 'The inode and the bitmap go to the journal first; the data is not ordered with it.',
      capStartOrdered: 'The inode and the bitmap go to the journal first, and the data goes home before the transaction is committed, here even before the journal.',
      capStartData: 'All three new copies go to the journal first, and only then to their home locations.',
      capStartCow: 'Copy-on-write: nothing the current root points to is overwritten; the new copies go to free blocks.',
      capPlan: 'The power will fail after write {k}.',
      capPlan0: 'The power will fail before the first write.',
      capPlanNone: 'The power does not fail.',

      capWrite: 'Write {k} of {n}:',
      wjTxB: 'the transaction begins, {TxB} into the journal.',
      wjI: 'a copy of the new inode into the journal.',
      wjB: 'a copy of the new bitmap into the journal.',
      wjDb: 'a copy of the new data block into the journal.',
      wjTxE: 'the transaction ends, {TxE}: it is committed. From now on recovery replays it.',
      wINone: 'the new inode goes home: it points at blocks 4 and 5.',
      wICp: 'checkpoint: the new inode goes home (it points at blocks 4 and 5).',
      wBNone: 'the new bitmap goes home: bit 5 is set.',
      wBCp: 'checkpoint: the new bitmap goes home (bit 5 set).',
      wDbNone: 'the data block {Db} into block 5.',
      wDbOrdered: 'the data block {Db} goes home (block 5); it must be there before the commit (TxE).',
      wDbWriteback: 'the data block {Db} goes home (block 5) only now. Until now the committed transaction pointed at a block with old contents.',
      wDbData: 'checkpoint: the data block {Db} goes home, the second time.',
      wDbCow: 'the data block {Db} into free block 5; the old tree does not see it.',
      wfree: 'the transaction is complete: the journal superblock {JS} frees it, and the journal is empty again.',
      wcI: 'a new copy {Ip} of the inode into free slot 2; the old inode stays.',
      wcB: 'a new copy {Bp} of the bitmap into a free block; the old bitmap stays.',
      wroot: 'the root pointer moves to the new tree, in one atomic sector write. From now on the new version holds.',
      wrelease: 'the old inode and the old bitmap are no longer part of the tree: they become free space.',
      capBarrier: 'Barrier: the disk confirmed every earlier write before this one.',
      capNowBad: 'If the power failed now, the bitmap and the inodes would disagree.',
      capNowStale: 'The file now points at someone else\'s old data.',

      capCrash: 'The power failed after write {k} ({w}). What was only in memory is lost: {lost}.',
      capCrash0: 'The power failed before the first write. Everything is lost: {lost}.',
      capCrashAll: 'The power failed after the last write ({w}). Nothing was left in memory.',

      capClean: 'The filesystem was unmounted cleanly. On mount the superblock says it is clean: one block read and nothing to recover.',
      capFsck: 'On mount: without a journal the filesystem cannot know whether an update was in flight, so the check (fsck, chkdsk) reads all the metadata. On a {size} disk that is {reads}.',
      capFixLeak: 'Bit {b} is set, but no inode points at block {b}: the bit is cleared.',
      capFixDangling: 'An inode points at block {b}, but the bitmap calls it free: the bit is set.',
      capFixNone: 'The bitmap and the inodes agree: nothing to repair.',
      capFsckStale: 'What block 5 holds, the check cannot know: the file now ends with someone else\'s old contents, and the disk is consistent.',
      capReplay: 'On mount the journal holds a committed transaction ({TxB} and {TxE}), so {list} are written to their home locations again. Read: {reads}.',
      capListIB: 'the inode and the bitmap',
      capListIBD: 'the inode, the bitmap and the data block',
      capReplayIdem: 'Replay is idempotent: a crash in the middle of it just replays again.',
      capReplayStale: 'Block 5 never got the new data: the file now ends with someone else\'s old contents.',
      capDiscard: 'On mount the transaction in the journal has no {TxE}: it is not committed and is discarded. The checkpoint starts only after {TxE}, so the home locations were never touched: the disk shows the old file. Read: {reads}.',
      capDiscardDb: 'Block 5 already holds {Db}, but the bitmap calls it free: it is just free space.',
      capEmpty: 'On mount the journal has not even a {TxB}: nothing to replay. Read: {reads}.',
      capFreed: 'On mount the journal superblock says the transaction is complete: nothing to replay. Read: {reads}.',
      capRootOld: 'On mount the root pointer still names the old tree: it is intact, and the new copies are just free space. No check and no replay: one block read.',
      capRootNew: 'On mount the root pointer names the new tree: the new version holds. No check and no replay: one block read.',

      resNew: 'Outcome: the new file with both blocks, and a consistent disk. Cost: {n} for one block of data.',
      resNewData: 'Outcome: the new file with both blocks, and a consistent disk. Cost: {n} for one block of data, and the data block itself was written twice.',
      resOld: 'Outcome: the old file, intact. The update did not happen halfway: all or nothing.',
      resOldFsck: 'Outcome: the old file and a consistent disk, but only after the check read {reads}. A journal would have read a few blocks.',
      resStaleWriteback: 'Outcome: the metadata is consistent, but the file ends with someone else\'s old data. A metadata journal protects the metadata, not the data: that is why ordered exists.',
      resStaleNone: 'Outcome: consistent is not the same as correct. The check is satisfied, and the file ends with someone else\'s old data.',

      explain:
        '<p>Appending one block to a file means changing three blocks on disk: the inode, the free-space bitmap and the ' +
        'data block itself. The disk writes them one at a time. If the power fails between two writes, the disk is left ' +
        'neither old nor new: a bit in use with no owner (a leaked block), or an inode pointing at a block with someone ' +
        'else\'s old contents.</p>' +
        '<p><b>Without a journal</b> (ext2, FAT, exFAT) the filesystem does not know after a crash what was in flight, ' +
        'so the check (fsck, chkdsk) reads every inode and bitmap. Its time grows with the disk. The check believes the ' +
        'inodes and makes the bitmap agree: the disk becomes consistent, not necessarily correct.</p>' +
        '<p>With [[journaling]] the filesystem first writes its intent into the journal: a [[transaction]] begins with TxB, the copies of the ' +
        'blocks follow, and TxE commits it. Only then does the [[checkpoint]] write the blocks to their home locations. ' +
        'On mount a committed transaction is replayed and an uncommitted one discarded; a few blocks are read, not ' +
        'all the metadata. It works only with a write barrier: TxE may reach the disk only once everything before it is on the ' +
        'disk. A cache that lies about that breaks the whole idea.</p>' +
        '<p>ext3 and ext4 have three modes. <b>data</b> (data=journal) writes the data into the journal too, so every ' +
        'data block is written twice. <b>ordered</b> (the default) journals only the metadata and writes the data home ' +
        'before the commit. <b>writeback</b> does not order the data: after a crash a file can point at stale data. A ' +
        'metadata journal protects the metadata, then, not the data. NTFS ($LogFile), XFS and JFS journal only metadata; ' +
        'XFS recovers its log at mount, which is why fsck.xfs just exits with zero.</p>' +
        '<p><b>Copy-on-write</b> (ZFS, Btrfs, APFS, and ReFS for its metadata) overwrites nothing the current root ' +
        'points to. The new copies go to free blocks, then the root pointer moves in one atomic write. A crash before that ' +
        'leaves the old tree, a crash after it the new one: consistency needs neither a journal nor a check. A third way, ' +
        'soft updates (UFS), orders the writes so that the disk never points at an unwritten block.</p>' +
        '<p>Simplifications: a block write is whole or absent (a half-written sector is not shown); inside one group ' +
        'between two barriers a real disk may complete the writes in any order, here they go in the listed order; the ' +
        'journal holds one transaction.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
