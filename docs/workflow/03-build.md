# 3. Build

- Work only inside the folder for your domain (see [../reference/module-map.md](../reference/module-map.md)).
- Smallest safe change. No new dependency without owner approval.
- Doc comment on every function: purpose, inputs, outputs, errors.
- Update docs in the same change: feature doc, module map, [../reference/file-tracking.md](../reference/file-tracking.md).
- Commit on a work branch (`ui/…` for interface). Push it. Merge into `dev` when the task is done. Leave `main` for a production release.
- Never log secrets.
