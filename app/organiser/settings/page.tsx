"use client";

import { useCallback, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { useTheme } from "@/components/theme/theme-provider";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { IdentityCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import { clearWalletSession } from "@/lib/wallet/connect-client";
import type { LinkedIdentity } from "@/lib/workers/workers";

interface IdentityResponse {
  github?: {
    login: string;
    displayName: string;
    avatarUrl: string;
  } | null;
  identity?: LinkedIdentity | null;
}

type AgentModesState = {
  payoutAgentOn: boolean;
  particleGuardOn: boolean;
  relayReady: boolean;
};

/**
 * Compact on/off control for agent modes.
 * Inputs: label, on state, busy, toggle handler. Output: row UI.
 */
function ModeToggle(props: {
  label: string;
  hint: string;
  on: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  const { label, hint, on, busy, onToggle } = props;
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-mist-line px-3 py-3 dark:border-white/10">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink dark:text-white">{label}</p>
        <p className="mt-0.5 text-[11px] text-ink-mute">{hint}</p>
      </div>
      <Pressable
        type="button"
        role="switch"
        aria-checked={on}
        disabled={busy}
        onClick={onToggle}
        className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
          on
            ? "bg-black-100 text-white-100"
            : "border border-mist-line bg-white text-ink dark:border-white/15 dark:bg-[#111827] dark:text-white"
        }`}
      >
        {on ? "On" : "Off"}
      </Pressable>
    </div>
  );
}

/**
 * Organiser settings: identity, appearance, payout + Particle Guard modes.
 */
export default function OrganiserSettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toasts, notify } = useToasts();
  const { openConnect } = useConnectIdentity();
  const [loading, setLoading] = useState(true);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);
  const [modes, setModes] = useState<AgentModesState | null>(null);
  const [modesLoading, setModesLoading] = useState(true);
  const [modesBusy, setModesBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/identity/link", { cache: "no-store" });
      const data = (await res.json()) as IdentityResponse;
      if (!res.ok) {
        setLoading(false);
        return;
      }
      setGithub(data.github ?? null);
      setIdentity(data.identity ?? null);
    } catch {
      // keep prior
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadModes = useCallback(async () => {
    setModesLoading(true);
    try {
      const res = await fetch("/api/organiser/agent-modes", { cache: "no-store" });
      const data = (await res.json()) as AgentModesState & { error?: string };
      if (!res.ok) {
        setModes(null);
        return;
      }
      setModes({
        payoutAgentOn: Boolean(data.payoutAgentOn),
        particleGuardOn: Boolean(data.particleGuardOn),
        relayReady: Boolean(data.relayReady),
      });
    } catch {
      setModes(null);
    } finally {
      setModesLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    void reloadModes();
  }, [reload, reloadModes]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search.replace(/^\?/, ""));
    if (params.get("loggedOut") === "1") {
      window.history.replaceState({}, "", "/organiser/settings");
      clearWalletSession();
      setGithub(null);
      setIdentity(null);
      notify("success", "Logged out — Connect again when ready");
    }
  }, [notify]);

  /**
   * Patches one agent mode toggle.
   * Inputs: partial flags. Output: none. Errors: toast.
   */
  async function patchMode(patch: {
    payoutAgentOn?: boolean;
    particleGuardOn?: boolean;
  }): Promise<void> {
    setModesBusy(true);
    try {
      const res = await fetch("/api/organiser/agent-modes", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as AgentModesState & { error?: string };
      if (!res.ok) {
        notify("error", data.error ?? "Could not update agent mode");
        return;
      }
      setModes({
        payoutAgentOn: Boolean(data.payoutAgentOn),
        particleGuardOn: Boolean(data.particleGuardOn),
        relayReady: Boolean(data.relayReady),
      });
      notify("success", "Agent modes saved");
    } catch {
      notify("error", "Could not update agent mode");
    } finally {
      setModesBusy(false);
    }
  }

  const linked = Boolean(github?.login && identity?.ensName);

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Organiser"
        title="Settings"
        description="Identity, appearance, and live payout agents."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section data-enter className="surface space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Identity
              </h2>
              <p className="mt-1 text-[13px] text-ink-mute">
                Connect opens the modal. After OAuth you return into the same modal for wallet and
                link. Next visit reconnects and shows GitHub + ENS.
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
            <IdentityCardSkeleton />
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
                <p className="truncate font-mono text-[12px] text-ink-mute">{identity.ensName}</p>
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
                  <p className="text-[12px] text-ink-mute">Finish wallet + ENS in Connect</p>
                </div>
              </div>
              <Pressable type="button" className="btn-primary" onClick={() => openConnect()}>
                Continue
              </Pressable>
            </div>
          ) : (
            <p className="text-[13px] text-ink-mute">Not connected yet.</p>
          )}

          <div className="space-y-3 border-t border-mist-line pt-4 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Agents
              </h2>
              {modes ? (
                <Chip tone={modes.relayReady ? "success" : "neutral"}>
                  {modes.relayReady ? "Relay keys ready" : "Relay keys missing"}
                </Chip>
              ) : null}
            </div>
            <p className="text-[13px] text-ink-mute">
              Both must be On for a live Sepolia payout. Keys stay in env; these toggles arm submit.
            </p>
            {modesLoading ? (
              <div className="space-y-2" aria-hidden>
                <Skeleton className="h-16 w-full rounded-card" />
                <Skeleton className="h-16 w-full rounded-card" />
              </div>
            ) : modes ? (
              <div className="space-y-2">
                <ModeToggle
                  label="Payout agent"
                  hint="May request after proof gates pass"
                  on={modes.payoutAgentOn}
                  busy={modesBusy}
                  onToggle={() =>
                    void patchMode({ payoutAgentOn: !modes.payoutAgentOn })
                  }
                />
                <ModeToggle
                  label="Particle Guard"
                  hint="Bloxchain GuardController submit / allowlist"
                  on={modes.particleGuardOn}
                  busy={modesBusy}
                  onToggle={() =>
                    void patchMode({ particleGuardOn: !modes.particleGuardOn })
                  }
                />
              </div>
            ) : (
              <p className="text-[13px] text-ink-mute">
                Connect as organiser to load agent modes.
              </p>
            )}
          </div>
        </section>

        <div className="space-y-4">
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
        </div>
      </div>
    </PageEnter>
  );
}
