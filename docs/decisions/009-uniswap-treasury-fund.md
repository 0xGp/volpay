# ADR 009: Uniswap as treasury fund rail (not payout brain)

**Status:** Superseded for demo target (owner, 6 Dec 2026) — **not** a partner prize for this submission. Code/docs may remain as optional fund tooling; demo and prize forms target **ENS + ParticleCS only**.

## Context

Earlier owner decision required three partner prizes (ENS, ParticleCS, Uniswap). On the deadline track the owner chose **two prizes only** and to stress the **AI agent** theme (proof verifier + payout agent) with ENS identity and Bloxchain money rules.

## Decision (current)

- **Do not** demo or submit Uniswap as a partner prize for this hackathon.
- Treasury may be funded by **direct deposit** into the Bloxchain account.
- Payout path unchanged: resolve worker ENS → payout **agent** requests → relay → Bloxchain allowlist.
- Prior Uniswap-as-fund-rail design stays documented below as historical / optional — never a payee bypass.

## Historical decision (4 Mar 2026)

- Use Uniswap (Sepolia) only to convert/fund the Bloxchain treasury into the payout token.
- Uniswap never replaces the payee allowlist.
- Cut-list fallback was always: skip live swap, keep README pointers.

## Consequences

- Partner prizes: **ENS + ParticleCS**.
- Demo story: AI verify → AI/agent payout request → ENS resolve → allow/block on Bloxchain.
- Uniswap form / FEEDBACK Uniswap section are optional, not required for ship.
