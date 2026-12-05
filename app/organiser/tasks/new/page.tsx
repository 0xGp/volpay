"use client";

import { useEffect, useRef, useState } from "react";
import { FolderGit2, Search } from "lucide-react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { assignConflict, hitsToAssignable } from "@/lib/github/assign-map";
import type { GithubUserHit } from "@/lib/github/users";
import {
  MOCK_IMPORTABLE_REPOS,
  type MockGithubAssignableUser,
  type ProofType,
} from "@/lib/mock/data";
import {
  createAssignedTask,
  isWorkerGithubConnected,
} from "@/lib/mock/session-store";

/** Solid white menu panel — matches docs Dropdown (opaque + shadow, not transparent). */
const dropdownPanelClass =
  "absolute left-0 right-0 z-[1000] mt-2 max-h-56 overflow-auto rounded-xl border border-mist-line bg-white-100 py-2 text-ink shadow-lg dark:border-mist-line dark:bg-white-100 dark:text-ink";

const dropdownItemClass =
  "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink-mute transition-colors hover:bg-mist-inset hover:text-ink";

/**
 * Create-task mock: Import repo → then form with GitHub user search → exclusive ENSv2.
 */
export default function CreateTaskPage() {
  const { toasts, notify } = useToasts();
  const [importing, setImporting] = useState(false);
  const [importedRepo, setImportedRepo] = useState<string | null>(null);
  const [proofType, setProofType] = useState<ProofType>("github_security_pr");
  const [issue, setIssue] = useState("#12");
  const [githubQuery, setGithubQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [assignee, setAssignee] = useState<MockGithubAssignableUser | null>(null);
  const [manualEns, setManualEns] = useState("amaka.volpay.eth");
  const [saved, setSaved] = useState(false);
  const [searchHits, setSearchHits] = useState<MockGithubAssignableUser[]>([]);
  const [searchSource, setSearchSource] = useState<"fixture" | "live">("fixture");
  const assignSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    /**
     * Closes the assign dropdown when the pointer leaves the search field.
     */
    function onPointerDown(event: MouseEvent) {
      if (!assignSearchRef.current?.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (!dropdownOpen) return;
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [dropdownOpen]);

  useEffect(() => {
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch(
            `/api/github/users?q=${encodeURIComponent(githubQuery)}`,
            { cache: "no-store" },
          );
          if (!res.ok || cancelled) return;
          const data = (await res.json()) as {
            source?: "fixture" | "live";
            users?: GithubUserHit[];
          };
          if (cancelled) return;
          setSearchSource(data.source === "live" ? "live" : "fixture");
          setSearchHits(hitsToAssignable(data.users ?? []));
        } catch {
          if (!cancelled) setSearchHits([]);
        }
      })();
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [githubQuery]);

  /**
   * Mock-imports a repo; on success unlocks the create-task form.
   */
  function importRepo(fullName: string) {
    setImporting(true);
    window.setTimeout(() => {
      setImportedRepo(fullName);
      setImporting(false);
      setSaved(false);
      notify("success", `Imported ${fullName}`);
    }, 650);
  }

  /**
   * Picks a GitHub user and locks the exclusive ENSv2 payee mapping.
   */
  function selectAssignee(user: MockGithubAssignableUser) {
    const conflict = assignConflict(user.login, user.workerEns);
    if (conflict) {
      notify("error", conflict);
      return;
    }
    setAssignee(user);
    setGithubQuery(user.login);
    setDropdownOpen(false);
    notify("success", `Mapped @${user.login} → pay ${user.workerEns} (${searchSource})`);
  }

  const canSubmitGithub =
    proofType === "github_security_pr" ? Boolean(assignee && importedRepo) : Boolean(importedRepo);

  return (
    <PageEnter className="mx-auto max-w-3xl space-y-6">
      <ToastViewport toasts={toasts} />

      <div data-enter>
        <p className="label-caps">New assignment</p>
        <h1 className="mt-1 font-display text-h1 font-semibold text-ink dark:text-white">
          Create task
        </h1>
        <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
          Import a repo first. Then search a GitHub user and map them to an exclusive org ENSv2
          payee — not an open marketplace.
        </p>
      </div>

      {/* Import repo — only until a repo is chosen */}
      {!importedRepo ? (
        <section data-enter className="surface space-y-4 p-5">
          <div>
            <p className="label-caps">GitHub repo</p>
            <h2 className="mt-1 font-display text-title font-semibold text-ink dark:text-white">
              Import repository
            </h2>
            <p className="mt-1 text-[12px] text-ink-mute">
              Mock import only — no live OAuth (SCOPE cut list #2).
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {MOCK_IMPORTABLE_REPOS.map((repo) => (
              <Pressable
                key={repo.fullName}
                type="button"
                className="btn-primary flex items-center justify-center gap-2"
                disabled={importing}
                onClick={() => importRepo(repo.fullName)}
              >
                <FolderGit2 className="h-4 w-4" strokeWidth={1.75} />
                {importing ? "Importing…" : `Import ${repo.fullName}`}
              </Pressable>
            ))}
          </div>
          <p className="text-sm text-ink-mute">
            Import a repository to unlock create task.
          </p>
        </section>
      ) : (
        <form
          data-enter
          className="surface space-y-5 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            const title = String(fd.get("title") ?? "").trim();
            const checklistRaw = String(fd.get("checklist") ?? "");
            const checklist = checklistRaw
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean);
            const bountyUsd = Number(fd.get("bounty"));
            if (!title || checklist.length === 0 || !Number.isFinite(bountyUsd)) {
              notify("error", "Title, checklist, and bounty are required.");
              return;
            }

            if (proofType === "github_security_pr") {
              if (!assignee) {
                notify("error", "Search and select a GitHub user to assign.");
                return;
              }
              const conflict = assignConflict(assignee.login, assignee.workerEns);
              if (conflict) {
                notify("error", conflict);
                return;
              }
              createAssignedTask({
                title,
                checklist,
                bountyUsd,
                proofType,
                workerEns: assignee.workerEns,
                githubLogin: assignee.login,
                repo: importedRepo ?? undefined,
                issue: issue.trim() || undefined,
              });
              setSaved(true);
              const liveConnected =
                assignee.login === "tunde-dev"
                  ? isWorkerGithubConnected()
                  : assignee.githubConnected;
              if (liveConnected) {
                notify(
                  "success",
                  `Task assigned · notify @${assignee.login} now · pay → ${assignee.workerEns}`,
                );
              } else {
                notify(
                  "success",
                  `Task saved · @${assignee.login} gets a bell notify when they Connect GitHub · pay → ${assignee.workerEns}`,
                );
              }
              return;
            }

            createAssignedTask({
              title,
              checklist,
              bountyUsd,
              proofType: "signed_check_in",
              workerEns: manualEns.trim(),
            });
            setSaved(true);
            notify("success", `Check-in task assigned · pay → ${manualEns}`);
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
            <textarea
              required
              name="checklist"
              rows={4}
              placeholder={"Reproduce issue\nPatch the bug\nAdd regression test\nMerged PR"}
              className="input-field focus-ring"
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
                <span className="label-caps">Assign GitHub user</span>
                <p className="mt-1 text-[12px] text-ink-mute">
                  Search → dropdown (avatar + name) → exclusive map to org ENSv2. That ENS cannot
                  be reused for someone else.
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
                      setDropdownOpen(true);
                      setAssignee(null);
                    }}
                    onFocus={() => setDropdownOpen(true)}
                    placeholder="Search GitHub users…"
                    className="input-field focus-ring bg-white-100 pl-10 dark:bg-white-100"
                    autoComplete="off"
                  />
                  {dropdownOpen ? (
                    <ul role="listbox" className={dropdownPanelClass}>
                      {searchHits.length === 0 ? (
                        <li className="px-4 py-2.5 text-sm text-ink-mute">No users match.</li>
                      ) : (
                        searchHits.map((user) => (
                          <li key={user.login} role="option">
                            <button
                              type="button"
                              className={dropdownItemClass}
                              onClick={() => selectAssignee(user)}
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
                                pay → {user.workerEns}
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
                <div className="rounded-card border border-mist-line bg-white-100 px-4 py-3 shadow-sm dark:border-mist-line dark:bg-white-100">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={assignee.avatar}
                      name={`@${assignee.login}`}
                      size="md"
                      alt={`@${assignee.login}`}
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-ink">
                        @{assignee.login} · {assignee.displayName}
                      </p>
                      <p className="font-mono text-[12px] text-ink-mute">
                        pay → {assignee.workerEns}{" "}
                        <span className="text-ink-faint">(exclusive)</span>
                      </p>
                      <p className="mt-1 text-[12px] text-ink-mute">
                        {assignee.githubConnected
                          ? "GitHub connected — notify on save"
                          : "Not connected yet — notify when they Connect GitHub"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              <label className="block space-y-1.5">
                <span className="label-caps">Issue</span>
                <input
                  name="issue"
                  value={issue}
                  onChange={(e) => setIssue(e.target.value)}
                  className="input-field focus-ring font-mono"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {["#12", "#18", "#21", "#9"].map((iss) => (
                  <button key={iss} type="button" onClick={() => setIssue(iss)}>
                    <Chip tone={issue === iss ? "info" : "neutral"} active={issue === iss}>
                      {iss}
                    </Chip>
                  </button>
                ))}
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
            className="btn-primary w-full"
            disabled={proofType === "github_security_pr" && !canSubmitGithub}
          >
            Save task (mock)
          </Pressable>

          {saved ? (
            <p className="rounded-card border border-mist-line bg-white-100 px-4 py-3 text-body text-ink shadow-sm dark:bg-white-100">
              Mock saved
              {assignee
                ? ` · @${assignee.login} → ${assignee.workerEns} · ${importedRepo} ${issue}`
                : ` · ${manualEns}`}
              . Wire to `lib/tasks` next.
            </p>
          ) : null}
        </form>
      )}
    </PageEnter>
  );
}
