/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of smtp-dialogue, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page
   looks them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other).
   [[term]] is a glossary term, [[=term]] a later mention; *word* is an English term in italics (the page's rich()).
   SMTP commands, reply lines, addresses and host names are data, drawn by the page with translate="no". Terms follow
   UL ch20: omotnica poruke, prosljeđivanje, sposobnost, transakcija, otvoreni relej; "kod odgovora" for reply code.
   cap_<event> are the captions of the model's events (sim.js), ph_<phase> the server badge's words.
   The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'SMTP sjednica: lijevo naredbe i odgovori kao strelice, desno prijepis redak po redak, kod odgovora i omotnica',

      // controls
      menuTitle: 'Sljedeća naredba klijenta',
      btnLetter: 'pismo i .',
      whyClosed: 'Veza je zatvorena: nakon QUIT poslužitelj više ništa ne čita.',
      whyInData: 'Unutar DATA sve je tekst pisma, sve do retka sa samom točkom.',
      whyNotData: 'Pismo s točkom šalje se tek kad poslužitelj odgovori 354.',
      whyFull: 'Najviše 20 koraka po prikazu.',
      refused: 'Nije stavljeno u red: {why}',
      queued: 'U redu za sljedeći korak: {cmd}. Pritisni →.',
      queuedAfterConnect: 'U redu iza spajanja i pozdrava: {cmd}. Pritisni →.',
      sender: 'Domena pošiljatelja (MAIL FROM)',
      senderOwn: 'lab.example',
      senderForeign: 'drugdje.example',
      clientTrusted: 'Klijent u ovlaštenim mrežama',
      clientTrustedHint: 'Poslužitelj vjeruje cijelom segmentu 192.168.180.0/24, a ne samo sebi.',
      relayPolicy: 'Neovlašteno prosljeđivanje',
      policyDefer: 'odgodi (4xx)',
      policyReject: 'odbij (5xx)',

      // presets
      presetEnvelope: 'Samo omotnica',
      presetEnvelopeHint: 'UL, 20. poglavlje: EHLO, MAIL, RCPT i QUIT, bez DATA, pa nema ni poruke.',
      presetRelay: 'Prosljeđivanje odbijeno',
      presetRelayHint: 'UL, 20. poglavlje: tuđi pošiljatelj prolazi, vanjski primatelj dobiva 454.',
      presetFull: 'Cijela poruka',
      presetFullHint: 'Kao „Samo omotnica”, pa DATA, 354, pismo i točka: 250 i oznaka u redu čekanja.',
      presetOrder: 'Krivi redoslijed',
      presetOrderHint: 'RCPT TO prije MAIL FROM: 503, loš slijed naredbi.',
      presetReject: 'Trajno odbijanje',
      presetRejectHint: 'Isto kao 454, ali poslužitelj odbija trajno: 554.',

      // legend
      legLines: '> klijent, < poslužitelj',
      leg2: '2xx gotovo',
      leg3: '3xx pošalji još',
      leg4: '4xx privremeno',
      leg5: '5xx trajno',
      legChanged: 'novo u ovom koraku',

      // lanes
      laneC: 'Klijent',
      laneS: 'Poslužitelj',
      trustedYes: 'u ovlaštenoj mreži',
      trustedNo: 'nije u ovlaštenoj mreži',
      badge: 'Stanje sjednice',
      ph_connected: 'spojen',
      ph_greeted: 'pozdravljen',
      ph_mail: 'MAIL',
      ph_rcpt: 'RCPT',
      ph_data: 'DATA',
      ph_done: 'zatvoreno',
      phNone: 'nema veze',

      // chart
      chartEmpty: 'Još nema veze. Korak 1: klijent se spaja na port 25.',
      earlier: ['↑ još {n} raniji redak', '↑ još {n} ranija retka', '↑ još {n} ranijih redaka'],
      connect: 'spajanje',
      lines: ['{n} redak', '{n} retka', '{n} redaka'],
      letterChip: 'pismo',
      reClosed: 'veza zatvorena',
      reDataLine: 'tekst pisma',

      // transcript
      trTitle: 'Prijepis',
      trEarlier: ['↑ još {n} raniji redak', '↑ još {n} ranija retka', '↑ još {n} ranijih redaka'],
      trNext: 'sljedeće',
      trConnect: '(spajanje na port 25)',
      mailSubject: 'proba',
      mailBody: 'proba iz simulatora',

      // reply code card
      rcTitle: 'Kod odgovora',
      rcNone: 'Još nema odgovora.',
      rcFirst: 'Prva znamenka',
      cls2: 'u redu, nastavi',
      cls3: 'pošalji još: podatke',
      cls4: 'privremeno: pokušaj kasnije',
      cls5: 'trajno: odustani',
      rcEnh: 'Prošireni kod',
      rcNoEnh: 'nema ga (pozdrav, HELO/EHLO, 354)',
      subj0: 'ostalo',
      subj1: 'adresa',
      subj5: 'protokol',
      subj7: 'sigurnost i pravila',
      det_0_0: 'bez pobliže oznake',
      det_1_0: 'ostalo o adresi',
      det_1_5: 'odredišna adresa valjana',
      det_5_1: 'neispravna naredba',
      det_5_2: 'sintaksna pogreška',
      det_7_1: 'dostava nije dopuštena',
      act2: 'Klijent nastavlja sa sljedećom naredbom.',
      act3: 'Klijent šalje pismo i završava ga retkom s točkom.',
      act4: 'Poslužitelj pošiljatelja zadržava poruku i pokušava ponovno, danima.',
      act5: 'Poslužitelj pošiljatelja odustaje i javlja pošiljatelju.',
      actProto: 'Pogreška u naredbi ili njezinu redoslijedu: veza ostaje otvorena, a klijent šalje ispravnu naredbu.',
      actClosed: 'Poslužitelj zatvara vezu; sjednica je gotova.',

      // envelope card
      envTitle: 'Omotnica: MAIL FROM, RCPT TO',
      letterTitle: 'Pismo: poslano nakon DATA',
      envEmptyFrom: 'još nije poslan',
      envEmptyTo: 'još nijedan',
      refusedTag: 'odbijen',
      letterNone: 'Pismo još nije poslano.',
      letterPrev: 'Prethodno pismo, već u redu čekanja',
      letterNote: 'From: i To: dio su teksta pisma, ne omotnice.',
      queuedAs: 'u redu čekanja kao {id}',

      // captions
      cap_start: 'Klijent {c} spojit će se na port 25 poslužitelja {s} i tipkati naredbe ručno, bez poštanskog klijenta. To se radi samo s vlastitim poslužiteljem na izoliranom segmentu.',
      cap_greeting: 'Poslužitelj govori prvi: {line}. Klijent još nije rekao ni tko je.',
      cap_ehlo: '{cmd} dobiva višeredni odgovor 250. Crtica iza koda ({dash}) znači da slijedi još redaka, razmak ({last}) da je to zadnji. Prvi redak je ime poslužitelja, ostali su popis njegovih sposobnosti, među njima i STARTTLS.',
      cap_helo: '{cmd} dobiva jedan redak 250, bez popisa sposobnosti. To je starija naredba; EHLO uz pozdrav pita i što poslužitelj nudi.',
      'cap_mail-ok': '{cmd} dobiva {line}. Nitko nije provjerio smije li klijent slati u ime {from}: protokol to ne traži.',
      'cap_not-greeted': '{cmd} prije HELO/EHLO dobiva {line}. Klijent se mora najprije predstaviti.',
      'cap_nested-mail': 'Drugi MAIL FROM usred transakcije dobiva {line}. Nova transakcija počinje tek nakon točke, RSET-a ili novog EHLO.',
      'cap_rcpt-no-mail': '{cmd} prije MAIL FROM dobiva {line}: loš slijed naredbi. Transakcija počinje s MAIL FROM, a primatelji dolaze tek iza njega.',
      'cap_rcpt-local': '{cmd} dobiva {line}. {dom} je domena ovog poslužitelja, pa poruku dostavlja sam i ne mora je nositi dalje.',
      'cap_rcpt-trusted': '{cmd} dobiva {line}. Primatelj je izvan {dom}, ali klijent {ip} je u ovlaštenoj mreži, pa mu poslužitelj nosi poštu dalje.',
      'cap_rcpt-auth': '{cmd} dobiva {line}: klijent se prijavio, pa smije slati bilo kamo.',
      'cap_rcpt-defer': '{cmd} dobiva {line}. Pošiljatelja nitko nije provjerio; odbijen je primatelj, i to privremeno (4xx).',
      'cap_rcpt-reject': '{cmd} dobiva {line}. Isto odbijanje, ali trajno (5xx): poslužitelj pošiljatelja odmah odustaje, a nakon 454 pokušavao bi danima.',
      'cap_data-no-mail': 'DATA bez MAIL FROM dobiva {line}. Nema transakcije kojoj bi pismo pripadalo.',
      'cap_data-no-rcpt': 'DATA bez prihvaćenog primatelja dobiva {line}. Odbijeni RCPT TO ne računa se; neki poslužitelji tu odgovaraju 554 „nema valjanih primatelja”.',
      'cap_data-ok': 'DATA dobiva {line}: kod 3xx znači „pošalji još”. Sve do retka sa samom točkom poslužitelj čita tekst pisma.',
      'cap_data-line': 'Unutar DATA i {cmd} je samo redak pisma. Poslužitelj ne odgovara dok ne stigne redak s točkom.',
      cap_queued: 'Pismo (zaglavlje, prazan redak, tijelo) i redak s točkom. Točka potvrđuje transakciju: {line}. From: i To: u pismu samo su tekst; poruka ide prema omotnici.',
      'cap_dot-outside': 'Točka izvan DATA nije naredba: {line}.',
      cap_quit: 'QUIT dobiva {line} i poslužitelj zatvara vezu.',
      cap_closed: '{cmd} nema kamo: veza je zatvorena nakon QUIT i nitko ne odgovara.',

      explain: '<p>SMTP je razgovor u kojem poslužitelj odgovara na svaku naredbu. Najprije pozdrav 220, zatim <code>EHLO</code>, na koji poslužitelj odgovara svojim imenom i popisom u kojem je svaki sljedeći redak jedna [[capability]]. Svi retci odgovora osim zadnjeg imaju crticu iza koda. Slijedi [[transaction]] u tri koraka: <code>MAIL FROM</code>, jedan ili više <code>RCPT TO</code> i <code>DATA</code>. Pismo završava retkom sa samom točkom, koja potvrđuje transakciju. <code>MAIL FROM</code> i <code>RCPT TO</code> zajedno su [[envelope]]; <code>From:</code> i <code>To:</code> koje čitatelj vidi samo su tekst pisma.</p>'
        + '<p><em lang="en">Reply code</em> (kod odgovora) čita se po prvoj znamenki: 2 u redu, 3 pošalji još, 4 privremeno, 5 trajno. Nakon 4xx poslužitelj pošiljatelja poruku zadržava i pokušava ponovno danima; nakon 5xx odustaje i javlja pošiljatelju. Prošireni kod (npr. <code>4.7.1</code>) dodaje predmet: 1 adresa, 5 protokol, 7 sigurnost i pravila.</p>'
        + '<p>Na <code>RCPT TO</code>, a ne na pošiljatelju, odlučuje se je li dopušteno [[relay]]: primatelj u vlastitoj domeni uvijek prolazi, vanjski samo za klijenta iz ovlaštene mreže ili prijavljenog klijenta. Ostale ovaj poslužitelj zadano odgađa (454), iako RFC 5321 za odbijanje iz razloga politike preporučuje 550. Poslužitelj koji bi nosio svačiju poštu bilo kamo je <em lang="en">open relay</em> (otvoreni relej).</p>'
        + '<p>Izvan teme: prijava (AUTH), pregovor STARTTLS, PIPELINING i CHUNKING; ovdje se vide samo kao retci popisa sposobnosti.</p>'
    },

    en: {
      stage: 'SMTP session: left the commands and replies as arrows, right the transcript line by line, the reply code and the envelope',

      // controls
      menuTitle: "Client's next command",
      btnLetter: 'letter and .',
      whyClosed: 'The connection is closed: after QUIT the server reads nothing more.',
      whyInData: 'Inside DATA everything is letter text, up to the line with a lone dot.',
      whyNotData: 'The letter and its dot go only after the server says 354.',
      whyFull: 'At most 20 steps per demo.',
      refused: 'Not queued: {why}',
      queued: 'Queued for the next step: {cmd}. Press →.',
      queuedAfterConnect: 'Queued after the connection and the greeting: {cmd}. Press →.',
      sender: 'Sender domain (MAIL FROM)',
      senderOwn: 'lab.example',
      senderForeign: 'drugdje.example',
      clientTrusted: 'Client in the trusted networks',
      clientTrustedHint: 'The server trusts the whole segment 192.168.180.0/24, not only itself.',
      relayPolicy: 'Unauthorised relaying',
      policyDefer: 'defer (4xx)',
      policyReject: 'reject (5xx)',

      // presets
      presetEnvelope: 'Envelope only',
      presetEnvelopeHint: 'UL chapter 20: EHLO, MAIL, RCPT and QUIT, no DATA, so no message.',
      presetRelay: 'Relay denied',
      presetRelayHint: 'UL chapter 20: a foreign sender passes, an outside recipient gets 454.',
      presetFull: 'Whole message',
      presetFullHint: 'As “Envelope only”, then DATA, 354, the letter and the dot: 250 and a queue id.',
      presetOrder: 'Out of order',
      presetOrderHint: 'RCPT TO before MAIL FROM: 503, bad sequence of commands.',
      presetReject: 'Reject, not defer',
      presetRejectHint: 'The same as 454, but the server refuses for good: 554.',

      // legend
      legLines: '> client, < server',
      leg2: '2xx done',
      leg3: '3xx send more',
      leg4: '4xx temporary',
      leg5: '5xx permanent',
      legChanged: 'new in this step',

      // lanes
      laneC: 'Client',
      laneS: 'Server',
      trustedYes: 'in a trusted network',
      trustedNo: 'not in a trusted network',
      badge: 'Session state',
      ph_connected: 'connected',
      ph_greeted: 'greeted',
      ph_mail: 'MAIL',
      ph_rcpt: 'RCPT',
      ph_data: 'DATA',
      ph_done: 'closed',
      phNone: 'no connection',

      // chart
      chartEmpty: 'No connection yet. Step 1: the client connects to port 25.',
      earlier: ['↑ {n} earlier row', '↑ {n} earlier rows'],
      connect: 'connect',
      lines: ['{n} line', '{n} lines'],
      letterChip: 'letter',
      reClosed: 'connection closed',
      reDataLine: 'letter text',

      // transcript
      trTitle: 'Transcript',
      trEarlier: ['↑ {n} earlier line', '↑ {n} earlier lines'],
      trNext: 'next',
      trConnect: '(connect to port 25)',
      mailSubject: 'test',
      mailBody: 'a test from the simulator',

      // reply code card
      rcTitle: 'Reply code',
      rcNone: 'No reply yet.',
      rcFirst: 'First digit',
      cls2: 'fine, go on',
      cls3: 'send more: the data',
      cls4: 'temporary: try later',
      cls5: 'permanent: give up',
      rcEnh: 'Enhanced code',
      rcNoEnh: 'none (greeting, HELO/EHLO, 354)',
      subj0: 'other',
      subj1: 'address',
      subj5: 'protocol',
      subj7: 'security and policy',
      det_0_0: 'no further detail',
      det_1_0: 'other address status',
      det_1_5: 'destination address valid',
      det_5_1: 'invalid command',
      det_5_2: 'syntax error',
      det_7_1: 'delivery not authorised',
      act2: 'The client goes on with its next command.',
      act3: 'The client sends the letter and ends it with a line holding a dot.',
      act4: "The sender's server keeps the message and tries again, for days.",
      act5: "The sender's server gives up and tells the sender.",
      actProto: 'An error in the command or its order: the connection stays open and the client sends the right command.',
      actClosed: 'The server closes the connection; the session is over.',

      // envelope card
      envTitle: 'Envelope: MAIL FROM, RCPT TO',
      letterTitle: 'Letter: sent after DATA',
      envEmptyFrom: 'not sent yet',
      envEmptyTo: 'none yet',
      refusedTag: 'refused',
      letterNone: 'No letter sent yet.',
      letterPrev: 'The previous letter, already queued',
      letterNote: 'From: and To: are text of the letter, not the envelope.',
      queuedAs: 'queued as {id}',

      // captions
      cap_start: 'Client {c} will connect to port 25 of server {s} and type the commands by hand, without a mail client. Do this only with your own server on an isolated segment.',
      cap_greeting: 'The server speaks first: {line}. The client has not even said who it is yet.',
      cap_ehlo: '{cmd} gets a multi-line 250 reply. A hyphen after the code ({dash}) means more lines follow, a space ({last}) marks the last one. The first line is the server\'s name, the others list its capabilities, STARTTLS among them.',
      cap_helo: '{cmd} gets one 250 line, with no list of capabilities. It is the older command; EHLO also asks what the server offers.',
      'cap_mail-ok': '{cmd} gets {line}. Nobody checked whether the client may send as {from}: the protocol does not ask.',
      'cap_not-greeted': '{cmd} before HELO/EHLO gets {line}. The client has to introduce itself first.',
      'cap_nested-mail': 'A second MAIL FROM inside a transaction gets {line}. A new transaction starts only after the dot, RSET or a new EHLO.',
      'cap_rcpt-no-mail': '{cmd} before MAIL FROM gets {line}: bad sequence of commands. A transaction starts with MAIL FROM, and recipients come after it.',
      'cap_rcpt-local': '{cmd} gets {line}. {dom} is this server\'s own domain, so it delivers the message itself and need not carry it on.',
      'cap_rcpt-trusted': '{cmd} gets {line}. The recipient is outside {dom}, but client {ip} is in a trusted network, so the server carries its mail on.',
      'cap_rcpt-auth': '{cmd} gets {line}: the client logged in, so it may send anywhere.',
      'cap_rcpt-defer': '{cmd} gets {line}. Nobody checked the sender; the recipient is refused, and only temporarily (4xx).',
      'cap_rcpt-reject': '{cmd} gets {line}. The same refusal, but permanent (5xx): the sender\'s server gives up at once, where after 454 it would retry for days.',
      'cap_data-no-mail': 'DATA without MAIL FROM gets {line}. There is no transaction for a letter to belong to.',
      'cap_data-no-rcpt': 'DATA without an accepted recipient gets {line}. A refused RCPT TO does not count; some servers answer 554 "no valid recipients" here.',
      'cap_data-ok': 'DATA gets {line}: a 3xx code means "send more". Up to the line holding only a dot, the server reads letter text.',
      'cap_data-line': 'Inside DATA, {cmd} too is just a line of the letter. The server does not answer until the dot arrives.',
      cap_queued: 'The letter (header, empty line, body) and the line with the dot. The dot confirms the transaction: {line}. From: and To: in the letter are only text; the message goes by the envelope.',
      'cap_dot-outside': 'A dot outside DATA is not a command: {line}.',
      cap_quit: 'QUIT gets {line} and the server closes the connection.',
      cap_closed: '{cmd} goes nowhere: the connection closed after QUIT and nobody answers.',

      explain: '<p>SMTP is a dialogue in which the server answers every command: first the 220 greeting, then <code>EHLO</code>, which the server answers with its name and a list in which each further line is one [[capability]]; every line of the reply but the last has a hyphen after the code. Then comes a [[transaction]] in three steps: <code>MAIL FROM</code>, one or more <code>RCPT TO</code>, and <code>DATA</code>. The letter ends with a line holding only a dot, which confirms the transaction. <code>MAIL FROM</code> and <code>RCPT TO</code> are the [[envelope]]; the <code>From:</code> and <code>To:</code> the reader sees are only text of the letter.</p>'
        + '<p>A <em>reply code</em> is read by its first digit: 2 fine, 3 send more, 4 temporary, 5 permanent. After a 4xx the sender\'s server keeps the message and retries for days; after a 5xx it gives up and tells the sender. The enhanced code (e.g. <code>4.7.1</code>) adds a subject: 1 address, 5 protocol, 7 security and policy.</p>'
        + '<p>The [[relay]] decision is made at <code>RCPT TO</code>, not on the sender: a recipient in the server\'s own domain always passes, an outside one only for a client in a trusted network or one that logged in. This server defers the rest by default (454), although RFC 5321 recommends 550 for a policy refusal. A server that would carry anyone\'s mail anywhere is an <em>open relay</em>.</p>'
        + '<p>Out of scope: login (AUTH), STARTTLS negotiation, PIPELINING and CHUNKING; here they appear only as lines of the capability list.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
