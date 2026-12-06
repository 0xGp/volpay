# lib/market

Rules-based market tags (no LLM).

| File | Role |
|---|---|
| [`tags.ts`](tags.ts) | Free-type slug normalize, max 3, `tagsMatch` / overlap |
| [`tags.selftest.ts`](tags.selftest.ts) | Unit self-test |
| [`board-filter.ts`](board-filter.ts) | Dashboard filters: claims / open / working / submitted / review / paid |
| [`board-filter.selftest.ts`](board-filter.selftest.ts) | Board filter unit self-test |

UI: [`components/ui/market-tag-picker.tsx`](../../components/ui/market-tag-picker.tsx), [`components/ui/board-status-filter.tsx`](../../components/ui/board-status-filter.tsx).
