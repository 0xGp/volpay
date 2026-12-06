# Test spec: ens

Worker ENSv2 resolves to payout address; GitHub is profile; personal ENS is display-only.

| ID | Given | When | Then |
|---|---|---|---|
| ENS-1 | Mock ENS records for `amaka.`, `tunde.`, `payout.` | `getEnsProfile(name)` is called | Returns address, avatar, optional `githubLogin` / `personalEns` |
| ENS-2 | A task card for an assigned worker | The board renders | Shows `@github` + avatar and `pay → {ensv2}` |
| ENS-3 | Organiser ENS lookup for `tunde-dev.volpay.eth` | User selects the name | GitHub profile, personal ENS (display), ENSv2 address |
| ENS-4 | Task assigned to `tunde-dev.volpay.eth` with personal `tunde.eth` | Payout is requested | Payee is ENSv2 only — personal ENS never used |
| ENS-5 | Organiser has no GitHub session | Clicks Connect (navbar) | Modal opens on GitHub step |
| ENS-6 | User continues with GitHub OAuth (`state=organiser:connect`) | Callback returns | Desk URL has `connect=1`; modal reopens on wallet step |
| ENS-7 | Wallet connected on wrong chain | Connect wallet | Auto-switches to Sepolia (11155111), then link step syncs; Done shows `@github` + ENS |
| ENS-7b | Organiser wallet has primary ENS on Sepolia | Connect + link | Server reverse-resolves address → ENS, binds to GitHub; navbar shows that ENS |
| ENS-7c | Organiser wallet has no primary ENS | Connect + link | Error — primary Sepolia ENS required |
| ENS-7d | Organiser logs out | DELETE identity + GitHub session | DB link and cookie cleared; Connect starts fresh |
| ENS-8 | Prior link exists; user logged out then Connect + GitHub again | Modal reloads identity | Advances to Done and shows GitHub + ENSv2 (no re-link required) |
| ENS-9 | `SEPOLIA_RPC_URL` set | `/organiser/ens` resolve | API returns `source: live` (address may be null until registered) |
| ENS-10 | Worker Connect GitHub + wallet | Link | DB stores `{login}.{parent}` + payout_address (no personal ENS) |
| ENS-11 | Create-task selects `@login` with linked wallet | On-chain write | Organiser signs `setAddress` → name resolves to **worker** payout address |
| ENS-12 | Worker linked with payout address | Opens navbar / settings / desk profile | Shows truncated `0x…` wallet only — never `{login}.volpay.eth` |
| ENS-13 | Worker identity cleared + GitHub cookie cleared | `/api/workers/me` polled | Does not recreate DB row; connected session stays empty until Connect |

Self-test: `npx --yes tsx lib/mock/ens-profile.selftest.ts`; `npx --yes tsx lib/ens/ens.selftest.ts`; `npx --yes tsx lib/github/oauth-state.selftest.ts`
