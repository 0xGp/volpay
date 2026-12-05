/**
 * Cookie session for GitHub Connect (httpOnly). No tokens stored — login + role only.
 */

import { cookies } from "next/headers";
import type { GithubOAuthRole } from "@/lib/github/oauth";

const COOKIE_NAME = "volpay_github";

export interface GithubConnectSession {
  role: GithubOAuthRole;
  login: string;
  avatarUrl: string;
  connectedAt: string;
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
        avatarUrl: typeof data.avatarUrl === "string" ? data.avatarUrl : "",
        connectedAt:
          typeof data.connectedAt === "string"
            ? data.connectedAt
            : new Date().toISOString(),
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
 * Clears the GitHub connect cookie.
 */
export async function clearGithubConnectSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}
