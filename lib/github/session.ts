/**
 * Cookie session for GitHub Connect (httpOnly).
 * May hold OAuth access_token for organiser repo listing — never expose to client JSON.
 */

import { cookies } from "next/headers";
import type { GithubOAuthRole } from "@/lib/github/oauth";

const COOKIE_NAME = "volpay_github";

export interface GithubConnectSession {
  role: GithubOAuthRole;
  login: string;
  /** GitHub profile name when present; else login. */
  displayName: string;
  avatarUrl: string;
  connectedAt: string;
  /** User OAuth token — server-only; omit from /api/github/me. */
  accessToken?: string;
}

/**
 * Parses the connect cookie value.
 */
function parseSession(raw: string | undefined): GithubConnectSession | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<GithubConnectSession>;
    if (
      (data.role === "worker" || data.role === "organiser") &&
      typeof data.login === "string" &&
      data.login.length > 0
    ) {
      return {
        role: data.role,
        login: data.login,
        displayName:
          typeof data.displayName === "string" && data.displayName.length > 0
            ? data.displayName
            : data.login,
        avatarUrl: typeof data.avatarUrl === "string" ? data.avatarUrl : "",
        connectedAt:
          typeof data.connectedAt === "string"
            ? data.connectedAt
            : new Date().toISOString(),
        accessToken:
          typeof data.accessToken === "string" && data.accessToken.length > 0
            ? data.accessToken
            : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Reads the GitHub connect session from cookies (server components / route handlers).
 * Outputs: session or null. Errors: none.
 */
export async function getGithubConnectSession(): Promise<GithubConnectSession | null> {
  const jar = await cookies();
  return parseSession(jar.get(COOKIE_NAME)?.value);
}

/**
 * Public view of the session (no access token).
 */
export function toPublicGithubSession(session: GithubConnectSession): Omit<
  GithubConnectSession,
  "accessToken"
> {
  return {
    role: session.role,
    login: session.login,
    displayName: session.displayName,
    avatarUrl: session.avatarUrl,
    connectedAt: session.connectedAt,
  };
}

/**
 * Writes the GitHub connect session cookie (httpOnly, same-site lax).
 * Inputs: session fields. Outputs: none. Errors: none.
 */
export async function setGithubConnectSession(
  session: GithubConnectSession,
): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, JSON.stringify(session), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 14,
  });
}

/**
 * Clears the GitHub connect cookie (same path/secure flags as set).
 */
export async function clearGithubConnectSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}
