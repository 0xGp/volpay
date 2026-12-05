"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

/** Brand ink + sky for the block-node mark. */
const INK = "#0F172A";
const SKY = "#0EA5E9";

/**
 * Volpay logo: block–node–block graph in brand colors (no wordmark, no badge bg).
 */
export function LogoMark({
  size = 32,
  href = "/",
  animated = true,
  className = "",
}: {
  size?: number;
  href?: string;
  animated?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !animated) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 6 },
        { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" },
      );
    }, el);
    return () => ctx.revert();
  }, [animated]);

  return (
    <Link
      ref={ref}
      href={href}
      aria-label="Volpay home"
      className={`inline-flex shrink-0 transition duration-300 ease-smooth hover:scale-[1.06] ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden
        className="h-full w-full"
      >
        <path
          d="M22 20 L32 32 L22 44"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M42 20 L32 32 L42 44"
          stroke={SKY}
          strokeWidth={3}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="10" y="10" width="16" height="16" rx="2" fill={INK} />
        <rect x="38" y="10" width="16" height="16" rx="2" fill={SKY} />
        <rect x="24" y="24" width="16" height="16" rx="2" fill={INK} />
        <rect x="10" y="38" width="16" height="16" rx="2" fill={SKY} />
        <rect x="38" y="38" width="16" height="16" rx="2" fill={INK} />
      </svg>
    </Link>
  );
}
