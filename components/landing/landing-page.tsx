"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowRight,
  GitPullRequest,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo-mark";
import { HeroGraph } from "@/components/landing/hero-graph";
import { ProductShots } from "@/components/landing/product-shots";
import { RoleJoinModal } from "@/components/landing/role-join-modal";
import { ScrollReveal } from "@/components/landing/scroll-reveal";
import { Pressable } from "@/components/motion/pressable";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import {
  deskHrefForRole,
  readLandingRole,
  type LandingRole,
} from "@/lib/landing/role-preference";

const HOW_STEPS = [
  {
    n: "01",
    title: "List a bounty",
    body: "Organisers post a task with checklist, tags, and a fixed USDC bounty on the market board.",
    tone: "short" as const,
  },
  {
    n: "02",
    title: "Take over",
    body: "Developers set skill tags. The worker agent claims listings that match — rules only, no LLM match. Capacity caps keep one person from hoarding every open pin.",
    tone: "tall" as const,
  },
  {
    n: "03",
    title: "Assign ENS",
    body: "Organiser assigns one exclusive GitHub ↔ ENSv2 payee. Pay still requires that name, not a pasted URL.",
    tone: "short" as const,
  },
  {
    n: "04",
    title: "Prove the work",
    body: "Merged security PR becomes a signed structured receipt. Hard facts check merge, SHA, repo, and author.",
    tone: "mid" as const,
  },
  {
    n: "05",
    title: "Request payout",
    body: "Payout agent requests after hard facts + ENS. Step 4 is Bloxchain governance — ParticleCS Guard settles or reverts. The agent never holds Owner, Broadcaster, or Recovery.",
    tone: "tall" as const,
  },
] as const;

/**
 * Marketing landing: Spade-like framed sections, Volpay content, Open-app role modal.
 */
