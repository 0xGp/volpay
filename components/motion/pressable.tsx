"use client";

import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import gsap from "gsap";

/**
 * Button with GSAP press / hover micro-interaction.
 */
export function Pressable({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);

  function onEnter() {
    if (!ref.current) return;
    gsap.to(ref.current, { y: -2, duration: 0.22, ease: "power2.out" });
  }

  function onLeave() {
    if (!ref.current) return;
    gsap.to(ref.current, { y: 0, duration: 0.28, ease: "power3.out" });
  }

  function onDown() {
    if (!ref.current) return;
    gsap.to(ref.current, { scale: 0.97, duration: 0.12, ease: "power2.in" });
  }

  function onUp() {
    if (!ref.current) return;
    gsap.to(ref.current, { scale: 1, duration: 0.2, ease: "power2.out" });
  }

  return (
    <button
      ref={ref}
      className={`focus-ring transition-shadow duration-300 ease-smooth ${className}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onMouseDown={onDown}
      onMouseUp={onUp}
      {...props}
    >
      {children}
    </button>
  );
}
