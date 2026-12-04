# Test spec: organiser agent

| ID | Given | When | Then |
|---|---|---|---|
| ORG-1 | Organiser asks "check-in desk 2 hours for amaka" | Agent drafts task | Draft has checklist, proof type = signed check-in, bounty, worker = amaka.volpay.eth |
| ORG-2 | Draft missing checklist | Publish attempted | Rejected |
| ORG-3 | Agent tries to approve a payout | Any | Not allowed; no approval recorded |
