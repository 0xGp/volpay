# Phase 03 — Deadline build order (Sun 6 Dec 2026)

**Status:** Locked owner order — **GitHub vertical live** (`lib/github` + OAuth + Postgres tasks/proofs/workers; boards share DB).  
**Deadline:** SCOPE — submit target **Sun 15:00–16:00 WAT**; hard stop **18:00 WAT**.  
**UI mock:** done (merged PR #6). Live order below.

## Rule

Each vertical must pass **doc + test + result + end-goal + verifier (VERIFIED)** before the next vertical starts. No skipping gates. Ship path still applies: work branch → PR → `dev` → test on `dev` → `main` only when owner releases.

## Order (locked)

```text
1  GitHub (everything GH first)
2  ENS (only after GitHub gates pass)
3  Blockchain / Bloxchain + payout agent
4  Uniswap treasury fund (last partner rail)
5  Connect-the-pieces live session (how everything wires)
6  Debug session
7  Retest after fixes
8  Full live demo rehearsal
9  Push / merge to `dev` → test again on `dev`
10 Owner release → `main` / production → final live check
11 Landing page (last — brand + demo CTA before submit)
```

### 1 — GitHub first

Live (or fixture-backed) paths only for GitHub-shaped work:

- OAuth / Connect GitHub (organiser org + worker login)
- Import repo, user search, exclusive GitHub↔ENSv2 map (Phase 02 live)
- Assignment notify on connect
- Signed structured proof receipt hard facts (merged PR, SHA, repo/issue bind) — research 06
- Agent / worker desk steps that depend on GitHub proof

**Gate out:** feature docs + specs green; selftests / API tests with evidence; end-goal slice (“assign → connect → notify → submit receipt facts”) VERIFIED. Then ENS.

### 2 — ENS after GitHub

- Parent + subnames on Sepolia (`volpay.`, `payout.`, `amaka.`, `tunde.`)
- Resolve at pay-out only (never pay GitHub identity)
- Profile / text records as needed for demo

**Gate out:** resolve evidence (explorer / live UI) + tests; verifier VERIFIED. Then blockchain.

### 3 — Blockchain (Bloxchain + agents)

- BasicAccount roles, allowlist, AGENT_REQUESTER
- Payout agent request + relay Broadcaster
- Allowed payout + blocked payout (SCOPE demo criteria 1–2)
- Proof-verifier agent (hard facts → AI checklist → money rules) — fixture AI allowed per cut list

**Gate out:** Sepolia tx evidence for allow + block; docs/tests; VERIFIED. Then Uniswap.

### 4 — Uniswap last (fund rail only)

- One Sepolia fund/convert into BasicAccount (ADR 009)
- Never bypasses allowlist / ENS payee
- Cut list #1 if liquidity fails: keep SDK/calldata + README pointers

**Gate out:** swap tx or documented fallback + form/FEEDBACK; VERIFIED.

### 5–8 — Integration, debug, retest, full live

Wire GitHub → ENS → Bloxchain → (optional Uniswap) in one path. Debug session. Fix. Retest. Full live rehearsal against [SCOPE demo acceptance](../SCOPE.md). Video checklist here; landing comes after ship gates.

### 9–10 — `dev` then production

Merge work into `dev`, redeploy, test again. Owner-only merge `dev` → `main` / production. Final live check before submit window.

### 11 — Landing page (last)

Public `/` (or dedicated landing): brand-first hero, one CTA into Organiser / Worker / live demo. **After** live path works and `dev`/prod checks pass — last polish before submit. Needed for ENS “working live demo link” and first impression; do not start it before steps 1–10.

## Parallel (non-blocking)

| Track | When |
|---|---|
| README / FEEDBACK / forms / video outline | After each vertical’s gate, finalize in steps 8–10 |
| Postgres / Vercel env | Before step 1 live APIs |
| Landing page | **Last** — step 11 only |

## Cut list reminder

If time runs out, drop in SCOPE cut-list order (Uniswap live → …). Keep a minimal landing if time is tight, but order stays **landing last**.

## Relation

- Phase 02 UI mock: [02-functionality-github-ens-assign.md](02-functionality-github-ens-assign.md)  
- End goal / acceptance: [../SCOPE.md](../SCOPE.md)  
- Needs (keys, ENS, Bloxchain): [../NEEDS.md](../NEEDS.md)
