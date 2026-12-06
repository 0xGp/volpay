"use client";

import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { getOrgEnsParent, payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

/**
 * Live Sepolia ENS lookup. Also generates `{github}.{parent}` for preview.
 */
export default function EnsLookupPage() {
  const [query, setQuery] = useState(payeeEnsFromGithubLogin("payout"));
  const [mode, setMode] = useState<"name" | "github">("name");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    ensName: string;
    address: string | null;
    source: string;
    generated?: boolean;
    error?: string | null;
  } | null>(null);

  /**
   * Runs resolve against /api/ens/resolve.
   */
  async function lookup(next?: string): Promise<void> {
    const value = (next ?? query).trim();
    if (!value) return;
    setLoading(true);
    try {
      const param = mode === "github" ? `github=${encodeURIComponent(value)}` : `name=${encodeURIComponent(value)}`;
      const res = await fetch(`/api/ens/resolve?${param}`, { cache: "no-store" });
      const data = (await res.json()) as {
        ensName?: string;
        address?: string | null;
        source?: string;
        generated?: boolean;
        error?: string | null;
      };
      if (!res.ok) {
        setResult({
          ensName: value,
          address: null,
          source: "unavailable",
          error: data.error ?? "Resolve failed",
        });
        return;
      }
      setResult({
        ensName: data.ensName ?? value,
        address: data.address ?? null,
        source: data.source ?? "live",
        generated: data.generated,
        error: data.error,
      });
    } catch {
      setResult({
        ensName: value,
        address: null,
        source: "unavailable",
        error: "Network error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void lookup(payeeEnsFromGithubLogin("payout"));
    // initial only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PageEnter className="mx-auto max-w-2xl space-y-6">
      <div data-enter>
        <h1 className="font-display text-3xl font-semibold tracking-tight dark:text-white">
          ENS lookup
        </h1>
        <p className="mt-2 text-ink-mute dark:text-slate-400">
          Live Sepolia resolve. Org payees are generated as{" "}
          <span className="font-mono text-[13px]">{`{github}.${getOrgEnsParent()}`}</span>.
        </p>
      </div>

      <div data-enter className="surface space-y-4 p-6">
        <div className="flex flex-wrap gap-2">
          <Pressable
            type="button"
            className={mode === "name" ? "btn-primary" : "btn-ghost"}
            onClick={() => setMode("name")}
          >
            By ENS name
          </Pressable>
          <Pressable
            type="button"
            className={mode === "github" ? "btn-primary" : "btn-ghost"}
            onClick={() => setMode("github")}
          >
            Generate from GitHub
          </Pressable>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
            {mode === "github" ? "GitHub login" : "ENS name"}
          </span>
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={mode === "github" ? "tunde-dev" : "tunde-dev.volpay.eth"}
              className="focus-ring w-full rounded-xl border border-mist-line bg-white px-3 py-2.5 font-mono text-sm dark:border-[#1e2a3f] dark:bg-[#0c1322]"
            />
            <Pressable
              type="button"
              className="btn-primary shrink-0"
              disabled={loading}
              onClick={() => void lookup()}
            >
              {loading ? "…" : "Resolve"}
            </Pressable>
          </div>
        </label>

        {result ? (
          <div className="space-y-3 rounded-xl border border-mist-line bg-mist/60 p-4 dark:border-[#1e2a3f] dark:bg-[#0c1322]">
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={result.address ? "success" : "neutral"}>
                {result.source}
              </Chip>
              {result.generated ? <Chip tone="info">generated</Chip> : null}
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={result.ensName} size="lg" alt={result.ensName} />
              <div>
                <p className="font-display text-title font-semibold text-ink dark:text-white">
                  {result.ensName}
                </p>
                <p className="font-mono text-[12px] text-ink-mute">ENSv2 payee</p>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-mute">Address</p>
              <p className="mt-1 break-all font-mono text-sm dark:text-white">
                {result.address ?? "Unresolved on Sepolia"}
              </p>
            </div>
            {result.error ? (
              <p className="text-[12px] text-ink-mute">{result.error}</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </PageEnter>
  );
}
