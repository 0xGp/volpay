"use client";

import { useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Chip } from "@/components/ui/chip";
import { MOCK_CONNECTED_GITHUB, type ProofType } from "@/lib/mock/data";

/**
 * Flat white create-task form with mock connected GitHub for bounty binding.
 */
export default function CreateTaskPage() {
  const [proofType, setProofType] = useState<ProofType>("signed_check_in");
  const [repo, setRepo] = useState(MOCK_CONNECTED_GITHUB.repo);
  const [issue, setIssue] = useState("#12");
  const [saved, setSaved] = useState(false);

  return (
    <PageEnter className="mx-auto max-w-3xl space-y-6">
      <div data-enter>
        <p className="label-caps">New assignment</p>
        <h1 className="mt-1 font-display text-h1 font-semibold text-ink dark:text-white">Create task</h1>
        <p className="mt-2 text-body text-ink-mute dark:text-slate-400">
          Assign a worker ENS at create — ENS-linked bounty, not an open marketplace.
        </p>
      </div>

      <div data-enter className="surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="label-caps">GitHub</p>
          <p className="mt-1 text-body text-ink dark:text-white">
            Connected to <span className="font-mono font-semibold">{MOCK_CONNECTED_GITHUB.repo}</span>
          </p>
          <p className="mt-1 text-[12px] text-ink-mute">
            Mock fixture only — no live OAuth (SCOPE cut list #2).
          </p>
        </div>
        <Chip tone="info" active>
          Connected
        </Chip>
      </div>

      <form
        data-enter
        className="surface space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
      >
        <label className="block space-y-1.5">
          <span className="label-caps">Title</span>
          <input required name="title" placeholder="Security: fix auth bypass in /api/session" className="input-field focus-ring" />
        </label>

        <label className="block space-y-1.5">
          <span className="label-caps">Checklist (one per line)</span>
          <textarea required name="checklist" rows={4} placeholder={"Reproduce issue\nPatch the bug\nAdd regression test\nMerged PR"} className="input-field focus-ring" />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="label-caps">Bounty (USD)</span>
            <input required type="number" min={1} defaultValue={150} name="bounty" className="input-field focus-ring" />
          </label>
          <label className="block space-y-1.5">
            <span className="label-caps">Worker ENS</span>
            <input required name="workerEns" defaultValue="tunde.volpay.eth" className="input-field focus-ring font-mono" />
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="label-caps">Proof type</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["signed_check_in", "Signed check-in"],
                ["github_security_pr", "GitHub PR receipt"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setProofType(value)}
                className="text-left"
              >
                <Chip tone={proofType === value ? "info" : "neutral"} active={proofType === value} className="w-full justify-start px-3 py-3">
                  {label}
                </Chip>
              </button>
            ))}
          </div>
        </fieldset>

        {proofType === "github_security_pr" ? (
          <div className="space-y-4">
            <p className="text-body text-ink-mute dark:text-slate-400">
              Import issue binding from the connected repo. Worker will sign a structured proof
              receipt — not a pasted URL.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="label-caps">Repo</span>
                <input
                  name="repo"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  className="input-field focus-ring font-mono"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="label-caps">Issue</span>
                <input
                  name="issue"
                  value={issue}
                  onChange={(e) => setIssue(e.target.value)}
                  className="input-field focus-ring font-mono"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {["#12", "#18", "#21", "#9"].map((iss) => (
                <button
                  key={iss}
                  type="button"
                  onClick={() => {
                    setRepo(MOCK_CONNECTED_GITHUB.repo);
                    setIssue(iss);
                  }}
                >
                  <Chip tone={issue === iss ? "info" : "neutral"} active={issue === iss}>
                    Import {iss}
                  </Chip>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <Pressable type="submit" className="btn-primary w-full">
          Save task (mock)
        </Pressable>

        {saved ? <p className="border border-[#B7E8C6] bg-[#ECFDF5] px-3 py-2 text-body text-[#15803D]">Mock saved — wire to `lib/tasks` next.</p> : null}
      </form>
    </PageEnter>
  );
}
