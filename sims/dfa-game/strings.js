/* SPDX-License-Identifier: AGPL-3.0-or-later
   Every visible string of dfa-game, in both languages (docs/sim-ui.md §9). Croatian is the original
   (single-page-labs/dfa-classroom-game.html: its headings, labels, log lines and messages); English is written for
   simdeck. Log lines are stored in the game as event codes (sim.js) and worded here, so a player who reads the page in
   the other language sees the same log in theirs. Names, state names, symbols, words and the room are data: the page
   puts them in translate="no" elements. ev_* are log lines, why_* refusals, reason_* why a word was rejected,
   note_* local messages in the caption, act_* the moves, opt_* the task types. */
(function (root) {
  'use strict';

  var strings = {
    hr: {
      stage: 'Automat koji razred gradi: dijagram stanja, zadatak, runda, igrači, testovi i dnevnik',
      legendState: 'stanje (krug)',
      legendStart: 'početno stanje (strelica start)',
      legendAccept: 'prihvatljivo stanje (dvostruki krug)',
      start: 'start',

      sessionTitle: 'Sesija',
      mode: 'Otvori ovu stranicu u više kartica istog preglednika: jednu kao presenter, ostale kao igrače u istoj sobi.',
      room: 'Soba',
      myName: 'Moje ime',
      defaultName: 'Igrač',
      defaultPresenter: 'Presenter',
      joinPresenter: 'Uđi kao presenter',
      joinPlayer: 'Uđi kao igrač',
      role: 'Uloga',
      identity: 'Identitet',
      roleNone: 'nije spojeno',
      rolePresenter: 'presenter',
      rolePlayer: 'igrač',

      presenterTitle: 'Presenter',
      newGame: 'Nova igra',
      taskType: 'Tip zadatka',
      opt_exact: 'Prihvati točno riječ',
      opt_ends: 'Završava s riječju',
      opt_contains: 'Sadrži riječ',
      opt_evenSymbol: 'Paran broj simbola',
      target: 'Ciljna riječ / simbol',
      playerCount: 'Očekivani broj igrača',
      alphabet: 'Abeceda',
      startGame: 'Pokreni / resetiraj igru',
      validate: 'Validiraj',
      layout: 'Automatski raspored',
      clear: 'Očisti automat',
      confirmClear: 'Očistiti trenutni automat?',
      exportTitle: 'Izvoz / uvoz stanja',
      export: 'Izvezi',
      import: 'Uvezi',
      jsonPlaceholder: 'Ovdje ide JSON stanja igre.',

      task: 'Zadatak',
      taskExact: 'Konstruiraj DFA koji prihvaća točno riječ {target}.',
      taskEnds: 'Konstruiraj DFA koji prihvaća sve riječi koje završavaju s {target}.',
      taskContains: 'Konstruiraj DFA koji prihvaća sve riječi koje sadrže podniz {target}.',
      taskEvenSymbol: 'Konstruiraj DFA koji prihvaća riječi s parnim brojem pojavljivanja simbola {target}.',
      notStartedYet: 'Igra još nije pokrenuta: presenter je pokreće u grupi Nova igra.',
      emptyAlphabet: 'prazno',
      round: 'Runda',
      progress: 'Odigrano',
      validation: 'Validacija',
      counter: 'Protuprimjer',
      notRun: 'nije pokrenuto',
      pass: 'PROLAZI',
      fail: 'NE PROLAZI',
      none: 'nema',
      emptyWord: 'ε',
      players: 'Igrači',
      done: 'gotov',
      waiting: 'čeka',
      me: '(ja)',
      asPresenter: '{name} (presenter)',
      noPlayers: 'Nema spojenih igrača.',
      tests: 'Testovi',
      colWord: 'riječ',
      colExpected: 'treba',
      colActual: 'automat',
      yes: 'da',
      no: 'ne',
      moreTests: ['… i još {n} riječ', '… i još {n} riječi', '… i još {n} riječi'],
      log: 'Dnevnik',
      noStates: 'Dodaj prvo stanje.',

      moveTitle: 'Potez',
      turnConnect: 'Spoji se kao igrač ili presenter.',
      turnNotStarted: 'Igra nije pokrenuta.',
      turnDone: 'Tvoj potez za ovu rundu je predan. Čekaju se ostali.',
      turnOpen: 'Možeš predati jedan potez u ovoj rundi.',
      action: 'Akcija',
      act_ADD_STATE: 'Dodaj stanje',
      act_ADD_SYMBOL: 'Dodaj simbol',
      act_ADD_TRANSITION: 'Dodaj prijelaz',
      act_SET_START: 'Postavi početno stanje',
      act_TOGGLE_ACCEPT: 'Uključi/isključi prihvatljivo stanje',
      act_REMOVE_STATE: 'Ukloni stanje',
      act_REMOVE_TRANSITION: 'Ukloni prijelaz',
      stateName: 'Naziv stanja',
      symbol: 'Simbol',
      fromState: 'Iz stanja',
      toState: 'U stanje',
      state: 'Stanje',
      submit: 'Predaj potez',

      note_connectFirst: 'Prvo se spoji kao igrač ili presenter.',
      note_notStarted: 'Igra nije pokrenuta.',
      note_alreadyPlayed: 'Već si odigrao ovu rundu.',
      note_presenterOnly: 'To može samo presenter.',
      note_needState: 'Za ovu akciju treba barem jedno stanje.',
      note_exported: 'Stanje igre je u polju za izvoz; kopiraj ga.',
      note_validated: 'Automat je uspoređen sa zadatkom, za riječi svih duljina.',
      note_layout: 'Stanja su raspoređena u krug.',
      note_badJson: 'Neispravan JSON: stanje nije uvezeno.',
      note_joinedPresenter: 'Ti si presenter u sobi {room}. Postavi zadatak u grupi Nova igra i pokreni igru.',
      note_joinedPlayer: 'Spojen si kao igrač u sobi {room}. Čeka se stanje od presentera.',

      ev_joined: '{name} se spojio kao igrač.',
      ev_isPresenter: '{name} je presenter.',
      ev_newGame: 'Nova igra: {task}',
      ev_addState: '{name}: dodaje stanje {state}',
      ev_addSymbol: '{name}: dodaje simbol {sym}',
      ev_addTransition: '{name}: δ({from}, {sym}) = {to}',
      ev_setStart: '{name}: početno stanje je {state}',
      ev_acceptOn: '{name}: {state} je prihvatljivo',
      ev_acceptOff: '{name}: {state} više nije prihvatljivo',
      ev_removeState: '{name}: uklanja stanje {state}',
      ev_removeTransition: '{name}: uklanja δ({from}, {sym})',
      ev_submitted: '{name}: potez predan ({type})',
      ev_sent: '{name}: potez poslan presenteru ({type})',
      ev_alreadyPlayed: '{name}: potez odbijen, već je odigrao ovu rundu.',
      ev_notStarted: '{name}: potez odbijen, igra nije pokrenuta.',
      ev_rejected: '{name}: akcija odbijena: {why}',
      ev_roundDone: 'Završena runda {done}; počinje runda {next}.',
      ev_cleared: 'Automat očišćen.',
      ev_imported: 'Stanje uvezeno iz JSON-a.',

      why_emptyState: 'prazan naziv stanja',
      why_emptySymbol: 'prazan simbol',
      why_oneChar: 'simbol mora biti jedan znak',
      why_incomplete: 'prijelaz mora imati stanje, simbol i odredište',
      why_unknownAction: 'nepoznata akcija',
      why_targetEmpty: 'Ciljna riječ ili simbol ne smije biti prazan.',
      why_evenNeedsOne: 'Za paran broj simbola cilj mora biti jedan znak.',
      why_notAGame: 'to nije stanje igre',

      reason_noStart: 'nema početnog stanja',
      reason_notInAlphabet: 'simbol {sym} nije u abecedi',
      reason_missing: 'nedostaje prijelaz δ({from}, {sym})',
      reason_accept: 'završava u prihvatljivom stanju',
      reason_reject: 'završava u stanju koje nije prihvatljivo',

      explain:
        '<p>Razred zajedno gradi <i lang="en">deterministic finite automaton</i> (deterministički konačni automat, ' +
        'DFA) za jezik koji zada presenter: točno jednu riječ, riječi koje završavaju nekim nastavkom, riječi koje ' +
        'sadrže podniz ili riječi s parnim brojem nekog simbola.</p>' +
        '<p>U svakoj rundi svaki igrač preda jedan potez: stanje, simbol, prijelaz, početno ili ' +
        '<i lang="en">accepting state</i> (prihvatljivo stanje), ili uklanjanje. Kad potez preda onoliko igrača koliko ' +
        'se očekuje, potezi se primijene redom kojim su predani; dva prijelaza iz istog stanja za isti simbol ostave ' +
        'onaj kasniji, jer DFA za svako stanje i simbol ima najviše jedan prijelaz. Prijelaz koji nedostaje odbija ' +
        'riječ.</p>' +
        '<p>Nakon runde automat se uspoređuje s točnim automatom za isti zadatak: oba čitaju iste riječi, a prate se ' +
        'parovi stanja u kojima se nađu. Takvih je parova konačno mnogo, pa provjera vrijedi za riječi svih duljina: ' +
        'automat koji prolazi doista prihvaća zadani jezik. Ako se negdje ne slažu, najkraća takva riječ je ' +
        '[[counterexample]]: tu treba popraviti automat. Testne riječi u popisu samo su primjeri.</p>' +
        '<p>Kartice istog preglednika dijele igru. Na jednom računalu postavi jednog igrača i upisuj poteze koje ' +
        'razred predloži.</p>'
    },

    en: {
      stage: 'The automaton the class is building: state diagram, task, round, players, tests and log',
      legendState: 'state (circle)',
      legendStart: 'start state (start arrow)',
      legendAccept: 'accepting state (double circle)',
      start: 'start',

      sessionTitle: 'Session',
      mode: 'Open this page in several tabs of the same browser: one as the presenter, the others as players in the same room.',
      room: 'Room',
      myName: 'My name',
      defaultName: 'Player',
      defaultPresenter: 'Presenter',
      joinPresenter: 'Join as presenter',
      joinPlayer: 'Join as player',
      role: 'Role',
      identity: 'Identity',
      roleNone: 'not connected',
      rolePresenter: 'presenter',
      rolePlayer: 'player',

      presenterTitle: 'Presenter',
      newGame: 'New game',
      taskType: 'Task type',
      opt_exact: 'Accept exactly the word',
      opt_ends: 'Ends with the word',
      opt_contains: 'Contains the word',
      opt_evenSymbol: 'Even number of a symbol',
      target: 'Target word / symbol',
      playerCount: 'Expected number of players',
      alphabet: 'Alphabet',
      startGame: 'Start / restart the game',
      validate: 'Validate',
      layout: 'Auto layout',
      clear: 'Clear the automaton',
      confirmClear: 'Clear the current automaton?',
      exportTitle: 'Export / import state',
      export: 'Export',
      import: 'Import',
      jsonPlaceholder: 'The game state as JSON goes here.',

      task: 'Task',
      taskExact: 'Build a DFA that accepts exactly the word {target}.',
      taskEnds: 'Build a DFA that accepts every word ending in {target}.',
      taskContains: 'Build a DFA that accepts every word containing {target}.',
      taskEvenSymbol: 'Build a DFA that accepts the words with an even number of the symbol {target}.',
      notStartedYet: 'The game has not started yet: the presenter starts it under New game.',
      emptyAlphabet: 'empty',
      round: 'Round',
      progress: 'Moves in',
      validation: 'Validation',
      counter: 'Counterexample',
      notRun: 'not run',
      pass: 'PASS',
      fail: 'FAIL',
      none: 'none',
      emptyWord: 'ε',
      players: 'Players',
      done: 'done',
      waiting: 'waiting',
      me: '(me)',
      asPresenter: '{name} (presenter)',
      noPlayers: 'No players connected.',
      tests: 'Tests',
      colWord: 'word',
      colExpected: 'should',
      colActual: 'automaton',
      yes: 'yes',
      no: 'no',
      moreTests: ['… and {n} more word', '… and {n} more words'],
      log: 'Log',
      noStates: 'Add the first state.',

      moveTitle: 'Move',
      turnConnect: 'Join as a player or as the presenter.',
      turnNotStarted: 'The game has not started.',
      turnDone: 'Your move for this round is in. Waiting for the others.',
      turnOpen: 'You can submit one move this round.',
      action: 'Action',
      act_ADD_STATE: 'Add a state',
      act_ADD_SYMBOL: 'Add a symbol',
      act_ADD_TRANSITION: 'Add a transition',
      act_SET_START: 'Set the start state',
      act_TOGGLE_ACCEPT: 'Toggle an accepting state',
      act_REMOVE_STATE: 'Remove a state',
      act_REMOVE_TRANSITION: 'Remove a transition',
      stateName: 'State name',
      symbol: 'Symbol',
      fromState: 'From state',
      toState: 'To state',
      state: 'State',
      submit: 'Submit move',

      note_connectFirst: 'Join as a player or as the presenter first.',
      note_notStarted: 'The game has not started.',
      note_alreadyPlayed: 'You have already moved this round.',
      note_presenterOnly: 'Only the presenter can do that.',
      note_needState: 'This action needs at least one state.',
      note_exported: 'The game state is in the export field; copy it.',
      note_validated: 'The automaton was compared with the task, for words of every length.',
      note_layout: 'The states are laid out in a ring.',
      note_badJson: 'Invalid JSON: the state was not imported.',
      note_joinedPresenter: 'You are the presenter in room {room}. Set the task under New game and start the game.',
      note_joinedPlayer: 'You joined room {room} as a player. Waiting for the presenter\'s state.',

      ev_joined: '{name} joined as a player.',
      ev_isPresenter: '{name} is the presenter.',
      ev_newGame: 'New game: {task}',
      ev_addState: '{name}: adds state {state}',
      ev_addSymbol: '{name}: adds symbol {sym}',
      ev_addTransition: '{name}: δ({from}, {sym}) = {to}',
      ev_setStart: '{name}: the start state is {state}',
      ev_acceptOn: '{name}: {state} is accepting',
      ev_acceptOff: '{name}: {state} is no longer accepting',
      ev_removeState: '{name}: removes state {state}',
      ev_removeTransition: '{name}: removes δ({from}, {sym})',
      ev_submitted: '{name}: move submitted ({type})',
      ev_sent: '{name}: move sent to the presenter ({type})',
      ev_alreadyPlayed: '{name}: move refused, already moved this round.',
      ev_notStarted: '{name}: move refused, the game has not started.',
      ev_rejected: '{name}: action refused: {why}',
      ev_roundDone: 'Round {done} finished; round {next} begins.',
      ev_cleared: 'Automaton cleared.',
      ev_imported: 'State imported from JSON.',

      why_emptyState: 'empty state name',
      why_emptySymbol: 'empty symbol',
      why_oneChar: 'a symbol must be one character',
      why_incomplete: 'a transition needs a state, a symbol and a target',
      why_unknownAction: 'unknown action',
      why_targetEmpty: 'The target word or symbol must not be empty.',
      why_evenNeedsOne: 'For an even number of a symbol the target must be one character.',
      why_notAGame: 'that is not a game state',

      reason_noStart: 'no start state',
      reason_notInAlphabet: 'symbol {sym} is not in the alphabet',
      reason_missing: 'transition δ({from}, {sym}) is missing',
      reason_accept: 'ends in an accepting state',
      reason_reject: 'ends in a state that is not accepting',

      explain:
        '<p>The class builds a <i>deterministic finite automaton</i> (DFA) together, for a language the presenter ' +
        'sets: exactly one word, the words ending in a suffix, the words containing a substring, or the words with an ' +
        'even number of one symbol.</p>' +
        '<p>Each round, every player submits one move: a state, a symbol, a transition, the start state or an ' +
        '<i>accepting state</i>, or a removal. Once as many players have moved as expected, the moves are applied in ' +
        'the order they came in; two transitions from the same state on the same symbol leave the later one, because a ' +
        'DFA has at most one transition per state and symbol. A missing transition rejects the word.</p>' +
        '<p>After the round the automaton is compared with a correct automaton for the same task: both read the same ' +
        'words, and the check follows the pairs of states they reach. There are finitely many such pairs, so the check ' +
        'holds for words of every length: an automaton that passes really accepts the given language. If they disagree ' +
        'somewhere, the shortest such word is the [[counterexample]]: that is where the automaton needs fixing. The test ' +
        'words in the list are only examples.</p>' +
        '<p>Tabs of the same browser share the game. On a single computer, set one player and enter the moves the ' +
        'class proposes.</p>'
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = strings; else root.SimStrings = strings;
})(typeof globalThis !== 'undefined' ? globalThis : this);
