/**
 * Org ENSv2 parent + auto payee from GitHub login.
 * Payee is always `{githubLogin}.{ENS_PARENT_NAME}` (default `volpay.eth`).
 */

/** Fallback when env is unset (client bundle or local). */
export const DEFAULT_ORG_ENS_PARENT = "volpay.eth";

/**
 * Resolves the org ENSv2 parent name.
 * Inputs: process.env.ENS_PARENT_NAME / NEXT_PUBLIC_ENS_PARENT_NAME. Outputs: parent name.
 */
export function getOrgEnsParent(): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_ENS_PARENT_NAME?.trim() ||
    process.env.ENS_PARENT_NAME?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_ORG_ENS_PARENT;
}

/**
 * Sanitizes a GitHub login into an ENS label (lowercase, hyphenated).
 * Inputs: GitHub login. Outputs: label safe for `{label}.{parent}`. Errors: empty → "worker".
 */
export function ensLabelFromGithubLogin(login: string): string {
  const label = login
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return label.length > 0 ? label : "worker";
}

/**
 * Auto-generates the org ENSv2 payee for a GitHub user.
 * Inputs: login, optional parent. Outputs: `{login}.{parent}` (e.g. tunde-dev.volpay.eth).
 */
export function payeeEnsFromGithubLogin(
  login: string,
  parent: string = getOrgEnsParent(),
): string {
  return `${ensLabelFromGithubLogin(login)}.${parent}`;
}
