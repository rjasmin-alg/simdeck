<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-ipam-reconcile: specification

One concept: **IPAM's records drift from the DHCP and DNS servers; stale reservations, overlapping ranges.** Task file:
`docs/tasks/w3/win-ipam-reconcile.md`. Model: `sim.js`; tests: `sim.test.js`, one or more per rule below. Sources and
what is unchecked: `NOTES.md`.

## Scene

- One range, `10.0.10.0/24`. Addresses are kept as their last octet (20 = 10.0.10.20).
- **DHCP1**: scope .10–.200 with exclusion .10–.49 (statics and reservations live in the exclusion); reservation .30
  for printer PRN-9 (MAC `00:1b:a9:20:09:30`); leases .30 (PRN-9) and .120 (LAPTOP-A), last seen at 10:00 on day 0.
  **DHCP2**: no scope in this range at the start.
- **DNS**: `prn-2` A .20 and PTR .20 → prn-2 (a static printer); `prn-9` A .30 and PTR .30 → prn-9.
- **IPAM**: one range (DHCP1's scope, added by a run); addresses .20 `prn-2` static and .30 `prn-9` reserved. Leases are
  not IPAM records (Microsoft: "IPAM does not automatically add DHCP leases"); IPAM keeps the leases it collected only
  for its in-use count.
- **On the network** (what is really there, for the audience): PRN-2 at .20, PRN-9 at .30, LAPTOP-A at .120.
- The clock starts at 10:00 on day 0. IPAM's last run was at 6:00 and found everything consistent.

## State

`t` (minutes from day 0, 0:00), `lastCollection`, `lastSlot` (the last scheduled run), `ipam: { ranges: [{ id, server,
from, to, failover, status }], addresses: [{ ip, host, mac, assignment: static|reserved, dnsStatus, reservationStatus
}], leases }`, `dhcp: [{ server, scopes: [{ from, to, excl, failover }], reservations: [{ ip, mac, name }], leases:
[{ ip, mac, host, lastSeen }] }]`, `dns: [{ name, type: A|PTR, data }]`, `net: [{ name, ip, up }]`, `dirty` (server
items changed since the last run: the ⌛ marks), `edited` (addresses IPAM's admin changed since the last run),
`scriptDone`, `pending` + `pendingAt` (the admin's follow-up), `done`, `stale`, `log`, `last` (for the caption).

## Params

| key | values | default | what |
|---|---|---|---|
| `action` | `reservation` / `dns` / `overlap` / `retire` | `reservation` | the change made outside IPAM |
| `ipamToo` | bool | off | reservation only: meanwhile an IPAM admin records .45 static for SRV-7 |
| `reconcileDirection` | `server` / `ipam` | `server` | server → IPAM or IPAM → server |
| `collectAt` | step number or −1 | −1 | the "Run collection now" button: the step after which the admin starts a run |

## The scripts (rule 1: all of it happens outside IPAM)

| action | event | time | what changes |
|---|---|---|---|
| reservation | change | 10:05 | DHCP1 gets reservation .45 → CAM-1 (`a4:14:37:c1:00:45`, name `cam-1`) |
| reservation | lease | 10:30 | CAM-1 leases .45; DHCP1 registers A `cam-1` → .45 and PTR .45 → cam-1, replacing any record of that name or address |
| reservation | ipamEdit | 11:00 | only with `ipamToo`, and only while IPAM shows .45 free: IPAM records .45 static `srv-7` |
| dns | change | 10:05 | `prn-2` A → .21 and PTR .21 → prn-2; PTR .20 removed. The printer stays at .20 |
| dns | print | 11:00 | a user prints to `prn-2` (resolve A → the device up at that address). Skipped once reconciled |
| overlap | change | 10:05 | DHCP2 gets scope .100–.150, no failover with DHCP1 |
| overlap | lease | 11:00 | DHCP2 leases .120 to LAPTOP-B; LAPTOP-A still holds .120 from DHCP1 |
| retire | change | 10:05 | PRN-9 is unplugged (down); DHCP, DNS and IPAM are not touched |
| retire | days | day 60, 11:00 | every client still on the network renews its lease (`lastSeen` = now); PRN-9's stays day 0 |

## One step

One event: the earliest of

1. the next script event not yet done (at its time, or now if the clock has passed it);
2. a manual run, if the button was pressed (`collectAt ≤ n − 1`) and none ran yet: at `t + 5` min;
3. the next scheduled run (event kind `collect`), at the next 6-hour slot (0:00, 6:00, 12:00, 18:00) after the last
   scheduled run, **only if something on a server or in IPAM changed since the last run** (`dirty`, `edited`). A run
   with nothing new is folded: it happens, and it becomes IPAM's last run, but no step stops there (statuses can't
   change). A manual run does not move the schedule;
4. the admin's follow-up, 15 min after what caused it: **reconcile** after a run that flagged anything (≠, ?, ⧉), once
   per run of the sim; **check print** (dns) after the reconcile; **compare** reservations with lease history (retire)
   after the run that follows the 60 days. A follow-up already owed keeps its time: a later run (a manual one, say)
   neither cancels nor moves it.

**Tie-break (same minute):** change, ipamEdit, lease, print, days, run, reconcile, check, compare; a manual run before a
scheduled one. A manual run pressed at step 0 therefore comes after the 10:05 change, at 10:10. Nothing left: the run
ends (at most 20 steps).

## Rules

1. **IPAM is a periodic copy.** A change made directly on a DHCP or DNS server is not in IPAM until its next
   collection run; until then IPAM shows its old records and statuses as if they were true. IPAM collects DHCP and DNS
   configuration every 6 hours (ServerConfiguration task, 6 h; DNS records in 2016, every 6 h). Source: Microsoft,
   "Walkthrough: Demonstrate IPAM in Windows Server 2012" (task table); "DNS Resource Record Management". **Checked.**
   The run at 12:00 in the task's preset fits the 6-hour slots.
2. **DNS status** for an address IPAM records with a host name: A(host) must give the address and PTR(address) must
   give the host. A record pointing elsewhere or a PTR naming another host → **mismatch**; a missing record (and none
   pointing elsewhere) → **not found**; else **consistent**. **Tie-break:** mismatch wins over not found. An address
   without a host name has no DNS status. Derived *(check)*: IPAM's own columns are sync statuses (NOTES.md).
3. **Reservation status:** IPAM records a reservation → the DHCP server must hold one at that address for the same MAC
   (other MAC → mismatch; none → not found). IPAM records none (static) but a server holds one → mismatch. Neither →
   no status. Derived *(check)*.
4. **Overlap:** two ranges overlap when they share at least one address (touching is not overlapping); both are
   flagged ⧉. Scopes in one failover relationship are one range, not an overlap. Source: Microsoft, "Get-IpamRange":
   "IP ranges are marked overlapping if they belong to same address space and their start and end IP addresses
   overlap" (**checked**); failover as one range *(check)*.
   A run adds what IPAM has no record of: a new scope becomes a range (Microsoft, "Managing IP Address Space": "IP
   address ranges are automatically entered into the IPAM database when DHCP scopes are discovered", **checked**), a new
   reservation becomes a reserved address (not by IPAM itself: jj878303, "IP address blocks and individual IP addresses are not
   automatically added to the IPAM database"; a script the admin has scheduled imports it, folded into the run here,
   and the page says so).
5. **Reconcile** copies one side onto the other for every flagged address, the side the admin picks:
   - reservation, server → IPAM: IPAM takes the server's reservation (reserved, MAC, name) or, with none, becomes
     static; IPAM → server: the server's reservation at that address is deleted, and IPAM's is created if IPAM records
     one;
   - DNS, server → IPAM: IPAM's address moves to where A(host) points (if there is an A record and IPAM has nothing
     there); with no A record there is nothing to copy and ? stays; IPAM → server: A(host) and PTR(address) are written
     from IPAM, replacing any A of that host and any PTR of that address or naming that host;
   - overlap: nothing to copy, both sides agree that both ranges exist; ⧉ stays.
   IPAM refreshes the statuses of what it wrote or recorded at once. Reconciling IPAM → server undoes a correct change;
   server → IPAM records a wrong one. IPAM has no single "Reconcile" action: in IPAM the admin does this by hand
   (NOTES.md). Derived.
6. **Stale reservation:** a reservation whose MAC has not been seen in any lease for **30 days** or more. IPAM raises no
   flag for it (every side agrees); only comparing reservations with lease history shows it. DHCP leases last 8 days
   (Windows DHCP default *check*), so PRN-9's lease has expired long before day 60, while its reservation, A and PTR
   stay. The 30-day threshold is the model's *(derived)*.
7. **Tie-break: both sides changed the same row between runs.** A run never changes a record IPAM already has,
   whichever side changed it; when both did, IPAM shows a mismatch and changes nothing until the admin chooses. Derived.

## Expected runs (tests)

Event kinds in the tests: `change`, `lease`, `ipamEdit`, `print`, `days`, `collect` (a run), `reconcile`, `print` (the
check after a reconcile), `compare`.

| preset | params | steps | events (time) |
|---|---|---|---|
| outside-change | defaults | 3 | change 10:05, lease 10:30, run 12:00: .45 added, reserved, ✓ |
| dns-mismatch | dns, IPAM → server | 5 | change 10:05, print 11:00 (→ .21, nobody), run 12:00 (.20 DNS ≠), reconcile 12:15 (A and PTR back to .20), print 12:30 (PRN-2) |
| overlap | overlap | 4 | change 10:05, lease 11:00 (two devices at .120), run 12:00 (DHCP2 range added; both ⧉), reconcile 12:15 (nothing copied) |
| stale-reservation | retire | 4 | change 10:05, days (day 60 11:00), run (day 60 12:00; nothing flagged; 3 in use: .20, .30, .120), compare 12:15 (.30 stale, 60 days) |
| wrong-direction | dns | 5 | as dns-mismatch, reconcile server → IPAM: IPAM records prn-2 at .21, all ✓; print 12:30 → .21, nobody |
| both-changed | ipamToo | 5 | change, lease, ipamEdit 11:00, run 12:00 (.45 DNS ≠ and reservation ≠, nothing added), reconcile 12:15 (IPAM takes cam-1's reservation) |

The page opens on the defaults: `sim.json` `steps` 3. "Run collection now" after step 1 of dns gives change 10:05, run
10:10, reconcile 10:25, print 10:40; the 12:00 run has nothing new and is folded. Pressed after step 4 of dns
(the reconcile), a manual run comes at 12:20 and the check print still comes at 12:30.
