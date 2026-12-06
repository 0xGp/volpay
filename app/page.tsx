"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { Moon, Sun } from "lucide-react";
import { LogoMark } from "@/components/brand/logo-mark";
import { Pressable } from "@/components/motion/pressable";
import { useTheme } from "@/components/theme/theme-provider";

/**
 * Role chooser landing — soft template cards into organiser / worker desks.
 */
export default function HomePage() {
  const root = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = el.querySelectorAll<HTMLElement>("[data-hero]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y: 20 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "all",
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 md:py-12"
    >
      <div className="flex items-center justify-between">
        <LogoMark size={40} />
        <Pressable type="button" onClick={toggleTheme} className="btn-ghost gap-2" aria-label="Toggle theme">
          {theme === "dark" ? <Sun className="h-4 w-4" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
          <span className="text-[12px]">{theme === "dark" ? "Light" : "Dark"}</span>
        </Pressable>
      </div>

      <div className="flex flex-1 flex-col justify-center py-14">
        <p data-hero className="label-caps text-sky-deep dark:text-sky-soft">
          Contributor payout agent
        </p>
        <h1
          data-hero
          className="mt-3 max-w-3xl font-display text-display font-semibold text-ink dark:text-white md:text-[44px] md:leading-[1.05]"
        >
          Pay listed workers after proof — with ENS, AI checks, and on-chain rules.
        </h1>
        <p data-hero className="mt-4 max-w-xl text-body text-ink-mute dark:text-slate-400">
          Dev flow: connect GitHub → assignment notify → start agent → PR + proof SHA →
          pay. Avatar + bell + wallet sit top-left in the navbar.
        </p>

        <div data-hero className="mt-10 grid gap-4 sm:grid-cols-3">
          <Link
            href="/board"
            className="surface group block p-6 transition duration-300 ease-smooth hover:-translate-y-1 hover:shadow-panel"
          >
            <p className="label-caps">View</p>
            <p className="mt-2 font-display text-h2 font-semibold text-ink dark:text-white">
              Public
            </p>
            <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
              Guest board — see open tasks, ENS avatars, and bounties. Read-only.
            </p>
            <span className="mt-6 inline-flex text-body font-semibold text-sky-deep group-hover:underline dark:text-sky-soft">
              Open public board →
            </span>
          </Link>

          <Link
            href="/organiser"
            className="surface group block p-6 transition duration-300 ease-smooth hover:-translate-y-1 hover:shadow-panel"
          >
            <p className="label-caps">View</p>
            <p className="mt-2 font-display text-h2 font-semibold text-ink dark:text-white">
              Organiser
            </p>
            <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
              Assign ENS workers, review proofs, fund treasury, payouts, audit.
            </p>
            <span className="mt-6 inline-flex text-body font-semibold text-sky-deep group-hover:underline dark:text-sky-soft">
              Open dashboard →
            </span>
          </Link>

          <Link
            href="/worker"
            className="surface group block p-6 transition duration-300 ease-smooth hover:-translate-y-1 hover:shadow-panel"
          >
            <p className="label-caps">View</p>
            <p className="mt-2 font-display text-h2 font-semibold text-ink dark:text-white">
              Worker
            </p>
            <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
              tunde-dev.volpay.eth — GitHub bounties, agent work, proof SHA, wallet.
            </p>
            <span className="mt-6 inline-flex text-body font-semibold text-sky-deep group-hover:underline dark:text-sky-soft">
              Open my tasks →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
