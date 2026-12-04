# ADR 004: AI verification in three layers

**Status:** Proposed

## Context
Hard question: how does anyone know the AI's approval is right?

## Decision
1. **Hard fact checks (code):** signed check-in code valid and from the desk lead, not reused, task not paid before; **or** (MVP, ADR 008) GitHub says the security/bug-bounty PR is merged and bound to the task, task not paid before.
2. **AI checklist verdict:** pass / fail / unsure with a reason per checklist item. "Unsure" goes to the organiser.
3. **On-chain money rules:** allowlisted payees, requester-only agent role, review for big payouts.

Auto-pay only when: all hard facts pass AND AI says pass AND bounty is small AND worker is listed.

## Consequences
- Worst case of a wrong AI "yes": a small payout to a listed worker, visible in the audit log.
- Log proof, fact checks, AI verdict and tx together.
