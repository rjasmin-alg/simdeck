<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# lnx-systemd-ordering: specification

One concept: **Wants=/Requires= vs After=/Before=; a failed dependency.** Requirements decide *which* units are in the
boot transaction, orderings decide *when* they start, and a failed unit stops only the units that require it **and**
are ordered after it. The student edits the relations of `app.service`, boots, and sees the order and the failures.

Task: `docs/tasks/w2/lnx-systemd-ordering.md`. Catalogue: `lnx-systemd-ordering` (`docs/catalogue.md` §4.4, §5.15).
Class: explorer. Model: `sim.js` (pure). Tests: `sim.test.js`. Words: `strings.js`.

## Sources

- **[UL10]** `uvod-u-linux/book/chapters/10-podizanje-i-systemd.md`, "Jedinice: čime `systemd` upravlja", "Što treba
  znati": `systemctl cat crond.service` (its `After=` list and `WantedBy=multi-user.target`); a target groups units
  and may stand in `Wants=`/`Requires=` and `Before=`/`After=`; `systemctl get-default` → `multi-user.target`;
  `Wants=` ("ako se te jedinice ne uspiju pokrenuti … jedinica koja ih je navela svejedno će se pokrenuti");
  `Requires=` stronger; "zahtjevi za ovisnostima ne utječu na redoslijed … mora zasebno postaviti opcijama `After=`
  ili `Before=`"; "Tko napiše samo `After=` … ništa neće povući: ako druga jedinica nije uključena, njegova će raditi
  bez nje"; "dva retka, ne jedan: `Wants=network-online.target` i `After=network-online.target`"; `[Install]`,
  `WantedBy=` and the `.wants/` links `enable` creates. "Šire o temi": `list-dependencies multi-user.target`.
  "Primjer 1": enabled vs started.
- **[UNIT]** systemd.unit(5), `[Unit]`: `Wants=`, `Requires=`, `Before=, After=`; `[Install]`: `WantedBy=` (UL10's
  [14]). Re-read for this task in the local man page (systemd 255, Ubuntu 24.04): `Requires=` — "If one of the other
  units fails to activate, and an ordering dependency `After=` on the failing unit is set, this unit will not be
  started"; `Before=, After=` — "for service units start-up is considered completed for the purpose of
  Before=/After= when all its configured start-up commands have been invoked and they either failed or reported
  start-up success"; "If two units have no ordering dependencies between them, they are shut down or started up
  simultaneously"; shutdown runs in the inverse order.
- **[TARGET]** systemd.target(5), "Default Dependencies": "Target units will automatically complement all configured
  dependencies of type Wants= or Requires= with dependencies of type After= unless DefaultDependencies=no is set in
  the specified units" — and not the other way round (local man page, systemd 255).
- **[SYSD]** systemd(1): a job is added to a transaction with its dependencies; the transaction is checked for
  ordering cycles, and systemd "will try to fix it up, and removes non-essential jobs from the transaction that might
  remove the loop" (local man page, systemd 255).
- **[SPECIAL]** systemd.special(7), `network-online.target`: units that need the network "should pull in
  network-online.target (via a Wants= type dependency) and order themselves after it" (local man page).

## Scene

- **Left, the unit graph.** Four cards: `multi-user.target` (top, "default target"), `app.service` (the unit the
  student edits; its card shows its unit file, `[Unit]` and `[Install]`, as the params write it), `db.service`
  (its `WantedBy=` line, enabled or disabled, "fails" when set), `network-online.target`. Each card ends in its
  state: symbol and word.
- **Edges.** A requirement is a line with a chevron at the unit it pulls in: `Wants=` thin dashed, `Requires=`
  thick solid, labelled. An ordering is a blue arrow from the earlier to the later unit with a clock glyph at its
  middle, labelled `After=`. The `[Install]` link from the target is labelled `WantedBy=`; the target's automatic
  `After=` (rule 9) is a dotted grey arrow labelled "automatic". A pair's requirement line and ordering line sit
  side by side, each on a fixed side, so neither moves when the other appears. An edge to a unit outside the
  transaction is drawn grey and dotted: it does nothing (rule 5).
