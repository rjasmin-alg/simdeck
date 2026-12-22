<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# kit changelog

One line per change; the kit only grows (playbook §4). Rules and API: `docs/sim-ui.md`.

- **0.8.4** (2026-12-22): a range with `unit: '%'` reads "20%" in English and "20 %" in Croatian. A toggle may give `shown: function (params)`, the position it shows when that differs from its value (a disabled animation switch under reduced motion shows off).
- **0.8.3** (2026-12-22): `t.parts` copies a node that fills two placeholders of one string; before, it moved to the second place and the first stayed empty ("Row 1 holds , but …"). A setting with `visible: false` is really hidden: `.sd-ctl { display: flex }` beat `[hidden]` on every page without its own rule for it (17 of 228). Topology (K1) redraws its links when a card, a table or a lane changes height, not only the whole drawing: a font that arrived late left the lines and arrows up to 23 px off. In the sequence view the text beside a chip has the stage's background, so a lifeline no longer strikes it through.
- **0.8.2** (2026-12-22): a single-letter shortcut shows as a capital on every button, in its tooltip and in the help (some pages showed "p" beside the kit's own "R"); the shortcut itself ignores case, as before.
- **0.8.1** (2026-12-22): `t.n(key, n, vars)` picks the plural form by its count argument even when `vars.n` shows the count formatted ("26 384" always took the 5+ form) or holds another number, and `t(key, { n })` ignores the spaces of a grouped count; on a projector the header stays on one row, a long legend wraps inside its own box and the tools stay top right (they wrapped to a second row on 183 of 840 page views); the audience switch stays on one row; K3: the changed ring of a span no longer covers the number under it; "≠" comes from a system font (Atkinson Hyperlegible has none, and the browser drew "=" with a misplaced slash).
- **0.8.0** (2026-11-20): a dark-theme button in the header tools (`.sd-themebtn`, icons `moon` and `sun`, string `theme`): the visitor's choice is stored as `simdeck.theme` (and `ossim.theme`) and wins over the OS until they pick the OS's theme again; `?theme=` still wins over both and is not stored; `onTheme` also fires for the button and for a choice made in another tab. docs/sim-ui.md, Light and dark. The site's pages share it through `site/lang.js`.
- **0.7.0** (2026-11-12): view K5, paper columns: `kit/papercolumns.js` (`Simdeck.paperColumns`, `.audience`, `.power`, `.digits`, `.numeral`, `.checkSpec`, `.layout`, `.rowCells`), its section in `kit.css` (`.sd-paper`, `.sd-paper-box`, swatches `pc-band`, `pc-carry`), tests in `kit/papercolumns.test.js`, docs/sim-ui.md §14; the audience switch with one storage key for the `ari-` pages. Pilot `ari-column-addition` moved onto it.
- **0.6.1** (2026-11-05): the home page became the tree of subjects (learn.json) and the old home page moved to
  `find/`: the back link also goes back in history from the finder, and returns to a lecture set stored there.
- **0.6.0** (2026-10-04): view K3, block grid: `kit/blockgrid.js` (`Simdeck.blockGrid`, `.space`, `.split`, `.route`,
  `.meter`, `.checkSpec`), its section in `kit.css`, tests in `kit/blockgrid.test.js`, docs/sim-ui.md §13. Cell kinds
  fill, soft (hatched), dead, bad, ghost with reference counts, sub lines, under/gap marks and the changed mark; holes;
  spans with numbers (solid, dashed, dotted, open ends), brackets, row labels and asides, column labels, offsets;
  arrows between cells or rows under the cells with heads over them (dashed, dotted, now, broken); the space counter,
  the meter and `split` for long rows; `joined` for touching cells; legend swatches `bg-*`. Pilot `dedup-chunking`
  moved onto it.
- **0.5.0** (2026-10-04): view K4, rule table with the matching row: `kit/ruletable.js` (`Simdeck.ruleTable`,
  `.evaluate`, `.checkSpec`, `.verdict`), its section in `kit.css`, tests in `kit/ruletable.test.js`, docs/sim-ui.md §12.
  Modes first match, most specific (tie: the earlier row) and deny wins (allows add up), page-set marks for other
  rules, `at: 'all'` for explorers, failing fields struck with ✕, row tags and notes, the implicit row, `stickyMark`,
  legend swatches `rt-*`. Pilot `rule-first-match` moved onto it.
- **0.4.0** (2026-10-03): view K1, message sequence chart: `kit/sequence.js` (`Simdeck.sequence`, `.checkSpec`, lane
  geometry and tie-breaks), its section in `kit.css`, tests in `kit/sequence.test.js`, docs/sim-ui.md §11. Lanes with
  cards and lifelines, messages (broadcast, thin, dashed/dotted, encrypted, muted, lost at a receiver or on the wire,
  receiver words), notes, timers on a lane, an eavesdropper column, oldest rows dropped to fit. Pilot `dhcp-dora`
  moved onto it.
- **0.3.0** (2026-10-03): view K2, topology with moving packets: `kit/topology.js` (`Simdeck.topology`, `.table`,
  `.headers`, `.checkSpec`), its section in `kit.css`, tests in `kit/topology.test.js`, docs/sim-ui.md §10; legend
  swatches `dash` and `line`. Pilot `arp-local-remote` moved onto it.
- **0.2.0**: languages (Croatian and English in one page, `Simdeck.useStrings`, glossary), docs/sim-ui.md §9.
- **0.1.0**: step controller, controls, transport, header tools, shortcuts, template.
