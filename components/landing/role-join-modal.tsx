"use client";

import { useEffect, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { Briefcase, Users, X } from "lucide-react";
import { Pressable } from "@/components/motion/pressable";
import {
  deskHrefForRole,
  writeLandingRole,
  type LandingRole,
} from "@/lib/landing/role-preference";

/**
 * Open-app modal: choose organiser or developer (worker), persist, route.
 * Inputs: open + onClose. Output: modal UI. Errors: none.
 */
export function RoleJoinModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !panelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      panelRef.current,
      { autoAlpha: 0, y: 16, scale: 0.98 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.32,
        ease: "power3.out",
        clearProps: "transform",
      },
    );
    return () => {
      tween.kill();
    };
  }, [open]);

  /**
   * Persists role and opens the matching desk.
   * Inputs: role. Output: navigation. Errors: none.
   */
  function choose(role: LandingRole): void {
    writeLandingRole(role);
    onClose();
    router.push(deskHrefForRole(role));
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-ink/45 px-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg rounded-modal border border-mist-line bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-[#0f172a]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-caps text-sky-deep">Open app</p>
            <h2
              id={titleId}
              className="mt-1 font-display text-h2 font-semibold text-ink dark:text-white"
            >
              How do you want to join?
            </h2>
            <p className="mt-2 text-body text-ink-mute">
              We remember this choice on this device so Open app can send you to the right desk.
            </p>
          </div>
          <Pressable
            type="button"
            className="btn-ghost p-2"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </Pressable>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Pressable
            type="button"
            onClick={() => choose("worker")}
            className="group flex flex-col items-start rounded-card border border-mist-line bg-mist-inset/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky/40 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
          >
            <span className="grid h-10 w-10 place-items-center rounded-standard bg-white text-sky-deep dark:bg-[#111827]">
              <Users className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span className="mt-3 font-display text-title font-semibold text-ink dark:text-white">
              Join as a developer
            </span>
            <span className="mt-1 text-[13px] text-ink-mute">
              Take over bounties, ship the PR, sign proof, get paid to your ENS.
            </span>
          </Pressable>

          <Pressable
            type="button"
            onClick={() => choose("organiser")}
            className="group flex flex-col items-start rounded-card border border-mist-line bg-mist-inset/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky/40 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
          >
            <span className="grid h-10 w-10 place-items-center rounded-standard bg-white text-sky-deep dark:bg-[#111827]">
              <Briefcase className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span className="mt-3 font-display text-title font-semibold text-ink dark:text-white">
              Join as an organiser
            </span>
            <span className="mt-1 text-[13px] text-ink-mute">
              List market bounties, assign ENSv2, verify proof, request governed payouts.
            </span>
          </Pressable>
        </div>
      </div>
    </div>
  );
}
