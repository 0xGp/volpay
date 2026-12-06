"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderGit2, Search } from "lucide-react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { MarketTagPicker } from "@/components/ui/market-tag-picker";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import {
  assignConflict,
  assignConflictForSave,
  ensForGithubLogin,
  hitsToAssignable,
} from "@/lib/github/assign-map";
import { getOrgEnsParent } from "@/lib/github/org-ens";
import type { GithubRepoHit } from "@/lib/github/repos";
import type { GithubUserHit } from "@/lib/github/users";
import { stashOptimisticTask } from "@/lib/live/optimistic-task";
import {
  type MockGithubAssignableUser,
  type MockTask,
  type ProofType,
} from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session-store";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import { setSubnameAddrOnchain } from "@/lib/ens/write-client";
import {
  fetchGithubMe,
  type GithubMeResponse,
} from "@/lib/github/connect-client";
import {
  formatChecklistLines,
  formatChecklistText,
} from "@/lib/tasks/checklist-format";
import {
  connectBrowserWallet,
  readWalletSession,
} from "@/lib/wallet/connect-client";

/** Solid white menu panel — matches docs Dropdown (opaque + shadow, not transparent). */
const dropdownPanelClass =
  "absolute left-0 right-0 z-[1000] mt-2 max-h-56 overflow-auto rounded-xl border border-mist-line bg-white-100 py-2 text-ink shadow-lg dark:border-mist-line dark:bg-white-100 dark:text-ink";

const dropdownItemClass =
  "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink-mute transition-colors hover:bg-mist-inset hover:text-ink";

/** Debounce window for GitHub user search (ms). */
const USER_SEARCH_DEBOUNCE_MS = 300;

/**
 * Create-task mock: Import repo → then form with GitHub user search → exclusive ENSv2.
 */
