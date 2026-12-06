/**
 * Landing "Open app" role choice. Persists on the client so desks can open the right path.
 */

export type LandingRole = "organiser" | "worker";

export const LANDING_ROLE_KEY = "volpay.landing.role";

/**
 * Reads the last landing role choice from localStorage.
 * Inputs: none. Output: role or null. Errors: none (SSR-safe).
 */
export function readLandingRole(): LandingRole | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LANDING_ROLE_KEY)?.trim().toLowerCase();
    if (raw === "organiser" || raw === "worker") return raw;
    return null;
  } catch {
    return null;
  }
}

/**
 * Saves the landing role choice.
 * Inputs: role. Output: none. Errors: none.
 */
export function writeLandingRole(role: LandingRole): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANDING_ROLE_KEY, role);
    window.dispatchEvent(
      new CustomEvent("volpay:landing-role", { detail: { role } }),
    );
  } catch {
    // ignore quota / private mode
  }
}

/**
 * Clears the saved landing role (e.g. after Log out on either desk).
 * Inputs: none. Output: none. Errors: none.
 */
export function clearLandingRole(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LANDING_ROLE_KEY);
    window.dispatchEvent(new CustomEvent("volpay:landing-role", { detail: { role: null } }));
  } catch {
    // ignore quota / private mode
  }
}

/**
 * Desk path for a landing role.
 * Inputs: role. Output: href. Errors: none.
 */
export function deskHrefForRole(role: LandingRole): string {
  switch (role) {
    case "organiser":
      return "/organiser";
    case "worker":
      return "/worker";
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}