export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [savedRole, setSavedRole] = useState<LandingRole | null>(null);

  useEffect(() => {
    setSavedRole(readLandingRole());
    const onRole = () => setSavedRole(readLandingRole());
    window.addEventListener("volpay:landing-role", onRole);
    return () => window.removeEventListener("volpay:landing-role", onRole);
  }, []);

  useLayoutEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = el.querySelectorAll<HTMLElement>("[data-hero]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y: 22 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  /**
   * Opens the join modal, or jumps straight to the saved desk.
   */
  function onOpenApp(): void {
    const role = readLandingRole();
    if (role) {
      window.location.href = deskHrefForRole(role);
      return;
    }
    setModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-ink">
      <div className="border-b border-black/5 bg-[#E8EEF5]">
        <p className="mx-auto max-w-[1200px] px-5 py-2 text-center text-[12px] font-medium tracking-wide text-ink-soft md:px-8">
          Built for ETHGlobal Agentic Markets · ENS + ParticleCS prizes
        </p>
      </div>

      <header className="sticky top-0 z-40 overflow-hidden border-b border-black/5 bg-[#F7F8F6]/88 backdrop-blur-md">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <HeroGraph />
        </div>
        <div className="relative mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Volpay home">
            <LogoMark size={32} />
            <span className="font-display text-[15px] font-semibold tracking-tight">
              Volpay
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-ink-mute md:flex">
            <a href="#product" className="transition hover:text-ink">
              Product
            </a>
            <a href="#how" className="transition hover:text-ink">
              How it works
            </a>
            <a href="#prizes" className="transition hover:text-ink">
              Partner prizes
            </a>
            <a href="#agents" className="transition hover:text-ink">
              Agents
            </a>
            <Link href="/board" className="transition hover:text-ink">
              Public board
            </Link>
          </nav>
          <Pressable
            type="button"
            onClick={onOpenApp}
            className="rounded-full border border-black/10 bg-white/90 px-4 py-2 text-[13px] font-semibold text-ink shadow-sm transition hover:border-black/20 hover:bg-mist-inset"
          >
            Open app
          </Pressable>
        </div>
      </header>

      <main>
        <section
          ref={heroRef}
          className="relative flex min-h-[72vh] items-center overflow-hidden border-b border-black/5 md:min-h-[78vh]"
        >
          <div className="pointer-events-none absolute inset-0 bg-[#F3F6F9]" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.7]">
            <HeroGraph />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(247,248,246,0.88)_0%,rgba(247,248,246,0.55)_42%,transparent_70%)]" />
          <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-center justify-center px-5 py-20 text-center md:px-8 md:py-28">
            <h1
              data-hero
              className="max-w-4xl font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink md:text-[56px]"
            >
              Pay contributors after proof — not after a screenshot.
            </h1>
            <p
              data-hero
              className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-mute md:text-[18px]"
            >
              Volpay is the market desk for security bounties and volunteer work: list →
              claim → assign ENSv2 → verify a signed receipt → request a governed Sepolia
              payout.
            </p>
            <div data-hero className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Pressable
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-standard bg-ink px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-ink-soft"
              >
                Open app
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Pressable>
              <a
                href="#product"
                className="inline-flex items-center gap-2 rounded-standard border border-black/10 bg-white/85 px-5 py-3 text-[14px] font-semibold text-ink backdrop-blur-sm transition hover:bg-mist-inset"
              >
                See the desk
              </a>
            </div>
            {savedRole ? (
              <p data-hero className="mt-3 text-[12px] text-ink-faint">
                Saved desk: {savedRole === "organiser" ? "organiser" : "developer"} ·{" "}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => setModalOpen(true)}
                >
                  change
                </button>
              </p>
            ) : null}
          </div>
        </section>

        <ProductShots />

        <section id="how" className="border-t border-black/5 bg-white">
          <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
            <ScrollReveal>
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sky-deep">
                How it works
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-[32px] font-semibold tracking-[-0.03em] text-ink md:text-[40px]">
                From market listing to governed payout.
              </h2>
            </ScrollReveal>

            <div className="mt-12">
              <Masonry>
                {HOW_STEPS.map((step, index) => (
                  <MasonryPin key={step.n}>
                    <ScrollReveal delay={index * 0.04}>
                      <article
                        className={[
                          "rounded-[22px] border border-black/8 bg-[#F7F8F6] transition hover:-translate-y-0.5 hover:border-sky/30 hover:bg-white",
                          step.tone === "tall"
                            ? "p-7 pb-10"
                            : step.tone === "mid"
                              ? "p-6 pb-8"
                              : "p-6",
                        ].join(" ")}
                      >
                        <p className="font-mono text-[12px] font-semibold text-sky-deep">
                          {step.n}
                        </p>
                        <h3 className="mt-3 font-display text-[20px] font-semibold text-ink">
                          {step.title}
                        </h3>
                        <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">
                          {step.body}
                        </p>
                      </article>
                    </ScrollReveal>
                  </MasonryPin>
                ))}
              </Masonry>
            </div>
          </div>
        </section>

        <section id="prizes" className="border-t border-black/5 bg-[#F7F8F6]">
          <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
            <ScrollReveal>
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sky-deep">
                Partner prizes
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-[32px] font-semibold tracking-[-0.03em] text-ink md:text-[40px]">
                How ENS and ParticleCS show up in the product.
              </h2>
            </ScrollReveal>

            <div className="mt-12 grid gap-5 lg:grid-cols-2">
              <ScrollReveal>
                <article className="overflow-hidden rounded-[28px] border border-black/8 bg-white shadow-[0_16px_48px_rgba(15,23,42,0.06)]">
                  <div className="border-b border-black/5 bg-ink px-6 py-8 md:px-8">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sky">
                      ENS
                    </p>
                    <h3 className="mt-2 font-display text-[26px] font-semibold text-white">
                      Identity is the payee
                    </h3>
                  </div>
                  <div className="space-y-4 px-6 py-7 text-[14px] leading-relaxed text-ink-mute md:px-8">
                    <p>
                      Workers are assigned an exclusive ENSv2 name on Sepolia (for example{" "}
                      <span className="font-mono text-ink">login.volpay.eth</span>
                      ). The payout agent resolves that name — raw addresses are blocked before
                      settle.
                    </p>
                    <p>
                      Profile chrome shows GitHub; money lines always show the ENS payee. URL paste
                      is never proof of identity or payment destination.
                    </p>
                  </div>
                </article>
              </ScrollReveal>

              <ScrollReveal delay={0.06}>
                <article className="overflow-hidden rounded-[28px] border border-black/8 bg-white shadow-[0_16px_48px_rgba(15,23,42,0.06)]">
                  <div className="border-b border-black/5 bg-[#0B3B4A] px-6 py-8 md:px-8">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7DD3FC]">
                      ParticleCS · Bloxchain
                    </p>
                    <h3 className="mt-2 font-display text-[26px] font-semibold text-white">
                      Guarded treasury, request-only agent
                    </h3>
                  </div>
                  <div className="space-y-4 px-6 py-7 text-[14px] leading-relaxed text-ink-mute md:px-8">
                    <p>
                      USDC sits in a BasicAccount on Sepolia. Owner is the organiser, Broadcaster is
                      the relay, and the payout agent holds{" "}
                      <span className="font-mono text-ink">AGENT_REQUESTER</span> only.
                    </p>
                    <p>
                      Settings toggles arm Payout agent + Particle Guard. The GuardController
                      submits; the allowlist can still revert. The agent never holds Owner,
                      Broadcaster, or Recovery.
                    </p>
                  </div>
                </article>
              </ScrollReveal>
            </div>
          </div>
        </section>

        <section id="agents" className="border-t border-black/5 bg-white">
          <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
            <ScrollReveal>
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-sky-deep">
                Agentic Markets
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-[32px] font-semibold tracking-[-0.03em] text-ink md:text-[40px]">
                Agents that match, verify, and request — not spend freely.
              </h2>
            </ScrollReveal>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: Sparkles,
                  title: "Rules match",
                  body: "Tag overlap Take over with capacity caps. No OpenAI for matching.",
                },
                {
                  icon: GitPullRequest,
                  title: "Proof verifier",
                  body: "Hard facts on the signed receipt. Then ENS + Bloxchain governance — not an AI checklist gate.",
                },
                {
                  icon: ShieldCheck,
                  title: "Payout agent",
                  body: "Signs the request. Relay + Particle Guard enforce on-chain rules.",
                },
              ].map((card, index) => (
                <ScrollReveal key={card.title} delay={index * 0.05}>
                  <article className="h-full rounded-[22px] border border-black/8 bg-[#F7F8F6] p-6">
                    <card.icon className="h-5 w-5 text-sky-deep" strokeWidth={1.75} />
                    <h3 className="mt-4 font-display text-[18px] font-semibold text-ink">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">{card.body}</p>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-black/5 bg-ink">
          <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-24">
            <ScrollReveal>
              <div className="rounded-[28px] border border-white/10 bg-white/[0.03] px-6 py-12 text-center md:px-12">
                <h2 className="font-display text-[32px] font-semibold tracking-tight text-white md:text-[40px]">
                  Ready to open the desk?
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-[15px] text-white/65">
                  Join as a developer or organiser. We store your choice locally so Open app
                  returns you to the right side.
                </p>
                <Pressable
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-8 inline-flex items-center gap-2 rounded-standard bg-white px-5 py-3 text-[14px] font-semibold text-ink transition hover:bg-mist-inset"
                >
                  Open app
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Pressable>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/5 bg-[#F7F8F6]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-[12px] text-ink-faint md:px-8">
          <span className="inline-flex items-center gap-2">
            <LogoMark size={20} />
            Volpay
          </span>
          <span>ENS · ParticleCS · Sepolia — not a DEX, not open pay-anyone</span>
        </div>
      </footer>

      <RoleJoinModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
