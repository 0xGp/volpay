# Test spec: ens

Worker ENSv2 resolves to payout address; GitHub is profile; personal ENS is display-only.

| ID | Given | When | Then |
|---|---|---|---|
| ENS-1 | Mock ENS records for `amaka.`, `tunde.`, `payout.` | `getEnsProfile(name)` is called | Returns address, avatar, optional `githubLogin` / `personalEns` |
| ENS-2 | A task card for an assigned worker | The board renders | Shows `@github` + avatar and `pay → {ensv2}` |
| ENS-3 | Organiser ENS lookup for `tunde-dev.volpay.eth` | User selects the name | GitHub profile, personal ENS (display), ENSv2 address |
| ENS-4 | Task assigned to `tunde-dev.volpay.eth` with personal `tunde.eth` | Payout is requested | Payee is ENSv2 only — personal ENS never used |
| ENS-5 | Organiser has no GitHub session | Opens `/organiser/settings` | Step 1 shows Connect GitHub |
| ENS-6 | GitHub connected, no wallet | Settings | Step 2 Connect wallet enabled; Link ENS disabled |
| ENS-7 | Wallet connected | Clicks Link ENS | Exclusive `{login}.{parent}` stored with payout address; conflict if already taken |
| ENS-8 | `SEPOLIA_RPC_URL` set | `/organiser/ens` resolve | API returns `source: live` (address may be null until registered) |

Self-test: `npx --yes tsx lib/mock/ens-profile.selftest.ts`; `npx --yes tsx lib/ens/ens.selftest.ts`
