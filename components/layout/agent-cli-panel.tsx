"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buildAgentCliLines, type AgentCliLine } from "@/lib/agents/cli-lines";
import { TxHashText } from "@/components/ui/tx-hash-text";
import type { MockNotification } from "@/lib/mock/data";

/**
 * Renders one CLI line with mono styling (tx hashes stay clickable).
 * Inputs: line. Output: preformatted row. Errors: none.
 */
function CliRow({ line }: { line: AgentCliLine }) {
  const tone =
    line.kind === "prompt"
      ? "text-sky"
      : line.kind === "info"
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-slate-200";
  return (
    <p className={`whitespace-pre-wrap break-words font-mono text-[11px] leading-5 ${tone}`}>
      <TxHashText text={line.text} />
    </p>
  );
}

/**
 * Small terminal dropdown: live stream of what the agent is doing.
 * Organiser and worker both get On/Off here (same control as Profile / Settings).
 */
export function AgentCliPanel(props: {
  role: "organiser" | "worker";
  agentOn: boolean;
  modeHints: string[];
  notifications: MockNotification[];
  panelId: string;
  settingsHref: string;
  busy?: boolean;
  onToggleAgent?: (next: boolean) => Promise<{ ok: boolean; error?: string }>;
}) {
  const {
    role,
    agentOn,
    modeHints,
    notifications,
    panelId,
    settingsHref,
    busy = false,
    onToggleAgent,
  } = props;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const lines = buildAgentCliLines({
    role,
    agentOn,
    notifications,
    modeHints,
    maxLines: 28,
  });

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  /**
   * Flips desk agent on/off from the CLI header (organiser + worker).
   */
  async function handleToggle() {
    if (!onToggleAgent || busy) return;
    setToggleError(null);
    const result = await onToggleAgent(!agentOn);
    if (!result.ok) setToggleError(result.error ?? "Toggle failed");
  }

  return (
    <div
      id={panelId}
      role="dialog"
      aria-label="Agent CLI"
      className="w-[min(100vw-2rem,400px)] overflow-hidden rounded-modal border border-slate-800 bg-[#0B1220] text-slate-100 shadow-[0_22px_48px_-16px_rgba(15,23,42,0.55)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold tracking-wide text-slate-300">
            agent cli
          </p>
          <p className="font-mono text-[10px] text-slate-500">
            {role === "worker" ? "worker desk" : "organiser desk"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={agentOn}
          aria-label={agentOn ? "Turn agent off" : "Turn agent on"}
          disabled={busy || !onToggleAgent}
          onClick={() => void handleToggle()}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition disabled:opacity-60 ${
            agentOn
              ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
              : "bg-white/5 text-slate-400 hover:bg-white/10"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              agentOn ? "animate-pulse bg-emerald-400" : "bg-slate-500"
            }`}
          />
          {busy ? "…" : agentOn ? "on" : "off"}
        </button>
      </div>

      <div
        ref={scrollerRef}
        className="max-h-72 space-y-0.5 overflow-y-auto px-3 py-3 [scrollbar-color:rgba(148,163,184,0.35)_transparent] [scrollbar-width:thin]"
      >
        {lines.map((line) => (
          <CliRow key={line.id} line={line} />
        ))}
        {toggleError ? (
          <p className="font-mono text-[11px] text-rose-300">! {toggleError}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2">
        <p className="font-mono text-[10px] text-slate-500">
          {agentOn
            ? role === "organiser"
              ? "live · claims · proof · payout"
              : "live stream · desk notifications"
            : "agent idle — flip On to stream"}
        </p>
        <Link
          href={settingsHref}
          className="font-mono text-[10px] font-semibold text-sky underline-offset-2 hover:underline"
        >
          {role === "worker" ? "profile" : "settings"}
        </Link>
      </div>
    </div>
  );
}
