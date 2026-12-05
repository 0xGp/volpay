/**
 * Browser helpers for Connect GitHub (OAuth when configured, else mock callback).
 */

export type GithubConnectRole = "worker" | "organiser";

export interface GithubMeResponse {
  connected: boolean;
  session: {
    role: GithubConnectRole;
    login: string;
    displayName?: string;
    avatarUrl: string;
    connectedAt: string;
  } | null;
  oauthConfigured: boolean;
  canListRepos?: boolean;
  hardFactsMode: "live" | "fixture";
  defaultRepo: string;
}

/**
 * Loads /api/github/me (no secrets).
 */
export async function fetchGithubMe(): Promise<GithubMeResponse> {
  const res = await fetch("/api/github/me", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Failed to load GitHub session");
  }
  return (await res.json()) as GithubMeResponse;
}

/**
 * Starts OAuth redirect when configured; otherwise returns false so UI can mock-connect.
 * Inputs: role. Outputs: true if browser navigates to GitHub. Errors: network.
 */
export async function startGithubOAuthOrMock(
  role: GithubConnectRole,
): Promise<"oauth" | "mock"> {
  const me = await fetchGithubMe();
  if (!me.oauthConfigured) {
    return "mock";
  }
  window.location.assign(`/api/github/oauth/start?role=${role}`);
  return "oauth";
}

/**
 * Parses desk return query after OAuth callback.
 */
export function readGithubCallbackParams(
  search: string,
): { status: "connected" | "error" | null; login: string | null; reason: string | null } {
  const params = new URLSearchParams(search);
  const github = params.get("github");
  if (github === "connected") {
    return {
      status: "connected",
      login: params.get("login"),
      reason: null,
    };
  }
  if (github === "error") {
    return {
      status: "error",
      login: null,
      reason: params.get("reason"),
    };
  }
  return { status: null, login: null, reason: null };
}