export default function CreateTaskPage() {
  const router = useRouter();
  const { toasts, notify } = useToasts();
  const { openConnect } = useConnectIdentity();
  const session = useMockSession();
  const [githubMe, setGithubMe] = useState<GithubMeResponse | null>(null);
  const [importing, setImporting] = useState(false);
  const [importedRepo, setImportedRepo] = useState<string | null>(null);
  const [proofType, setProofType] = useState<ProofType>("github_security_pr");
  const [issue, setIssue] = useState("");
  const [issueHtmlUrl, setIssueHtmlUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savePhase, setSavePhase] = useState<"idle" | "issue" | "task">("idle");
  const [githubQuery, setGithubQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [assignee, setAssignee] = useState<MockGithubAssignableUser | null>(null);
  const [manualEns, setManualEns] = useState("amaka-vol.volpay.eth");
  const [tags, setTags] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [searchHits, setSearchHits] = useState<MockGithubAssignableUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchSource, setSearchSource] = useState<"fixture" | "live">("fixture");
  const [repos, setRepos] = useState<GithubRepoHit[]>([]);
  const [reposSource, setReposSource] = useState<"fixture" | "live">("fixture");
  const [reposLoading, setReposLoading] = useState(true);
  const [repoFilter, setRepoFilter] = useState("");
  const [repoDropdownOpen, setRepoDropdownOpen] = useState(false);
  const [manualRepo, setManualRepo] = useState("");
  /** On-chain status for the selected org ENSv2 payee. */
  const [ensOnchain, setEnsOnchain] = useState<
    "idle" | "checking" | "writing" | "live" | "error"
  >("idle");
  const [ensOnchainAddr, setEnsOnchainAddr] = useState<string | null>(null);
  const [ensOnchainTx, setEnsOnchainTx] = useState<string | null>(null);
  const assignSearchRef = useRef<HTMLDivElement>(null);
  const repoSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setReposLoading(true);
      try {
        const [me, res] = await Promise.all([
          fetchGithubMe().catch(() => null),
          fetch("/api/github/repos", { cache: "no-store" }),
        ]);
        const data = (await res.json()) as {
          source?: "fixture" | "live";
          repos?: GithubRepoHit[];
          hint?: string;
          error?: string;
        };
        if (cancelled) return;
        if (me) setGithubMe(me);
        const nextRepos = Array.isArray(data.repos) ? data.repos : [];
        setReposSource(data.source === "live" && nextRepos.length > 0 ? "live" : "fixture");
        // Never wipe the picker to zero when GitHub is connected — keep any rows returned.
        setRepos(nextRepos);
        if (nextRepos.length === 0 && data.hint) {
          notify("error", data.hint);
        }
      } catch {
        if (!cancelled) {
          setRepos([]);
          setReposSource("fixture");
        }
      } finally {
        if (!cancelled) setReposLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.organiserGithubConnected]);

  const organiserConnected =
    (githubMe?.connected === true && githubMe.session?.role === "organiser") ||
    session.organiserGithubConnected;

  useEffect(() => {
    /**
     * Closes assign / repo dropdowns when the pointer leaves their fields.
     */
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!assignSearchRef.current?.contains(target)) {
        setDropdownOpen(false);
      }
      if (!repoSearchRef.current?.contains(target)) {
        setRepoDropdownOpen(false);
      }
    }
    if (!dropdownOpen && !repoDropdownOpen) return;
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [dropdownOpen, repoDropdownOpen]);

  useEffect(() => {
    let cancelled = false;
    setSearchLoading(true);
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch(
            `/api/github/users?q=${encodeURIComponent(githubQuery)}`,
            { cache: "no-store" },
          );
          if (cancelled) return;
          if (!res.ok) {
            setSearchHits([]);
            setSearchLoading(false);
            return;
          }
          const data = (await res.json()) as {
            source?: "fixture" | "live";
            users?: GithubUserHit[];
          };
          if (cancelled) return;
          setSearchSource(data.source === "live" ? "live" : "fixture");
          setSearchHits(hitsToAssignable(data.users ?? []));
          setSearchLoading(false);
        } catch {
          if (!cancelled) {
            setSearchHits([]);
            setSearchLoading(false);
          }
        }
      })();
    }, USER_SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [githubQuery]);

  /**
   * Imports a repo full name and unlocks the create-task form.
   */
  function importRepo(fullName: string) {
    const name = fullName.trim();
    if (!name.includes("/")) {
      notify("error", "Repo must look like owner/name");
      return;
    }
    setImporting(true);
    window.setTimeout(() => {
      setImportedRepo(name);
      setImporting(false);
      setSaved(false);
      notify("success", `Imported ${name} (${reposSource})`);
    }, 400);
  }

  const filteredRepos = repos.filter((r) => {
    const q = repoFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      r.fullName.toLowerCase().includes(q) ||
      (r.description ?? "").toLowerCase().includes(q)
    );
  });

  /**
   * Creates a live GitHub issue on the imported repo from title + checklist.
   * Inputs: repo, title, checklist. Outputs: issue ref + URL, or null on failure.
   */
  async function createIssueOnGithub(opts: {
    repo: string;
    title: string;
    checklist: string[];
  }): Promise<{ issueRef: string; htmlUrl: string } | null> {
    const bodyLines = [
      "## Volpay bounty",
      "",
      ...opts.checklist.map((line) => `- [ ] ${line}`),
      "",
      `_Created from Volpay create-task for \`${opts.repo}\`._`,
    ];
    const res = await fetch("/api/github/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repo: opts.repo,
        title: opts.title,
        body: bodyLines.join("\n"),
      }),
    });
    const data = (await res.json()) as {
      error?: string;
      issue?: { issueRef: string; htmlUrl: string; number: number };
    };
    if (!res.ok || !data.issue) {
      const hint = data.error ?? "Could not create GitHub issue";
      notify(
        "error",
        hint.includes("auth") || hint.includes("401") || hint.includes("expired")
          ? `${hint} Reconnect GitHub as organiser, or update GITHUB_TOKEN.`
          : hint,
      );
      return null;
    }
    return { issueRef: data.issue.issueRef, htmlUrl: data.issue.htmlUrl };
  }

  /**
   * Ensures `{login}.{parent}` is active on-chain.
   * If the name already resolves, mark live and skip any resolver write.
   * Only writes when unresolved and the worker has a linked payout wallet.
   */
  async function ensurePayeeOnchain(
    ensName: string,
    githubLogin: string,
  ): Promise<string> {
    setEnsOnchain("checking");
    setEnsOnchainTx(null);

    const res = await fetch(
      `/api/ens/resolve?name=${encodeURIComponent(ensName)}`,
      { cache: "no-store" },
    );
    const data = (await res.json()) as {
      address?: string | null;
      resolver?: string | null;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error ?? "ENS resolve failed");
    }

    const existing = data.address?.trim().toLowerCase() ?? null;
    if (existing) {
      setEnsOnchain("live");
      setEnsOnchainAddr(existing);
      return existing;
    }

    const workerRes = await fetch(
      `/api/workers/by-github?login=${encodeURIComponent(githubLogin)}`,
      { cache: "no-store" },
    );
    const workerBody = (await workerRes.json()) as {
      payoutAddress?: string | null;
      linked?: boolean;
      error?: string;
    };
    if (!workerRes.ok) {
      throw new Error(workerBody.error ?? "Could not load worker payout address");
    }
    const payout = workerBody.payoutAddress?.trim().toLowerCase() ?? null;
    if (!payout) {
      setEnsOnchain("idle");
      setEnsOnchainAddr(null);
      throw new Error(
        `@${githubLogin} has not linked a wallet yet — they Connect GitHub + wallet on /worker first`,
      );
    }

    // Organiser signs the resolver write (must hold roles on volpay.eth).
    if (!readWalletSession()) {
      await connectBrowserWallet();
    }

    if (!data.resolver) {
      throw new Error(
        "No Permissioned Resolver for this name — confirm volpay.eth is registered",
      );
    }

    setEnsOnchain("writing");
    const written = await setSubnameAddrOnchain({
      ensName,
      payoutAddress: payout,
      resolverAddress: data.resolver,
    });
    setEnsOnchainTx(written.txHash);

    for (let i = 0; i < 8; i += 1) {
      await new Promise((r) => setTimeout(r, 2000));
      const check = await fetch(
        `/api/ens/resolve?name=${encodeURIComponent(ensName)}`,
        { cache: "no-store" },
      );
      const body = (await check.json()) as { address?: string | null };
      if (body.address?.toLowerCase() === payout) {
        setEnsOnchain("live");
        setEnsOnchainAddr(body.address);
        return body.address;
      }
    }

    setEnsOnchain("live");
    setEnsOnchainAddr(payout);
    return payout;
  }

  /**
   * Picks a GitHub user, locks auto org ENSv2, then points that name on-chain at their linked wallet.
   */
  async function selectAssignee(user: MockGithubAssignableUser): Promise<void> {
    const workerEns = ensForGithubLogin(user.login);
    const next = { ...user, workerEns };
    const conflict = assignConflict(next.login, next.workerEns);
    if (conflict) {
      notify("error", conflict);
      return;
    }
    setAssignee(next);
    setGithubQuery(user.login);
    setDropdownOpen(false);
    setEnsOnchain("idle");
    setEnsOnchainAddr(null);
    notify(
      "success",
      `Mapped @${next.login} → pay ${next.workerEns} (auto · ${searchSource})`,
    );
    try {
      const addr = await ensurePayeeOnchain(workerEns, next.login);
      notify(
        "success",
        `${workerEns} on-chain · active → ${addr.slice(0, 10)}…`,
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not set ENS on-chain — worker must link wallet, then retry";
      // Not linked yet is idle (retry later), not a failed write.
      setEnsOnchain(message.includes("has not linked") ? "idle" : "error");
      notify("error", message);
    }
  }

  const canSubmitGithub =
    proofType === "github_security_pr" ? Boolean(importedRepo) : Boolean(importedRepo);

  return (
    <PageEnter className="mx-auto max-w-3xl space-y-6">
      <ToastViewport toasts={toasts} />

      <div data-enter>
        <p className="label-caps">Market listing</p>
        <h1 className="mt-1 font-display text-h1 font-semibold text-ink dark:text-white">
          List on market
        </h1>
        <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
          Import a repo, then list the bounty on the market board. Optionally assign a GitHub user
          now, or leave open so worker agents can claim — pay still settles to an ENSv2 payee after
          assign. Listing is human-only even when the agent is On.
        </p>
      </div>

      {/* Import repo — only until a repo is chosen */}
      {!importedRepo ? (
        <section data-enter className="surface space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps">GitHub repo</p>
              <h2 className="mt-1 font-display text-title font-semibold text-ink dark:text-white">
                Import repository
              </h2>
              <p className="mt-1 text-[12px] text-ink-mute">
                {organiserConnected || reposSource === "live"
                  ? "Your connected GitHub repos — search and pick one to unlock create task."
                  : "Connect GitHub as organiser to import any of your repos. Fixture list shown until then."}
              </p>
            </div>
            {!organiserConnected && reposSource !== "live" ? (
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect()}
              >
                Connect
              </Pressable>
            ) : (
              <Chip tone="info">
                {reposSource === "live"
                  ? `Live · ${repos.length} repos`
                  : `Connected · ${repos.length} repos`}
              </Chip>
            )}
          </div>

          <div>
            <span className="label-caps">Select repository</span>
            <p className="mt-1 text-[12px] text-ink-mute">
              {reposLoading
                ? "Loading repositories…"
                : `${repos.length} available (${reposSource}) — type to filter, then pick a row.`}
            </p>
            <div className="relative mt-2" ref={repoSearchRef}>
              <FolderGit2
                className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-ink-faint"
                strokeWidth={1.75}
              />
              <input
                value={repoFilter}
                onChange={(e) => {
                  setRepoFilter(e.target.value);
                  setRepoDropdownOpen(true);
                }}
                onFocus={() => setRepoDropdownOpen(true)}
                placeholder="Search owner/name…"
                className="input-field focus-ring bg-white-100 pl-10 font-mono dark:bg-white-100"
                autoComplete="off"
                disabled={importing || reposLoading}
              />
              {repoDropdownOpen && !reposLoading ? (
                <ul role="listbox" className={dropdownPanelClass}>
                  {filteredRepos.length === 0 ? (
                    <li className="px-4 py-2.5 text-sm text-ink-mute">No repos match.</li>
                  ) : (
                    filteredRepos.map((repo) => (
                      <li key={repo.fullName} role="option">
                        <button
                          type="button"
                          className={dropdownItemClass}
                          disabled={importing}
                          onClick={() => {
                            setRepoFilter(repo.fullName);
                            setRepoDropdownOpen(false);
                            importRepo(repo.fullName);
                          }}
                        >
                          <FolderGit2
                            className="h-4 w-4 shrink-0 text-ink-faint"
                            strokeWidth={1.75}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono text-sm font-medium text-ink">
                              {repo.fullName}
                            </span>
                            {repo.description ? (
                              <span className="block truncate text-[12px] text-ink-mute">
                                {repo.description}
                              </span>
                            ) : null}
                          </span>
                          <span className="ml-auto shrink-0 text-[11px] text-ink-faint">
                            {repo.private ? "private" : "public"}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="border-t border-mist-line pt-4">
            <label className="block space-y-1.5">
              <span className="label-caps">Or paste owner/name</span>
              <div className="flex flex-wrap gap-2">
                <input
                  value={manualRepo}
                  onChange={(e) => setManualRepo(e.target.value)}
                  placeholder="org/repo"
                  className="input-field focus-ring min-w-[12rem] flex-1 font-mono"
                />
                <Pressable
                  type="button"
                  className="btn-ghost"
                  disabled={importing || !manualRepo.trim()}
                  onClick={() => importRepo(manualRepo)}
                >
                  Import
                </Pressable>
              </div>
            </label>
          </div>
        </section>
      ) : (
        <form
          data-enter
          className="surface space-y-5 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (saving) return;
            const form = e.currentTarget;
            const fd = new FormData(form);
            const title = String(fd.get("title") ?? "").trim();
            const checklistRaw = String(fd.get("checklist") ?? "");
            const checklist = formatChecklistLines(checklistRaw);
            const bountyUsd = Number(fd.get("bounty"));
            if (!title || checklist.length === 0 || !Number.isFinite(bountyUsd)) {
              notify("error", "Title, checklist, and bounty are required.");
              return;
            }
            if (!assignee && tags.length === 0) {
              notify("error", "Pick 1–3 tags so worker agents can match this listing.");
              return;
            }

            void (async () => {
              setSaving(true);
              setSaved(false);
              try {
                if (proofType === "github_security_pr") {
                  if (!importedRepo) {
                    notify("error", "Import a repo first.");
                    return;
                  }
                  if (assignee) {
                    const conflict = assignConflictForSave(
                      assignee.login,
                      assignee.workerEns,
                    );
                    if (conflict) {
                      notify("error", conflict);
                      return;
                    }
                  }

                  let issueRef = issue.trim();
                  let issueUrl = issueHtmlUrl;
                  if (!issueRef) {
                    setSavePhase("issue");
                    const created = await createIssueOnGithub({
                      repo: importedRepo,
                      title,
                      checklist,
                    });
                    if (!created) return;
                    issueRef = created.issueRef;
                    issueUrl = created.htmlUrl;
                    setIssue(issueRef);
                    setIssueHtmlUrl(issueUrl);
                  }

                  setSavePhase("task");
                  const res = await fetch("/api/tasks", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title,
                      checklist,
                      bountyUsd,
                      proofType,
                      ...(assignee
                        ? {
                            workerEns: assignee.workerEns,
                            githubLogin: assignee.login,
                          }
                        : {}),
                      repo: importedRepo,
                      issue: issueRef,
                      tags,
                    }),
                  });
                  const data = (await res.json()) as {
                    task?: MockTask;
                    error?: string;
                  };
                  if (!res.ok) {
                    notify("error", data.error ?? "Failed to create live task");
                    return;
                  }
                  setSaved(true);
                  if (data.task) stashOptimisticTask(data.task);
                  notify(
                    "success",
                    assignee
                      ? `Assigned · ${issueRef} · @${assignee.login} → board`
                      : `Listed on market · ${issueRef}`,
                  );
                  router.push("/organiser");
                  return;
                }

                setSavePhase("task");
                const res = await fetch("/api/tasks", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title,
                    checklist,
                    bountyUsd,
                    proofType: "signed_check_in",
                    workerEns: manualEns.trim(),
                  }),
                });
                const data = (await res.json()) as {
                  task?: MockTask;
                  error?: string;
                };
                if (!res.ok) {
                  notify("error", data.error ?? "Failed to create live task");
                  return;
                }
                setSaved(true);
                if (data.task) stashOptimisticTask(data.task);
                notify(
                  "success",
                  `Saved check-in · pay → ${manualEns} → board`,
                );
                router.push("/organiser");
              } catch {
                notify("error", "Could not reach live task API");
              } finally {
                setSaving(false);
                setSavePhase("idle");
              }
            })();
          }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-mist-line pb-4">
            <div className="min-w-0">
              <p className="label-caps">Create task</p>
              <p className="mt-1 font-mono text-xl font-bold tracking-tight text-ink dark:text-white">
                {importedRepo}
              </p>
            </div>
            <Pressable
              type="button"
              className="btn-ghost text-[12px]"
              onClick={() => {
                setImportedRepo(null);
                setAssignee(null);
                setSaved(false);
                setIssue("");
                setIssueHtmlUrl(null);
              }}
            >
              Change repo
            </Pressable>
          </div>

          <label className="block space-y-1.5">
            <span className="label-caps">Title</span>
            <input
              required
              name="title"
              placeholder="Security: fix auth bypass in /api/session"
              className="input-field focus-ring"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="label-caps">Checklist (one per line)</span>
            <p className="text-[12px] text-ink-mute">
              Paste items separated by <span className="font-mono"> / </span> —
              each becomes its own line.
            </p>
            <textarea
              required
              name="checklist"
              rows={4}
              placeholder={
                "Add button component / Show copied feedback / Add unit test / Merged PR"
              }
              className="input-field focus-ring"
              onPaste={(event) => {
                const text = event.clipboardData.getData("text");
                if (!text || !/\s+\/\s+/.test(text)) return;
                event.preventDefault();
                const formatted = formatChecklistText(text);
                const el = event.currentTarget;
                const start = el.selectionStart;
                const end = el.selectionEnd;
                const next =
                  el.value.slice(0, start) + formatted + el.value.slice(end);
                el.value = formatChecklistText(next);
                const caret = start + formatted.length;
                el.setSelectionRange(caret, caret);
              }}
            />
          </label>

          <input type="hidden" name="repo" value={importedRepo} />
          <label className="block max-w-xs space-y-1.5">
            <span className="label-caps">Bounty (USD)</span>
            <input
              required
              type="number"
              min={1}
              defaultValue={150}
              name="bounty"
              className="input-field focus-ring"
            />
          </label>

          <fieldset className="space-y-2">
            <legend className="label-caps">Proof type</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["github_security_pr", "GitHub PR receipt"],
                  ["signed_check_in", "Signed check-in"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setProofType(value);
                    setSaved(false);
                  }}
                  className="text-left"
                >
                  <Chip
                    tone={proofType === value ? "info" : "neutral"}
                    active={proofType === value}
                    className="w-full justify-start px-3 py-3"
                  >
                    {label}
                  </Chip>
                </button>
              ))}
            </div>
          </fieldset>

          {proofType === "github_security_pr" ? (
            <div className="space-y-4">
              <div>
                <span className="label-caps">Market tags (max 3)</span>
                <p className="mt-1 text-[12px] text-ink-mute">
                  Type tags (e.g. cybersecurity) — they show as chips. Required when listing open
                  so worker agents can match.
                </p>
                <div className="mt-2">
                  <MarketTagPicker value={tags} onChange={setTags} />
                </div>
              </div>

              <div>
                <span className="label-caps">Assign now (optional)</span>
                <p className="mt-1 text-[12px] text-ink-mute">
                  Leave empty to list on the market — workers claim, then you assign. Or search a
                  GitHub user for exclusive org ENSv2 payee now.
                </p>
                <div className="relative mt-2" ref={assignSearchRef}>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-ink-faint"
                    strokeWidth={1.75}
                  />
                  <input
                    value={githubQuery}
                    onChange={(e) => {
                      setGithubQuery(e.target.value);
                      setSearchLoading(true);
                      setDropdownOpen(true);
                      setAssignee(null);
                    }}
                    onFocus={() => setDropdownOpen(true)}
                    placeholder="Search GitHub users…"
                    className="input-field focus-ring bg-white-100 pl-10 dark:bg-white-100"
                    autoComplete="off"
                    aria-busy={searchLoading}
                    aria-expanded={dropdownOpen}
                    aria-controls="assign-user-listbox"
                  />
                  {dropdownOpen ? (
                    <ul
                      id="assign-user-listbox"
                      role="listbox"
                      aria-busy={searchLoading}
                      className={dropdownPanelClass}
                    >
                      {searchLoading ? (
                        Array.from({ length: 3 }, (_, i) => (
                          <li
                            key={`skel-${i}`}
                            className="flex items-center gap-3 px-4 py-2.5"
                            aria-hidden
                          >
                            <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-mist-inset" />
                            <span className="min-w-0 flex-1 space-y-2">
                              <span className="block h-3 w-28 animate-pulse rounded bg-mist-inset" />
                              <span className="block h-2.5 w-20 animate-pulse rounded bg-mist-inset" />
                            </span>
                            <span className="ml-auto h-2.5 w-24 shrink-0 animate-pulse rounded bg-mist-inset" />
                          </li>
                        ))
                      ) : searchHits.length === 0 ? (
                        <li className="px-4 py-2.5 text-sm text-ink-mute">
                          No users match.
                        </li>
                      ) : (
                        searchHits.map((user) => (
                          <li key={user.login} role="option">
                            <button
                              type="button"
                              className={dropdownItemClass}
                              onClick={() => void selectAssignee(user)}
                            >
                              <Avatar
                                src={user.avatar}
                                name={`@${user.login}`}
                                size="md"
                                alt={`@${user.login}`}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-ink">
                                  {user.displayName}
                                </span>
                                <span className="block truncate font-mono text-[12px] text-ink-mute">
                                  @{user.login}
                                </span>
                              </span>
                              <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-faint">
                                pay → {ensForGithubLogin(user.login)}
                              </span>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  ) : null}
                </div>
              </div>

              {assignee ? (
                <div className="space-y-3 rounded-card border border-mist-line bg-white-100 px-4 py-3 shadow-sm dark:border-mist-line dark:bg-white-100">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={assignee.avatar}
                      name={`@${assignee.login}`}
                      size="md"
                      alt={`@${assignee.login}`}
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-ink">
                        @{assignee.login}
                        {assignee.displayName !== assignee.login
                          ? ` · ${assignee.displayName}`
                          : ""}
                      </p>
                      <p className="mt-1 text-[12px] text-ink-mute">
                        Search source: {searchSource}
                        {assignee.githubConnected
                          ? " · GitHub connected — notify on save"
                          : " · notify when they Connect GitHub"}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="label-caps">Org ENSv2 payee (auto)</span>
                    <div className="rounded-card border border-mist-line bg-mist-inset/60 px-3 py-2.5 font-mono text-sm text-ink">
                      <span className="text-ink-mute">@{assignee.login}</span>
                      <span className="mx-2 text-ink-faint">→</span>
                      <span className="font-semibold">{assignee.workerEns}</span>
                    </div>
                    <p className="text-[11px] text-ink-faint">
                      Always GitHub login + org parent ({getOrgEnsParent()}) — not editable.
                      If the name already resolves on Sepolia it shows active — no rewrite.
                      Otherwise organiser signs a resolver write to the worker&apos;s linked wallet
                      (after they Connect on /worker).
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {ensOnchain === "checking" ? (
                        <Chip tone="neutral">Checking on-chain…</Chip>
                      ) : null}
                      {ensOnchain === "writing" ? (
                        <Chip tone="info">Writing ENS record — confirm in wallet</Chip>
                      ) : null}
                      {ensOnchain === "live" ? (
                        <Chip tone="success">
                          On-chain · active
                          {ensOnchainAddr
                            ? ` · ${ensOnchainAddr.slice(0, 10)}…`
                            : ""}
                        </Chip>
                      ) : null}
                      {ensOnchain === "error" ? (
                        <Chip tone="danger">On-chain write failed</Chip>
                      ) : null}
                      {ensOnchain === "error" || ensOnchain === "idle" ? (
                        <Pressable
                          type="button"
                          className="rounded-card border border-mist-line px-3 py-1.5 text-[12px] font-semibold transition hover:bg-mist-inset"
                          onClick={() => {
                            void (async () => {
                              try {
                                const addr = await ensurePayeeOnchain(
                                  assignee.workerEns,
                                  assignee.login,
                                );
                                notify(
                                  "success",
                                  `${assignee.workerEns} on-chain · active → ${addr.slice(0, 10)}…`,
                                );
                              } catch (err) {
                                const message =
                                  err instanceof Error
                                    ? err.message
                                    : "ENS on-chain write failed";
                                setEnsOnchain(
                                  message.includes("has not linked") ? "idle" : "error",
                                );
                                notify("error", message);
                              }
                            })();
                          }}
                        >
                          Resolve on-chain
                        </Pressable>
                      ) : null}
                      {ensOnchainTx ? (
                        <a
                          href={`https://sepolia.etherscan.io/tx/${ensOnchainTx}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-sky-deep dark:text-sky-soft"
                        >
                          View tx →
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="rounded-card border border-mist-line bg-white-100 px-4 py-3 dark:bg-white-100">
                <p className="label-caps">GitHub issue</p>
                <p className="mt-1 text-[13px] text-ink-mute">
                  Save creates a live issue on{" "}
                  <span className="font-mono text-ink">{importedRepo}</span> from Title + checklist,
                  then stores the task with that <span className="font-mono">#N</span> binding.
                </p>
                {issue ? (
                  <p className="mt-2 font-mono text-[13px] text-ink">
                    Bound {issue}
                    {issueHtmlUrl ? (
                      <>
                        {" · "}
                        <a
                          href={issueHtmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-sky-deep dark:text-sky-soft"
                        >
                          Open on GitHub →
                        </a>
                      </>
                    ) : null}
                  </p>
                ) : (
                  <p className="mt-2 text-[12px] text-ink-faint">
                    No issue yet — one will be created when you save.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <label className="block space-y-1.5">
              <span className="label-caps">Worker ENS (check-in path)</span>
              <input
                required
                name="workerEns"
                value={manualEns}
                onChange={(e) => setManualEns(e.target.value)}
                className="input-field focus-ring font-mono"
              />
              <p className="text-[12px] text-ink-mute">
                Thin volunteer path — GitHub search is for security PR bounties.
              </p>
            </label>
          )}

          <Pressable
            type="submit"
            className="btn-primary w-full disabled:opacity-60"
            disabled={
              saving ||
              (proofType === "github_security_pr" && !canSubmitGithub)
            }
            aria-busy={saving}
          >
            {saving ? (
              <span className="inline-flex items-center justify-center gap-2">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden
                />
                {savePhase === "issue"
                  ? "Creating GitHub issue…"
                  : "Saving live task…"}
              </span>
            ) : proofType === "github_security_pr" && !assignee ? (
              "List on market"
            ) : (
              "Save live task"
            )}
          </Pressable>

          {saved ? (
            <p className="rounded-card border border-mist-line bg-white-100 px-4 py-3 text-body text-ink shadow-sm dark:bg-white-100">
              {assignee
                ? `Assigned · @${assignee.login} → ${assignee.workerEns} · ${importedRepo} ${issue}`
                : proofType === "github_security_pr"
                  ? `Listed on market · ${importedRepo} ${issue}`
                  : `Saved check-in · ${manualEns}`}
              .
            </p>
          ) : null}
        </form>
      )}
    </PageEnter>
  );
}
