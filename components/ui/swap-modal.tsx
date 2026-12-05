"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ArrowLeftRight } from "lucide-react";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { Pressable } from "@/components/motion/pressable";

/**
 * Simple ETH-style mark for the swap animation (visual only).
 */
function EthMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="ETH"
    >
      <circle cx="16" cy="16" r="15" fill="#627EEA" />
      <path d="M16 6.5v7.2l6 2.7-6-9.9z" fill="white" fillOpacity="0.85" />
      <path d="M16 6.5l-6 9.9 6-2.7V6.5z" fill="white" />
      <path d="M16 21.1v4.4l6-8.4-6 4z" fill="white" fillOpacity="0.85" />
      <path d="M16 25.5v-4.4l-6-4 6 8.4z" fill="white" />
      <path d="M16 19.6l6-2.7-6-2.7v5.4z" fill="white" fillOpacity="0.6" />
      <path d="M10 16.9l6 2.7v-5.4l-6 2.7z" fill="white" fillOpacity="0.85" />
    </svg>
  );
}

export interface SwapModalProps {
  open: boolean;
  amountIn?: string;
  amountOut?: string;
  onClose: () => void;
  onComplete: () => void;
}

/**
 * Blurred modal that animates ETH ↔ USDC left–right, then calls onComplete.
 * Inputs: open flag and optional amount labels.
 * Output: portal overlay; onComplete when the swap animation finishes.
 * Errors: none. Escape or backdrop click cancels without success.
 */
export function SwapModal(props: SwapModalProps) {
  const {
    open,
    amountIn = "0.40 ETH",
    amountOut = "820 MockUSDC",
    onClose,
    onComplete,
  } = props;
  const ethRef = useRef<HTMLDivElement>(null);
  const usdcRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const completed = useRef(false);

  useEffect(() => {
    if (!open) return;
    completed.current = false;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    const ctx = gsap.context(() => {
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, scale: 0.94, y: 12 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "power3.out" },
        );
      }

      if (!ethRef.current || !usdcRef.current) return;

      const tl = gsap.timeline({
        onComplete: () => {
          if (completed.current) return;
          completed.current = true;
          onComplete();
        },
      });

      // Left ↔ right shuttle a few times, then settle USDC as “received”
      tl.fromTo(
        [ethRef.current, usdcRef.current],
        { x: 0, opacity: 1 },
        {
          x: (i) => (i === 0 ? 56 : -56),
          duration: 0.45,
          ease: "power1.inOut",
          yoyo: true,
          repeat: 5,
        },
      )
        .to(ethRef.current, { scale: 0.88, opacity: 0.45, duration: 0.35 }, ">-0.1")
        .to(usdcRef.current, { scale: 1.12, duration: 0.35 }, "<")
        .to(usdcRef.current, { scale: 1, duration: 0.25, ease: "power2.out" });
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      ctx.revert();
    };
  }, [open, onClose, onComplete]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close swap"
        className="absolute inset-0 bg-slate-950/35 backdrop-blur-md"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Swapping tokens"
        className="relative z-10 w-[min(100%,420px)] rounded-modal bg-white-100 px-6 py-8 text-ink shadow-[0_28px_60px_-20px_rgba(15,23,42,0.5)]"
      >
        <p className="text-center text-caption uppercase text-ink-faint">Uniswap · Sepolia</p>
        <h2 className="mt-1 text-center font-display text-title font-semibold">Swapping…</h2>
        <p className="mt-1 text-center text-sm text-ink-mute">
          {amountIn} → {amountOut}
        </p>

        <div className="mt-8 flex items-center justify-center gap-4">
          <div ref={ethRef} className="flex flex-col items-center gap-2 will-change-transform">
            <EthMark size={48} />
            <span className="font-mono text-[11px] text-ink-mute">ETH</span>
          </div>
          <ArrowLeftRight className="h-5 w-5 shrink-0 text-ink-faint" strokeWidth={1.75} />
          <div ref={usdcRef} className="flex flex-col items-center gap-2 will-change-transform">
            <UsdcMark size={48} title="MockUSDC" />
            <span className="font-mono text-[11px] text-ink-mute">USDC</span>
          </div>
        </div>

        <p className="mt-6 text-center text-[12px] text-ink-faint">
          Funding BasicAccount — not a worker payee
        </p>
        <Pressable type="button" className="btn-ghost mt-4 w-full" onClick={onClose}>
          Cancel
        </Pressable>
      </div>
    </div>,
    document.body,
  );
}
