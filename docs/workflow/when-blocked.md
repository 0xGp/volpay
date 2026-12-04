# When blocked: figure-it-out

Source: https://github.com/cursor/plugins/tree/main/pstack/skills/figure-it-out

1. Write down the blocker in one sentence.
2. Frame: what does "unblocked" look like (falsifiable)?
3. List hypotheses, riskiest first.
4. Try the smallest test of the top hypothesis; measure on the real artifact.
5. Log the result (VERIFIED / NOT VERIFIED / INCONCLUSIVE) in [../questions/open-questions.md](../questions/open-questions.md) or the task notes.
6. If still blocked after 2 tries: use the documented fallback, or ask the owner.

## Known fallback
Bloxchain SDK signing slow → agent writes `.bloxmeta.json`; import and broadcast in bloxchain.app.
