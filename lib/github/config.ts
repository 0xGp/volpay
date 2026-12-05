/**
 * GitHub integration config from env (no secrets logged).
 * Mode: `live` when GITHUB_TOKEN is set (unless GITHUB_MODE=fixture), else `fixture`.
 */

export type GithubMode = "fixture" | "live";

export interface GithubConfig {
  mode: GithubMode;
  token: string | null;
  defaultOwner: string;
  defaultRepo: string;
  apiBase: string;
  apiVersion: string;
}

/**
 * Reads GitHub env. Never logs the token.
 * Inputs: process.env. Outputs: mode + defaults. Errors: none (missing token → fixture).
 */
export function getGithubConfig(): GithubConfig {
  const token = process.env.GITHUB_TOKEN?.trim() || null;
  const forced = process.env.GITHUB_MODE?.trim().toLowerCase();

  let mode: GithubMode = "fixture";
  if (forced === "fixture") {
    mode = "fixture";
  } else if (forced === "live") {
    mode = token ? "live" : "fixture";
  } else if (token) {
    mode = "live";
  }

  return {
    mode,
    token,
    defaultOwner: process.env.GITHUB_OWNER?.trim() || "0xGp",
    defaultRepo: process.env.GITHUB_REPO?.trim() || "volpay",
    apiBase: "https://api.github.com",
    apiVersion: "2022-11-28",
  };
}

/**
 * True when hard facts / search should hit the GitHub REST API.
 */
export function isGithubLive(): boolean {
  const cfg = getGithubConfig();
  return cfg.mode === "live" && Boolean(cfg.token);
}

/**
 * Parses `owner/name` into parts.
 * Inputs: fullName like `0xGp/volpay`. Outputs: { owner, name }. Errors: throws if invalid.
 */
export function parseRepoFullName(fullName: string): { owner: string; name: string } {
  const parts = fullName.trim().split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(`Invalid repo full name: ${fullName}`);
  }
  return { owner: parts[0], name: parts[1] };
}
