<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# win-smb-session: spec

One concept: **an SMB session is built in order: Negotiate (the dialect), Session Setup (who you are, and a session
key), Tree Connect (the share). Signing and encryption are settled from the dialect and the policy.** Task:
`docs/tasks/w3/win-smb-session.md`; catalogue `win-smb-session` (§4.5.7). Stepper, drawn with kit view K1 (two
lanes, client and file server, and the "on the wire" column).

## Scene

- **PC07** (the client, ana logged on) and **FS01** (the file server, `fs01.quillmoor.example`), share
  `\\fs01\projects`. The names are win-kerberos's: ana's Kerberos logon there is the Session Setup here.
- **Agreed so far** panel: dialect, pre-authentication integrity, signing, encryption, user, tree (share), and
  "what a tamperer on the wire can do now".

## Dialects

Ordered, oldest first: `1` (SMB1, the dialect string *NT LM 0.12*), `2.0.2`, `2.1`, `3.0`, `3.0.2`, `3.1.1`
(MS-SMB2 §1.7, §2.2.3).

| Param | Value | Dialects |
|---|---|---|
| `clientOffers` | `smb1` | 1 |
| | `smb2` | 1, 2.0.2, 2.1 |
| | `smb3` (default) | 1, 2.0.2, 2.1, 3.0, 3.0.2, 3.1.1 |
| `serverMin` | `smb1` | 1 … 3.1.1 |
| | `smb2` (default) | 2.0.2 … 3.1.1 (SMB1 disabled) |
| | `smb3` | 3.0 … 3.1.1 |

The server's highest dialect is always 3.1.1.

## Rules

1. **Order.** Negotiate → Session Setup → Tree Connect → requests on the tree. No Tree Connect before the session is
   authenticated, no Session Setup before a dialect is agreed (MS-SMB2 §3.2.4.2, §3.2.4.2.3, §3.2.4.2.4; Microsoft
   *SMB protocol overview*). The model has no path that skips a phase; the test checks the order in every run.
2. **Dialect.** The server picks the highest dialect in both the client's offer and its own range (MS-SMB2
   §3.3.5.4). **Tie-break:** a client that supports SMB1 and 2.1 against a server that allows SMB1 gets 2.1, never
   SMB1. **Tie-break:** no common dialect (client offers only SMB1, server minimum SMB2; or client up to 2.1, server
   minimum 3.0) → negotiation fails, no session; outcome `no-dialect`, 3 steps
   (Microsoft *Stop using SMB1*: a client with only SMB1 cannot connect to a server with SMB1 removed). The
   server closes the connection to an SMB1-only client without a reply (MS-SMB2 §3.3.5.3.2) and answers a client that
   offers SMB2 with the error `STATUS_NOT_SUPPORTED` (§3.3.5.4).
3. **Features fixed by the dialect.** Signing exists in every dialect; encryption only in 3.x (3.0, 3.0.2, 3.1.1);
   pre-authentication integrity only in 3.1.1 (MS-SMB2 §3.3.5.4; Microsoft *SMB security enhancements*).
4. **Session Setup.** The user authenticates (the Kerberos AP exchange of win-kerberos, one folded step: the AP-REQ
   travels in the request, the AP-REP in the response). Both sides then hold the same **session key**; it never
   crosses the wire. The signing (and encryption) keys are derived from it (MS-SMB2 §3.2.5.3, §3.3.5.5.3).
5. **Signing.** The `signing` param is FS01's policy; PC07's is "enabled, not required": a Windows client before
   11 24H2, or a Home edition (Microsoft *Control SMB signing behavior*: 24H2 Pro, Enterprise and Education require
   signing outbound and inbound). Result (Microsoft *Overview of SMB signing*):
   - SMB2 and 3.x: messages are signed when either side **requires** it. "Enabled" has no effect (signing is always
     supported). So `required` → signed; `enabled` or `off` → not signed.
   - SMB1: signed when both sides enable it or one requires it. With PC07 enabled: `enabled` or `required` → signed;
     `off` → not signed.
   **3.1.1 exception:** the final SESSION_SETUP response and the TREE_CONNECT request are always signed, required or
   not: the first proves the pre-authentication hash, the second protects the tree connect (MS-SMB2 §3.3.5.5.3,
   §3.2.4.2.4).
   A signed message carries a signature made with a key derived from the session key; a receiver that finds the
   signature wrong rejects the message (MS-SMB2 §3.1.5.1, §3.3.5.2.4). The server's exact reply to a bad signature
   is `STATUS_ACCESS_DENIED`, with an optional disconnect (§3.3.5.2.4); the page says "rejected".
