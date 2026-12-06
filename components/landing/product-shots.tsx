import Image from "next/image";
import { ScrollReveal } from "@/components/landing/scroll-reveal";

const SHOTS = [
  {
    src: "/landing/shots/task-board.png",
    alt: "Organiser market board with open bounties and claim inbox",
    label: "Task board",
    caption: "List → claim → assign ENSv2 → proof → payout",
    featured: true,
  },
  {
    src: "/landing/shots/ens-lookup.png",
    alt: "ENS lookup resolving a Sepolia payee name",
    label: "ENS",
    caption: "Live Sepolia resolve · {github}.volpay.eth",
    featured: false,
  },
  {
    src: "/landing/shots/bloxchain-wallet.png",
    alt: "Bloxchain treasury wallet with Sepolia USDC balances",
    label: "Bloxchain",
    caption: "Guarded treasury · request-only agent",
    featured: false,
  },
] as const;

/**
 * Framed product screenshots under the landing hero.
 * Task board leads; ENS + Bloxchain sit below.
 */
export function ProductShots() {
  const board = SHOTS[0];
  const rest = SHOTS.slice(1);

  return (
    <section id="product" className="relative border-t border-black/5 bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <ScrollReveal>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sky-deep">
            Inside the desk
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[32px] font-semibold tracking-[-0.03em] text-ink md:text-[40px]">
            Task board first. ENS and Bloxchain where money lands.
          </h2>
        </ScrollReveal>

        <ScrollReveal delay={0.05}>
          <figure className="mt-10 overflow-hidden rounded-[24px] border border-black/8 bg-[#F7F8F6] shadow-[0_20px_60px_rgba(15,23,42,0.1)]">
            <div className="flex items-center justify-between gap-3 border-b border-black/5 px-4 py-3 md:px-5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F87171]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]/80" />
              </div>
              <figcaption className="text-[12px] font-medium text-ink-mute">
                {board.label} · {board.caption}
              </figcaption>
            </div>
            <div className="relative aspect-[16/10] w-full bg-[#EEF2F6]">
              <Image
                src={board.src}
                alt={board.alt}
                fill
                className="object-cover object-top"
                sizes="(max-width: 1200px) 100vw, 1200px"
                priority
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/12 via-transparent to-transparent" />
            </div>
          </figure>
        </ScrollReveal>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {rest.map((shot, index) => (
            <ScrollReveal key={shot.src} delay={0.08 + index * 0.05}>
              <figure className="overflow-hidden rounded-[22px] border border-black/8 bg-[#F7F8F6] shadow-[0_12px_40px_rgba(15,23,42,0.07)]">
                <div className="flex items-center justify-between gap-3 border-b border-black/5 px-4 py-2.5">
                  <p className="text-[12px] font-semibold text-ink">{shot.label}</p>
                  <p className="truncate text-[11px] text-ink-faint">{shot.caption}</p>
                </div>
                <div className="relative aspect-[16/10] w-full bg-[#EEF2F6]">
                  <Image
                    src={shot.src}
                    alt={shot.alt}
                    fill
                    className="object-cover object-top"
                    sizes="(max-width: 768px) 100vw, 560px"
                  />
                </div>
              </figure>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
