# Test spec: payout agent

| ID | Given | When | Then |
|---|---|---|---|
| PAY-1 | Verification PASS, small bounty, listed worker | Agent signs | Signed request to resolved worker address |
| PAY-2 | Task already has a payout | Agent asked again | Refused; no second request |
| PAY-3 | Big bounty, no organiser approval | Agent asked | Refused; routed to organiser review |
| PAY-4 | Verification UNSURE | Agent asked | Refused |
| PAY-5 | Worker's ENS name resolves to a different address than stored | Payout time | Use resolved address, log both; flag for review (open question) |
