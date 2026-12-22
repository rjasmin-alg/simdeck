<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dhcp-policies — notes

Task `docs/tasks/w3/win-dhcp-policies.md` (thread t-0472, 2026-12-21). Stepper, one client per step, on kit views K4
(rule table, `kit/ruletable.js`) for the policies and K1 (sequence chart, `kit/sequence.js`) for the client's
DISCOVER/OFFER. Rules and numbers: `SPEC.md`.

## Decisions

- **K4 and K1 are used, not drawn by hand.** The task's Depends on line still says "K4 once it exists"; it exists.
  The policy table is `Simdeck.ruleTable` in `'deny'` mode with `at: 'all'` and `done` once a client is served: the
  one row that decides the address is given `hit: true` and wins (▶ with the address, or ✕ "range full"), the other
  matching rows get `mark: 'hit'` (▷ "matches": options only), non-matching rows `hit: false` with the condition
  struck and what the client sent beside the "–". With no address-giving row the implicit row ("no policy with a
  range matches → general range …") wins. `'deny'` is used only because in it every computed hit wins and the implicit
  row wins when none does; no row has an effect, so nothing is denied. No new K4 mode was needed.
- **Every policy is evaluated** (rule 2), so this is not first match: the table marks every matching row, which is
  the contrast with `rule-first-match` the explanation names.
- **Layout.** The K4 table across the top; under it, left: the K1 chart (two lanes, the client and DHCP1, two rows)
  and "what the client gets" (each option, its value, the beaten values struck, a chip for the level or policy that
  set it); right: the clients in order of arrival with their classes, address chip and lease. Address chips carry
  the colour **and glyph** of their range (■ Phones, ▲ Guests, ● general, dashed ✕ none), the same glyph as the policy
  chip in the table. The DHCPREQUEST/ACK rows were dropped from K1 to fit 14 clients at 1920×1080 (the list and
  the options box need the height); the lease is shown in the client list.
- **"Changed"** marks the client row just served, the mark cells of the policies it matched (or the implicit row),
  and the option values a policy supplied.
- **Clients.** Phones send vendor class `VoIP-Phone` and share the phone maker's MAC prefix `02-AB-CD`, so policy 2
  (MAC `02-AB-CD*`) matches exactly the phones. Laptops send vendor class `MSFT 5.0` (what a Windows client sends in
  option 60 *(check)*), which shows a vendor-class condition failing on a real value rather than on a missing one.
  The guest is a laptop whose administrator set user class `Guests`. MACs were chosen here.
- **`extra` param** (none / guest / printer): the task's presets need a guest and a printer, its params list has no
  way to add them. One choice, arriving last.
- **`swapOrder` is shown only when policies 1 and 2 are both on** (otherwise it changes nothing but a number), and
  the phone and laptop counts sit side by side: the panel did not fit 800 px at 1920×1080 otherwise (966 px first).
  Same `.sd-ctl[hidden]` workaround as `win-dhcp-scope-options`.
- **No server-level policies in the presets.** The params create none; the model evaluates them after the scope's
  (rule 2), gives them rank 3 for options (rule 6) and never takes an address from them (they have no range); tests
  cover all three with hand-made configurations. Reservations likewise: in the model and tests only.
- **Conditions on client ID, FQDN and relay agent** are read like any other field (the state's `field` list); no
  client sends them.
- **Captions** are built from parts: what the client sends, which policies match (by order and name), where the
  address comes from, and the options the policies added. The task's two caption texts are kept in meaning; the
  free count is computed (see Deviations).

## Deviations from the task

- **`no-match` has 3 steps, not 2.** The task wants the printer at `10.0.10.12` (two leases before it) and one client
  per step; 2 steps would give `.11`. Kept the address: two laptops, then the printer.
- **`range-full` caption: 215 free, not 200.** Range `.10–.229` is 220 addresses; minus the 5 of `.200–.204` and
  nothing else leased, 215 are free. The caption takes the count from the model.
- **`two-policies-order`: 2 phones and 2 laptops** (the task gives 4 steps without the clients).
- **Policy names** `Phones`, `PhoneMACs`, `Guests` were chosen here (the task gives none); they are data, shown as
  typed by an administrator.
- **Option 066** is labelled "TFTP server" (RFC 2132 §9.4 "TFTP server name"); the value is the task's address.
- `scope.lease` is kept from `win-dhcp-scope-options` (8 days); the task gives no scope lease, and option 051 needs one
  for the MAC and guest policies to beat.

## Reuse (COMMON.md §6)

`models/` has no DHCP model yet. The address helpers (`ip`, `octetOf`, `toInt`, `inSubnet`, the lowest-free loop) and
the per-option precedence ladder are copied from `sims/win-dhcp-scope-options/sim.js @ 5a1c902` and extended with
the two policy levels (ranks 3 and 4 replace scope-options' class levels). The reusable part is pure (no strings, no
page code): `matchPolicy`, `evaluate(cfg, client, leases)`, `optionsOf`, `orderErrors`. A
`dhcp-scope` model with ranges, exclusions, reservations, levels and policies could serve both sims.

## Sources

- RFC 2131 (DISCOVER/OFFER); RFC 2132 §3.5 (003), §3.8 (006), §3.17 (015), §9.2 (051), §9.4 (066), §9.13 (060);
  RFC 3004 (077, user class).
- `sims/win-dhcp-scope-options` (scope, range, lease, option precedence, its *(check)* items).
- Microsoft documentation read later is under "Checked"; cited from memory (*(check)* below): "DHCP Policies" /
  "Introduction to DHCP Policies" (Windows Server 2012 and later), "Add-DhcpServerv4Policy",
  "Add-DhcpServerv4PolicyIPRange", `ipconfig /setclassid`.

## Checked

- https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/hh831538(v=ws.11): every policy is evaluated, the scope's before the server's, each in
  processing order; options of all matches add up and the lower order wins for the same option; the trailing `*`
  wildcard; a client that matches no policy with a range gets an address outside every policy range; a full range
  passes the client on to the next matching policy, and with none free there is no address (rule 4; the first version
  of the model stopped at the first full range).
- https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn425039(v=ws.11): "The priority for options settings is reservation > scope policy >
  server policy > scope-level > server-level" (rule 6; the first version had the scope above the server policy).

## Unchecked *(check)*

- A client that does not send a field fails `EQ` and passes `NE`.
- MAC compares without case or
  separator; class values compare with case.
- Equal processing order is refused (the model throws; Windows renumbers on insert *(check)*).
- Windows clients send `MSFT 5.0` as vendor class.
- The lowest free address is handed out (inherited from `win-dhcp-scope-options`).
- Default lease 8 days (inherited).
- Microsoft's Croatian UI words for *policy* and *processing order*.

## Term pairs (written out in both tables)

| en | hr | note |
|---|---|---|
| policy | pravilo (*policy*) | the task's pair; `kit/glossary.js` has `policy` → "politika" (uvod-u-linux), so `[[policy]]` would render the other word. Coordinator to decide; this page does not use `[[ ]]` |
| condition | uvjet | |
| processing order | redoslijed obrade | |
| vendor class | klasa proizvođača | |
| user class | korisnička klasa | |
| MAC address | MAC adresa | |
| wildcard | zamjenski znak | |
| general range | opći raspon | chosen here |
| scope | *scope* (opseg) | as in `win-dhcp-scope-options` |

## Shared requests

- **kit.css:** `.sd-ctl { display: flex }` beats the `hidden` attribute a param's `visible()` sets (same request as
  `win-dhcp-scope-options`). Worked around in the page CSS.
- **K4:** a mode or flag for "every matching row counts, one of them decides" (all rows read; matching rows ▷, one
  chosen row ▶, implicit row wins when none is chosen). Worked around with `'deny'` mode and per-row `mark`; it
  works, but the mode's name says the wrong thing in the DOM (`data-mode="deny"`). Smallest change: accept
  `mode: 'all'` as an alias of `'deny'` for rows without an effect.
- **K4:** a `changed` list of row indices (mark cells to highlight) for `at: 'all'`; the page adds `sd-changed` to
  those cells itself after building the table.

## Tags

Topic `windows-admin`, tag `dhcp`, level `advanced` (all in `tags.json`). Suggested `learn.json` leaf: the one that
holds `win-dhcp-scope-options` (DHCP on Windows Server), right after it.

## Time

Start to done in one session on 2026-12-21, 02:56–03:28 (about 32 min: reading 8, spec, model and tests 7, page and
layout fits 7, fresh review 5, its fixes and final checks 5).

## Review

A fresh reviewer read the diff against SPEC.md, checked the page headless in 17 states (hr and en) and ran 52 mutants
of sim.js (41 killed). Fixed from it: the options box still listed options, one highlighted, for a client with no
offer (now titled "what it would get: no offer", struck and muted); the free count in the full-range caption now says
"in the general range" and names the policy; "matches, but none has a range" after a single match; *scope* gets
"(opsega adresa)" at first mention and captions use *scope* consistently; Croatian wording ("IP raspon", "uvjete o
onome", "nije potrebno"); the deciding row is matched on level as well as name, and server policies are listed sorted.
New tests pin the SPEC §1 numbers, the general-range count (215, 195), a prefix (not substring) wildcard, a
reservation MAC written with `:`, and the step bookkeeping (`cur`, `result`, the lease record); all eight non-equivalent
survivors are now killed. Two survivors are equivalent for every client the params create (an empty class value;
a wildcard with nothing after the prefix); SPEC rule 1 now says how an empty value counts.
- No param combination makes two policies set the same option, so the rule-5 tie-break (`capOrder`) shows only in the
  model and its tests; the task says the swap changes nothing, which is what the page shows.
- A reservation (model only) would make the implicit row "win" on the page; unreachable from the params, out of scope.
