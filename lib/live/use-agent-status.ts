"use client";

import { useCallback, useEffect, useState } from "react";

export type AgentStatusRole = "organiser" | "worker";

export type AgentStatus = {
  agentOn: boolean;
  modeHints: string[];
  loading: boolean;
};

/**
 * Polls whether the desk agent is on (worker Dev agent / organiser payout agent).
 * Inputs: role + poll interval. Output: on flag, mode hints, reload.
 */
export function useAgentStatus(
  role: AgentStatusRole | null,
  pollMs = 5000,
): AgentStatus & { reload: () => Promise<void> } {
  const [agentOn, setAgentOn] = useState(false);
  const [modeHints, setModeHints] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(role));

  const reload = useCallback(async () => {
    if (!role) {
      setAgentOn(false);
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
        setAgentOn(on);
        const tags = data.worker?.skillTags ?? [];
        setModeHints(
          on
            ? [
                "dev agent",
                tags.length > 0 ? `${tags.length} tag${tags.length === 1 ? "" : "s"}` : "no tags",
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
      const on = Boolean(res.ok && data.payoutAgentOn);
      setAgentOn(on);
      const hints: string[] = [];
      if (data.payoutAgentOn) hints.push("payout");
      if (data.particleGuardOn) hints.push("particle guard");
      if (data.relayReady) hints.push("relay ready");
      setModeHints(on ? hints : []);
    } catch {
      setAgentOn(false);
      setModeHints([]);
    } finally {
      setLoading(false);
    }
  }, [role]);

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

  return { agentOn, modeHints, loading, reload };
}
