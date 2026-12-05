# Dashboard design brief (UI restyle)

Source craft: [interface-design skill](https://github.com/Dammyjay93/interface-design/blob/main/.claude/skills/interface-design/SKILL.md) + owner dashboard templates.

**Brand / logo:** [docs/brand/brand-identity.md](../brand/brand-identity.md) (logo mark only in chrome; Lucide icons; soft GSAP motion).

## Intent

| | |
|---|---|
| **Who** | Organiser between event shifts / DAO ops; worker checking assigned bounties |
| **Verb** | Scan tasks → review proof → see allow/block |
| **Feel** | Calm payout desk — soft blue light, airy cards, quiet structure (not trading-floor dense) |

## Domain → expression

- Domain: desk, ENS badge, allowlist gate, proof stamp, bounty chip
- Color world: paper white, cool mist, sky ink, soft lilac/blue KPI washes (from templates)
- Signature: pastel metric tiles + status filter chips + soft task cards (Boardito/Renza rhythm)
- Defaults avoided: purple-on-white AI SaaS, identical gray metric boxes, harsh full-width borders

## Type scale (body 14 × 1.25)

`caption 11 · body 14 · title 16 · h3 18 · h2 22 · h1 28`

Hierarchy via **weight + mute color**, not size alone.

## Density

Card padding ~20–24px; section gaps 24–32px; sidebar ~240px (nav serves content).

Below the three KPI tiles, dashboard bodies use a Pinterest masonry (three columns from `lg`). Organiser, worker, and public boards each pack a different set of pins.
