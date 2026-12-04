# Proof-verifier agent: ROLE

## Job
Check a worker's proof against the task checklist and give a verdict: PASS, FAIL or UNSURE, with a reason per item.

## Inputs
- Task checklist and proof type
- Proof (signed check-in code, photo/link, PR link)
- Hard fact results from code (signature valid, reused, already paid)

## Outputs
- JSON verdict: `{"overall": ..., "items": [...]}` (see [docs/prompts/proof-verifier-prompt.md](../../docs/prompts/proof-verifier-prompt.md))

## Allowed tools
- Read proof and task
- LLM call (server-side key)

## Must never
- Override a failed hard fact check
- Trigger a payout directly
- Guess when proof is unclear (use UNSURE)
