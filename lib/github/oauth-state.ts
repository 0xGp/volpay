/**
 * GitHub OAuth `state` encoding: role + whether to reopen the Connect identity modal.
 */

import type { GithubOAuthRole } from "@/lib/github/oauth";

export interface ParsedGithubOauthState {
  role: GithubOAuthRole;
  /** When true, callback returns to `?connect=1` so the Connect modal reopens. */
  connectModal: boolean;
}

/**
 * Encodes OAuth state for authorize.
 * Inputs: role, optional connectModal flag.
 * Output: string stored in GitHub `state` (e.g. `organiser:connect`).
 * Errors: none.
 */
export function encodeGithubOauthState(
  role: GithubOAuthRole,
  connectModal = false,
): string {
  return connectModal ? `${role}:connect` : role;
}

/**
 * Parses OAuth callback `state`.
 * Inputs: raw state from GitHub (may be null).
 * Output: role + connectModal; unknown values default to worker without modal.
 * Errors: none.
 */
export function parseGithubOauthState(
  state: string | null | undefined,
): ParsedGithubOauthState {
  const raw = (state ?? "").trim().toLowerCase();
  if (!raw) {
    return { role: "worker", connectModal: false };
  }
  const [rolePart, flag] = raw.split(":");
  const role: GithubOAuthRole = rolePart === "organiser" ? "organiser" : "worker";
  const connectModal = flag === "connect";
  return { role, connectModal };
}

/**
 * Builds the desk return path after OAuth.
 * Inputs: parsed state + github query status + optional login/reason.
 * Output: path with query (e.g. `/organiser?connect=1&github=connected&login=…`).
 * Errors: none.
 */
export function buildGithubOauthReturnPath(args: {
  role: GithubOAuthRole;
  connectModal: boolean;
  status: "connected" | "error";
  login?: string | null;
  reason?: string | null;
}): string {
  const desk = args.role === "organiser" ? "/organiser" : "/worker";
  const params = new URLSearchParams();
  if (args.connectModal) params.set("connect", "1");
  params.set("github", args.status);
  if (args.status === "connected" && args.login) {
    params.set("login", args.login);
  }
  if (args.status === "error" && args.reason) {
    params.set("reason", args.reason);
  }
  const qs = params.toString();
  return qs ? `${desk}?${qs}` : desk;
}
