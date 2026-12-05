# Spec: worker human PR pipeline

## Cases

1. Worker task detail has **no** “Open repo” primary CTA and no “Start agent” button.
2. Entering a valid merged PR number fills merge SHA without the worker typing the SHA.
3. Save calls `POST /api/tasks/[id]/pr`, persists PR + SHA, sets phase `pr_ready`.
4. Organiser receives a live desk notification titled “Worker recorded merged PR”.
5. Worker dashboard shows PR # and short merge SHA chips after save (poll ≤ 5s).
6. Unmerged PR returns an error and does not enable Save.

## Evidence

- Manual: worker desk + organiser bell after save.
- Automated: `lib/notifications/notifications.selftest.ts` when DB is up.
