"use client";

import { useCallback, useEffect, useState } from "react";

export type AgentStatusRole = "organiser" | "worker";

export type AgentStatus = {
  agentOn: boolean;
  modeHints: string[];
  loading: boolean;
  busy: boolean;
};

/**
 * Polls whether the desk agent is on (worker Dev agent / organiser payout+guard).
 * Inputs: role + poll interval. Output: on flag, mode hints, reload, setAgentOn.
 */
export function useAgentStatus(
  role: AgentStatusRole | null,
  pollMs = 5000,
): AgentStatus & {
  reload: () => Promise<void>;
  setAgentOn: (next: boolean) => Promise<{ ok: boolean; error?: string }>;
} {
  const [agentOn, setAgentOnState] = useState(false);
  const [modeHints, setModeHints] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(role));
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!role) {
      setAgentOnState(false);
      setModeHints([]);
      setLoading(false);
      return;
    }
    try {
      if (role === "worker") {
        const res = await fetch("/api/workers/me", { cache: "no-store" });
        const data = (await res.json()) as {
          connected?: boolean;
          worker?: { agentOn?: boolean; skillTags?: string[] } | null;
        };
        const on = Boolean(res.ok && data.connected && data.worker?.agentOn);
        setAgentOnState(on);
        const tags = data.worker?.skillTags ?? [];
        setModeHints(
          on
            ? [
                "dev agent",
                tags.length > 0
                  ? `${tags.length} tag${tags.length === 1 ? "" : "s"}`
                  : "no tags",
              ]
            : [],
        );
        return;
      }

      const res = await fetch("/api/organiser/agent-modes", { cache: "no-store" });
      const data = (await res.json()) as {
        payoutAgentOn?: boolean;
        particleGuardOn?: boolean;
        relayReady?: boolean;
      };
      /** Organiser agent CLI is on when payout agent or Particle Guard is enabled. */
      const on = Boolean(res.ok && (data.payoutAgentOn || data.particleGuardOn));
      setAgentOnState(on);
      const hints: string[] = [];
      if (data.payoutAgentOn) hints.push("payout");
      if (data.particleGuardOn) hints.push("particle guard");
      if (data.relayReady) hints.push("relay ready");
      setModeHints(on ? (hints.length > 0 ? hints : ["desk agents"]) : []);
    } catch {
      setAgentOnState(false);
      setModeHints([]);
    } finally {
      setLoading(false);
    }
  }, [role]);

  /**
   * Turns the desk agent on or off (same control surface as Profile / Settings).
   * Worker: Dev agent. Organiser: payout agent + Particle Guard together.
   */
  const setAgentOn = useCallback(
    async (next: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!role) return { ok: false, error: "No desk role" };
      setBusy(true);
      try {
        if (role === "worker") {
          const res = await fetch("/api/workers/me", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ agentOn: next }),
          });
          const data = (await res.json()) as { error?: string };
          if (!res.ok) return { ok: false, error: data.error ?? "Could not update agent" };
          setAgentOnState(next);
          await reload();
          return { ok: true };
        }

        const res = await fetch("/api/organiser/agent-modes", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payoutAgentOn: next,
            particleGuardOn: next,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) return { ok: false, error: data.error ?? "Could not update agent modes" };
        setAgentOnState(next);
        await reload();
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not update agent" };
      } finally {
        setBusy(false);
      }
    },
    [role, reload],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!role || !pollMs || pollMs < 1000) return;
    const id = window.setInterval(() => {
      void reload();
    }, pollMs);
    return () => window.clearInterval(id);
  }, [role, pollMs, reload]);

  return { agentOn, modeHints, loading, busy, reload, setAgentOn };
}
