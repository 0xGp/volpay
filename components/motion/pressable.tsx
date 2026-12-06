"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Clickable button with CSS press feedback only (no GSAP).
 * GSAP hover/press transforms caused flicker on the organiser desk.
 */
export function Pressable({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`focus-ring cursor-pointer transition-transform duration-100 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
