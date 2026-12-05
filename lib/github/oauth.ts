/**
 * GitHub OAuth App helpers (Connect GitHub UI).
 * Worker: read:user. Organiser: read:user + read:org + repo (list/import any of their repos).
 */

import { encodeGithubOauthState } from "@/lib/github/oauth-state";

export type GithubOAuthRole = "worker" | "organiser";

export interface GithubOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  configured: boolean;
}

export interface GithubOAuthUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

/**
 * Reads OAuth App env. Outputs configured=false when id/secret/redirect missing.
 * Never logs secrets.
 */
export function getGithubOAuthConfig(): GithubOAuthConfig {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim() || "";
  const redirectUri =
    process.env.GITHUB_OAUTH_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/github/callback";
  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(clientId && clientSecret && redirectUri),
  };
}

/**
 * Builds the GitHub authorize URL for Connect.
 * Inputs: role + optional connectModal (encoded in `state` as `role:connect`).
 * Outputs: URL string. Errors: throws when OAuth is not configured.
 */
export function buildGithubAuthorizeUrl(
  role: GithubOAuthRole,
  options?: { connectModal?: boolean },
): string {
  const cfg = getGithubOAuthConfig();
  if (!cfg.configured) {
    throw new Error("GitHub OAuth is not configured");
  }
  // `repo` lets organiser list private + public repos they can access (hackathon MVP).
  const scopes =
    role === "organiser" ? ["read:user", "read:org", "repo"] : ["read:user"];
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", cfg.clientId);
  url.searchParams.set("redirect_uri", cfg.redirectUri);
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set(
    "state",
    encodeGithubOauthState(role, Boolean(options?.connectModal)),
  );
  return url.toString();
}

/**
 * Exchanges an OAuth code for an access token (server-side).
 * Inputs: code from callback. Outputs: access_token string.
 * Errors: throws on non-OK or missing token (no secret in message).
 */
export async function exchangeGithubOAuthCode(code: string): Promise<string> {
  const cfg = getGithubOAuthConfig();
  if (!cfg.configured) {
    throw new Error("GitHub OAuth is not configured");
  }

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code,
      redirect_uri: cfg.redirectUri,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`GitHub OAuth token exchange failed (${res.status})`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    error?: string;
  };
  if (!data.access_token) {
    throw new Error(data.error || "GitHub OAuth token missing");
  }
  return data.access_token;
}

/**
 * Fetches the authenticated GitHub user with a user access token.
 */
export async function fetchGithubOAuthUser(
  accessToken: string,
): Promise<GithubOAuthUser> {
  const res = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "volpay-hackathon",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`GitHub /user failed (${res.status})`);
  }
  const data = (await res.json()) as {
    login: string;
    name: string | null;
    avatar_url: string;
    html_url: string;
  };
  return {
    login: data.login,
    name: data.name,
    avatarUrl: data.avatar_url,
    htmlUrl: data.html_url,
  };
}
