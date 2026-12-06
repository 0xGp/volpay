# ADR 010: Marketplace matching (list → claim → assign)

**Status:** Accepted  
**Date:** 6 Dec 2026

## Context

Agentic Markets wants agents in an economic loop. Volpay previously locked MVP to **assigned-only** (organiser picks worker ENS at create). Owner chose **B + Keep**: the task board becomes a real market board (list → claim interest → organiser/agent assigns) while **money rules stay** ENS resolve + Bloxchain allowlist. Open “pay anyone” and URL-as-proof remain out of scope.

## Decision

1. Organiser **lists** a bounty on the market board without a required assignee (`workerEns` null until assign), with up to **3 free-typed tags**.
2. Workers set skill tags; **Take over** claims listings with tag overlap (**rules-based, no LLM**), or manual claim; agent may hold at most **2 unresolved** and pick up at most **2 per UTC day** (capacity error state); organiser **assigns** one claim → exclusive GitHub↔ENS payee.
3. After assign, worker agent **polls GitHub** for PRs by the worker’s login on the task repo (webhooks stretch later). Human PR # paste remains fallback.
4. Payout still requires assigned `workerEns`, signed structured receipt, hard facts, AI checklist, then Bloxchain. Marketplace is **matching only**.

## Consequences

- Schema: nullable `workerEns`, `marketStatus`, `tags` / `skillTags`, `task_claims`, worker agent profile fields.
- SCOPE item 3 becomes market list/claim/assign; parked “open claim marketplace” line is un-parked for matching only (not severity platforms / open pay).
- Proof and payout code paths refuse tasks with no assignee.
- Feature doc: [../features/market-board.md](../features/market-board.md).
