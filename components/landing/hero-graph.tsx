/**
 * Tiled line-grid backdrop for the landing hero / header.
 * Decorative only — soft opacity so centered copy stays readable.
 */
export function HeroGraph() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.55]"
      viewBox="0 0 1200 640"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id="hero-tile-lines"
          width="56"
          height="56"
          patternUnits="userSpaceOnUse"
        >
          {/* Tile cell outline */}
          <path
            d="M56 0 H0 V56"
            stroke="#64748B"
            strokeWidth="1"
            opacity="0.55"
          />
          {/* Inner cross lines */}
          <path
            d="M28 0 V56 M0 28 H56"
            stroke="#0EA5E9"
            strokeWidth="0.75"
            opacity="0.35"
          />
          {/* Corner ticks */}
          <path
            d="M0 8 H8 M8 0 V8 M48 0 V8 M48 8 H56 M0 48 H8 M8 48 V56 M48 48 V56 M48 48 H56"
            stroke="#0F172A"
            strokeWidth="0.9"
            opacity="0.28"
          />
        </pattern>
        <radialGradient id="hero-tile-fade" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#F7F8F6" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#F7F8F6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="640" fill="url(#hero-tile-lines)" />
      <rect width="1200" height="640" fill="url(#hero-tile-fade)" />
    </svg>
  );
}
