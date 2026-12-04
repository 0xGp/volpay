# ADR 005: Relay holds the Broadcaster key only

**Status:** Proposed

## Context
Bloxchain docs (agent-assisted requests): "A person broadcasts." SDK setup page: Broadcaster is "A service or relay you run" and "Cannot approve anything by itself."

## Decision
- A small relay service holds a **Broadcaster** key and only submits signed requests.
- It never holds approver, Owner or Recovery keys.
- Fallback for the demo: import the agent's `.bloxmeta.json` in bloxchain.app and broadcast by hand.

## Consequences
- Automation without giving the agent approval power.
