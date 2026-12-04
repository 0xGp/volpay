# lib/payouts
Payout state machine: pending → signed → submitted → paid / reverted / waiting-review. Never marks paid before on-chain confirmation.

Planned (no code yet): `payouts.ts` for functions and Drizzle queries. Doc comments on every function.
