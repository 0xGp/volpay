# 07: OpenAI for Volpay proof-verifier (and related AI)

## Problem

Volpay’s second verification layer is an **AI checklist verdict**: pass / fail / unsure **per checklist item**, with short reasons ([ADR 004](../../decisions/004-ai-verification-layers.md)). The **proof-verifier agent** must never override failed hard facts, never trigger payouts, and must prefer UNSURE over a wrong PASS ([agents/proof-verifier-agent/ROLE.md](../../../agents/proof-verifier-agent/ROLE.md)).

This research locks **how OpenAI is used** in the product: what it sees, what it returns, which API/models/env, and what it must **not** do (including “solve the issue” confusion).

Related: [prompts/proof-verifier-prompt.md](../../prompts/proof-verifier-prompt.md), [features/verification.md](../../features/verification.md), [research/02-ai-proof-trust](../02-ai-proof-trust/README.md), [research/06-github-org-bounty-proof](../06-github-org-bounty-proof/README.md), [NEEDS](../../NEEDS.md) #4, open question #6 (LLM provider).

## What OpenAI is for in Volpay (use cases)

| Use case | In MVP? | What the model does | What it must not do |
|---|---|---|---|
| **A. Proof-verifier (layer 2)** | **Yes — primary** | Read task checklist + hard-fact results + proof context; emit structured PASS/FAIL/UNSURE per item | Override hard facts; call Bloxchain; invent missing proof |
| **B. Security checklist on merge commit** | **Yes — GitHub path** | Given PR/issue text + optional diff/commit summary from GitHub, score security-fix checklist items | Merge PRs; push code; invent that a CVE is fixed without evidence |
| **C. Check-in checklist** | Thin path | Score volunteer checklist against signed check-in metadata / notes | Approve unpaid or failed signatures |
| **D. Organiser “validation debate” copy** | Optional UI | Summarise why gate is held (unsure items) for humans | Auto-approve payouts |
| **E. Coding agent that “solves” the bounty issue** | **Out of money path** | UI-first “Start agent” on worker desk is a **workflow simulation**; a future coding agent may use tools/models separately | Must not be the pay gate. Payout still requires receipt + hard facts + verifier + allowlist |

**Product rule:** OpenAI **judges proof**. It does **not** pay. It does **not** replace ENSv2 or Bloxchain. Worker “agent solves issue” is work execution (GitHub PR); Volpay’s OpenAI integration for MVP is **verification**, not autonomous repo write.

## Official links (start here)

| Need | Link |
|---|---|
| OpenAI Platform (API keys) | https://platform.openai.com |
| API keys settings | https://platform.openai.com/api-keys |
| API docs home | https://platform.openai.com/docs |
| Responses API (recommended for new work) | https://platform.openai.com/docs/api-reference/responses |
| Migrate to Responses | https://developers.openai.com/api/docs/guides/migrate-to-responses |
| Chat Completions create | https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create |
| Structured Outputs | https://developers.openai.com/api/docs/guides/structured-outputs |
| Models list / pricing overview | https://platform.openai.com/docs/models |
| Rate limits | https://platform.openai.com/docs/guides/rate-limits |
| Safety best practices | https://platform.openai.com/docs/guides/safety-checks |
| OpenAI Node SDK | https://github.com/openai/openai-node |
| Usage / billing | https://platform.openai.com/usage |

## Recommended integration shape (hackathon)

### Provider decision

| Choice | Notes |
|---|---|
| **OpenAI** (this doc) | Strong structured JSON; fast to wire; answer open question #6 if owner accepts |
| Scripted / fixture verdicts | SCOPE cut list #6 — demo without live key |
| Short fixed checklist + simple model | SCOPE cut list #3 / #6 |

**MVP wire path:** server-only `OPENAI_API_KEY` → proof-verifier module → Structured Outputs JSON → audit log. Never expose the key to the browser.

### Model (suggested)

| Role | Suggestion | Why |
|---|---|---|
| Default verifier | `gpt-4o-mini` (or current mini-class chat model on Platform) | Cheap, supports Structured Outputs, enough for checklist scoring |
| Harder security diffs | `gpt-4o` / later flagship if mini is weak on diffs | Optional upgrade; keep mini for demo cost |

Confirm the exact snapshot id in Platform before demo — model names change; treat the string as config (`OPENAI_MODEL`).

### API style

