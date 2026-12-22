/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of win-ipam-discovery, in both languages (docs/sim-ui.md §9). Same keys in hr and en.
   {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other). *word* is an English term in
   italics on the Croatian page (the page's rich() turns it into <em lang="en">). Terms missing from kit/glossary.js
   are written out (NOTES.md, "Term pairs").
   Server names, GPO names, roles (DC, DNS, DHCP), zones, scopes and times are data: the page writes them with
   translate="no". */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'IPAM poslužitelj, poslužitelji domene i GPO-ovi, korak po korak',

      // columns
      colDomain: 'Domena',
      colIpam: 'IPAM poslužitelj',
      colGpo: 'GPO-ovi',
      clock: 'vrijeme',

      // server cards
      windows: 'Windows',
      notWindows: 'nije Windows',
      isDc: 'kontroler domene',
      zoneOf: 'jedini poslužitelj zone',
      itemFw: 'vatrozid',
      itemGrp: 'grupe',
      itemPerm: 'dozvola',
      itemShare: 'dijeljena mapa',
      nextRefresh: 'osvježavanje pravila {at}',
      notMember: 'nije u domeni, nema pravila',

      // IPAM card
      ipamKind: 'član domene, nije kontroler domene',
      discoveryOff: 'otkrivanje nije podešeno',
      discoveryOn: 'otkrivanje: {domain} · {roles}',
      thServer: 'poslužitelj',
      thRoles: 'uloge',
      thManage: 'status upravljanja',
      thAccess: 'status pristupa',
      invEmpty: 'popis poslužitelja je prazan',
      unspecified: 'neodređeno',
      managed: 'upravljan',
      blocked: 'blokiran',
      unblocked: 'odblokiran',
      seen: 'IPAM vidi',
      seenZones: 'zone',
      seenScopes: 'opsezi',
      seenLogs: 'dnevnici događaja',
      seenNone: 'još ništa',
      notSeen: 'ne vidi',

      // GPO cards
      gpoNone: 'još nijedan',
      gpoLinked: 'povezan s {domain}',
      gpoFilter: 'filtar',
      gpoEmpty: 'prazan',
      gpoManual: 'ručna priprema: GPO-ova nema',

      // params
      pProv: 'Priprema pristupa',
      provGpo: 'GPO',
      provManual: 'ručno',
      pManaged: 'I DHCP2 postaje upravljan',
      pManagedHint: 'Isključeno: DHCP2 ostaje „neodređeno”',
      pSkip: 'Na DC2 zaboravljeno pravilo vatrozida za DNS',
      pSkipHint: 'Samo kod ručne pripreme',
      bForce: 'Prisili osvježavanje pravila',
      bForceHint: 'Administrator prisiljava osvježavanje pravila čim završi ono što je započeo',
      bForceDone: 'Već zatraženo',
      bForceManual: 'Kod ručne pripreme nema GPO-a',

      // presets
      presetHappy: 'GPO, prisilno osvježavanje',
      presetHappyHint: 'Kontroleri domene dobivaju pravila za 5 minuta, DHCP poslužitelji nakon prisilnog osvježavanja',
      presetNotManaged: 'DHCP2 nije upravljan',
      presetNotManagedHint: 'DHCP2 nije u filtru nijednog GPO-a i ostaje blokiran zauvijek',
      presetWait: 'Čekanje na osvježavanje',
      presetWaitHint: 'Bez prisile: DHCP poslužitelji čekaju svoje osvježavanje, do 120 minuta',
      presetNsx: 'DNS koji nije Windows',
      presetNsxHint: 'NS-X i njegova zona lab.corp.example ostaju IPAM-u nevidljivi',
      presetManual: 'Ručno, jedno pravilo manje',
      presetManualHint: 'Ručna priprema bez pravila vatrozida za DNS na DC2: uloga DC radi, DNS ne',

      // legend
      legManage: '? neodređeno · ✓ upravljan',
      legAccess: 'iscrtkano: blokiran · puno: odblokiran',
      legItems: 'postavka: ✓ postoji · – nema',
      legChanged: 'promijenjeno u ovom koraku',

      and: ' i ',

      // captions
      capStart: 'IPAM1 je instaliran na član domene, ne na kontroler domene. O poslužiteljima domene {domain} još ništa ne zna.',
      capConfigure: 'Administrator podešava *discovery* (otkrivanje): domena {domain}, uloge {roles}.',
      capDiscover: '*Discovery* (otkrivanje) pronašlo je četiri poslužitelja. *Manageability status* (status upravljanja) im je „neodređeno” — IPAM s njima još ništa ne radi.',
      capDiscoverHow: 'Kontrolere domene i DHCP poslužitelje našlo je u AD-u, DNS poslužitelje po NS zapisima zone {domain}.',
      capDiscoverNsx: '{srv} nije među njima: nije Windows i poslužuje samo zonu {zone}.',
      capGpos: 'Priprema pristupa stvara tri GPO-a, {list}, povezana s domenom {domain}, a DNS poslužiteljima sama daje dozvolu čitanja. *Security filtering* (sigurnosno filtriranje) GPO-ova je prazno: zasad ih ne primjenjuje nijedan poslužitelj.',
      capManual: 'Ručna priprema: administrator na svakom od četiri poslužitelja sam postavlja pravila vatrozida, članstvo u lokalnim grupama, dozvolu za DNS i dijeljenje DHCP dnevnika.',
      capManualMiss: 'Na {srv} zaboravlja pravilo vatrozida za DNS.',
      capManage: 'Administrator postavlja status „upravljan” za {list}.',
      capManageGpo: 'Svaki ulazi u filtar GPO-ova za svoje uloge. Na poslužiteljima se još ništa nije promijenilo: GPO primjenjuju pri sljedećem osvježavanju pravila.',
      capManageManual: 'Postavke su na poslužiteljima već ručno postavljene.',
      capManageLeft: '{srv} ostaje „neodređeno”: nije ni u jednom filtru.',
      capManageLeftManual: '{srv} ostaje „neodređeno”: IPAM od njega neće ništa prikupljati.',
      capRefreshDc: 'Osvježavanje pravila u {time}: {list} primjenjuju GPO (kontroleri domene svakih 5 minuta).',
      capRefreshMember: 'Osvježavanje pravila u {time}: {list} primjenjuje GPO (član domene svakih 90 minuta i još do 30).',
      capRefreshMemberMany: 'Osvježavanje pravila u {time}: {list} primjenjuju GPO (član domene svakih 90 minuta i još do 30).',
      capApplied: 'Postavke su sad na poslužitelju, ali IPAM ga i dalje vidi kao blokiranog dok ne osvježi status pristupa.',
      capAppliedMany: 'Postavke su sad na poslužiteljima, ali IPAM ih i dalje vidi kao blokirane dok ne osvježi status pristupa.',
      capAccess: 'IPAM osvježava status pristupa: {list} sad je odblokiran.',
      capAccessMany: 'IPAM osvježava status pristupa: {list} sad su odblokirani.',
      capAccessNone: 'IPAM osvježava status pristupa.',
      capWaiting: 'GPO postoji i {srv} je u filtru, ali pravila još nije primijenio: pristup ostaje blokiran do sljedećeg osvježavanja pravila u {at}.',
      capWaitingForced: 'GPO postoji i {srv} je u filtru, ali pravila još nije primijenio: pristup ostaje blokiran do prisilnog osvježavanja koje je administrator zatražio.',
      capWaitingMany: 'GPO postoji i {list} su u filtru, ali pravila još nisu primijenili: pristup ostaje blokiran do sljedećeg osvježavanja pravila.',
      capNotManaged: '{srv} ostaje blokiran: nije upravljan, pa nije u filtru nijednog GPO-a i pravila ne dobiva nikad.',
      capMissing: '{srv}: uloga DC je odblokirana, DNS blokiran — nedostaje pravilo vatrozida za DNS.',
      capUnmanagedOpen: '{srv} je odblokiran, ali nije upravljan: IPAM od njega ne prikuplja ništa.',
      capForce: 'Administrator prisiljava osvježavanje pravila: {list} odmah primjenjuju GPO, umjesto da čekaju svoje osvježavanje.',
      capForceOne: 'Administrator prisiljava osvježavanje pravila: {list} odmah primjenjuje GPO, umjesto da čeka svoje osvježavanje.',
      capForceNone: 'Administrator prisiljava osvježavanje pravila, ali nijedan poslužitelj nema ništa novo za primijeniti.',
      capForceSkip: '{srv} također osvježava pravila, ali na njega se ne odnosi nijedan IPAM GPO.',
      capRetrieve: 'IPAM prikuplja podatke s upravljanih poslužitelja: zone, opsege i dnevnike kontrolera domene.',
      capRetrieveNot: '{srv} i zona {zone} nisu tu: IPAM ih nikad nije vidio.',
      capRetrievePartial: 'Zonu {zone} dobiva samo od {srv}.',
      capRetrieveSkip: 'Od {srv} ništa: nije upravljan.',

      explain:
        '<p><em lang="en">IPAM</em> (upravljanje IP adresnim prostorom) je značajka Windows Servera koja na jednom mjestu ' +
        'prikuplja podatke s DHCP i DNS poslužitelja i kontrolera domene. Instalira se na član domene, nikad na ' +
        'kontroler domene.</p>' +
        '<p><em lang="en">Discovery</em> (otkrivanje) traži poslužitelje u domenama koje mu zadate: kontrolere domene ' +
        'i ovlaštene DHCP poslužitelje u AD-u, DNS poslužitelje po NS zapisima zone. IPAM upravlja samo Windows ' +
        'poslužiteljima; DNS poslužitelj koji nije Windows ne vidi, pa ni zone na njemu. Nađeni poslužitelji imaju ' +
        '<em lang="en">manageability status</em> (status upravljanja) „neodređeno”: IPAM s njima ne radi ništa dok ih ' +
        'administrator ne označi kao upravljane.</p>' +
        '<p>IPAM ne treba agente na poslužiteljima: koristi prava udaljenog upravljanja. Ta prava (pravila ' +
        '[[firewall]], članstvo u lokalnim grupama, dozvolu čitanja za DNS i dijeljenu mapu DHCP dnevnika) daje ' +
        '<em lang="en">provisioning</em> (priprema pristupa): ručno na svakom poslužitelju ili kroz tri ' +
        '<em lang="en">Group Policy Object</em> (objekt grupnih pravila, GPO), ' +
        '<span translate="no">&lt;prefiks&gt;_DC_NPS</span>, <span translate="no">_DHCP</span> i ' +
        '<span translate="no">_DNS</span>, povezana s domenom; dozvolu za DNS priprema daje sama. Upravljani poslužitelj ulazi u ' +
        '<em lang="en">security filtering</em> (sigurnosno filtriranje) GPO-a za svoje uloge.</p>' +
        '<p>GPO ne djeluje kad nastane: poslužitelj ga primjenjuje pri osvježavanju pravila, kontroler domene svakih ' +
        '5 minuta, ostali svakih 90 minuta i još do 30, ili kad administrator prisili osvježavanje. Ni tada se status ' +
        'ne mijenja sam: IPAM mora osvježiti <em lang="en">access status</em> (status pristupa). Pristup je po ' +
        'ulogama: poslužitelj s dvije uloge treba postavke obje. Podatke IPAM dobiva tek nakon toga, kad ih ' +
        'prikupi.</p>'
    },

    en: {
      stage: 'The IPAM server, the domain\'s servers and the GPOs, step by step',

      colDomain: 'Domain',
      colIpam: 'IPAM server',
      colGpo: 'GPOs',
      clock: 'time',

      windows: 'Windows',
      notWindows: 'not Windows',
      isDc: 'domain controller',
      zoneOf: 'only server of the zone',
      itemFw: 'firewall',
      itemGrp: 'groups',
      itemPerm: 'permission',
      itemShare: 'share',
      nextRefresh: 'policy refresh {at}',
      notMember: 'not in the domain, no policy',

      ipamKind: 'domain member, not a domain controller',
      discoveryOff: 'discovery not configured',
      discoveryOn: 'discovery: {domain} · {roles}',
      thServer: 'server',
      thRoles: 'roles',
      thManage: 'manageability',
      thAccess: 'access status',
      invEmpty: 'the server inventory is empty',
      unspecified: 'Unspecified',
      managed: 'Managed',
      blocked: 'Blocked',
      unblocked: 'Unblocked',
      seen: 'IPAM sees',
      seenZones: 'zones',
      seenScopes: 'scopes',
      seenLogs: 'event logs',
      seenNone: 'nothing yet',
      notSeen: 'does not see',

      gpoNone: 'none yet',
      gpoLinked: 'linked to {domain}',
      gpoFilter: 'filter',
      gpoEmpty: 'empty',
      gpoManual: 'manual provisioning: no GPOs',

      pProv: 'Provisioning',
      provGpo: 'GPO',
      provManual: 'manual',
      pManaged: 'DHCP2 set to Managed too',
      pManagedHint: 'Off: DHCP2 stays Unspecified',
      pSkip: 'DNS firewall rule forgotten on DC2',
      pSkipHint: 'Manual provisioning only',
      bForce: 'Force a policy refresh',
      bForceHint: 'The admin forces a policy refresh as soon as they finish what they started',
      bForceDone: 'Already asked for',
      bForceManual: 'Manual provisioning has no GPOs',

      presetHappy: 'GPO, forced refresh',
      presetHappyHint: 'The domain controllers get the policy within 5 minutes, the DHCP servers after a forced refresh',
      presetNotManaged: 'DHCP2 not Managed',
      presetNotManagedHint: 'DHCP2 is in no GPO\'s filter and stays Blocked for good',
      presetWait: 'Waiting for the refresh',
      presetWaitHint: 'No forced refresh: the DHCP servers wait for their own refresh, up to 120 minutes',
      presetNsx: 'DNS that isn\'t Windows',
      presetNsxHint: 'NS-X and its zone lab.corp.example stay invisible to IPAM',
      presetManual: 'Manual, one rule short',
      presetManualHint: 'Manual provisioning without DC2\'s DNS firewall rule: the DC role works, DNS doesn\'t',

      legManage: '? Unspecified · ✓ Managed',
      legAccess: 'dashed: Blocked · solid: Unblocked',
      legItems: 'setting: ✓ present · – missing',
      legChanged: 'changed in this step',

      and: ' and ',

      capStart: 'IPAM1 is installed on a domain member, not on a domain controller. It knows nothing yet about the servers of {domain}.',
      capConfigure: 'The admin configures discovery: domain {domain}, roles {roles}.',
      capDiscover: 'Discovery found four servers. Their manageability status is Unspecified; IPAM does nothing with them yet.',
      capDiscoverHow: 'It found the domain controllers and DHCP servers in AD, the DNS servers through the NS records of the zone {domain}.',
      capDiscoverNsx: '{srv} is not among them: it isn\'t Windows and serves only the zone {zone}.',
      capGpos: 'Provisioning creates three GPOs, {list}, linked to the domain {domain}, and gives itself read permission on the DNS servers directly. The GPOs\' security filtering is empty: no server applies them yet.',
      capManual: 'Manual provisioning: on each of the four servers the admin sets the firewall rules, the local group memberships, the DNS permission and the DHCP audit log share by hand.',
      capManualMiss: 'On {srv} the admin forgets the DNS firewall rule.',
      capManage: 'The admin sets {list} to Managed.',
      capManageGpo: 'Each goes into the filter of the GPOs for its roles. Nothing has changed on the servers yet: they apply the GPO at their next policy refresh.',
      capManageManual: 'The settings are already on the servers, set by hand.',
      capManageLeft: '{srv} stays Unspecified: it is in no filter.',
      capManageLeftManual: '{srv} stays Unspecified: IPAM will collect nothing from it.',
      capRefreshDc: 'Policy refresh at {time}: {list} apply the GPO (domain controllers every 5 minutes).',
      capRefreshMember: 'Policy refresh at {time}: {list} applies the GPO (a domain member every 90 minutes plus up to 30).',
      capRefreshMemberMany: 'Policy refresh at {time}: {list} apply the GPO (a domain member every 90 minutes plus up to 30).',
      capApplied: 'The settings are on the server now, but IPAM still shows it Blocked until it refreshes the access status.',
      capAppliedMany: 'The settings are on the servers now, but IPAM still shows them Blocked until it refreshes the access status.',
      capAccess: 'IPAM refreshes the access status: {list} is Unblocked now.',
      capAccessMany: 'IPAM refreshes the access status: {list} are Unblocked now.',
      capAccessNone: 'IPAM refreshes the access status.',
      capWaiting: 'The GPO exists and {srv} is in its filter, but it hasn\'t applied the policy yet: access stays blocked until the next policy refresh at {at}.',
      capWaitingForced: 'The GPO exists and {srv} is in its filter, but it hasn\'t applied the policy yet: access stays blocked until the forced refresh the admin asked for.',
      capWaitingMany: 'The GPO exists and {list} are in its filter, but they haven\'t applied the policy yet: access stays blocked until the next policy refresh.',
      capNotManaged: '{srv} stays Blocked: it isn\'t Managed, so it is in no GPO\'s filter and never gets the policy.',
      capMissing: '{srv}: the DC role is Unblocked, DNS is Blocked — the DNS firewall rule is missing.',
      capUnmanagedOpen: '{srv} is Unblocked but not Managed: IPAM collects nothing from it.',
      capForce: 'The admin forces a policy refresh: {list} apply the GPO at once instead of waiting for their own refresh.',
      capForceOne: 'The admin forces a policy refresh: {list} applies the GPO at once instead of waiting for its own refresh.',
      capForceNone: 'The admin forces a policy refresh, but no server has anything new to apply.',
      capForceSkip: '{srv} refreshes its policy too, but no IPAM GPO applies to it.',
      capRetrieve: 'IPAM retrieves the data of the managed servers: zones, scopes and the domain controllers\' event logs.',
      capRetrieveNot: '{srv} and the zone {zone} are not in it: IPAM never saw them.',
      capRetrievePartial: 'It gets the zone {zone} from {srv} only.',
      capRetrieveSkip: 'Nothing from {srv}: it isn\'t Managed.',

      explain:
        '<p>IPAM (IP Address Management) is a Windows Server feature that gathers data from DHCP servers, DNS servers ' +
        'and domain controllers in one place. It is installed on a domain member, never on a domain controller.</p>' +
        '<p>Discovery looks for servers in the domains you give it: domain controllers and authorized DHCP servers in ' +
        'AD, DNS servers through the zone\'s NS records. IPAM manages only Windows servers; it does not see a DNS ' +
        'server that isn\'t Windows, nor the zones on it. Discovered servers have the manageability status ' +
        'Unspecified: IPAM does nothing with them until the admin sets them to Managed.</p>' +
        '<p>IPAM needs no agents on the servers: it uses remote management rights. Provisioning grants those rights ' +
        '([[firewall]] rules, local group memberships, read permission on DNS, a share of the DHCP audit log): by ' +
        'hand on each server, or through three Group Policy Objects (GPOs), ' +
        '<span translate="no">&lt;prefix&gt;_DC_NPS</span>, <span translate="no">_DHCP</span> and ' +
        '<span translate="no">_DNS</span>, linked to the domain; the DNS permission the provisioning sets itself. A managed ' +
        'server goes into the security filtering of the GPOs for its roles.</p>' +
        '<p>A GPO does nothing when it is created: a server applies it at its policy refresh, a domain controller ' +
        'every 5 minutes, the others every 90 minutes plus up to 30, or when the admin forces a refresh. Even then the ' +
        'status does not change by itself: IPAM has to refresh the access status. Access is per role: a server with ' +
        'two roles needs the settings of both. Only after that does IPAM get data, when it retrieves it.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
