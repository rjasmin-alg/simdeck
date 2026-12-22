<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-dhcp-policies — specification

One concept: **DHCP policies give addresses and options by vendor class, user class or MAC address.** Every policy a
client matches adds its options; the first matching policy (by processing order) that has an IP range decides the
address, and a full range never falls back to the general one. Class: stepper, one client per step. Task:
`docs/tasks/w3/win-dhcp-policies.md`; catalogue `docs/catalogue.md` §4.5.4.

Every number and rule below is checked by `sim.test.js` (and was computed first with the model before the page was
written). *(check)* marks a vendor rule or number that could not be confirmed against the vendor's documentation in
this session (no network access to it); `NOTES.md` lists them.

## 1. The world

| Thing | Value | Source |
|---|---|---|
| DHCP server | `DHCP1` | task |
| Scope | `10.0.10.0/24`, range `10.0.10.10`–`10.0.10.229` (220 addresses) | task |
| Server options | 006 `10.0.0.10`, 015 `corp.example` | `win-dhcp-scope-options` |
| Scope options | 003 `10.0.10.1`; 051 the scope's lease, 8 days = 691 200 s | `win-dhcp-scope-options` (8 days: Microsoft default *(check)*) |
| Policy `Phones` (toggle `phonesPolicy`, default on) | order 1; vendor class = `VoIP-Phone`; range `.200`–`.204` (5 addresses); option 066 `10.0.0.66` | task |
| Policy `PhoneMACs` (toggle `macPolicy`, default off) | order 2; MAC = `02-AB-CD*`; no range; option 051 1 day = 86 400 s | task |
| Policy `Guests` (toggle `guestPolicy`, default off) | order 3; user class = `Guests`; range `.180`–`.199` (20 addresses); 006 `203.0.113.53`, 051 2 h = 7 200 s | task |
| `swapOrder` (default off) | `Phones` order 2, `PhoneMACs` order 1 | task |
| Phones 1–8 (`phones`, default 3) | MAC `02-AB-CD-10-00-0n`, vendor class `VoIP-Phone`, no user class | task (class); MACs chosen here: the phone maker's prefix |
| Laptops 1–5 (`laptops`, default 2) | MAC `02-5A-11-20-00-0n`, vendor class `MSFT 5.0`, no user class | MACs chosen here; `MSFT 5.0` is what a Windows client sends in option 60 *(check)* |
| Extra client (`extra`: none / guest / printer, default none) | guest laptop `02-5A-11-30-00-01`, `MSFT 5.0`, user class `Guests`; printer `02-77-88-40-00-01`, no class | task ("a guest", "printer with no class and another MAC"); MACs chosen here |

Clients arrive in a fixed order: the phones, then the laptops, then the extra client. One client per step, so
`steps = phones + laptops + (extra ≠ none)`; the defaults give 5.

Options shown: 003 Router, 006 DNS servers, 015 DNS domain name, 051 lease time, 066 TFTP server name (RFC 2132
§3.5, §3.8, §3.17, §9.2, §9.4). The vendor class is option 60 (RFC 2132 §9.13), the user class option 77 (RFC 3004).

## 2. Rules

1. **Match.** A policy's condition holds when the client's field equals (`EQ`) one of its values, or (`NE`) none of
   them. A value ending in `*` matches by prefix (`02-AB-CD*`); MAC addresses compare without case and with `-` or `:`
   alike; class values compare with case, and an empty value counts as not sent. A client that does not send a field (no user class) fails `EQ` and passes `NE` *(check)*. The policy
   matches when its conditions hold under its logic: `AND` all, `OR` any. A policy without conditions matches nothing
   (Microsoft, "DHCP Policies" *(check)*). The wildcard is allowed on every field, not only MAC (hh831538).
2. **Order of evaluation.** Every scope-level policy is evaluated in processing order, then every server-level policy
   in processing order (hh831538, NOTES.md). Every policy is evaluated: matching one does not stop the others (their options
   add up, rule 5). The presets have no server-level policy; the model has them (tested).
3. **Address.** A client with a reservation gets its reserved address (out of scope; tested only). Otherwise the
   first matching **scope-level** policy, by processing order, that has an IP range is tried first: the lowest free address
   of that range. A client that matches no policy with a range gets the lowest free address of the scope's range
   outside **every** policy range of the scope (the *general range*: `.10–.179` and `.205–.229` with both ranges set). Server-level policies have no range. The lowest free address is the model's choice, as in
   `win-dhcp-scope-options` *(check)*.
