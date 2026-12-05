# ADR 004: AI verification in three layers

**Status:** Proposed

## Context
Hard question: how does anyone know the AI's approval is right?

## Decision
1. **Hard fact checks (code):**  
   - `signed_check_in`: signed check-in code valid and from the desk lead, not reused, task not paid before; **or**  
   - `github_security_pr` (MVP, [ADR 008](008-github-security-bounty-proof.md)): worker **EIP-712-style signature** on a structured proof receipt; GitHub (or fixture) confirms PR **merged**; **merge commit SHA** matches the receipt; **repo/issue** bind to the task; **worker ENS** resolves and matches the assigned worker; task not paid before.  
   A PR **URL alone is not** a hard fact and is not accepted as proof.
2. **AI checklist verdict:** pass / fail / unsure with a reason per checklist item. For GitHub, the checklist is evaluated against the **merge commit** / security-fix items. "Unsure" goes to the organiser.
3. **On-chain money rules:** allowlisted payees, requester-only agent role, review for big payouts (Bloxchain).

Auto-pay only when: all hard facts pass AND AI says pass AND bounty is small AND worker is listed.

## Consequences
- Worst case of a wrong AI "yes": a small payout to a listed worker, visible in the audit log.
- Log proof (receipt or check-in payload), fact checks, AI verdict and tx together.
