"use client";

import { useEffect, useState } from "react";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

export interface AvatarProps {
  /** Image URL (ENS avatar or mock path). */
  src?: string;
  /** Display name or ENS label used for initials fallback. */
  name: string;
  alt?: string;
  size?: AvatarSize;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
  xl: "h-12 w-12 text-base",
};

/**
 * Builds 1–2 letter initials from a display name or ENS label.
 * @param name - e.g. "Amaka" or "amaka.volpay.eth"
 * @returns uppercase initials
 */
function initialsFromName(name: string): string {
  const label = name.includes(".") ? name.split(".")[0] : name;
  const parts = label.trim().split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return (parts[0] ?? "??").slice(0, 2).toUpperCase();
}

/**
 * Stable sky/ink tone from a name (avoids default purple palette).
 * @param name - seed string
 * @returns Tailwind background class
 */
function toneFromName(name: string): string {
  const tones = [
    "bg-sky-deep",
    "bg-ink",
    "bg-sky",
    "bg-[#0369A1]",
    "bg-[#0F172A]",
    "bg-[#0284C7]",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % tones.length;
  }
  return tones[hash] ?? "bg-sky-deep";
}

/**
 * Circular avatar with optional image and initials fallback.
 * Inputs: `src`, `name`, size. Output: avatar element.
 * Errors: image load failure falls back to initials (no throw).
 */
export function Avatar({
  src,
  name,
  alt,
  size = "md",
  className = "",
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const trimmed = src?.trim();

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  const showImage = Boolean(trimmed) && !failed;

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full ${sizeClasses[size]} ${className}`}
      title={name}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- mock/local ENS avatar paths; no remote optimizer needed
        <img
          src={trimmed}
          alt={alt ?? `${name} avatar`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className={`flex h-full w-full items-center justify-center font-semibold text-white ${toneFromName(name)}`}
          aria-hidden={!alt}
        >
          {initialsFromName(name)}
        </span>
      )}
    </span>
  );
}
