/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of ftp-active-passive, in both languages (docs/sim-ui.md §9). Same keys in hr and en. {name} is
   a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other), [[term]] a glossary term. *word* is an
   English term in italics on the Croatian page (the page's rich() turns it into <em lang="en">). Addresses, ports,
   FTP commands and reply codes are data and come from the page, not from here. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'FTP kroz NAT: upravljačka i podatkovna veza',
      // lanes
      laneC: 'Klijent',
      roleC: 'privatna adresa',
      laneR: 'NAT usmjernik',
      roleR: 'vanjska adresa',
      helperOn: 'pomoćnik: uključen',
      helperOff: 'pomoćnik: isključen',
      laneS: 'FTP poslužitelj',
      fwOpen: 'vatrozid: {range} otvoren',
      fwClosed: 'vatrozid: {range} zatvoren',
      // chart
      kListing: 'popis direktorija',
      r220: 'spreman',
      r331: 'lozinka?',
      r230: 'prijavljen',
      r200: 'u redu',
      r150: 'šalje popis',
      r226: 'prijenos gotov',
      r425: 'ne otvara vezu',
      clear: 'čisti tekst',
      reNewEntry: 'novi zapis :{port}',
      reNoRoute: 'nema puta',
      reNoEntry: 'nema zapisa',
      reFirewall: 'vatrozid: zatvoreno',
      noteTls: 'TLS: dalje šifrirano',
      noteBlind: 'pomoćnik ne vidi PORT',
      noteTimeout: 'isteklo vrijeme',
      chartEmpty: 'Još nema poruka.',
      earlier: ['↑ {n} ranija poruka', '↑ {n} ranije poruke', '↑ {n} ranijih poruka'],
      // NAT card
      natTitle: 'Tablica prijevoda (NAT)',
      colInside: 'unutarnja',
      colOutside: 'vanjska',
      colRemote: 'druga strana',
      byControl: 'upravljačka',
      byData: 'podatkovna',
      byHelper: 'pomoćnik',
      natEmpty: 'Prazna: još nijedna veza nije izašla.',
      gate: 'Dolazna veza bez zapisa: odbacuje se.',
      gateNone: '{dst}: nema zapisa ✗',
      gateNoneIf: 'Ni na {dst}: nema zapisa ✗',
      gateHit: '{dst}: zapis ✓ → {to}',
      // address card
      addrTitle: 'Adresa u naredbi',
      addrNone: 'Još nije poslana.',
      addrClientSends: 'klijent šalje',
      addrHelperSends: 'pomoćnik šalje dalje',
      addrServerSends: 'poslužitelj odgovara',
      addrBlind: 'pomoćnik: ne može pročitati (šifrirano)',
      tagPrivate: 'privatna',
      tagPublic: 'javna',
      opensC: 'podatkovnu vezu otvara klijent',
      opensS: 'podatkovnu vezu otvara poslužitelj',
      // connections card
      connTitle: 'Veze',
      connControl: 'upravljačka',
      connData: 'podatkovna',
      stNone: 'još ne postoji',
      stOpen: 'otvorena',
      stOpenEnc: 'otvorena, šifrirana',
      stBlocked: 'ne prolazi ✗',
      stDone: 'popis stigao ✓',
      // controls
      mode: 'Način',
      modeActive: 'aktivni',
      modePassive: 'pasivni',
      natHelper: 'Pomoćnik za FTP u usmjerniku',
      natHelperHint: 'Čita upravljačku vezu, prepisuje PORT i unaprijed upisuje zapis (samo aktivni način).',
      serverPassiveRangeOpen: 'Vatrozid poslužitelja pušta pasivni raspon',
      serverPassiveRangeOpenHint: 'Dolazne veze na portove 30000–30099 (važno samo u pasivnom načinu).',
      ftps: 'FTPS: šifrirana upravljačka veza',
      ftpsHint: 'TLS na upravljačkoj vezi: ni prisluškivač ni pomoćnik ne čitaju naredbe.',
      // presets
      presetActive: 'Aktivni kroz NAT',
      presetActiveHint: 'PORT nosi privatnu adresu; poslužiteljeva veza ne stiže.',
      presetPassive: 'Pasivni kroz NAT',
      presetPassiveHint: 'PASV i 227; klijent otvara obje veze.',
      presetHelper: 'Aktivni s pomoćnikom',
      presetHelperHint: 'Usmjernik prepisuje PORT i unaprijed upisuje zapis.',
      presetFtps: 'Pomoćnik i FTPS',
      presetFtpsHint: 'Šifrirani PORT: pomoćnik ga ne vidi.',
      presetFirewall: 'Vatrozid poslužitelja',
      presetFirewallHint: 'Pasivni način, a pasivni raspon na poslužitelju zatvoren.',
      // legend
      legendControl: 'upravljačka veza',
      legendData: 'podatkovna veza',
      legendCross: 'odbačeno',
      legendChanged: 'promijenjeno u ovom koraku',
      // captions
      capStartActive: 'Klijent {c} iza NAT usmjernika spaja se na FTP poslužitelj {s} u *active mode* (aktivnom načinu). Pratite koliko veza nastaje i tko koju otvara.',
      capStartPassive: 'Klijent {c} iza NAT usmjernika spaja se na FTP poslužitelj {s} u *passive mode* (pasivnom načinu). Pratite koliko veza nastaje i tko koju otvara.',
      capControl: 'Korak 1: klijent otvara *control connection* (upravljačku vezu) na port {p21}. Usmjernik upisuje zapis {inside} ↔ {outside}, pa odgovor {r220} nalazi put natrag.',
      capLogin: 'Korak 2: prijava. {user} i {pass} putuju upravljačkom vezom kao čisti tekst: tko vidi promet, čita lozinku.',
      capLoginFtps: 'Korak 2: prijava ide šifriranom upravljačkom vezom (FTPS). {user} i {pass} se usput ne vide, a ni naredbe koje slijede.',
      capPort: 'Korak 3: klijent šalje {cmd}: „spoji se na mene, {ip}, port {calc}”. To je privatna adresa njegove mreže.',
      capPortHelper: 'Korak 3: pomoćnik u usmjerniku čita upravljačku vezu i prepisuje PORT u {wire} ({ep}). Unaprijed upisuje zapis {inside} ↔ {outside} za vezu koju će otvoriti poslužitelj.',
      capPortBlind: 'Korak 3: klijent šalje {cmd}, ali šifrirano. Pomoćnik u usmjerniku ne može ga pročitati, pa ga ne prepisuje i ne upisuje zapis.',
      capPasv: 'Korak 3: klijent šalje PASV, a poslužitelj odgovara {reply}: „slušam na {ip}, port {calc}”. Podatkovnu vezu otvorit će klijent.',
      capDataPrivate: 'Korak 4: na {list} poslužitelj otvara *data connection* (podatkovnu vezu) sa svojeg porta 20 prema {to}. Ta privatna adresa nije dostupna s interneta, a ni na {pub} NAT za dolaznu vezu nema zapisa.',
      capDataHelper: 'Korak 4: na {list} poslužitelj otvara podatkovnu vezu prema {to}. Usmjernik nalazi zapis koji je upisao pomoćnik i prosljeđuje vezu na {inside}.',
      capDataPassive: 'Korak 4: klijent sam otvara podatkovnu vezu prema {to}. Veza je odlazna kao i upravljačka: usmjernik upisuje zapis {inside} ↔ {outside}, a vatrozid poslužitelja pušta je u pasivni raspon.',
      capDataFirewall: 'Korak 4: klijent otvara podatkovnu vezu prema {to} i usmjernik upisuje zapis {inside} ↔ {outside}. No vatrozid poslužitelja nema otvoren pasivni raspon {range}: veza se odbacuje kod poslužitelja.',
      capOk: 'Korak 5: {r150}, popis stiže podatkovnom vezom, {r226}. Upravljačka veza ostaje otvorena; svaki sljedeći popis ili prijenos otvara novu podatkovnu vezu.',
      capFailActive: 'Korak 5: poslužiteljev pokušaj istječe i on javlja {r425}. Upravljačka veza radi, ali popis direktorija ne stiže. Pasivni način ili pomoćnik u usmjerniku to rješavaju.',
      capFailFtps: 'Korak 5: poslužiteljev pokušaj istječe i on javlja {r425}; popis ne stiže. Šifrirana sesija u pasivnom načinu radila bi: tamo klijent otvara obje veze i pomoćnik nije potreban.',
      capFailPassive: 'Korak 5: klijentov pokušaj istječe; popis ne stiže. Problem više nije NAT kod klijenta, nego vatrozid kod poslužitelja: on mora pustiti dolazne veze u svoj pasivni raspon.',
      explain: '<p>FTP koristi dvije vrste veza. <em lang="en">Control connection</em> (upravljačka veza) ide na port 21 ' +
        'poslužitelja i nosi naredbe i odgovore. Za svaki popis direktorija ili prijenos datoteke otvara se zasebna ' +
        '<em lang="en">data connection</em> (podatkovna veza). FTP dakle nije jedna veza.</p>' +
        '<p>U <em lang="en">active mode</em> (aktivnom načinu) klijent naredbom <code>PORT h1,h2,h3,h4,p1,p2</code> javlja ' +
        'svoju adresu i port (p1 × 256 + p2), a <b>poslužitelj otvara</b> podatkovnu vezu sa svojeg porta 20. U ' +
        '<em lang="en">passive mode</em> (pasivnom načinu) klijent šalje <code>PASV</code>, poslužitelj odgovara ' +
        '<code>227</code> sa svojom adresom i portom, a <b>klijent otvara</b> vezu.</p>' +
        '<p>NAT usmjernik upisuje zapis kad veza krene van; dolaznu vezu bez zapisa odbacuje. Zato aktivni način iza NAT-a ' +
        'pada dvaput: <code>PORT</code> nosi privatnu adresu koja nije dostupna s interneta, a za dolaznu vezu nema zapisa. ' +
        'Pasivni način radi jer je i podatkovna veza odlazna. Nije zato sigurniji, samo se može spojiti.</p>' +
        '<p>Pomoćnik za FTP u usmjerniku (<em lang="en">application-level gateway</em>) čita upravljačku vezu, prepisuje ' +
        '<code>PORT</code> u vanjsku adresu i unaprijed upisuje zapis. To ne može kad je upravljačka veza šifrirana ' +
        '(FTPS): tada ne vidi što piše u naredbi.</p>' +
        '<p>Pasivni način premješta problem na poslužitelj: njegov [[firewall]] mora pustiti dolazne veze u pasivni raspon ' +
        'portova. Kad „[[=firewall]] blokira FTP”, obično blokira tu drugu vezu, ne prijavu.</p>' +
        '<p>U običnom FTP-u <code>USER</code> i <code>PASS</code> putuju kao čisti tekst. Za IPv6 postoje naredbe ' +
        '<code>EPRT</code> i <code>EPSV</code>; SFTP je zaseban protokol preko SSH-a, ne inačica FTP-a.</p>'
    },
    en: {
      stage: 'FTP through NAT: control and data connections',
      laneC: 'Client',
      roleC: 'private address',
      laneR: 'NAT router',
      roleR: 'outside address',
      helperOn: 'helper: on',
      helperOff: 'helper: off',
      laneS: 'FTP server',
      fwOpen: 'firewall: {range} open',
      fwClosed: 'firewall: {range} closed',
      kListing: 'directory listing',
      r220: 'ready',
      r331: 'password?',
      r230: 'logged in',
      r200: 'OK',
      r150: 'listing follows',
      r226: 'transfer complete',
      r425: "can't open data",
      clear: 'clear text',
      reNewEntry: 'new entry :{port}',
      reNoRoute: 'no route',
      reNoEntry: 'no entry',
      reFirewall: 'firewall: closed',
      noteTls: 'TLS: encrypted from here',
      noteBlind: 'helper cannot read PORT',
      noteTimeout: 'timed out',
      chartEmpty: 'No messages yet.',
      earlier: ['↑ {n} earlier message', '↑ {n} earlier messages'],
      natTitle: 'Translation table (NAT)',
      colInside: 'inside',
      colOutside: 'outside',
      colRemote: 'remote end',
      byControl: 'control',
      byData: 'data',
      byHelper: 'helper',
      natEmpty: 'Empty: no connection has gone out yet.',
      gate: 'Inbound without an entry: dropped.',
      gateNone: '{dst}: no entry ✗',
      gateNoneIf: 'Not at {dst} either: no entry ✗',
      gateHit: '{dst}: entry ✓ → {to}',
      addrTitle: 'Address in the command',
      addrNone: 'Not sent yet.',
      addrClientSends: 'the client sends',
      addrHelperSends: 'the helper passes on',
      addrServerSends: 'the server replies',
      addrBlind: 'helper: cannot read it (encrypted)',
      tagPrivate: 'private',
      tagPublic: 'public',
      opensC: 'the client opens the data connection',
      opensS: 'the server opens the data connection',
      connTitle: 'Connections',
      connControl: 'control',
      connData: 'data',
      stNone: 'not yet',
      stOpen: 'open',
      stOpenEnc: 'open, encrypted',
      stBlocked: 'blocked ✗',
      stDone: 'listing arrived ✓',
      mode: 'Mode',
      modeActive: 'active',
      modePassive: 'passive',
      natHelper: 'FTP helper in the router',
      natHelperHint: 'Reads the control connection, rewrites PORT and makes the entry in advance (active mode only).',
      serverPassiveRangeOpen: 'Server firewall lets the passive range in',
      serverPassiveRangeOpenHint: 'Inbound connections to ports 30000–30099 (matters in passive mode only).',
      ftps: 'FTPS: encrypted control connection',
      ftpsHint: 'TLS on the control connection: neither an eavesdropper nor the helper reads the commands.',
      presetActive: 'Active through NAT',
      presetActiveHint: 'PORT carries a private address; the server\'s connection never arrives.',
      presetPassive: 'Passive through NAT',
      presetPassiveHint: 'PASV and 227; the client opens both connections.',
      presetHelper: 'Active with a helper',
      presetHelperHint: 'The router rewrites PORT and makes the entry in advance.',
      presetFtps: 'Helper and FTPS',
      presetFtpsHint: 'An encrypted PORT: the helper cannot see it.',
      presetFirewall: 'Server firewall',
      presetFirewallHint: 'Passive mode, but the server\'s passive range is closed.',
      legendControl: 'control connection',
      legendData: 'data connection',
      legendCross: 'dropped',
      legendChanged: 'changed this step',
      capStartActive: 'Client {c} behind a NAT router connects to FTP server {s} in active mode. Watch how many connections there are and who opens each.',
      capStartPassive: 'Client {c} behind a NAT router connects to FTP server {s} in passive mode. Watch how many connections there are and who opens each.',
      capControl: 'Step 1: the client opens the control connection to port {p21}. The router writes the entry {inside} ↔ {outside}, so the reply {r220} finds its way back.',
      capLogin: 'Step 2: the login. {user} and {pass} travel on the control connection in clear text: anyone who sees the traffic reads the password.',
      capLoginFtps: 'Step 2: the login goes over the encrypted control connection (FTPS). {user} and {pass} cannot be read on the way, nor can the commands that follow.',
      capPort: 'Step 3: the client sends {cmd}: "connect to me, {ip}, port {calc}". That is a private address of its own network.',
      capPortHelper: 'Step 3: the helper in the router reads the control connection and rewrites PORT to {wire} ({ep}). It makes the entry {inside} ↔ {outside} in advance, for the connection the server will open.',
      capPortBlind: 'Step 3: the client sends {cmd}, but encrypted. The helper in the router cannot read it, so it neither rewrites it nor makes an entry.',
      capPasv: 'Step 3: the client sends PASV and the server replies {reply}: "I listen on {ip}, port {calc}". The client will open the data connection.',
      capDataPrivate: 'Step 4: on {list} the server opens the data connection from its port 20 to {to}. That private address is not reachable from the Internet, and even at {pub} the NAT has no entry for an inbound connection.',
      capDataHelper: 'Step 4: on {list} the server opens the data connection to {to}. The router finds the entry the helper made and forwards the connection to {inside}.',
      capDataPassive: 'Step 4: the client opens the data connection itself, to {to}. It is outbound like the control one: the router writes the entry {inside} ↔ {outside}, and the server\'s firewall lets it into the passive range.',
      capDataFirewall: 'Step 4: the client opens the data connection to {to} and the router writes the entry {inside} ↔ {outside}. But the server\'s firewall does not open the passive range {range}: the connection is dropped at the server.',
      capOk: 'Step 5: {r150}, the listing arrives on the data connection, {r226}. The control connection stays open; every further listing or transfer opens a new data connection.',
      capFailActive: 'Step 5: the server\'s attempt times out and it reports {r425}. The control connection works, but the directory listing never arrives. Passive mode or a helper in the router solves this.',
      capFailFtps: 'Step 5: the server\'s attempt times out and it reports {r425}; the listing never arrives. The encrypted session would work in passive mode: there the client opens both connections and no helper is needed.',
      capFailPassive: 'Step 5: the client\'s attempt times out; the listing never arrives. The problem is no longer the NAT at the client but the firewall at the server: it has to let inbound connections into its passive range.',
      explain: '<p>FTP uses two kinds of connection. The <b>control connection</b> goes to the server\'s port 21 and carries ' +
        'commands and replies. Every directory listing or file transfer opens a separate <b>data connection</b>. So FTP is ' +
        'not one connection.</p>' +
        '<p>In <b>active mode</b> the client sends <code>PORT h1,h2,h3,h4,p1,p2</code> with its address and a port ' +
        '(p1 × 256 + p2), and the <b>server opens</b> the data connection from its port 20. In <b>passive mode</b> the client ' +
        'sends <code>PASV</code>, the server replies <code>227</code> with its own address and port, and the <b>client ' +
        'opens</b> the connection.</p>' +
        '<p>A NAT router writes an entry when a connection goes out; an inbound connection without an entry is dropped. So ' +
        'active mode behind NAT fails twice over: <code>PORT</code> carries a private address that is not reachable from ' +
        'the Internet, and there is no entry for an inbound connection. Passive mode works because the data connection is ' +
        'outbound too. That does not make it more secure, only connectable.</p>' +
        '<p>An FTP helper in the router (an <b>application-level gateway</b>) reads the control connection, rewrites ' +
        '<code>PORT</code> to the outside address and makes the entry in advance. It cannot when the control connection is ' +
        'encrypted (FTPS): then it does not see what the command says.</p>' +
        '<p>Passive mode moves the problem to the server: its [[firewall]] has to let inbound connections into the passive ' +
        'port range. When "the [[=firewall]] blocks FTP", it usually blocks that second connection, not the login.</p>' +
        '<p>In plain FTP, <code>USER</code> and <code>PASS</code> travel in clear text. For IPv6 there are the commands ' +
        '<code>EPRT</code> and <code>EPSV</code>; SFTP is a separate protocol over SSH, not a version of FTP.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
