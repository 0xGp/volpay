/**
 * Pure helpers: turn desk notifications into CLI-style agent activity lines.
 */
import type { MockNotification, NotificationKind } from "@/lib/mock/data";

/** One printable line in the agent CLI panel. */
export type AgentCliLine = {
  id: string;
  kind: "prompt" | "out" | "info";
  text: string;
  at?: string;
};

const WORKER_ACTIVITY_KINDS: ReadonlySet<NotificationKind> = new Set([
  "agent",
  "proof",
  "payout",
]);

const ORGANISER_ACTIVITY_KINDS: ReadonlySet<NotificationKind> = new Set([
  "agent",
  "proof",
  "payout",
  "assignment",
  "github",
]);

/**
 * Whether a notification belongs in the agent CLI stream for a desk.
 * Inputs: note + role. Output: true for that desk's activity kinds.
 */
export function isAgentCliNotification(
  note: MockNotification,
  role: "organiser" | "worker" = "worker",
): boolean {
  const kinds =
    role === "organiser" ? ORGANISER_ACTIVITY_KINDS : WORKER_ACTIVITY_KINDS;
  return kinds.has(note.kind);
}

/**
 * Formats a short clock for a CLI timestamp.
 * Inputs: ISO string. Output: HH:MM local, or empty.
 */
export function formatCliClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Builds CLI lines for the current agent session.
 * Inputs: role, whether agent is on, recent notifications, optional mode labels.
 * Output: ordered lines (oldest → newest activity, capped).
 * Errors: none.
 */
export function buildAgentCliLines(input: {
  role: "organiser" | "worker";
  agentOn: boolean;
  notifications: MockNotification[];
  /** Extra mode hints when agent is on (e.g. Particle Guard). */
  modeHints?: string[];
  maxLines?: number;
}): AgentCliLine[] {
  const max = input.maxLines ?? 24;
  const lines: AgentCliLine[] = [];

  const prompt =
    input.role === "worker" ? "$ volpay worker-agent" : "$ volpay payout-agent";
  lines.push({ id: "prompt", kind: "prompt", text: prompt });

  if (!input.agentOn) {
    lines.push({
      id: "off",
      kind: "info",
      text:
        input.role === "organiser"
          ? "> agent off — flip On in this CLI (or Settings)"
          : "> agent off — flip On in this CLI (or Profile)",
    });
    return lines;
  }

  const hints =
    input.modeHints && input.modeHints.length > 0
      ? input.modeHints.join(" · ")
      : input.role === "worker"
        ? "tag match · PR watch · claim"
        : "claims · proof rail · payout request";
  lines.push({
    id: "status",
    kind: "info",
    text: `> on · ${hints}`,
  });

  const activity = input.notifications
    .filter((n) => isAgentCliNotification(n, input.role))
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at));

  if (activity.length === 0) {
    lines.push({
      id: "idle",
      kind: "out",
      text:
        input.role === "worker"
          ? "> idle — waiting for Take over / merge SHA"
          : "> idle — waiting for claims / merged PR / payout",
    });
  } else {
    for (const note of activity.slice(-Math.max(1, max - lines.length - 1))) {
      const clock = formatCliClock(note.at);
      const prefix = clock ? `[${clock}] ` : "";
      lines.push({
        id: note.id,
        kind: "out",
        text: `> ${prefix}${note.title}${note.body ? ` — ${note.body}` : ""}`,
        at: note.at,
      });
    }
  }

  lines.push({
    id: "cursor",
    kind: "prompt",
    text: "$ _",
  });

  return lines.slice(0, max);
}