4. **Full range: the next matching policy.** When that policy's range has no free address, the next matching
   scope-level policy with a range is tried, in processing order. When none has a free address, the client gets
   **no** offer. It never falls back to the general range (hh831538: "If no IP addresses are free from any of the address
   ranges associated with the policy, the server will process the next matched policy as defined by the processing
   order. If none of the matched policies has a free IP address, the server will drop the client packet").
5. **Options add up.** The client gets the options of every policy it matches. For an option set by two matching
   policies of the same level, the lower processing order wins (hh831538).
6. **Precedence, per option,** lowest to highest: server (rank 1) → scope (2) → server-level policy (3) → scope-level
   policy (4) → reservation (5). For each option separately the highest rank that sets it wins; the values it beat are
   listed as overridden (dn425039: "reservation > scope policy > server policy > scope-level > server-level"; extends `win-dhcp-scope-options` rule 3).
7. **Who sets the classes.** The vendor class is sent by the device's DHCP client (option 60); the user class is set
   on the client by its administrator and sent in option 77. The server only reads them: serving a client never changes
   its classes, and a policy on the server cannot give a client a class.
8. **Tie-break: equal processing order is rejected.** Two policies of the same level with the same order are a
   configuration error; the model throws. (`swapOrder` swaps 1 and 2, so the params never produce it.) Equal addresses
   cannot happen (a leased address is taken).

## 3. State (`initial(params)`, JSON-safe)

`scope: { subnet, range, lease, options, policies, reservations }`, `serverOptions`, `serverPolicies`,
`clients: [{ name, kind, n, mac, vendorClass, userClass }]`, `leases: [{ name, mac, ip, policy, lease }]`,
`result: [null | { rows: [{ name, level, order, hit, failed }], matched: [name], by, ip, reason, options: [{ code,
value, level, policy, overridden: [{ level, policy, value }] }], lease }]` (one per client, null until it arrives),
`cur` (index of the client served in the last step, −1 at step 0), `free: { general, policies: { name: n } }`.

`by` is the policy that gave the address (with none free, the first one tried), `'general'` or `'reservation'`; `reason` is `null`, `'rangeFull'`
or `'poolFull'` when `ip` is null.

## 4. Params and presets

Params: `phonesPolicy` (on), `macPolicy` (off), `guestPolicy` (off), `phones` 0–8 (3), `laptops` 0–5 (2),
`extra` none / guest / printer (none), `swapOrder` (off).

| # | Preset | Params | Steps | Expected |
|---|---|---|---|---|
| 1 | `phones-by-vendor` | defaults | 5 | phones `.200`, `.201`, `.202`, each 066 `10.0.0.66` from `Phones`; laptops `.10`, `.11`, no 066 |
| 2 | `two-policies-order` | `macPolicy`, phones 2, laptops 2 | 4 | phone 1 matches `Phones` and `PhoneMACs`: `.200` (from `Phones`, the only one with a range), 066 from `Phones`, 051 1 day from `PhoneMACs` beating the scope's 8 days; laptops `.10`, `.11`, 8 days. With `swapOrder`: the same addresses and options |
| 3 | `range-full` | phones 6, laptops 0 | 6 | phones 1–5 `.200`–`.204`; phone 6 no offer (`rangeFull`) while 215 addresses are free in the general range |
| 4 | `guests` | `guestPolicy`, phones 0, laptops 2, extra guest | 3 | laptops `.10`, `.11`; the guest `.180`, 006 `203.0.113.53` from `Guests` beating the server's `10.0.0.10`, 051 2 h beating 8 days |
| 5 | `no-match` | `macPolicy`, phones 0, laptops 2, extra printer | 3 | laptops `.10`, `.11`; printer `.12` from the general range, matches nothing, scope and server options only |

All presets are derived from the task, not from a vendor screenshot. Deviations from the task (steps of `no-match`, the
free count in `range-full`, the `extra` param): `NOTES.md`.

## 5. Out of scope

Reservations in depth and plain option precedence (`win-dhcp-scope-options`), failover, DNS registration settings per
policy, relay agent information (option 82) beyond a mention, conditions on client ID, FQDN or relay agent (the model
reads them like any other field, but no client sends them).
