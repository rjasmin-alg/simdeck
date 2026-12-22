/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of websocket, in both languages (docs/sim-ui.md §9). Same keys in hr and en; the page looks
   them up with t(key). {name} is a placeholder, an array is plural forms (hr: 1 / 2–4 / 5+, en: 1 / other).
   [[term]] is a glossary term, [[=term]] a later mention; *word* is an English term in italics (the page's rich()),
   used for the pairs the glossary lacks: upgrade (nadogradnja protokola), persistent connection (trajna veza).
   Header fields, status lines, opcodes, bytes and payloads are data, drawn by the page with translate="no".
   cap_<event> are the captions of the model's events (sim.js), chk_<id> the server's checks, op_<n> the opcode words.
   The title and subtitle come from sim.json. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'WebSocket: lijevo poruke kao strelice, u sredini zadnja poruka kao tekst ili okvir, desno provjere poslužitelja i Accept, dolje usporedba s prozivanjem',

      // controls
      version: 'Inačica u zahtjevu',
      missingUpgrade: 'Zahtjev bez polja Upgrade',
      key: 'Ključ u zahtjevu',
      keyRfc: 'iz norme',
      keyOther: 'drugi',
      pollInterval: 'Razmak prozivanja',
      pollUnit: 's',
      btnPush: 'Poslužitelj šalje poruku',
      btnSend: 'Preglednik šalje poruku',

      // presets
      presetRfc: 'Rukovanje iz norme',
      presetRfcHint: 'Ključ dGhl…ZQ== daje Accept s3pP…xOo=, odgovor 101.',
      presetPush: 'Poslužitelj sam šalje',
      presetPushHint: 'Nakon 101 tri poruke u t = 1, 2 i 7 s, bez ijednog zahtjeva.',
      presetPing: 'Ping, pong, zatvaranje',
      presetPingHint: 'Ping i pong, pa zatvaranje kodom 1000 i odgovor na njega: TCP se zatvara.',
      presetVersion: 'Kriva inačica',
      presetVersionHint: 'Sec-WebSocket-Version: 8: poslužitelj odgovara 426 i kaže da zna 13.',
      presetPlain: 'Nije nadogradnja',
      presetPlainHint: 'Bez polja Upgrade: obična stranica 200, veza ostaje HTTP.',

      // legend
      legHttp: 'HTTP poruka (tekst)',
      legFrame: 'okvir (opcode)',
      legMask: 'maskiran: od preglednika',
      legWs: 'veza je WebSocket',
      legChanged: 'novo u ovom koraku',

      // connection band and lanes
      connTitle: 'TCP veza',
      connHttp: 'HTTP/1.1: zahtjev pa odgovor',
      connWs: 'WebSocket: okviri u oba smjera, bilo kada',
      connClosing: 'WebSocket: zatvaranje',
      connClosed: 'zatvorena',
      laneC: 'Preglednik',
      laneS: 'Poslužitelj',
      cardWaits: 'čeka odgovor',
      cardChecking: 'provjerava zahtjev',
      cardOpen: 'veza otvorena',
      cardHttp: 'veza ostaje HTTP',
      cardClosed: 'veza zatvorena',
      cardPort: 'priključak 80',

      // chart
      chartEmpty: 'Još ništa nije poslano. Korak 1: preglednik šalje zahtjev GET.',
      earlier: ['↑ još {n} raniji redak', '↑ još {n} ranija retka', '↑ još {n} ranijih redaka'],
      noteChecks: 'provjera i Accept',
      noteRefuse: 'inačica nije podržana',
      noteBad: 'neispravan zahtjev',
      noteClosed: 'TCP zatvoren',
      noUpgrade: 'bez Upgrade',

      // message card
      msgNext: 'Sljedeće: zahtjev preglednika',
      msgReq: 'Zahtjev preglednika',
      msgChecked: 'Zahtjev koji poslužitelj provjerava',
      msgResp: 'Odgovor poslužitelja',
      msgFrame: 'Okvir {n}',
      bandReqLine: 'redak zahtjeva',
      bandStatusLine: 'statusni redak',
      bandHeaders: 'polja zaglavlja',
      bandEmpty: 'prazan redak',
      bandBody: 'tijelo',
      noBody: 'nema tijela',
      afterBody: 'Nakon ovog odgovora ista veza nosi okvire, a ne HTTP poruke.',
      frFin: 'zadnji dio poruke',
      frOpcode: 'vrsta',
      frMask: 'maskiran',
      frMaskYes: 'da: od preglednika',
      frMaskNo: 'ne: od poslužitelja',
      frLen: 'duljina',
      frLenVal: ['{n} bajt', '{n} bajta', '{n} bajtova'],
      frKey: 'ključ maskiranja',
      frWire: 'na žici',
      frText: 'sadržaj',
      frUnmasked: 'nakon demaskiranja',
      frEmpty: 'prazan',
      frClose: '{code}: normalno zatvaranje',
      op_1: 'tekst',
      op_2: 'binarno',
      op_8: 'zatvaranje',
      op_9: 'ping',
      op_10: 'pong',

      // checks and accept
      chkTitle: 'Provjere poslužitelja',
      chkPending: 'Poslužitelj provjerava u koraku 2, redom; prva koja ne prođe odlučuje.',
      chk_method: 'GET i HTTP/1.1',
      chk_upgrade: 'Upgrade: websocket',
      chk_connection: 'Connection: Upgrade',
      chk_key: 'Sec-WebSocket-Key: 16 bajtova',
      chk_version: 'Sec-WebSocket-Version: 13',
      chkSkipped: 'nije provjereno',
      chkPlain: 'nema ga: običan GET',
      chkGot: 'stiglo: {v}',
      accTitle: 'Računanje Sec-WebSocket-Accept',
      accKey: 'ključ',
      accGuid: '+ fiksni niz',
      accSha: 'SHA-1, 20 bajtova',
      accB64: 'u base64',
      accNone: 'Računa se tek kad sve provjere prođu.',
      accRefused: 'Ne računa se: rukovanje je odbijeno.',
      accPlain: 'Ne računa se: nitko nije tražio WebSocket.',
      accClient: 'Preglednik računa isto iz svog ključa:',
      accMatch: 'jednako, veza je otvorena',
      accMismatch: 'različito: preglednik prekida vezu',

      // polling strip
      plTitle: 'Iste poruke poslužitelja: WebSocket i prozivanje svakih {i} s',
      plWs: 'WebSocket',
      plPoll: 'prozivanje',
      plNone: 'Još nema poruka poslužitelja. Usporedba počinje s prvom.',
      plNoWs: 'Veza je ostala HTTP: bez WebSocketa preglednik sazna nešto novo samo ako pita.',
      plClosed: 'Veza je zatvorena, a poslužitelj nije poslao nijednu poruku.',
      plReq: ['{n} zahtjev', '{n} zahtjeva', '{n} zahtjeva'],
      plEmpty: ['{n} prazan', '{n} prazna', '{n} praznih'],
      plWsSum: 'bez zahtjeva, čekanje 0 s',
      plPollSum: '{req} ({empty}), čekanje {waits} s',
      plAvg: 'Prosjek {avg} s; u prosjeku poruka čeka pola razmaka, {half} s.',
      plMsg: 'poruka',
      plAxis: 't (s)',

      // queueing (P, S)
      queued: 'U redu za sljedeći korak: {what}. Pritisni →.',
      queuedAfter: 'U redu iza rukovanja: {what}. Pritisni →.',
      queuedAfterPong: 'U redu iza ponga: {what}. Pritisni →.',
      dropped: ['{n} kasnija poruka iz reda je uklonjena.', 'Uklonjene su {n} kasnije poruke iz reda.', 'Uklonjeno je {n} kasnijih poruka iz reda.'],
      refused: 'Nije dodano: {why}',
      whatPush: 'poruka poslužitelja',
      whatSend: 'poruka preglednika',
      why_notUpgraded: 'veza je ostala HTTP, pa nema okvira; poslužitelj ne može slati sam.',
      why_closed: 'veza se zatvara; nakon zatvaranja nema novih okvira.',
      why_full: 'najviše 20 koraka po prikazu.',

      // captions
      cap_start: 'Preglednik želi razgovarati s {host} u oba smjera. Korak 1: šalje običan HTTP zahtjev, na vlastitoj TCP vezi prema istom priključku na kojem je i stranica.',
      cap_request: 'Preglednik šalje GET {target} s {upgrade} i {conn}: traži *upgrade* (nadogradnju protokola) ove veze na WebSocket. {key} je 16 slučajnih bajtova u base64.',
      cap_requestPlain: 'Ovaj zahtjev nema polja {upgrade}. Ostala su polja tu, ali bez njega preglednik ne traži promjenu protokola: ovo je običan GET.',
      'cap_validate-upgrade': 'Poslužitelj provjerava polja, sva su ispravna. Spaja ključ s fiksnim nizom 258EAFA5-…, računa SHA-1 i vraća ga u base64: {accept}. Time dokazuje da je razumio rukovanje, a ne tko je tko.',
      'cap_validate-version': 'Poslužitelj provjerava polja: inačicu {ver} ne podržava, zna samo 13. Prekida rukovanje i ništa ne računa.',
      'cap_validate-bad': 'Poslužitelj provjerava polja: {field} ne valja. Prekida rukovanje i ništa ne računa.',
      'cap_response-101': 'Poslužitelj spaja ključ s fiksnim nizom 258EAFA5-…, računa SHA-1 i vraća ga u base64: {accept}. Odgovor 101 znači da ista TCP veza od sada nosi okvire u oba smjera.',
      'cap_response-426': '{status} s {ver}: poslužitelj kaže koje inačice zna. Sve osim 101 znači da veza ostaje HTTP; preglednik može pokušati ponovno s 13.',
      'cap_response-400': '{status}: zahtjev nije ispravno rukovanje. Sve osim 101 znači da veza ostaje HTTP.',
      'cap_response-200': 'Bez polja Upgrade ovo je običan GET: poslužitelj šalje stranicu, {status}. Veza ostaje HTTP: da dozna nešto novo, preglednik mora ponovno pitati.',
      cap_push: 'Poslužitelj šalje poruku {n} u t = {t} s, a nitko ga nije pitao. Okvir od poslužitelja nije maskiran: {bytes} je već čitljiv tekst.',
      cap_send: 'Preglednik šalje okvir na istoj vezi, bez novog zahtjeva. Maskiran je ključem {mask} (u stvarnosti za svaki okvir nov, slučajan): bajtovi na žici ne izgledaju kao tekst.',
      cap_ping: 'Preglednik šalje ping (opcode {op}), maskiran kao svaki okvir preglednika. Na ping se odgovara pongom.',
      cap_pong: 'Poslužitelj odgovara pongom (opcode {op}) s istim sadržajem kao ping: veza je živa.',
      cap_close: 'Preglednik šalje okvir za zatvaranje (opcode {op}) s kodom {code}, normalno zatvaranje. Nakon njega više ne šalje podatke.',
      'cap_close-echo': 'Poslužitelj odgovara svojim okvirom za zatvaranje s istim kodom {code}. Obje strane su se složile, pa se zatvara i TCP veza.',

      explain:
        '<p>WebSocket je <em lang="en">persistent connection</em> (trajna veza) u oba smjera, ali ne počinje kao zaseban protokol. ' +
        'Počinje kao obična HTTP/1.1 razmjena, [[request and response]], na vlastitoj TCP vezi i istom priključku (80, ili 443 za ' +
        '<code>wss://</code> preko TLS-a). Zahtjev GET nosi polja <code>Upgrade: websocket</code> i ' +
        '<code>Connection: Upgrade</code>: preglednik traži <em lang="en">upgrade</em> (nadogradnju protokola).</p>' +
        '<p>To je [[handshake]]. Poslužitelj provjerava polja redom i prva provjera koja ne prođe odlučuje. ' +
        'Na krivu inačicu poslužitelj odgovara npr. s 426 Upgrade Required (ili 400) i popisom inačica koje zna. Bez polja Upgrade nitko ništa nije tražio, ' +
        'pa je to običan GET (neki poslužitelji tu odgovaraju 400). Sve osim 101 znači da veza ostaje HTTP.</p>' +
        '<p><code>Sec-WebSocket-Accept</code> je base64(SHA-1(ključ + 258EAFA5-E914-47DA-95CA-C5AB0DC85B11)). Nije ' +
        'sigurnosna provjera: dokazuje samo da je poslužitelj razumio rukovanje, a ne tko je tko. Za to služi TLS.</p>' +
        '<p>Nakon 101 ista veza nosi okvire. Rukovanje se odvija jednom, a onda obje strane šalju kad žele: ' +
        'poslužitelj ne mora čekati pitanje. Vrste: tekst 0x1, binarno 0x2, zatvaranje 0x8, ping 0x9, pong 0xA. ' +
        'Okviri od preglednika su maskirani 4-bajtnim ključem (XOR), od poslužitelja nisu. Zatvaranje: jedna strana ' +
        'šalje okvir za zatvaranje s kodom (1000 je normalno), druga odgovara istim, a onda se zatvara TCP.</p>' +
        '<p>Bez WebSocketa preglednik mora pitati: [[polling]]. Poruka koja nastane između dva pitanja čeka sljedeće, ' +
        'u prosjeku pola razmaka (pojednostavnjenje: poruke stižu jednoliko). Kraći razmak znači manje čekanja, ali ' +
        'više zahtjeva, većinom praznih.</p>' +
        '<p>Izvan teme: proširenja i potprotokoli, sažimanje, WebSocket preko HTTP/2, dijeljenje poruke na više okvira.</p>'
    },

    en: {
      stage: 'WebSocket: on the left the messages as arrows, in the middle the last message as text or a frame, on the right the server\'s checks and the accept value, at the bottom the comparison with polling',

      // controls
      version: 'Version in the request',
      missingUpgrade: 'Request without Upgrade',
      key: 'Key in the request',
      keyRfc: 'from the standard',
      keyOther: 'another',
      pollInterval: 'Polling interval',
      pollUnit: 's',
      btnPush: 'Server sends a message',
      btnSend: 'Browser sends a message',

      // presets
      presetRfc: 'The standard\'s handshake',
      presetRfcHint: 'Key dGhl…ZQ== gives accept s3pP…xOo=, response 101.',
      presetPush: 'The server sends unasked',
      presetPushHint: 'After 101, three messages at t = 1, 2 and 7 s, without a single request.',
      presetPing: 'Ping, pong, close',
      presetPingHint: 'A ping and its pong, then a close with code 1000 and the answer to it: TCP closes.',
      presetVersion: 'Wrong version',
      presetVersionHint: 'Sec-WebSocket-Version: 8: the server answers 426 and says it knows 13.',
      presetPlain: 'Not an upgrade',
      presetPlainHint: 'No Upgrade field: an ordinary 200 page, the connection stays HTTP.',

      // legend
      legHttp: 'HTTP message (text)',
      legFrame: 'frame (opcode)',
      legMask: 'masked: from the browser',
      legWs: 'connection is WebSocket',
      legChanged: 'new in this step',

      // connection band and lanes
      connTitle: 'TCP connection',
      connHttp: 'HTTP/1.1: a request, then a response',
      connWs: 'WebSocket: frames both ways, at any time',
      connClosing: 'WebSocket: closing',
      connClosed: 'closed',
      laneC: 'Browser',
      laneS: 'Server',
      cardWaits: 'waiting for the response',
      cardChecking: 'checking the request',
      cardOpen: 'connection open',
      cardHttp: 'connection stays HTTP',
      cardClosed: 'connection closed',
      cardPort: 'port 80',

      // chart
      chartEmpty: 'Nothing sent yet. Step 1: the browser sends a GET request.',
      earlier: ['↑ {n} earlier row', '↑ {n} earlier rows'],
      noteChecks: 'checks and accept',
      noteRefuse: 'version not supported',
      noteBad: 'bad request',
      noteClosed: 'TCP closed',
      noUpgrade: 'no Upgrade',

      // message card
      msgNext: 'Next: the browser\'s request',
      msgReq: 'The browser\'s request',
      msgChecked: 'The request the server checks',
      msgResp: 'The server\'s response',
      msgFrame: 'Frame {n}',
      bandReqLine: 'request line',
      bandStatusLine: 'status line',
      bandHeaders: 'header fields',
      bandEmpty: 'empty line',
      bandBody: 'body',
      noBody: 'no body',
      afterBody: 'After this response the same connection carries frames, not HTTP messages.',
      frFin: 'last part of the message',
      frOpcode: 'kind',
      frMask: 'masked',
      frMaskYes: 'yes: from the browser',
      frMaskNo: 'no: from the server',
      frLen: 'length',
      frLenVal: ['{n} byte', '{n} bytes'],
      frKey: 'masking key',
      frWire: 'on the wire',
      frText: 'payload',
      frUnmasked: 'after unmasking',
      frEmpty: 'empty',
      frClose: '{code}: normal closure',
      op_1: 'text',
      op_2: 'binary',
      op_8: 'close',
      op_9: 'ping',
      op_10: 'pong',

      // checks and accept
      chkTitle: 'The server\'s checks',
      chkPending: 'The server checks in step 2, in order; the first that fails decides.',
      chk_method: 'GET and HTTP/1.1',
      chk_upgrade: 'Upgrade: websocket',
      chk_connection: 'Connection: Upgrade',
      chk_key: 'Sec-WebSocket-Key: 16 bytes',
      chk_version: 'Sec-WebSocket-Version: 13',
      chkSkipped: 'not checked',
      chkPlain: 'missing: an ordinary GET',
      chkGot: 'received: {v}',
      accTitle: 'Computing Sec-WebSocket-Accept',
      accKey: 'key',
      accGuid: '+ fixed string',
      accSha: 'SHA-1, 20 bytes',
      accB64: 'in base64',
      accNone: 'Computed only when every check passes.',
      accRefused: 'Not computed: the handshake was refused.',
      accPlain: 'Not computed: nobody asked for WebSocket.',
      accClient: 'The browser computes the same from its own key:',
      accMatch: 'equal, the connection is open',
      accMismatch: 'different: the browser fails the connection',

      // polling strip
      plTitle: 'The same server messages: WebSocket and polling every {i} s',
      plWs: 'WebSocket',
      plPoll: 'polling',
      plNone: 'No server messages yet. The comparison starts with the first one.',
      plNoWs: 'The connection stayed HTTP: without WebSocket the browser learns news only by asking.',
      plClosed: 'The connection is closed and the server sent no message.',
      plReq: ['{n} request', '{n} requests'],
      plEmpty: ['{n} empty', '{n} empty'],
      plWsSum: 'no requests, wait 0 s',
      plPollSum: '{req} ({empty}), wait {waits} s',
      plAvg: 'Mean {avg} s; on average a message waits half the interval, {half} s.',
      plMsg: 'message',
      plAxis: 't (s)',

      // queueing (P, S)
      queued: 'Queued for the next step: {what}. Press →.',
      queuedAfter: 'Queued after the handshake: {what}. Press →.',
      queuedAfterPong: 'Queued after the pong: {what}. Press →.',
      dropped: ['{n} later queued message was removed.', '{n} later queued messages were removed.'],
      refused: 'Not added: {why}',
      whatPush: 'a server message',
      whatSend: 'a browser message',
      why_notUpgraded: 'the connection stayed HTTP, so there are no frames; the server cannot send on its own.',
      why_closed: 'the connection is closing; no new frames after a close.',
      why_full: 'at most 20 steps per run.',

      // captions
      cap_start: 'The browser wants a two-way conversation with {host}. Step 1: it sends an ordinary HTTP request, on a TCP connection of its own, to the same port the page uses.',
      cap_request: 'The browser sends GET {target} with {upgrade} and {conn}: it asks to upgrade this connection to WebSocket. {key} is 16 random bytes in base64.',
      cap_requestPlain: 'This request has no {upgrade} field. The other fields are there, but without it the browser is not asking to switch protocols: this is an ordinary GET.',
      'cap_validate-upgrade': 'The server checks the fields; all are valid. It appends the fixed string 258EAFA5-… to the key, takes SHA-1 and returns it in base64: {accept}. This proves it understood the handshake, not who anyone is.',
      'cap_validate-version': 'The server checks the fields: it does not support version {ver}, it knows only 13. It aborts the handshake and computes nothing.',
      'cap_validate-bad': 'The server checks the fields: {field} is wrong. It aborts the handshake and computes nothing.',
      'cap_response-101': 'The server appends the fixed string 258EAFA5-… to the key, takes SHA-1 and returns it in base64: {accept}. The 101 response means the same TCP connection now carries frames both ways.',
      'cap_response-426': '{status} with {ver}: the server says which versions it knows. Anything but 101 means the connection stays HTTP; the browser may try again with 13.',
      'cap_response-400': '{status}: the request is not a valid handshake. Anything but 101 means the connection stays HTTP.',
      'cap_response-200': 'Without Upgrade this is an ordinary GET: the server sends the page, {status}. The connection stays HTTP: to learn anything new, the browser must ask again.',
      cap_push: 'The server sends message {n} at t = {t} s, without being asked. A frame from the server is not masked: {bytes} is already readable text.',
      cap_send: 'The browser sends a frame on the same connection, with no new request. It is masked with the key {mask} (in reality a new random key for each frame): the bytes on the wire do not look like text.',
      cap_ping: 'The browser sends a ping (opcode {op}), masked like every browser frame. A ping is answered with a pong.',
      cap_pong: 'The server answers with a pong (opcode {op}) carrying the same payload as the ping: the connection is alive.',
      cap_close: 'The browser sends a close frame (opcode {op}) with code {code}, normal closure. After it, it sends no more data.',
      'cap_close-echo': 'The server answers with its own close frame and the same code {code}. Both sides agreed, so the TCP connection closes too.',

      explain:
        '<p>A WebSocket is a persistent connection both ways, but it does not start as a separate protocol. It starts ' +
        'as an ordinary HTTP/1.1 [[request and response]] on a TCP connection of its own and the same port (80, or 443 ' +
        'for <code>wss://</code> over TLS). The GET carries <code>Upgrade: websocket</code> and ' +
        '<code>Connection: Upgrade</code>: the browser asks for an upgrade.</p>' +
        '<p>This is the [[handshake]]. The server checks the fields in order, and the first check that fails decides. ' +
        'To a wrong version the server answers e.g. 426 Upgrade Required (or 400) with the list of versions it knows. Without Upgrade nobody asked ' +
        'for anything, so it is an ordinary GET (some servers answer 400 here). Anything but 101 means the connection ' +
        'stays HTTP.</p>' +
        '<p><code>Sec-WebSocket-Accept</code> is base64(SHA-1(key + 258EAFA5-E914-47DA-95CA-C5AB0DC85B11)). It is not a ' +
        'security check: it only proves that the server understood the handshake, not who anyone is. TLS does that.</p>' +
        '<p>After 101 the same connection carries frames. The handshake happens once; then either side sends ' +
        'whenever it wants: the server does not wait to be asked. Kinds: text 0x1, binary 0x2, close 0x8, ping 0x9, ' +
        'pong 0xA. Frames from the browser are masked with a 4-byte key (XOR), frames from the server are not. Closing: ' +
        'one side sends a close frame with a code (1000 is normal), the other answers with the same, then TCP closes.</p>' +
        '<p>Without WebSocket the browser has to ask: [[polling]]. A message that appears between two polls waits for ' +
        'the next one, on average half the interval (a simplification: messages arrive evenly). A shorter interval ' +
        'means less waiting but more requests, most of them empty.</p>' +
        '<p>Out of scope: extensions and subprotocols, compression, WebSocket over HTTP/2, splitting a message into ' +
        'several frames.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings;
  else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
