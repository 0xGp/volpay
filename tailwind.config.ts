import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // Light only. `dark:` utilities match a selector the app never sets.
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        black: {
          100: "#1C1C1C",
          80: "#1C1C1CCC",
          40: "#1C1C1C66",
          20: "#1C1C1C33",
          10: "#1C1C1C1A",
          5: "#1C1C1C0D",
        },
        white: {
          DEFAULT: "#FFFFFF",
          100: "#FFFFFF",
        },
        brand: {
          primary: "#008B8B",
          light: "#D8F0F1",
        },
        secondary: {
          lightBlue: "#E5F1FF",
          mint: "#E1F8F0",
          cream: "#FFF7E5",
        },
        semantic: {
          success: "#34C759",
          error: "#F94E72",
        },
        ink: {
          DEFAULT: "#0F172A",
          soft: "#1E293B",
          mute: "#64748B",
          faint: "#94A3B8",
        },
        mist: {
          DEFAULT: "#F8FAFC",
          card: "#FFFFFF",
          line: "rgba(15,23,42,0.08)",
          inset: "#F1F5F9",
        },
        sky: {
          DEFAULT: "#3B82F6",
          deep: "#1D4ED8",
        },
      },
      spacing: {
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        xxl: "48px",
      },
      fontSize: {
        caption: ["11px", { lineHeight: "16px", letterSpacing: "0.06em" }],
        body: ["14px", { lineHeight: "22px" }],
        title: ["16px", { lineHeight: "24px" }],
        h3: ["18px", { lineHeight: "26px" }],
        h2: ["22px", { lineHeight: "28px", letterSpacing: "-0.02em" }],
        h1: ["28px", { lineHeight: "34px", letterSpacing: "-0.03em" }],
        metric: ["32px", { lineHeight: "36px", letterSpacing: "-0.03em" }],
        display: ["36px", { lineHeight: "40px", letterSpacing: "-0.04em" }],
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "var(--font-geist-sans)", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        base: "4px",
        standard: "8px",
        card: "12px",
        modal: "16px",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
