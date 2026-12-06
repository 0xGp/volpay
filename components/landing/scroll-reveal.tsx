"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * AOS-style scroll reveal for landing frames.
 * Inputs: children + optional className/delay. Output: revealed block. Errors: none.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.opacity = "1";
      el.style.transform = "none";
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          delay,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            once: true,
            // Keep content readable if ScrollTrigger never trips (overlay / resize).
            onRefresh(self) {
              if (self.progress > 0 || self.isActive) return;
              const rect = el.getBoundingClientRect();
              if (rect.top < window.innerHeight * 0.95) {
                gsap.set(el, { autoAlpha: 1, y: 0, clearProps: "transform" });
              }
            },
          },
        },
      );
    }, el);
    const fallback = window.setTimeout(() => {
      if (getComputedStyle(el).opacity === "0") {
        gsap.set(el, { autoAlpha: 1, y: 0, clearProps: "transform" });
      }
    }, 1800);
    return () => {
      window.clearTimeout(fallback);
      ctx.revert();
    };
  }, [delay]);

  return (
    <div ref={ref} className={className} style={{ opacity: 0 }}>
      {children}
    </div>
  );
}
