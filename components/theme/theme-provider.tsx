"use client";

import { useEffect, type ReactNode } from "react";
import { lockLightTheme } from "@/lib/theme/lock-light";

/**
 * Locks the app to light mode on mount.
 * Inputs: page children. Output: children with the dark class and saved theme removed.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    lockLightTheme(document.documentElement, window.localStorage);
  }, []);

  return children;
}
