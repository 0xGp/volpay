# 05: DAO contributor payments (and developer security bounties)

## Problem
DAOs and projects pay contributors for tasks (code, docs, design, **security fixes**). Tools track tasks, but a person usually reviews and pays.

## What we know
- Dework: DAO task and bounty board, GitHub sync; pay bounties from a Gnosis Safe or wallet after a task is marked Done.
- Coordinape: members record contributions per epoch and give each other GIVE tokens to split rewards.
- Wei / similar: AI reviews PRs then triggers bounty payout (competitor overlap — see [competitors](../competitors/README.md)).

## What it means for the build
- Same task board for event, DAO, and **developer security / bug-bounty** tasks.
- Developer proof = **signed structured receipt** over a merged GitHub PR bound to the task ([ADR 008](../../decisions/008-github-security-bounty-proof.md), now **in MVP**; URL alone is not proof).
- Still **assigned** worker ENS at create (not an open bug-bounty marketplace).
- GitHub setup (API, OAuth, PAT, env): [06-github-org-bounty-proof](../06-github-org-bounty-proof/README.md).
