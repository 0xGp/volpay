# Organiser agent: VERIFICATION

## Invariants
| ID | Invariant |
|---|---|
| ORG-INV-1 | Every drafted task has a checklist, proof type, bounty and worker ENS name before it is published |
| ORG-INV-2 | The organiser agent never approves payouts |
| ORG-INV-3 | Suggested bounty above "small" threshold is marked "needs review" |

## How verified
- Test specs in tests/
- Supervisor checks drafts against the format
