# Spec: worker human PR pipeline

## Cases

1. Worker task detail has **no** “Open repo” primary CTA and no “Start agent” button.
2. Entering a valid merged PR number fills merge SHA without the worker typing the SHA.
3. When a merge commit SHA exists, the agent (or auto-save) calls `POST /api/tasks/[id]/pr` / `GET …/watch-prs`, persists PR + SHA, **auto-signs the structured receipt**, sets phase `proof_submitted`, and notifies worker + organiser. Clicking **Save · notify organiser** always POSTs again (idempotent if same SHA).
4. Organiser receives a live desk notification (“Signed receipt on file” / “Worker recorded merged PR”) including the short merge SHA; proof desk shows the receipt.
5. Worker dashboard shows PR # + short merge SHA + “Receipt signed · on organiser desk” after auto-sign (poll ≤ 5s).
6. Unmerged PR returns an error and does not persist or notify.
7. Self-test: `npx --yes tsx lib/proofs/auto-sign-on-merge.selftest.ts` builds a binding signature.

## Evidence

- Manual: worker desk + organiser bell after save.
- Automated: `lib/notifications/notifications.selftest.ts` when DB is up.
