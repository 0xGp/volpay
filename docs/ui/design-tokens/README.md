# ui/design-tokens

Applied from `docs/ui/design-system/*` and `docs/ui/ui/*` (owner request), adapted to current Volpay dashboard.

| Token | Value |
|---|---|
| Canvas | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Borders | black 20% `#1C1C1C33` |
| Primary action | `#3B82F6` (task-board blue CTA/nav) |
| Secondary info | `#E5F1FF` |
| Success pill | `#DCFCE7` + `#15803D` |
| Error pill | `#FCE8E6` + `#C5221F` |
| Warning pill | `#FFF7E5` + `#2B2B1A` |
| Pill format | fixed width `w-24`, `py-1`, `rounded-md`, `text-sm`, `font-medium` |
| Chip format | flat filter/meta chip `min-h-[32px]`, `px-3`, `py-1.5`, `text-[12px]`, `font-semibold` |
| Spacing scale | 4/8/16/24/32/48 (`xs/sm/md/lg/xl/xxl`) |
| Radius scale | 4/8/12/16 (`base/standard/card/modal`) |
| Type | Outfit (display) + Geist Sans/Mono |

Notes:
- Live badges now use the same fixed-width **StatusPill** format as `docs/ui/ui/Badge/StatusPill.tsx`.
- Shared chips and bordered rows now drive organiser + worker screen consistency.
- Dashboard style remains flat/white for navigation clarity.
