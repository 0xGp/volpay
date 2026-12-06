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
 * Starts OAuth redirect when configured; otherwise returns "mock" so UI can mock-connect.
 * Inputs: role, optional connectModal (return into Connect modal after OAuth).
 * Outputs: "oauth" if browser navigates to GitHub, else "mock". Errors: network.
 */
export async function startGithubOAuthOrMock(
  role: GithubConnectRole,
  options?: { connectModal?: boolean },
): Promise<"oauth" | "mock"> {
  const me = await fetchGithubMe();
  if (!me.oauthConfigured) {
    return "mock";
  }
  const qs = new URLSearchParams({ role });
  if (options?.connectModal) qs.set("connect", "1");
  window.location.assign(`/api/github/oauth/start?${qs.toString()}`);
  return "oauth";
}

export interface GithubCallbackParams {
  status: "connected" | "error" | null;
  login: string | null;
  reason: string | null;
  /** True when callback asked to reopen the Connect identity modal. */
  connectModal: boolean;
}

/**
 * Parses desk return query after OAuth callback.
 * Inputs: location search string. Output: status + connectModal flag. Errors: none.
 */
export function readGithubCallbackParams(search: string): GithubCallbackParams {
  const params = new URLSearchParams(search);
  const connectModal =
    params.get("connect") === "1" || params.get("connect") === "true";
  const github = params.get("github");
  if (github === "connected") {
    return {
      status: "connected",
      login: params.get("login"),
      reason: null,
      connectModal,
    };
  }
  if (github === "error") {
    return {
      status: "error",
      login: null,
      reason: params.get("reason"),
      connectModal,
    };
  }
  return { status: null, login: null, reason: null, connectModal };
}
