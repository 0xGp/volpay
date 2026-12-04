# 1. Reframe

Source: https://github.com/cursor/plugins/blob/main/pstack/skills/reframe/SKILL.md

## What the skill says (summary)
- Teach the expert words for what is being built, starting from the operator's own files and description.
- If the description could name more than one problem, list 2–3 candidate problems, each with the term that names it and the sign that tells it apart.
- Give 8–12 terms ranked by how much each changes what gets built, with a real example for each; cut any citation you can't confirm.
- Pick 2–3 neighboring fields that solved the same shape of problem; say what carries over and where it breaks.
- Name what wasn't mentioned but should matter. Rewrite the description with the new words.

## How we use it for scope (project rule)
Before any task, the agent writes a short reframe:
1. **Task in one sentence.**
2. **End goal it serves** (quote [../SCOPE.md](../SCOPE.md)).
3. **In scope?** yes / no. If no → add to [../questions/open-questions.md](../questions/open-questions.md), stop.
4. **Expert terms** that name the problem (e.g. allowlist, review-before-settle, linearizability, liveness).
5. **Done means** (falsifiable check).

## Expert words for this project
| Term | Plain meaning | Where it applies |
|---|---|---|
| Governed account | Smart account whose rules decide who can act and where money goes | Bloxchain treasury |
| Allowlist | List of allowed payees; empty = nothing allowed | Worker payouts |
| Review-before-settle | Routine payouts go through; sensitive ones wait for a person | Big payouts |
| Requester role | Can ask for a payment, cannot approve or submit | Payout agent |
| Linearizability | Once confirmed, everyone sees the new state | Payout status in DB vs chain |
| Vacuously true | "All passed" when nothing ran | Test reports must show test count |
