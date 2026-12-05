/**
 * Create / list GitHub issues for organiser create-task (live).
 */
import { parseRepoFullName } from "@/lib/github/config";
import { githubPostJson } from "@/lib/github/rest";

export interface CreatedGithubIssue {
  number: number;
  title: string;
  htmlUrl: string;
  /** Bound form value, e.g. `#12`. */
  issueRef: string;
}

interface GithubIssueResponse {
  number: number;
  title: string;
  html_url: string;
}

/**
 * Creates an issue on a repo via GitHub REST.
 * Inputs: repo full name, title, body, optional OAuth token.
 * Outputs: issue number + URL. Errors: propagates GithubApiError.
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

  const data = await githubPostJson<GithubIssueResponse>(
    `/repos/${owner}/${name}/issues`,
    {
      title,
      body: opts.body?.trim() || undefined,
    },
    opts.accessToken,
  );

  return {
    number: data.number,
    title: data.title,
    htmlUrl: data.html_url,
    issueRef: `#${data.number}`,
  };
}
