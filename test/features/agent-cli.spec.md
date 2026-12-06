# Spec: Agent CLI dropdown

## Cases

1. Organiser and Worker top-right chrome show a SquareTerminal control next to the bell.
2. When the desk agent is **Off**, opening the CLI shows `$ volpay …` and `agent off — flip On…`.
3. Worker and organiser CLI both expose an On/Off switch (worker Dev agent; organiser payout + Particle Guard).
4. When the worker Dev agent is **On**, the CLI streams `agent` / `proof` / `payout` desk notifications.
5. When the organiser agent is **On**, the CLI streams `agent` / `assignment` / `proof` / `payout` / `github` notes.
6. Worker proof submit (`POST /api/proofs`) turns organiser payout + Particle Guard **On** and posts “Payout agent started” + “Proof submitted for review”.
7. Payout request also wakes the organiser agent; notification bodies that include a tx hash render as Sepolia links (bell + CLI + payouts tables).
8. A green pulse on the terminal icon appears only while the agent is On.
9. `npx --yes tsx lib/agents/cli-lines.selftest.ts` and `lib/wallet/tx-link.selftest.ts` pass.

## Evidence

- Automated: `lib/agents/cli-lines.selftest.ts`
- Manual: toggle agent On → open CLI → Take over / merge SHA → new lines appear without refresh wait beyond poll (≤ 5s)
