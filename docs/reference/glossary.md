# Glossary

| Term | Meaning |
|---|---|
| Governed account | Bloxchain smart account with on-chain rules for who acts and where money goes |
| Allowlist | Allowed payees; empty = nothing allowed |
| AGENT_REQUESTER | Custom role for the payout agent: request only |
| Broadcaster | Submits signed requests and pays gas; cannot approve |
| One signature | Requester signs once off-chain; broadcaster submits; no wait |
| Review-before-settle | Sensitive actions wait for organiser approval |
| .bloxmeta.json | Signed request file imported in bloxchain.app |
| ENSv2 subname (resolver record) | Subname stored in the parent's Permissioned Resolver |
| Worker | Payee role: event volunteer, DAO contributor, or developer on an assigned task; identity = ENS name |
| Organiser | Owner of the event/DAO treasury; posts tasks, reviews when needed |
| Task | Assigned work unit with checklist, bounty, proof type, worker ENS (not an open job posting) |
| signed_check_in | Proof type: desk-lead EIP-712 check-in code (event volunteer path) |
| github_security_pr | Proof type: assigned security / bug-bounty task; worker submits a **signed structured proof receipt** (not a PR URL) bound to a merged PR |
| Proof receipt | Structured claim: repo, prNumber, mergeCommitSha, issue, workerEns, taskId + EIP-712-style signature |
| Treasury fund swap | Uniswap Sepolia convert into payout token held by the Bloxchain account; does not select the worker payee |

