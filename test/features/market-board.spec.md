# Spec: Market board

## Cases

1. Create task without assignee → `marketStatus=listed`, `workerEns` null.
2. Worker with GitHub session POSTs claim → pending claim + organiser notify.
3. Organiser accepts claim → `workerEns` set, `marketStatus=assigned`, siblings rejected.
4. Assigned task watch-prs returns PRs by worker login when `GITHUB_TOKEN` live.
5. Payout still refused until assigned ENS + signed receipt (money KEEP).
