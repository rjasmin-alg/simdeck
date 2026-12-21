/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of the registry explorer, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   Key paths, value names, types, data, SIDs and file paths are data and come from sim.js (translate="no" on the
   page). m_<meaning>: what a setting's value means; set_<id>: a setting's name; rung_<rung>: a rung of the ladder;
   hive_<id>: one line on a hive. The title and subtitle are not here: they come from sim.json (title, concept). */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Registar jednog računala: ključevi lijevo, vrijednosti desno, datoteke košnica ispod',
      user: 'Korisnik',
      userHint: 'Tko je prijavljen: HKCU prikazuje njegovu košnicu.',
      u_ana: 'Ana',
      u_admin: 'Admin',
      policyScope: 'Primijeni pravilo',
      policyScopeHint: 'Grupno pravilo za odabranu postavku.',
      scNone: 'ne',
      scUser: 'korisnik',
      scMachine: 'stroj',
      scBoth: 'oba',
      setting: 'Postavka',
      'set_autoplay': 'Isključi AutoPlay',
      'set_error-reporting': 'Isključi prijavu pogrešaka',
      'set_screen-saver': 'Čuvar zaslona nakon',
      showDisk: 'Datoteke na disku',
      sel: 'Odabrani ključ',

      pTour: 'HKLM i HKCU',
      pTourHint: 'Ista postavka TEMP u obje grane: stroj i korisnik',
      pMachine: 'Pravilo za stroj',
      pMachineHint: 'Pravilo upisano u HKLM pod Policies vrijedi prije običnog ključa',
      pUser: 'Pravilo za korisnika',
      pUserHint: 'Isto pravilo u HKCU pod Policies: samo za Anu',
      pBoth: 'Stroj i korisnik',
      pBothHint: 'Oba pravila za istu postavku: pobjeđuje stroj',

      legKey: 'ključ',
      legValue: 'vrijednost i vrsta',
      legMachine: 'košnica stroja',
      legUser: 'košnica korisnika',
      legPolicy: 'grana Policies',
      legEffective: 'vrijedi',
      legChanged: 'upisalo pravilo',

      treeTitle: 'Ključevi',
      rootHKCR: 'spojeni prikaz',
      rootHKCU: 'poveznica na',
      keyLabel: 'Ključ {path}',
      pickHint: 'Klikni ključ lijevo: desno se vide njegove vrijednosti i košnica u kojoj je spremljen.',
      colName: 'Naziv',
      colType: 'Vrsta',
      colData: 'Podaci',
      noValues: 'Ovaj ključ nema vlastitih vrijednosti, samo potključeve.',
      hexLabel: 'heks.',
      decLabel: 'dekadski',
      scope_machine: 'na razini stroja',
      scope_user: 'po korisniku',
      scope_merged: 'spojeni prikaz',
      hiveLine: 'košnica {hive}',
      inMemory: 'samo u memoriji, gradi se pri pokretanju',
      rootNoHive: 'korijen: u njemu su košnice, sam nije košnica',
      viaHKCU: 'HKCU je poveznica, ovo je isti ključ:',
      viaHKCR: 'HKCR je spojeni prikaz, ovaj ključ se čita iz:',
      chipPolicy: 'grana Policies',
      chipWritten: 'upisalo pravilo',
      effectiveWord: 'vrijedi',
      twinsTitle: 'Ista postavka drugdje',

      ladderTitle: 'Što aplikacija čita',
      'rung_machine-policy': 'pravilo za stroj',
      'rung_user-policy': 'pravilo za korisnika',
      rung_plain: 'običan ključ',
      rung_default: 'ugrađena zadana vrijednost',
      rungUnset: 'nije postavljeno',
      rungNoScope: 'ova postavka nema inačicu za stroj',
      resultLine: 'Učinak:',
      readKey: 'Prikaži ključ {path}',

      m_apOn: 'AutoPlay uključen',
      m_apOffAll: 'AutoPlay isključen na svim pogonima',
      m_apOffCd: 'AutoPlay isključen na CD-u i izmjenjivim pogonima',
      m_werOn: 'prijava pogrešaka uključena',
      m_werOff: 'prijava pogrešaka isključena',
      m_ssSecs: 'čuvar zaslona nakon {n} s',
      m_ssNone: 'bez čuvara zaslona',

      diskTitle: 'Gdje je na disku',
      diskMachine: 'stroj',
      diskUser: 'korisnik: {user}',
      hive_HARDWARE: 'hardver, bez datoteke',
      hive_SAM: 'lokalni računi',
      hive_SECURITY: 'sigurnost',
      hive_SOFTWARE: 'programi stroja',
      hive_SYSTEM: 'sustav, servisi',
      hive_DEFAULT: 'profil sustavskog računa',
      hive_NTUSER: 'profil korisnika',
      hive_USRCLASS: 'korisnikove Classes',

      capStart: 'Registar je stablo ključeva, a svaki ključ ima vrijednosti s nazivom, vrstom i podacima. Klikni ključ.',
      capTour: 'Ista postavka postoji i u HKLM i u HKCU: HKLM vrijedi za stroj, HKCU za trenutnog korisnika.',
      capTourHive: '{path} je u košnici {hive}.',
      capPolicy: 'Pravilo je zapisano pod granom Policies i ima prednost pred običnim ključem.',
      capBothWins: 'Pravilo za korisnika također je upisano, ali pravilo za stroj ima prednost.',
      capUserOnly: 'Upisano je u korisničku košnicu ({user}), pa vrijedi samo za tog korisnika.',
      capMachineAll: 'Upisano je u HKLM, pa vrijedi za svakoga tko se prijavi.',
      capNotTargeted: 'Pravilo za korisnika vrijedi samo za Anu. U korisničkoj košnici ({user}) ništa nije upisano, pa aplikacija čita običan ključ.',
      capNoMachine: 'Ova postavka postoji samo kao pravilo za korisnika: za stroj ništa nije upisano.',
      capKey: '{path}: spremljeno u košnici {hive}, {scope}.',
      capMemory: '{path}: ova košnica nema datoteku, gradi se pri svakom pokretanju.',
      capRoot: '{path} je korijen: košnice su ključevi ispod njega.',
      capHKCU: 'HKCU nije zasebna baza: to je poveznica na {path} u HKEY_USERS. Promijeni korisnika i HKCU pokazuje drugu košnicu.',
      capHKCR: 'HKCR spaja ključeve Classes stroja i korisnika; kad ih imaju oba, vrijedi korisnikov.',
      capHKCRKey: '{path} se čita iz {from}: korisnikov ključ ima prednost pred ključem stroja.',
      capHKCRMachine: '{path} se čita iz {from}: korisnik nema ključ tog naziva, pa vrijedi ključ stroja.',
      capPolicyKey: '{path} je u grani Policies: ovdje grupna pravila upisuju svoje vrijednosti.',

      explain: '<p><em lang="en">Registry</em> (registar) je stablo ključeva. Svaki ključ ima vrijednosti, a vrijednost ima naziv, ' +
        'vrstu (<code>REG_SZ</code> tekst, <code>REG_EXPAND_SZ</code> tekst s varijablama, <code>REG_DWORD</code> 32-bitni broj, ' +
        '<code>REG_BINARY</code> bajtovi…) i podatke. Broj <code>REG_DWORD</code> prikazuje se heksadekadski i dekadski.</p>' +
        '<p>Registar nije jedna datoteka. Spremljen je u više datoteka, a svaka je jedna <em lang="en">hive</em> (košnica): ' +
        '<code>SAM</code>, <code>SECURITY</code>, <code>SOFTWARE</code>, <code>SYSTEM</code> i <code>DEFAULT</code> u mapi ' +
        '<code>System32\\config</code>, a <code>NTUSER.DAT</code> u profilu svakog korisnika. <code>HARDWARE</code> nema datoteku.</p>' +
        '<p><code>HKLM</code> vrijedi za cijeli stroj. <code>HKCU</code> nije zasebna baza, nego poveznica na košnicu prijavljenog ' +
        'korisnika pod <code>HKEY_USERS</code>. <code>HKCR</code> spaja <code>Classes</code> stroja i korisnika, a korisnikov ključ ima prednost.</p>' +
        '<p>Grupno pravilo (<em lang="en">policy</em>) upisuje vrijednost pod granu <code>Software\\Policies</code> ili ' +
        '<code>CurrentVersion\\Policies</code>: pravilo za stroj u HKLM, pravilo za korisnika u njegov HKCU. Aplikacija prvo čita ' +
        'pravilo, a tek bez njega običan ključ, pa promjena običnog ključa ne nadjačava pravilo. Kad postoje oba pravila, ' +
        'vrijedi pravilo za stroj; Microsoft to izričito navodi za AutoPlay.</p>'
    },
    en: {
      stage: 'The registry of one computer: keys on the left, values on the right, hive files below',
      user: 'User',
      userHint: 'Who is signed in: HKCU shows their hive.',
      u_ana: 'Ana',
      u_admin: 'Admin',
      policyScope: 'Apply a policy',
      policyScopeHint: 'A Group Policy for the chosen setting.',
      scNone: 'no',
      scUser: 'user',
      scMachine: 'machine',
      scBoth: 'both',
      setting: 'Setting',
      'set_autoplay': 'Turn off AutoPlay',
      'set_error-reporting': 'Turn off error reporting',
      'set_screen-saver': 'Screen saver timeout',
      showDisk: 'Files on disk',
      sel: 'Selected key',

      pTour: 'HKLM and HKCU',
      pTourHint: 'The same TEMP setting in both branches: machine and user',
      pMachine: 'Machine policy',
      pMachineHint: 'A policy written to HKLM under Policies comes before the plain key',
      pUser: 'User policy',
      pUserHint: 'The same policy in HKCU under Policies: for Ana only',
      pBoth: 'Machine and user',
      pBothHint: 'Both policies for one setting: the machine wins',

      legKey: 'key',
      legValue: 'value and type',
      legMachine: 'machine hive',
      legUser: 'user hive',
      legPolicy: 'Policies branch',
      legEffective: 'effective',
      legChanged: 'written by the policy',

      treeTitle: 'Keys',
      rootHKCR: 'merged view',
      rootHKCU: 'link to',
      keyLabel: 'Key {path}',
      pickHint: 'Click a key on the left: the right shows its values and the hive it is stored in.',
      colName: 'Name',
      colType: 'Type',
      colData: 'Data',
      noValues: 'This key has no values of its own, only subkeys.',
      hexLabel: 'hex',
      decLabel: 'decimal',
      scope_machine: 'machine-wide',
      scope_user: 'per user',
      scope_merged: 'merged view',
      hiveLine: 'hive {hive}',
      inMemory: 'in memory only, built at startup',
      rootNoHive: 'a root: it holds hives, it is not one',
      viaHKCU: 'HKCU is a link; this is the same key:',
      viaHKCR: 'HKCR is a merged view; this key is read from:',
      chipPolicy: 'Policies branch',
      chipWritten: 'written by the policy',
      effectiveWord: 'effective',
      twinsTitle: 'The same setting elsewhere',

      ladderTitle: 'What the application reads',
      'rung_machine-policy': 'machine policy',
      'rung_user-policy': 'user policy',
      rung_plain: 'plain key',
      rung_default: 'built-in default',
      rungUnset: 'not set',
      rungNoScope: 'this setting has no machine version',
      resultLine: 'Result:',
      readKey: 'Show key {path}',

      m_apOn: 'AutoPlay on',
      m_apOffAll: 'AutoPlay off on all drives',
      m_apOffCd: 'AutoPlay off on CD and removable drives',
      m_werOn: 'error reporting on',
      m_werOff: 'error reporting off',
      m_ssSecs: 'screen saver after {n} s',
      m_ssNone: 'no screen saver',

      diskTitle: 'Where it lives on disk',
      diskMachine: 'machine',
      diskUser: 'user: {user}',
      hive_HARDWARE: 'hardware, no file',
      hive_SAM: 'local accounts',
      hive_SECURITY: 'security',
      hive_SOFTWARE: 'machine programs',
      hive_SYSTEM: 'system, services',
      hive_DEFAULT: 'the system account\'s profile',
      hive_NTUSER: 'user profile',
      hive_USRCLASS: 'the user\'s Classes',

      capStart: 'The registry is a tree of keys, and every key holds values with a name, a type and data. Click a key.',
      capTour: 'The same setting exists in both HKLM and HKCU: HKLM is machine-wide, HKCU is the current user.',
      capTourHive: '{path} is in the {hive} hive.',
      capPolicy: 'The policy is written under the Policies branch and takes precedence over the plain key.',
      capBothWins: 'The user policy is written too, but the machine policy takes precedence.',
      capUserOnly: 'It is written to the hive of {user}, so it applies to that user only.',
      capMachineAll: 'It is written to HKLM, so it applies to everyone who signs in.',
      capNotTargeted: 'The user policy applies to Ana only. Nothing is written to the hive of {user}, so the application reads the plain key.',
      capNoMachine: 'This setting exists only as a user policy: nothing is written for the machine.',
      capKey: '{path}: stored in the {hive} hive, {scope}.',
      capMemory: '{path}: this hive has no file; it is built at every startup.',
      capRoot: '{path} is a root: the hives are the keys under it.',
      capHKCU: 'HKCU is not a separate database: it is a link to {path} under HKEY_USERS. Switch the user and HKCU shows another hive.',
      capHKCR: 'HKCR merges the machine\'s and the user\'s Classes keys; where both have one, the user\'s wins.',
      capHKCRKey: '{path} is read from {from}: the user\'s key takes precedence over the machine\'s.',
      capHKCRMachine: '{path} is read from {from}: the user has no key of that name, so the machine\'s applies.',
      capPolicyKey: '{path} is in a Policies branch: this is where Group Policy writes its values.',

      explain: '<p>The <em>registry</em> is a tree of keys. Every key holds values, and a value has a name, a type ' +
        '(<code>REG_SZ</code> text, <code>REG_EXPAND_SZ</code> text with variables, <code>REG_DWORD</code> a 32-bit number, ' +
        '<code>REG_BINARY</code> bytes…) and data. A <code>REG_DWORD</code> is shown in hex and in decimal.</p>' +
        '<p>The registry is not one file. It is stored in several, and each is one <em>hive</em>: <code>SAM</code>, ' +
        '<code>SECURITY</code>, <code>SOFTWARE</code>, <code>SYSTEM</code> and <code>DEFAULT</code> in the ' +
        '<code>System32\\config</code> folder, and <code>NTUSER.DAT</code> in every user\'s profile. <code>HARDWARE</code> has no file.</p>' +
        '<p><code>HKLM</code> is machine-wide. <code>HKCU</code> is not a separate database but a link to the signed-in user\'s ' +
        'hive under <code>HKEY_USERS</code>. <code>HKCR</code> merges the machine\'s and the user\'s <code>Classes</code>, the user\'s key winning.</p>' +
        '<p>A Group Policy writes its value under a <code>Software\\Policies</code> or <code>CurrentVersion\\Policies</code> ' +
        'branch: a machine policy in HKLM, a user policy in that user\'s HKCU. The application reads the policy first and the ' +
        'plain key only without one, so changing the plain key does not beat the policy. Where both policies exist, ' +
        'the machine policy wins; Microsoft states this explicitly for AutoPlay.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