- **Right, the boot timeline.** A lane per unit (order: rule 6's tie-break), a column per slot, and the final state:
  a box with the state's symbol in the unit's slot (failed hatched, dependency failed dashed), a green line after an
  active unit's box (it keeps running), and the state symbol and word at the end of the lane.
- **Changed.** Units whose result or slot changed with the last param change: the card gets the kit's changed
  outline, the lane name the highlighter.
- **Boot replay** (`P`, "Podigni sustav"): reveals the timeline slot by slot, 1.1 s per slot, the current slot's
  header highlighted, later units "waiting…" in the timeline and on their cards, and the caption says which units
  start. Animation only: the state does not change. Off under reduced motion (the button just redraws). Any param
  change stops it.

## Params

| key | type | values | default |
|---|---|---|---|
| `appToDb` | choice | `none`, `wants`, `requires` | `requires` |
| `appAfterDb` | toggle | `After=db.service` in app | on |
| `appToNet` | choice | `none`, `wants` | `wants` |
| `appAfterNet` | toggle | `After=network-online.target` in app | on |
| `dbFails` | toggle | db's start-up fails | off |
| `dbEnabled` | toggle | db is enabled: `multi-user.target` pulls it in through `WantedBy=` | off |

`app.service` is always enabled (`WantedBy=multi-user.target`): it is the unit under study and must be in the
transaction.

## Model

A graph `{ root, units: [{ id, type: 'target' | 'service', enabled, wantedBy, fails }], edges: [{ from, to, kind }] }`,
kinds `wants`, `requires`, `after`, `before`, and `depends` (requirement **and** `after` in one relation, for the
Windows-services presets of `win-services`; Windows `DependOnService`). `graph(params)` builds the scene's graph;
`compute(graph)` is pure over any graph, holds no strings and is promotable to `models/` unchanged.

State: `{ units, edges (with via: unit | install | target), txn, slots: { id: n }, result: { id: state }, cycle, loop,
order, nSlots, waits }`. States: `active`, `failed`, `dependency` (dependency failed), `none` (not in the
transaction).

## Rules

1. **Transaction.** Booting starts the default target (`root`); the transaction is everything reachable from it
   through `wants`/`requires`/`depends` edges, plus a `wants` edge from `wantedBy` to every enabled unit (the
   `.wants/` link `enable` makes) [UL10; UNIT]. Units not reached: `none`.
2. **Wants=** pulls the unit in; if it fails, the wanting unit still starts [UL10; UNIT].
3. **Requires=** pulls the unit in; if it fails (or its own dependency failed) **and** the requiring unit is ordered
   after it, the requiring unit is not started: `dependency` [UNIT, `Requires=`, checked in the man page]. Without
   the ordering neither waits for the other and the requiring unit runs: the man page states only the first half; the
   second follows from it and from UL10 (a requirement gives no order), and is how the task states it. *(check: in
   real systemd a requiring start job still pending when the required unit fails is failed too, so "runs" depends on
   timing; the model takes the case where both start together.)* A `dependency` unit is never started, so its
   own `fails` does not show. The failure travels down a chain of `Requires=` + `After=`.
4. **Requirements say nothing about order**; order comes only from `After=`/`Before=` (`X Before= Y` is `Y After= X`)
   [UL10; UNIT].
5. **Orderings pull nothing in**: an ordering to a unit outside the transaction is ignored [UL10].
6. **Slots.** A unit's slot is 1 + the latest slot among the units it waits for (in the transaction); with nothing
   to wait for, slot 1. Units with no ordering between them share a slot (start in parallel) [UNIT].
   **Tie-break:** lanes are drawn by slot, then by id; units outside the transaction last, by id. `txn` and each
   unit's `waits` are in id order.
7. **After= a failed unit:** a failed unit has still *finished* starting, in its slot; a unit ordered after it starts
   in the next slot, unless rule 3 applies [UNIT, `Before=, After=`, checked]. A `dependency` unit keeps the slot
   it would have started in (its job ends there), so units after it wait for it. *(Simplification: systemd cancels
   that job as soon as the required unit fails, which could let a target be reached one slot earlier.)*
8. **Ordering cycle** (only possible with other graphs, e.g. a preset's): flagged, its units listed (`loop`), no
   slots and no results computed; the page says that real systemd drops a non-essential job to break it [SYSD].
9. **A target's automatic After=:** a target gets `After=` on every unit it pulls in with `wants`/`requires`, unless
   an ordering is set between the two either way; a service does not [TARGET]. So `multi-user.target` is reached
   last. (Added beyond the task's rules: without it the target would sit in slot 1, which systemd does not do.)

## Expected numbers (checked with a script before the page was written; pinned in `sim.test.js`)

| case | db | net | app | multi-user | results |
|---|---|---|---|---|---|
| defaults (Requires= + After= db, Wants= + After= net) | 1 | 1 | 2 | 3 | all active |
| 1 `network-online` | — | 1 | 2 | 3 | db none |
| 2 `requires-no-after` | 1 | — | 1 | 2 | db failed, app active |
| 3 `requires-after` | 1 | — | 2 | 3 | db failed, app dependency failed, target active |
| 4 `wants-after` | 1 | — | 2 | 3 | db failed, app active |
| 5 `after-only` | — | — | 1 | 2 | db none, app alone in slot 1 |
| db enabled + After= only + db fails (rule 7) | 1 | — | 2 | 3 | db failed, app active |

## Presets

1. `network-online`: `appToDb: none`, `appAfterDb: off`, `appToNet: wants`, `appAfterNet: on`. The "two lines, not
   one" passage [UL10; SPECIAL].
2. `requires-no-after`: `requires`, no After, `dbFails`, network off. (Network off so that "both start at once"
   holds: with `After=network-online.target` app would be in slot 2 for another reason.)
3. `requires-after`: `requires` + After, `dbFails`, network off.
4. `wants-after`: `wants` + After, `dbFails`, network off.
5. `after-only`: `appToDb: none`, After on, `dbEnabled: off`, network off.

`sim.json` entries: `requires-no-after` and `after-only` (the task's two captions and two misconceptions).

## Captions

The relation whose params changed last speaks (`nextFocus`: a preset speaks for its own; `appToNet`/`appAfterNet` →
network; `appToDb`/`appAfterDb`/`dbFails`/`dbEnabled` → db; with no history, db). `captionKey(state, params, focus)`
chooses, in order:

- cycle → `cCycle`.
- network (only while app is not `dependency`; a dependency-failed app is explained by the db branch, since the
  network captions would name a slot app never started in): not in the transaction → `cNetAfterOnly` (After= set) or `cNetNone`; else `cNetOrdered` (After= set) or
  `cNetNoOrder`.
- db not in the transaction → `cAfterOnly` (task caption; After= set) or `cDbOut`.
- app `dependency` → `cDepFailed`.
- db failed, `Requires=`, no After= → `cReqNoAfter` (task caption) when db and app share a slot, else
  `cReqNoAfterApart` (app is later for another reason, so "at once" would be false).
- db failed, app pulls db → `cWantsAfterFailed` / `cWantsFailed` (After= or not).
- db failed, app does not pull db (db enabled) → `cAfterFailed` / `cUnrelatedFailed`.
- db fine → `cOrdered` (After=), `cNoOrder` (requirement, no After=), `cIndependent`.

During the replay: `cReplay`, the slot and the units starting in it. Captions name slots from the model only.

## Out of scope

`BindsTo=`, `PartOf=`, `Conflicts=`, `Requisite=`, socket activation, timers, `DefaultDependencies=no`, condition
checks, stop jobs (the explanation says stopping runs in reverse order), restarts, `network.target` vs
`network-online.target`, the real jobs behind `network-online.target`, `basic.target`/`sysinit.target`.

## Windows services (preset task `win-services`)

Task: `docs/tasks/w3/win-services.md` (catalogue `win-services`, §4.5.7, §5.15). One concept on the same graph and
timeline: **start types, dependencies, delayed start, recovery actions**. The student sets the start types of
`AppSvc` and `DbSvc`, the dependency between them and a fault of `DbSvc`, boots, and sees who starts when, who does not
start and why, and what the recovery actions do over three crashes. Opt-in: param `os: 'win'` (the tabs over the graph,
or a Windows preset); with `os: 'lnx'` (the default) every lnx result above is unchanged.

### Sources

- **[MS-ST]** Microsoft Learn, "sc.exe config" (`start= auto | demand | disabled | delayed-auto`) and the Services
  console's start types: Automatic, Automatic (Delayed Start), Manual, Disabled; registry
  `HKLM\SYSTEM\CurrentControlSet\Services\<name>\Start` 2 / 3 / 4 and `DelayedAutostart` = 1. *(check: titles and
  values from memory, not read during this task.)*
- **[MS-SCM]** Win32 "Service Control Manager", "Service Startup" (automatically started services, delayed
  auto-start after the others "plus a short delay", with "no specific time guarantee"; `DependOnService`: the SCM starts the services a service depends on
  first, a demand-start one too). <https://learn.microsoft.com/en-us/windows/win32/api/winsvc/ns-winsvc-service_delayed_auto_start_info>,
  <https://learn.microsoft.com/en-us/windows/win32/services/automatically-starting-services>
- **[MS-ERR]** "System Error Codes": 1058 `ERROR_SERVICE_DISABLED` ("The service cannot be started, either because
  it is disabled or because it has no enabled devices associated with it."), 1068
  `ERROR_SERVICE_DEPENDENCY_FAIL` ("The dependency service or group failed to start.").
  <https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--1000-1299->
- **[MS-REC]** "sc.exe failure" and the Services console's Recovery tab: first failure, second failure, subsequent
  failures → Take No Action / Restart the Service / Run a Program / Restart the Computer; "Reset fail count after N
  days"; "Restart service after N minutes". *(check)*
- **[UL10]** as above: *usluga*, *ovisnost*, *jedinica*; "upravitelj usluga" for the service manager.

### Scene

- **Graph:** `AppSvc` ("your service") and `DbSvc` ("its database") on top, `LanmanServer`, `LanmanWorkstation` and
  `Spooler` (Automatic, depending on nothing shown) under them. Each card: the name, what the service does, its
  start-type badge (A solid, A⏱ round, M dashed, D dotted and struck; letters R/O in Croatian) with the start type
  written out, the registry values for `AppSvc` and `DbSvc` (`Start`, `DelayedAutostart`, `DependOnService`), `DbSvc`'s
  recovery actions, and the state. A dependency is drawn as what it is: a requirement line labelled `DependOnService`
  and an ordering arrow labelled "order". The service manager is the root and is not drawn.
- **Timeline:** as the host, a lane per service; the first slot of the delayed pass is headed "slot n · after the delay"
  with a double line; then one column per crash of `DbSvc` ("crash n"): a hatched box with ✗, and ↻ when the
  recovery action restarted it. The replay (`P`) runs through the crash columns too.
- **States:** running ●, failed to start ✗ (hatched), dependency failed (1068) ⊘ (dashed), disabled (1058) ⊗
  (double border), stopped ○ (not started), crashed, stopped ✗.

### Params

| key | type | values | default |
|---|---|---|---|
| `os` | tabs over the graph | `lnx`, `win` | `lnx` |
| `wApp` | select | `auto`, `delayed`, `manual`, `disabled` | `auto` |
| `wDb` | select | same | `manual` |
| `wDep` | toggle | `AppSvc` depends on `DbSvc` | on |
| `wFault` | select | `none`, `start` (fails to start), `crash1` … `crash3` (crashes n times after starting) | `none` |
| `wRecovery` | choice | `none` (no action ×3), `restart-twice` (restart, restart, no action), `restart` (×3) | `restart-twice` |

### Rules

- **W1. Start types** [MS-ST]. Automatic: the boot pass of the service manager starts it (the model's `enabled` +
  `wantedBy` the root). Automatic (Delayed Start): the same, in the delayed pass (W5). Manual: started only when
  something asks; here only a dependent service (no unit link from the root). Disabled: never started, not even when
  a dependent asks (W3).
- **W2. A dependency is requirement and order in one** [MS-SCM]: the host's `depends` edge (requirement + `After=`).
  The service manager starts the services a service depends on first, even Manual ones, and starts the dependent only
  after them. There is no requirement without order (the `win-contrast` preset against the host's
  `requires-no-after`).
- **W3. Failure travels to dependents** [MS-ERR]: a dependency that fails to start, or that is Disabled (it gets
  1058), leaves the dependent unstarted with 1068 (`dependency`). Disabled wins over a start failure. A Disabled
  service nobody depends on is just stopped. In `compute`, a unit with `disabled` in the transaction gets the state
  `disabled` and blocks a `requires`/`depends` dependent ordered after it, as a failed unit does (rule 3).
- **W4. Stopping** asks to stop the dependents first [derived; `net stop` behaviour *(check)*; a direct stop
  request fails with 1051 `ERROR_DEPENDENT_SERVICES_RUNNING` while dependents run,
  <https://learn.microsoft.com/en-us/windows/win32/api/winsvc/nf-winsvc-controlservice>]. In the explanation
  only; the page does not stop services.
- **W5. Delayed start** [MS-SCM]: units that only the root's link to a delayed unit reaches (the delayed unit and
  what only it pulls in) start in the delayed pass, whose first slot is 1 + the latest slot of every other unit
  (`delayedFrom`). A delayed service an early unit depends on is started at once, with it. "After the delay" is
  a label on the slot: Microsoft gives no figure, so the page gives none.
- **W6. Recovery actions** [MS-REC]: a running service crashes n times (n = 1–3, `wFault`); crash k takes the action
  for the first, second or subsequent failure (k ≥ 3). "Restart the Service" starts it again (after 1 minute);
  "Take No Action" leaves it stopped (`crashed`), so later crashes cannot happen. The fail count resets after a set number of days
  (here 1 day, longer than the demo, so it never resets; the console's default is 0 *(check)*). A start failure
  (`wFault: start`) runs no recovery action: the actions fire on an unexpected termination, and on a stop with an
  error only when "Enable actions for stops with errors" is set *(check)*. A service that is not running after the boot cannot crash (the
  caption says so).
- **W7. A crash does not stop the dependents.** The SCM runs the crashed service's recovery actions; it does not stop
  or restart the services that depend on it *(check: derived from the SCM's documented behaviour, which describes
  dependency handling only at start and stop; the task file says "third crash leaves AppSvc dependent stopped", see
  NOTES.md)*.
- **Tie-break:** services in the same slot are drawn in name order (host rule 6).

### Expected numbers (pinned in `sim.test.js`)

| preset | DbSvc | AppSvc | others | delayed pass | crashes | result |
|---|---|---|---|---|---|---|
| `win-manual-dep` | 1 | 2 | 1 | — | — | all running |
| `win-disabled-dep` | 1 | 2 | 1 | — | — | DbSvc disabled (1058), AppSvc dependency failed (1068) |
| `win-delayed` | 2 | 3 | 1 | from slot 2 | — | all running; AppSvc in the last slot |
| `win-recovery` | 1 | 2 | 1 | — | restart, restart, no action | DbSvc crashed, stopped; AppSvc running (W7) |
| `win-contrast` | 1 | 2 | 1 | — | — | DbSvc failed to start, AppSvc dependency failed (1068) |
| `wDb: delayed`, AppSvc Automatic | 1 | 2 | 1 | none | — | DbSvc started at once for AppSvc (W5) |

### Presets

6. `win-manual-dep`: AppSvc Automatic, DbSvc Manual, dependency on, no fault (rule W2; misconception "Manual never
   starts by itself").
7. `win-disabled-dep`: DbSvc Disabled (W3; misconception "Disabled and Manual differ only at boot").
8. `win-delayed`: AppSvc Automatic (Delayed Start), DbSvc Manual (W5).
9. `win-recovery`: DbSvc crashes three times, recovery restart, restart, no action (W6, W7).
10. `win-contrast` (the task's `contrast`): DbSvc Manual and fails to start: the graph of the host's
    `requires-no-after`, but AppSvc waits and does not start (W2, W3; misconception "a dependency only orders").

`sim.json` entries: `win-manual-dep`, `win-delayed`, `win-recovery`.

### Captions (`winCaptionKey`)

In order: a crash happened → `cWinRestarted` (last action restart) / `cWinGaveUp` (AppSvc runs and depends on
DbSvc: it keeps running) / `cWinGaveUpAlone` (otherwise); AppSvc Disabled →
`cWinAppDisabled`; AppSvc not started (Manual) → `cWinAppManual`; AppSvc dependency failed → `cWinDisabledDep` /
`cWinDepFailed` (the task's second caption, with the slot); no dependency → `cWinNoDepDbOff` (DbSvc not started) /
`cWinNoDepFailed` / `cWinNoDep`; AppSvc delayed → `cWinDelayedAuto` (DbSvc Automatic, running since the boot) /
`cWinDelayed` (DbSvc started for it, just before it); DbSvc Manual → `cWinManualDep` (the task's first
caption, with the slots); DbSvc delayed → `cWinDelayedPulled`; else `cWinOrdered`. When crashes were asked for but
DbSvc is not running, the page adds `wNoCrash`. During the replay: `cReplay`, then `cReplayCrash` per crash column.

### Out of scope

Trigger-start services, service accounts and privileges, svchost grouping, load order groups, the real
dependencies of `LanmanServer`, `LanmanWorkstation` and `Spooler`, Run a Program and Restart the Computer as actions
(named in the explanation), stopping services (W4, explanation only), systemd `Restart=` (one line in the
explanation).
