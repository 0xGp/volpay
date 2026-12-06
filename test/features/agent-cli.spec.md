# Spec: Agent CLI dropdown

## Cases

1. Organiser and Worker top-right chrome show a SquareTerminal control next to the bell.
2. When the desk agent is **Off**, opening the CLI shows `$ volpay …` and `agent off — turn on…`.
3. When the worker Dev agent is **On**, the CLI shows `on ·` mode hints and streams `agent` / `proof` / `payout` desk notifications as `> [HH:MM] title — body`.
4. When the organiser payout agent is **On**, the CLI shows payout / Particle Guard hints and the same activity stream for organiser audience notes.
5. A green pulse on the terminal icon appears only while the agent is On.
6. `npx --yes tsx lib/agents/cli-lines.selftest.ts` passes.

## Evidence

- Automated: `lib/agents/cli-lines.selftest.ts`
- Manual: toggle agent On → open CLI → Take over / merge SHA → new lines appear without refresh wait beyond poll (≤ 5s)
