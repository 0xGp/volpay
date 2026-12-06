# Spec: worker human PR pipeline

## Cases

1. Worker task detail has **no** “Open repo” primary CTA and no “Start agent” button.
2. Entering a valid merged PR number fills merge SHA without the worker typing the SHA.
3. When a merge commit SHA exists, the agent (or auto-save) calls `POST /api/tasks/[id]/pr` / `GET …/watch-prs`, persists PR + SHA, sets phase `pr_ready`, and notifies the organiser. Clicking **Save · notify organiser** always POSTs again (not blocked after auto-save).
4. Organiser receives a live desk notification (“Agent saved merged PR” or “Worker recorded merged PR”) including the short merge SHA.
5. Worker dashboard shows PR # and short merge SHA chips after save (poll ≤ 5s).
6. Unmerged PR returns an error and does not persist or notify.

## Evidence

- Manual: worker desk + organiser bell after save.
- Automated: `lib/notifications/notifications.selftest.ts` when DB is up.