1. Prefer **Structured Outputs** with a strict JSON Schema so `overall` and per-item `verdict` enums cannot drift ([Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)).  
2. Prefer **Responses API** for new code if the team adopts it ([Migrate to Responses](https://developers.openai.com/api/docs/guides/migrate-to-responses)); Chat Completions + `response_format.json_schema` is also fine for a thin Next.js route.  
3. Temperature **0–0.2** for verifier stability.

## Verdict JSON schema (target)

Align with [proof-verifier-prompt.md](../../prompts/proof-verifier-prompt.md):

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["overall", "items"],
  "properties": {
    "overall": {
      "type": "string",
      "enum": ["PASS", "FAIL", "UNSURE"]
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["item", "verdict", "reason"],
        "properties": {
          "item": { "type": "string" },
          "verdict": { "type": "string", "enum": ["PASS", "FAIL", "UNSURE"] },
          "reason": { "type": "string" }
        }
      }
    }
  }
}
```

**Overall rule (code, not only prompt):**

- Any hard fact fail → force `overall: FAIL` (do not call the model, or call only for logging but ignore PASS).  
- Else model runs.  
- Auto-pay only if hard facts pass **and** `overall === PASS` **and** small bounty **and** worker allowlisted ([ADR 004](../../decisions/004-ai-verification-layers.md)).  
- `UNSURE` → organiser validation debate UI (already in `/organiser/proofs/[id]`).

## Inputs the model may see

### GitHub security path (`github_security_pr`)

| Input | Source |
|---|---|
| Task title, checklist, bounty, assigned `workerEns` | Task board / DB |
| Hard facts object | `lib/verification` / GitHub GET PR ([research 06](../06-github-org-bounty-proof/README.md)) |
| Receipt fields | Worker signed receipt (no bare URL) |
| Issue title/body (optional) | GitHub Issues API |
| PR title/body + `merge_commit_sha` | GitHub Pulls API |
| Diff / patch summary (optional) | PR files or commit API — truncate aggressively for tokens |

### Check-in path (`signed_check_in`)

| Input | Source |
|---|---|
| Checklist + shift window | Task |
| Hard facts (signature, reuse, paid) | Code |
| Check-in payload metadata | Desk-lead EIP-712 message |

**Do not send:** private keys, `.env`, Broadcaster keys, full wallet secrets, unrelated repo secrets.

## “Solve the issue” vs verify the fix

| Phrase in UI | Meaning in architecture |
|---|---|
| Worker **Start agent** → create PR | Human or coding agent **implements** the fix on GitHub |
| OpenAI proof-verifier | **Judges** whether the submitted proof / merge evidence satisfies the checklist |
| Payout agent + Bloxchain | **Pays** allowlisted ENSv2 address after layers pass |

If the team later adds an OpenAI-powered coding agent (tools: read issue, propose patch), that is a **separate** agent with its own ROLE — it must not write `overall: PASS` into the payout path. Keep verification in `proof-verifier-agent`.

## Env vars (no secrets in git)

| Variable | Purpose |
|---|---|
| `OPENAI_API_KEY` | Server-side Platform key ([API keys](https://platform.openai.com/api-keys)) |
| `OPENAI_MODEL` | e.g. `gpt-4o-mini` |
| `OPENAI_BASE_URL` | Optional; default Platform API (or Azure-compatible proxy if used) |
| `PROOF_VERIFIER_MODE` | `openai` \| `fixture` \| `scripted` — fixture for cut-list demo |

Also keep legacy placeholder `LLM_API_KEY` in [`.env.example`](../../../.env.example) aliased or migrate callers to `OPENAI_API_KEY`.

Never log prompts that contain secrets. Never return the API key to the client.

## Example call shape (Chat Completions + Structured Outputs)

Conceptual — wire in `lib/verification` / proof-verifier module:

```ts
// Server-only. Pseudocode.
const response = await openai.chat.completions.create({
  model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  temperature: 0,
  messages: [
    { role: "system", content: PROOF_VERIFIER_SYSTEM }, // from docs/prompts
    { role: "user", content: JSON.stringify(payload) },
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "proof_verdict",
      strict: true,
      schema: PROOF_VERDICT_SCHEMA,
    },
  },
});
```

Parse `message.content` as JSON → validate enums → persist to audit log with task id + receipt id.

## Build map

| Piece | Where |
|---|---|
| ROLE / must-never | `agents/proof-verifier-agent/` |
| Prompt draft | `docs/prompts/proof-verifier-prompt.md` |
| Domain call | `lib/verification` (production); UI mock today uses fixed verdicts in `lib/mock` |
| Organiser UI | Validation debate on `/organiser/proofs/[id]` |
| Cut list | SCOPE #3 (shallow checklist), #6 (scripted / no live LLM) |

## Setup checklist (owner)

1. Create project + billing on https://platform.openai.com  
2. Create secret key → `OPENAI_API_KEY` in local `.env` only  
3. Set `OPENAI_MODEL` (start with mini-class)  
4. Implement Structured Outputs schema matching the prompt  
5. Gate: skip model if hard facts fail  
6. Log verdict JSON in audit (no secrets)  
7. Demo fallback: `PROOF_VERIFIER_MODE=fixture` if key missing or rate-limited  

## UNVERIFIED / risks

- Exact model id at demo time — confirm on Platform.  
- Diff size can blow context — truncate / summarise commits.  
- Model may over-PASS vague checklists — keep UNSURE bias in system prompt; organiser review for unsure.  
- Cost during judging — cache verdict by `(taskId, mergeCommitSha, checklistHash)`.  
- Open question #6 still needs owner accept of OpenAI vs another provider.

## Sources

- [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Chat Completions create](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)
- [Migrate to the Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses)
- [OpenAI Platform API keys](https://platform.openai.com/api-keys)
- [OpenAI models](https://platform.openai.com/docs/models)
- [openai-node](https://github.com/openai/openai-node)
- [ADR 004](../../decisions/004-ai-verification-layers.md)
- [Proof-verifier ROLE](../../../agents/proof-verifier-agent/ROLE.md)
