# Test spec: Sepolia live demo

| ID | Given | When | Then | Evidence |
|---|---|---|---|---|
| SEP-1 | Listed worker amaka.volpay.eth, small bounty, PASS | Relay submits signed payout | Tx success; worker balance up | Sepolia explorer link |
| SEP-2 | Payout to an address not on allowlist | Relay submits | Tx reverts | Sepolia explorer link + revert reason |
| SEP-3 | ENS lookup of payout. and amaka. | Live app | Names resolve, no hard-coded values | Screen recording / live link |
