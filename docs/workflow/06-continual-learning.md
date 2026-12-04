# 6. Continual learning

Source: https://github.com/cursor/plugins/tree/main/continual-learning

## What it does (summary)
Keeps `AGENTS.md` up to date from transcript changes. A stop hook triggers it; the skill delegates to the `agents-memory-updater` subagent, which reads existing AGENTS.md first, mines only new/changed transcripts, updates matching bullets in place, and writes only two sections: `## Learned User Preferences` and `## Learned Workspace Facts` (plain bullets, at most 12 each, no secrets).

## How we use it
- Root [../../AGENTS.md](../../AGENTS.md) already has both sections, ready for the plugin.
- Durable lessons (e.g. "owner wants simple English", "Bloxchain signing fallback is .bloxmeta.json") go there.
- One-off details and secrets never go there.
