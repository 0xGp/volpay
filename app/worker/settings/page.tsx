"use client";

import { useCallback, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { MarketTagPicker } from "@/components/ui/market-tag-picker";
import { PageHeader } from "@/components/ui/page-header";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useTheme } from "@/components/theme/theme-provider";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import type { MarketTagId } from "@/lib/market/tags";
import { clearWalletSession } from "@/lib/wallet/connect-client";
import { truncateAddress } from "@/lib/wallet/format-address";
import type { LinkedIdentity } from "@/lib/workers/workers";

interface IdentityResponse {
  github?: {
    login: string;
    displayName: string;
    avatarUrl: string;
  } | null;
  identity?: LinkedIdentity | null;
}

/**
 * Worker settings: Connect GitHub + payout wallet (no personal ENS). Appearance.
 */
export default function WorkerSettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toasts, notify } = useToasts();
  const { openConnect } = useConnectIdentity();
  const [loading, setLoading] = useState(true);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);
  const [skills, setSkills] = useState("");
  const [skillTags, setSkillTags] = useState<MarketTagId[]>([]);
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [agentDescription, setAgentDescription] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [linkRes, meRes] = await Promise.all([
        fetch("/api/identity/link", { cache: "no-store" }),
        fetch("/api/workers/me", { cache: "no-store" }),
      ]);
      const data = (await linkRes.json()) as IdentityResponse;
      if (linkRes.ok) {
        setGithub(data.github ?? null);
        setIdentity(data.identity ?? null);
      }
      if (meRes.ok) {
        const me = (await meRes.json()) as {
          worker?: {
            skills?: string | null;
            skillTags?: string[] | null;
            portfolioUrl?: string | null;
            agentDescription?: string | null;
          } | null;
        };
        setSkills(me.worker?.skills ?? "");
        setSkillTags((me.worker?.skillTags ?? []) as MarketTagId[]);
        setPortfolioUrl(me.worker?.portfolioUrl ?? "");
        setAgentDescription(me.worker?.agentDescription ?? "");
      }
    } catch {
      // keep prior
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search.replace(/^\?/, ""));
    if (params.get("loggedOut") === "1") {
      window.history.replaceState({}, "", "/worker/settings");
      clearWalletSession();
      setGithub(null);
      setIdentity(null);
      notify("success", "Logged out — Connect again when ready");
    }
  }, [notify]);

  const linked = Boolean(github?.login && identity?.payoutAddress);
  const truncatedWallet = truncateAddress(identity?.payoutAddress);

  async function saveAgentProfile() {
    setSavingProfile(true);
    try {
      if (skillTags.length === 0) {
        notify("error", "Pick 1–3 skill tags for rules matching");
        return;
      }
      const res = await fetch("/api/workers/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skills: skills.trim() || null,
          skillTags,
          portfolioUrl: portfolioUrl.trim() || null,
          agentDescription: agentDescription.trim() || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify("error", data.error ?? "Could not save agent profile");
        return;
      }
      notify("success", "Agent profile saved — Take over matches these tags");
    } catch {
      notify("error", "Could not save agent profile");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="Settings"
        description="Connect GitHub, payout wallet, and agent skills for market claims."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section data-enter className="surface space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Identity
              </h2>
              <p className="mt-1 text-[13px] text-ink-mute">
                GitHub → wallet. Funds settle to this connected address.
              </p>
            </div>
            {linked ? (
              <Chip tone="info">Linked</Chip>
            ) : (
              <Pressable type="button" className="btn-primary" onClick={() => openConnect()}>
                Connect
              </Pressable>
            )}
          </div>

          {loading ? (
            <p className="text-[12px] text-ink-faint">Loading…</p>
          ) : linked && github && identity ? (
            <div className="flex items-center gap-3 rounded-card border border-mist-line p-4 dark:border-white/10">
              <Avatar
                src={github.avatarUrl || `https://github.com/${github.login}.png`}
                name={github.displayName}
                size="md"
                alt={`@${github.login}`}
              />
              <div className="min-w-0">
                <p className="font-semibold text-ink dark:text-white">@{github.login}</p>
                <p className="truncate font-mono text-[12px] text-ink-mute">
                  {truncatedWallet || "Wallet linked"}
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-ink-faint">
                  {identity.payoutAddress}
                </p>
              </div>
            </div>
          ) : github ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-mist-line p-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Avatar
                  src={github.avatarUrl || `https://github.com/${github.login}.png`}
                  name={github.displayName}
                  size="md"
                  alt={`@${github.login}`}
                />
                <div>
                  <p className="font-semibold text-ink dark:text-white">@{github.login}</p>
                  <p className="text-[12px] text-ink-mute">Finish wallet link in Connect</p>
                </div>
              </div>
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect({ step: "wallet" })}
              >
                Link payout wallet
              </Pressable>
            </div>
          ) : (
            <p className="text-[13px] text-ink-mute">Not connected yet.</p>
          )}
        </section>

        <section data-enter className="surface space-y-4 p-5">
          <h2 className="font-display text-title font-semibold text-ink dark:text-white">
            Appearance
          </h2>
          <div className="flex flex-wrap gap-2">
            {(["light", "dark"] as const).map((mode) => (
              <Pressable
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`rounded-full border px-4 py-1.5 text-[12px] font-semibold capitalize ${
                  theme === mode
                    ? "border-black-100 bg-black-100 text-white-100"
                    : "border-mist-line bg-white-100 text-ink dark:border-white/15 dark:bg-[#111827] dark:text-white-100"
                }`}
              >
                {mode}
              </Pressable>
            ))}
          </div>
        </section>

        <section data-enter className="surface space-y-4 p-5 lg:col-span-3">
          <div>
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Agent profile
            </h2>
            <p className="mt-1 text-[13px] text-ink-mute">
              Pick up to 3 skill tags. After you say Take over, the agent claims listings with
              overlapping tags (rules — no AI).
            </p>
          </div>
          <div>
            <span className="label-caps">Skill tags (max 3)</span>
            <div className="mt-2">
              <MarketTagPicker
                value={skillTags}
                onChange={setSkillTags}
                disabled={!github}
              />
            </div>
          </div>
          <label className="block space-y-1.5">
            <span className="label-caps">Notes (optional)</span>
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Extra notes for the organiser…"
              className="input-field focus-ring"
              disabled={!github}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="label-caps">Portfolio URL</span>
            <input
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://…"
              className="input-field focus-ring font-mono"
              disabled={!github}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="label-caps">Agent description</span>
            <textarea
              value={agentDescription}
              onChange={(e) => setAgentDescription(e.target.value)}
              rows={3}
              placeholder="What your agent watches for and how you work…"
              className="input-field focus-ring min-h-[5rem]"
              disabled={!github}
            />
          </label>
          <Pressable
            type="button"
            className="btn-primary"
            disabled={!github || savingProfile}
            onClick={() => void saveAgentProfile()}
          >
            {savingProfile ? "Saving…" : "Save agent profile"}
          </Pressable>
        </section>
      </div>
    </PageEnter>
  );
}
