# Volpay brand identity brief

Produced with the [brand-identity skill](https://github.com/arnabbagxd/brand-building-skills/blob/main/skills/brand-identity/SKILL.md) adapted for Volpay (ENS + governed payouts). Skill source mirrored for agents: [SKILL.md](./SKILL.md).

## 01 — Identity strategy statement

Volpay is a calm contributor payout desk: organisers assign ENSv2 workers, verify GitHub proof, and settle through on-chain allowlists. The visual system should feel like a trustworthy ops console — soft sky light on paper white, ink hierarchy, no marketplace flash. The mark is a **block–node–block** graph (linked square nodes) in brand **ink `#0F172A`** and **sky `#0EA5E9`** — no badge background. Logo-only in chrome.

## 02 — Logo direction

**Primary:** Connected block nodes (no wordmark, **no colored background tile**).

**Character:** Networked agent / build-hash — constructed, minimal, decisive.

**Style notes:** Five square blocks in a diamond lattice. Ink + sky fills. Square stroke connectors. Transparent negative space (Puma-like: mark alone, no plate).

**Color codes (locked):**

| Token | Hex | Role in mark |
|---|---|---|
| Ink | `#0F172A` | Primary blocks + left connectors |
| Sky | `#0EA5E9` | Accent blocks + right connectors |

**Avoid:** Filled rounded badges, coin+check, purple glow, 3D, hexagon clichés, spelling “Volpay” in the mark.

**References (qualities only):**

1. **Puma** — no plate/background; mark floats  
2. **Linear** — tight geometry  
3. **Bauhaus / node graphs** — block construction, linked nodes  

**Assets**

| File | Use |
|---|---|
| [`/public/brand/volpay-mark.svg`](../../public/brand/volpay-mark.svg) | App chrome (sidebar, landing) — preferred |
| [`/public/brand/volpay-mark.png`](../../public/brand/volpay-mark.png) | Raster PNG 1024² (from SVG) |
| [`/public/brand/volpay-mark-512.png`](../../public/brand/volpay-mark-512.png) | Raster PNG 512² |
| [`/public/brand/volpay-logo-mark.jpg`](../../public/brand/volpay-logo-mark.jpg) | Docs / pitch raster |
| [`components/brand/logo-mark.tsx`](../../components/brand/logo-mark.tsx) | React logo-only component |

**Rule:** In dashboards, show the **logo mark only** — do not pair with the word “Volpay” in the sidebar/header.

## 03 — Color palette

| Role | Token / hex | Notes |
|---|---|---|
| Primary | Sky `#0EA5E9` | Trust, action accents (buttons / chips) |
| Ink | `#0F172A` | Logo silhouette + text (`currentColor`) |
| Paper | `#FFFFFF` / mist backgrounds | Desk surface |
| Soft sky wash | sky-wash / mist-inset | KPI tiles |
| Danger / success | Existing semantic greens/reds | Allow / block |

**Palette type:** Analogous cool (sky → ink → mist). Avoid purple-on-white and warm cream terracotta defaults.

## 04 — Typography

- **Display:** Outfit (existing) — headlines / board titles  
- **Body:** Geist (existing) — UI, mono for ENS  
- Hierarchy by weight + mute color; see [design-brief](../ui/design-brief.md)

## 05 — Imagery

Product UI first. Avatars from ENS/GitHub mocks. No stock handshake photos. Atmosphere via mist panels + GSAP micro-motion, not hero photography.

## 06 — Iconography

**Lucide** line icons, regular weight (~1.75 stroke), utilitarian. Role switch uses `ArrowLeftRight` (no “Switch to …” label). The desk is light only — no theme toggle. Notifications use `Bell`.

## 07 — Design principles

1. **Logo speaks** — mark alone identifies the product in chrome.  
2. **Proof over polish** — status, gate, allow/block must read before decoration.  
3. **Quiet motion** — short GSAP fades/lifts so people notice structure, not noise.  
4. **ENS is money** — payee lines stay monospaced and unambiguous.

## 08 — Brand expressions

| Touchpoint | Direction |
|---|---|
| App sidebar | Logo mark only + role caption |
| Top bar | Notifications + avatar (top **right**); solid high-z popovers; no wordmark |
| Landing | Logo mark as brand hero signal; short product line |
| Docs / pitch | SVG or JPG mark + architecture diagrams |
| Social | Mark on sky or white; no purple templates |