6. **Encryption.** The `encryption` toggle is FS01's per-share setting for `projects` (Microsoft *SMB encryption*).
   Settled at Tree Connect: the response says the share needs encryption; from then on every message on the tree is
   encrypted, which also authenticates it (an altered message fails to decrypt). With a 2.x or SMB1 dialect the
   share refuses the Tree Connect with `ACCESS_DENIED`: unencrypted access is rejected by default
   (`RejectUnencryptedAccess`); outcome `tree-denied`, 7 steps.
7. **Pre-authentication integrity** (3.1.1): both sides hash every Negotiate and Session Setup message and mix the
   hash into the key derivation, so a changed Negotiate (an offer with the newer dialects removed, a downgrade) makes
   the keys differ and the session fails (Microsoft *SMB security enhancements*). It does
   **not** prevent a downgrade to SMB1 (Microsoft *SMB security enhancements*): when SMB1 is both offered and allowed,
   the tamperer note says so. Shown as a feature chip and in the tamperer note; no preset alters the Negotiate.
8. **Tamper** (toggle): after one good request on the tree, a man in the middle alters a WRITE request (step 9).
   - signed or encrypted → the check fails, FS01 rejects the message; outcome `rejected`;
   - neither → FS01 accepts the altered data and nobody notices; outcome `tampered`.
9. **Default signing policy** differs by role: a domain controller requires signing; on a member server it is not
   required inbound (Windows Server 2025 requires it outbound only; Windows 11 24H2 Pro and up both ways); clients require it for
   `\\*\SYSVOL` and `\\*\NETLOGON` (hardened paths) (Microsoft *Overview of SMB signing*) *(check exact defaults)*.
   Explanation text only, not modelled.

## Steps

One step = one message, one pair of messages or one settlement:

| n | phase | rows |
|---|---|---|
| 1 | `tcp` | PC07 → FS01: TCP connection to port 445 |
| 2 | `negotiate` | NEGOTIATE request: the offered dialects |
| 3 | `negotiated` | NEGOTIATE response: the chosen dialect (or, with no common dialect, an error response, or for an SMB1-only client a closed connection: end) |
| 4 | `session-req` | SESSION_SETUP request with the Kerberos AP-REQ (folded) |
| 5 | `session` | SESSION_SETUP response with the AP-REP: session key on both sides, user known |
| 6 | `settled` | a note on each lane: signing on or off |
| 7 | `tree` | TREE_CONNECT request `\\fs01\projects` and response (TreeId, encrypted share or not; or `ACCESS_DENIED`: end) |
| 8 | `io` | QUERY_DIRECTORY request and response on the tree (signed, encrypted or plain): end unless tamper |
| 9 | `tampered` | (tamper on) WRITE altered in transit: rejected or accepted |

A client that still speaks SMB1 really sends an SMB1 NEGOTIATE with dialect strings, the server answers with the
wildcard 2.??, and a second SMB2 NEGOTIATE follows; the page folds that into one request listing every dialect.
SMB1 uses the SMB1 command names: `NEGOTIATE`, `SESSION_SETUP_ANDX`, `TREE_CONNECT_ANDX`, `FIND_FIRST2`,
`WRITE_ANDX`. The CREATE that opens the share's root before the listing is folded into step 8 (opening files is out
of scope).

## Expected numbers (checked with an independent Python hand model before coding; NOTES.md, "Checks")

| Preset | Params | Steps | Dialect | Outcome |
|---|---|---|---|---|
| `modern` | smb3, min smb3, signing required | 8 | 3.1.1 | ok, signed |
| `downgrade-blocked` | smb3, min smb2, signing enabled (the defaults) | 8 | 3.1.1 | ok, not signed |
| `tamper` | smb3, min smb2, signing required, tamper | 9 | 3.1.1 | rejected |
| `no-common-dialect` | smb1, min smb2 | 3 | none | no-dialect |
| `encrypted` | smb3, min smb2, signing enabled, encryption | 8 | 3.1.1 | ok, encrypted |

Other cases: smb2 client vs min smb1 → 2.1, 8 steps; smb2 client vs min smb3 → no-dialect, 3; SMB1 both,
signing enabled, tamper → signed, rejected, 9; smb3, signing enabled, tamper → tampered (accepted), 9; encryption
and tamper with signing off → rejected, 9; encryption with a 2.1 dialect → tree-denied, 7. Maximum over all 108
combinations: 9. The page's `sim.json` `steps` is 8 (the defaults).

## Out of scope

The authentication exchange itself (win-kerberos, win-ntlm-vs-kerberos), DFS referrals (win-dfs), oplocks and
leases, multichannel, opening specific files, the 3.0 "validate negotiate" check, signing and cipher algorithms,
drive-letter mapping (mentioned only as a misconception).
