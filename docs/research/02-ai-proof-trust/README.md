# 02: AI proof trust

## Problem
If an AI agent approves proofs, how does anyone know the approval is right?

## Approach (see ADR 004)
| Proof type | Hard check (code) | AI checks | Auto-pay? |
|---|---|---|---|
| Signed check-in code / QR | Signed by desk lead, names this task and worker, inside shift time, not used before | Nothing needed | Yes, if small and listed |
| Merged GitHub PR (DAO) | GitHub API: merged into right repo, author linked to worker, not paid before | Does the PR match the task? | Yes, if small and AI says match (roadmap) |
| Photo or link | File exists, not reused (hash) | Does it show the task done? | No: organiser approves |

## Answer to the hard question
Three layers: hard facts by code → AI checklist with reasons and "unsure" option → on-chain money rules (listed payees, requester-only agent, review for big payouts). The worst case of a wrong AI yes is a small payout to a listed worker, visible in the audit log.

OpenAI wiring (API, Structured Outputs, env, verify-vs-solve): [07-openai-proof-verifier](../07-openai-proof-verifier/README.md).
