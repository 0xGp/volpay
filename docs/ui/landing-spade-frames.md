# Landing frame map (Spade reference → Volpay)

Source motion: [`/public/spade-website.mp4`](../../public/spade-website.mp4). Layout cues only — Volpay keeps ink / sky / mist brand.

| Spade frame cue | Volpay section |
|---|---|
| Thin news strip + sticky white nav + pill CTA | ETHGlobal strip + logo nav (node-graph backdrop, soft opacity) + **Open app** |
| Centered hero headline + supporting line + primary CTA | Centered copy only over tiled line grid + Open app / See the desk |
| Product screenshots under hero | **Inside the desk** — task board lead shot, then ENS + Bloxchain wallet frames (`public/landing/shots/`) |
| Section title + use-case cards | **How it works** five steps in masonry pins (`Masonry` / `MasonryPin`) |
| Split “layer” storytelling | **Partner prizes** — ENS identity frame + ParticleCS Guard frame |
| Infra / capability strip | **Agents** — match · verify · request |
| Closing CTA band | Dark “Ready to open the desk?” + Open app modal |

Open app modal stores `localStorage["volpay.landing.role"]` = `organiser` \| `worker`, then routes to `/organiser` or `/worker`.
