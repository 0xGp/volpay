import type { SVGProps } from "react";

/**
 * Compact MockUSDC / USDC-style mark for wallet balance and send actions.
 * Visual cue only — not an official Circle asset.
 */
export function UsdcMark({
  size = 28,
  className,
  title = "USDC",
  ...props
}: SVGProps<SVGSVGElement> & { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role="img"
      aria-label={title}
      {...props}
    >
      <title>{title}</title>
      <circle cx="16" cy="16" r="15" fill="#2775CA" />
      <circle cx="16" cy="16" r="11.5" stroke="white" strokeWidth="1.5" opacity="0.95" />
      <path
        d="M16 8.5v2.1M16 21.4v2.1M12.2 13.2c.6-1.1 1.9-1.8 3.8-1.8 2.4 0 3.9 1.1 3.9 2.7 0 1.4-1 2.2-3.1 2.7l-1.4.3c-1.3.3-1.8.7-1.8 1.4 0 .8.8 1.3 2.2 1.3 1.5 0 2.5-.5 3-.9M11.5 18.8c.7 1.2 2.1 2 4.1 2 2.6 0 4.3-1.2 4.3-3 0-1.5-1-2.3-3.2-2.8l-1.5-.4c-1.2-.3-1.6-.7-1.6-1.3 0-.7.7-1.2 1.9-1.2 1.3 0 2.2.5 2.7.9"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
