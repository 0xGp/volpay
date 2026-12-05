import type { ReactNode } from "react";
import Link from "next/link";

const chipTones = {
  neutral: "border border-mist-line text-ink-mute dark:border-white/10 dark:text-slate-300",
  info: "border border-mist-line bg-mist-inset text-ink-soft dark:border-white/10 dark:bg-white/5 dark:text-slate-200",
  success: "border border-[#B7E8C6] bg-[#ECFDF5] text-[#15803D] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  danger: "border border-[#F6C8C3] bg-[#FFF1EF] text-[#C5221F] dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300",
} as const;

/**
 * Filter or metadata chip for flat dashboard UI.
 * Inputs: short label/content, tone, optional active state.
 * Output: a styled inline element or button-ready wrapper.
 * Errors: none.
 */
export function Chip({
  children,
  tone = "neutral",
  active = false,
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof chipTones;
  active?: boolean;
  className?: string;
}) {
  const activeClass = active ? "bg-black-100 text-white-100 border-black-100 dark:bg-white dark:text-ink dark:border-white" : chipTones[tone];
  return (
    <span
      className={`inline-flex min-h-[32px] items-center justify-center px-3 py-1.5 text-[12px] font-semibold ${activeClass} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

/**
 * Pill-shaped link for in-card navigation, such as the payments table.
 * Inputs: destination href and label.
 * Output: a rounded-full solid link.
 * Errors: none.
 */
export function PillLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[32px] w-fit items-center rounded-full border border-mist-line bg-mist-inset px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:bg-white-100 dark:border-white/15 dark:bg-[#1e293b] dark:text-white dark:hover:bg-[#334155]"
    >
      {children}
    </Link>
  );
}

/**
 * Row shell for lists and simple tables.
 * Inputs: children and optional extra class names.
 * Output: a bordered row aligned with the flat white dashboard system.
 * Errors: none.
 */
export function DataRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`border border-mist-line px-3 py-3 dark:border-white/10 ${className}`.trim()}>
      {children}
    </div>
  );
}
