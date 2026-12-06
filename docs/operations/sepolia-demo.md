# Sepolia live payout test

Run this only with real Sepolia hashes. Do **not** claim paid without an explorer link.

## Before you start

| Check | Where |
|---|---|
| App running + `DATABASE_URL` | local / Vercel |
| Relay keys + Particle account + USDC token | `.env` (already set for demo) |
| Treasury has Sepolia USDC | `/organiser/fund` → In account |
| Organiser fund covers the bounty | Credit a deposit tx if Your fund is short |
| **Payout agent** On + **Particle Guard** On | `/organiser/settings` → Agents |
| Chip shows **Relay keys ready** | same Settings card |

If either agent toggle is Off, Pay bounty stays **waiting** with no hash.

## Path A — allowed payout (happy path)

1. **Organiser** connects GitHub + wallet ENS.
2. **Wallet** — if needed: Circle faucet → send USDC to treasury → paste deposit hash → Credit.
3. **Settings** — turn **Payout agent** and **Particle Guard** On.
4. **List** a bounty (`/organiser/tasks/new`) with tags, bounty ≤ Your fund, proof `github_security_pr`, assign worker ENS (or list → claim → assign).
5. **Worker** connects, links payout wallet, takes over / gets assigned, merges a PR, records PR # + merge SHA, signs the proof receipt.
6. **Organiser** opens `/organiser/proofs/[id]` — hard facts pass, checklist not FAIL.
7. **Pay bounty** (or let the rail request). Wait for badge **allowed** + `txHash`.
8. Open `https://sepolia.etherscan.io/tx/<hash>`. Confirm USDC left the Particle account toward the ENS-resolved worker.
9. **Worker** `/worker/payouts` and wallet USDC should reflect the live payment (not mock $90).

## Path B — blocked / waiting (guards)

| Case | Expected |
|---|---|
| Settings Agents Off | Row **waiting**, no hash |
| Payee is raw `0x` (not ENS) | **blocked** / refuse before settle |
| Organiser fund &lt; bounty | Refuse — other organiser’s deposit unused |
| Hard facts FAIL | No payout |
| Checklist FAIL | No payout |

## Evidence to keep

- Sepolia tx hash (allowed)
- Particle account address + worker ENS resolved address
- Screenshot of Settings both On + Relay keys ready (optional)
- Do not paste private keys into docs or the form

## Status language

- **VERIFIED** — only with explorer link / tx hash / test log
- **NOT VERIFIED** — path built, no hash yet
- Never say the payout agent holds the treasury
