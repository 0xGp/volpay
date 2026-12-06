"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { X } from "lucide-react";
import { UsdcMark } from "@/components/brand/usdc-mark";

export interface FundInfoModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Short animated modal: why a deposit hash is needed, and how the treasury works.
 * Inputs: open flag and close handler. Output: portal overlay. Errors: none.
 */
export function FundInfoModal({ open, onClose }: FundInfoModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    const ctx = gsap.context(() => {
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: 18, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.38, ease: "power3.out" },
        );
      }
      if (itemsRef.current) {
        gsap.fromTo(
          itemsRef.current.children,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.32,
            stagger: 0.07,
            ease: "power2.out",
            delay: 0.12,
          },
        );
      }
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      ctx.revert();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fund-info-title"
        className="relative z-[1] w-full max-w-md overflow-hidden rounded-2xl border border-mist-line bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0F172A]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <UsdcMark size={40} />
            <div>
              <p className="label-caps">Wallet</p>
              <h2
                id="fund-info-title"
                className="font-display text-lg font-semibold text-ink dark:text-white"
              >
                What you need to know
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink-mute transition hover:bg-mist-inset hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close info"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <ul ref={itemsRef} className="mt-6 space-y-3">
          <li className="rounded-xl bg-mist-inset px-4 py-3 dark:bg-white/5">
            <p className="text-sm font-semibold text-ink dark:text-white">Treasury balance</p>
            <p className="mt-1 text-[13px] text-ink-mute">
              Live USDC sitting in the Particle account on Sepolia.
            </p>
          </li>
          <li className="rounded-xl bg-mist-inset px-4 py-3 dark:bg-white/5">
            <p className="text-sm font-semibold text-ink dark:text-white">Why a deposit tx?</p>
            <p className="mt-1 text-[13px] text-ink-mute">
              One shared account. The hash proves your linked wallet sent the USDC, so only your
              bounties can spend it.
            </p>
          </li>
          <li className="rounded-xl bg-mist-inset px-4 py-3 dark:bg-white/5">
            <p className="text-sm font-semibold text-ink dark:text-white">No dollar field</p>
            <p className="mt-1 text-[13px] text-ink-mute">
              The amount is read from the transfer on chain.
            </p>
          </li>
        </ul>
      </div>
    </div>,
    document.body,
  );
}
