/**
 * Create / list GitHub issues for organiser create-task (live).
 * Issues are always created as the connected organiser (OAuth) — not GITHUB_TOKEN.
 */
import { parseRepoFullName } from "@/lib/github/config";
import { githubPostJson } from "@/lib/github/rest";

export interface CreatedGithubIssue {
  number: number;
  title: string;
  htmlUrl: string;
  /** Bound form value, e.g. `#12`. */
  issueRef: string;
  /** Always the connected organiser OAuth user. */
  via: "oauth";
}

interface GithubIssueResponse {
  number: number;
  title: string;
  html_url: string;
}

/**
 * Creates an issue on a repo via the connected organiser's GitHub OAuth token.
 * Inputs: repo, title, body, organiser accessToken (required).
 * Outputs: issue number + URL. Errors: throws if OAuth missing; propagates GithubApiError.
 */
export async function createGithubIssue(opts: {
  repo: string;
  title: string;
  body?: string;
  accessToken?: string;
}): Promise<CreatedGithubIssue> {
  const { owner, name } = parseRepoFullName(opts.repo);
  const title = opts.title.trim();
  if (!title) throw new Error("Issue title is required");

  const oauth = opts.accessToken?.trim() || "";
  if (!oauth) {
    throw new Error(
      "Connect GitHub as organiser to create issues (OAuth required — not GITHUB_TOKEN)",
    );
  }

  const data = await githubPostJson<GithubIssueResponse>(
    `/repos/${owner}/${name}/issues`,
    {
      title,
      body: opts.body?.trim() || undefined,
    },
    oauth,
  );

  return {
    number: data.number,
    title: data.title,
    htmlUrl: data.html_url,
    issueRef: `#${data.number}`,
    via: "oauth",
  };
}
