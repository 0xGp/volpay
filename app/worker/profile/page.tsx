"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bot } from "lucide-react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { AgentSetupFields } from "@/components/identity/agent-setup-fields";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileSkeleton } from "@/components/ui/skeleton";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import { marketTagLabel } from "@/lib/market/tags";
import { truncateAddress } from "@/lib/wallet/format-address";

interface WorkerProfile {
  ensName?: string;
  githubLogin?: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  payoutAddress?: string | null;
  skillTags?: string[];
  portfolioUrl?: string | null;
  agentDescription?: string | null;
  agentOn?: boolean;
}

interface AgentCapacity {
  pickupsToday: number;
  unresolved: number;
  maxPickupsPerDay: number;
  maxUnresolved: number;
  remaining: number;
  blockedReason: "daily_limit" | "unresolved_full" | null;
  error: string | null;
}

/**
 * Worker Profile tab: view / edit agent setup, on/off toggle, and Start agent (Take over).
 */
export default function WorkerProfilePage() {
  const { openConnect } = useConnectIdentity();
  const { toasts, notify } = useToasts();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [skillTags, setSkillTags] = useState<string[]>([]);
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [agentDescription, setAgentDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [agentOn, setAgentOn] = useState(false);
  const [agentBusy, setAgentBusy] = useState(false);
  const [capacity, setCapacity] = useState<AgentCapacity | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/workers/me", { cache: "no-store" });
      const data = (await res.json()) as {
        connected?: boolean;
        worker?: WorkerProfile | null;
        capacity?: AgentCapacity;
      };
      if (!res.ok) {
        setLoading(false);
        return;
      }
      setConnected(Boolean(data.connected));
      setWorker(data.worker ?? null);
      setSkillTags(data.worker?.skillTags ?? []);
      setPortfolioUrl(data.worker?.portfolioUrl ?? "");
      setAgentDescription(data.worker?.agentDescription ?? "");
      setAgentOn(Boolean(data.worker?.agentOn));
      setCapacity(data.capacity ?? null);
    } catch {
      // keep prior
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onIdentity = () => {
      void reload();
    };
    window.addEventListener("volpay:identity-updated", onIdentity);
    return () => window.removeEventListener("volpay:identity-updated", onIdentity);
  }, [reload]);

  useEffect(() => {
    if (!loading && connected && (worker?.skillTags?.length ?? 0) === 0) {
      openConnect({ step: "agent" });
    }
  }, [loading, connected, worker?.skillTags?.length, openConnect]);

  async function saveProfile() {
    if (skillTags.length === 0) {
      notify("error", "Add at least one skill tag");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/workers/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillTags,
          portfolioUrl: portfolioUrl.trim() || null,
          agentDescription: agentDescription.trim() || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify("error", data.error ?? "Save failed");
        return;
      }
      notify("success", "Agent profile saved");
      setEditing(false);
      await reload();
    } catch {
      notify("error", "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAgent() {
    const next = !agentOn;
    if (next && (worker?.skillTags?.length ?? 0) === 0 && skillTags.length === 0) {
      notify("error", "Add at least one skill tag");
      return;
    }
    setAgentBusy(true);
    try {
      const res = await fetch("/api/workers/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentOn: next }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify("error", data.error ?? "Could not update the agent");
        return;
      }
      setAgentOn(next);
      if (!next) {
        notify("success", "Dev agent off");
        return;
      }
      const take = await fetch("/api/workers/me/takeover", { method: "POST" });
      const takeData = (await take.json()) as {
        claimed?: { id: string }[];
        error?: string;
      };
      if (!take.ok) {
        notify("error", takeData.error ?? "Agent is on, but Take over failed");
        return;
      }
      const n = takeData.claimed?.length ?? 0;
      notify(
        "success",
        n === 0
          ? "Dev agent on — no tag matches yet"
          : `Dev agent on — claimed ${n} listing${n === 1 ? "" : "s"}`,
      );
    } catch {
      notify("error", "Could not update the agent");
    } finally {
      setAgentBusy(false);
    }
  }

  async function startAgent() {
    if (!agentOn) {
      notify("error", "Turn the dev agent on first");
      return;
    }
    if ((worker?.skillTags?.length ?? 0) === 0 && skillTags.length === 0) {
      openConnect({ step: "agent" });
      return;
    }
    if (skillTags.length > 0 && editing) {
      await saveProfile();
    }
    setStarting(true);
    try {
      const res = await fetch("/api/workers/me/takeover", { method: "POST" });
      const data = (await res.json()) as {
        claimed?: { id: string }[];
        error?: string;
      };
      if (!res.ok) {
        notify("error", data.error ?? "Could not start agent");
        return;
      }
      const n = data.claimed?.length ?? 0;
      notify(
        "success",
        n === 0
          ? "Agent running — no tag matches yet"
          : `Agent claimed ${n} listing${n === 1 ? "" : "s"} — Pending on Claims`,
      );
    } catch {
      notify("error", "Could not start agent");
    } finally {
      setStarting(false);
    }
  }

  const login = worker?.githubLogin;
  const avatar =
    worker?.avatarUrl ||
    (login ? `https://github.com/${login}.png` : undefined);
  const truncated = truncateAddress(worker?.payoutAddress);
  const tags = worker?.skillTags ?? [];

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="Profile"
        description="Your agent identity: tags, portfolio, and the dev agent on/off switch."
        actions={
          connected ? (
            <Pressable
              type="button"
              className="btn-primary gap-2"
              disabled={
                starting || !agentOn || (capacity?.remaining ?? 1) <= 0
              }
              onClick={() => void startAgent()}
            >
              <Bot className="h-4 w-4" strokeWidth={1.75} />
              {starting
                ? "Starting…"
                : !agentOn
                  ? "Agent off"
                  : (capacity?.remaining ?? 1) <= 0
                    ? "At capacity"
                    : "Start agent"}
            </Pressable>
          ) : undefined
        }
      />

      {loading ? (
        <ProfileSkeleton />
      ) : !connected ? (
        <section className="surface space-y-4 p-6">
          <p className="text-[13px] text-ink-mute">
            Connect GitHub and your payout wallet first. The modal will then ask you to set up
            your agent.
          </p>
          <Pressable type="button" className="btn-primary" onClick={() => openConnect()}>
            Connect
          </Pressable>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="surface space-y-4 p-5 lg:col-span-1">
            <div className="flex items-center gap-3">
              <Avatar
                src={avatar}
                name={login ? `@${login}` : "Worker"}
                size="lg"
                alt={login ? `@${login}` : "Worker"}
              />
              <div className="min-w-0">
                <p className="font-display text-title font-semibold text-ink dark:text-white">
                  @{login}
                </p>
                <p className="font-mono text-[12px] text-ink-mute">
                  {truncated || "No payout wallet"}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-card border border-mist-line px-3 py-3 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink dark:text-white">
                  Dev agent
                </p>
                <p className="mt-0.5 text-[11px] text-ink-mute">
                  On claims GitHub issues that match your tags. Off makes no new claims.
                </p>
              </div>
              <Pressable
                type="button"
                role="switch"
                aria-checked={agentOn}
                aria-label={agentOn ? "Turn dev agent off" : "Turn dev agent on"}
                disabled={agentBusy}
                onClick={() => void toggleAgent()}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                  agentOn
                    ? "bg-black-100 text-white-100"
                    : "border border-mist-line bg-white text-ink dark:border-white/15 dark:bg-[#111827] dark:text-white"
                }`}
              >
                {agentBusy ? "…" : agentOn ? "On" : "Off"}
              </Pressable>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.length === 0 ? (
                <Chip tone="neutral">No skill tags yet</Chip>
              ) : (
                tags.map((t) => (
                  <Chip key={t} tone="info">
                    {marketTagLabel(t)}
                  </Chip>
                ))
              )}
            </div>
            {capacity ? (
              <div className="rounded-card border border-mist-line p-3 dark:border-white/10">
                <p className="label-caps">Agent capacity</p>
                <p className="mt-1 text-[13px] text-ink dark:text-white">
                  Open {capacity.unresolved}/{capacity.maxUnresolved} · today{" "}
                  {capacity.pickupsToday}/{capacity.maxPickupsPerDay}
                </p>
                {capacity.error ? (
                  <p className="mt-2 text-[12px] text-[#C5221F]" role="alert">
                    {capacity.error}
                  </p>
                ) : (
                  <p className="mt-1 text-[12px] text-ink-mute">
                    {capacity.remaining} pickup
                    {capacity.remaining === 1 ? "" : "s"} remaining
                  </p>
                )}
              </div>
            ) : null}
            {worker?.portfolioUrl ? (
              <a
                href={worker.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-[12px] text-sky underline"
              >
                {worker.portfolioUrl}
              </a>
            ) : null}
            {worker?.agentDescription ? (
              <p className="text-[13px] text-ink-mute">{worker.agentDescription}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Pressable
                type="button"
                className="btn-ghost"
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? "Cancel edit" : "Edit agent"}
              </Pressable>
              <Link href="/worker" className="btn-ghost inline-flex items-center">
                Market board
              </Link>
            </div>
          </section>

          <section className="surface space-y-4 p-5 lg:col-span-2">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              {editing ? "Edit agent" : "Agent setup"}
            </h2>
            {!editing ? (
              <p className="text-[13px] text-ink-mute">
                {tags.length
                  ? "Your agent matches listings that share these tags while the switch is On."
                  : "No tags yet — edit to set them, or reopen the setup modal."}
              </p>
            ) : null}
            {editing ? (
              <>
                <AgentSetupFields
                  skillTags={skillTags}
                  onSkillTagsChange={setSkillTags}
                  portfolioUrl={portfolioUrl}
                  onPortfolioUrlChange={setPortfolioUrl}
                  agentDescription={agentDescription}
                  onAgentDescriptionChange={setAgentDescription}
                  disabled={saving}
                />
                <Pressable
                  type="button"
                  className="btn-primary"
                  disabled={saving}
                  onClick={() => void saveProfile()}
                >
                  {saving ? "Saving…" : "Save profile"}
                </Pressable>
              </>
            ) : tags.length === 0 ? (
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect({ step: "agent" })}
              >
                Set up agent
              </Pressable>
            ) : null}
          </section>
        </div>
      )}
    </PageEnter>
  );
}
