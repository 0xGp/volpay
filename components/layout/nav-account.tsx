"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Bot,
  CheckCheck,
  Coins,
  GitBranch,
  LogOut,
  ShieldCheck,
  SquareTerminal,
  UserPlus,
  UserRound,
  Wallet,
} from "lucide-react";
import gsap from "gsap";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { Avatar } from "@/components/ui/avatar";
import { AgentCliPanel } from "@/components/layout/agent-cli-panel";
import { TxHashText } from "@/components/ui/tx-hash-text";
import { useConnectIdentityOptional } from "@/components/identity/connect-identity-context";
import {
  getEnsProfile,
  type MockNotification,
  type NotificationKind,
} from "@/lib/mock/data";
import {
  disconnectGithub,
  markAllSessionNotificationsRead,
  useMockSession,
} from "@/lib/mock/session-store";
import { useAgentStatus } from "@/lib/live/use-agent-status";
import { useLiveNotifications } from "@/lib/live/use-live-notifications";
import { useLiveWalletBalance } from "@/lib/live/use-live-wallet-balance";
import { clearLandingRole } from "@/lib/landing/role-preference";
import { clearWalletSession, readWalletSession } from "@/lib/wallet/connect-client";
import { truncateAddress } from "@/lib/wallet/format-address";

/**
 * Shortens a decimal string for display (e.g. 1.234567 → 1.2346).
 */
function formatBalanceDisplay(value: string, maxFrac = 4): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  if (n === 0) return "0";
  if (n > 0 && n < 0.0001) return "<0.0001";
  return n.toLocaleString("en-US", {
    maximumFractionDigits: maxFrac,
    minimumFractionDigits: 0,
  });
}

type Panel = "none" | "wallet" | "notifications" | "agentCli";

const panelShell =
  "w-[min(100vw-2rem,380px)] overflow-hidden rounded-modal bg-white-100 text-ink shadow-[0_22px_48px_-16px_rgba(15,23,42,0.42)] dark:bg-white-100 dark:text-ink";

/**
 * Closes a scheduled dialog dismiss.
 * Inputs: timer id from `window.setTimeout`, or null.
 * Output: none. The timer is cleared when present.
 * Errors: none.
 */
function clearCloseTimer(timer: number | null) {
  if (timer != null) window.clearTimeout(timer);
}

/**
 * Short calendar label for a notification timestamp.
 * Inputs: ISO date string.
 * Output: day and short month, or an empty string when the date is invalid.
 * Errors: none. Invalid input returns "".
 */
function formatNoteTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * Line icon for a notification kind.
 * Inputs: notification kind.
 * Output: a Lucide icon in the shared stroke weight.
 * Errors: none. An unknown kind fails the type check.
 */
function KindIcon({ kind }: { kind: NotificationKind }) {
  const className = "h-4 w-4";
  switch (kind) {
    case "assignment":
      return <UserPlus className={className} strokeWidth={1.75} />;
    case "agent":
      return <Bot className={className} strokeWidth={1.75} />;
    case "proof":
      return <ShieldCheck className={className} strokeWidth={1.75} />;
    case "payout":
      return <Coins className={className} strokeWidth={1.75} />;
    case "github":
      return <GitBranch className={className} strokeWidth={1.75} />;
    default: {
      const unknown: never = kind;
      return unknown;
    }
  }
}

/**
 * Top-right navbar: agent CLI + notification bell + avatar icon.
 * Opening a dialog blurs the page and pops the panel out.
 * Moving onto the blur, or clicking it, closes the dialog and restores a clear page.
 */
export function NavAccount({
  ens,
  role,
}: {
  ens: string;
  role: "Organiser" | "Worker" | "Guest";
}) {
  const profile = getEnsProfile(ens);
  const [panel, setPanel] = useState<Panel>("none");
  const [walletNote, setWalletNote] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [sessionWallet, setSessionWallet] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const openedAt = useRef(0);
  const walletId = useId();
  const bellId = useId();
  const agentCliId = useId();

  const session = useMockSession();
  const connectIdentity = useConnectIdentityOptional();
  const liveAudience =
    role === "Worker" ? "worker" : role === "Organiser" ? "organiser" : null;
  const {
    notifications: liveNotes,
    source: liveNoteSource,
    reload: reloadNotes,
  } = useLiveNotifications(liveAudience, 5000);
  const {
    agentOn,
    modeHints,
    loading: agentStatusLoading,
    busy: agentBusy,
    setAgentOn,
  } = useAgentStatus(liveAudience, 5000);

  const sessionNotes: MockNotification[] =
    role === "Worker"
      ? session.workerNotifications
      : role === "Organiser"
        ? session.organiserNotifications
        : [];

  const notes: MockNotification[] =
    liveNoteSource === "live"
      ? (() => {
          const seen = new Set<string>();
          const merged: MockNotification[] = [];
          for (const n of [...liveNotes, ...sessionNotes]) {
            if (seen.has(n.id)) continue;
            seen.add(n.id);
            merged.push(n);
          }
          return merged;
        })()
      : sessionNotes;

  const visibleNotes = notes.map((note) =>
    readIds.includes(note.id) ? { ...note, read: true } : note,
  );
  const unread = visibleNotes.filter((n) => !n.read).length;

  /**
   * Marks every visible notification read and clears the blue highlight.
   * Inputs: none. Output: none. Errors: a failed live save still clears the highlight locally.
   */
  async function markAllRead() {
    if (unread === 0) return;
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const note of notes) next.add(note.id);
      return [...next];
    });
    if (role === "Worker" || role === "Organiser") {
      markAllSessionNotificationsRead(role);
    }
    if (!liveAudience) return;
    try {
      await fetch(
        `/api/notifications?audience=${encodeURIComponent(liveAudience)}`,
        { method: "POST" },
      );
      await reloadNotes();
    } catch {
      // The local mark already cleared the highlight.
    }
  }

  useEffect(() => {
    setSessionWallet(readWalletSession()?.address ?? null);
  }, [panel]);

  const [balanceWallet, setBalanceWallet] = useState<string | null>(null);
  const [payeeMismatch, setPayeeMismatch] = useState(false);

  useEffect(() => {
    if (role !== "Worker" && role !== "Organiser") return;
    let cancelled = false;
    /**
     * Loads linked payout / wallet address for profile chrome.
     * Worker balance follows ENS payee (where USDC lands), not only the linked wallet.
     */
    void (async () => {
      try {
        const remembered = readWalletSession()?.address ?? null;
        if (remembered && !cancelled) {
          setSessionWallet(remembered);
          setBalanceWallet(remembered);
        }
        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          identity?: { payoutAddress?: string | null } | null;
        };
        const payout = data.identity?.payoutAddress?.trim().toLowerCase() ?? null;
        if (payout && !cancelled) {
          setSessionWallet(payout);
          if (role !== "Worker") setBalanceWallet(payout);
        }

        if (role === "Worker") {
          const meRes = await fetch("/api/workers/me", { cache: "no-store" });
          if (!meRes.ok || cancelled) return;
          const me = (await meRes.json()) as {
            worker?: {
              balanceAddress?: string | null;
              ensResolvedAddress?: string | null;
              payoutAddress?: string | null;
              payeeMismatch?: boolean;
            } | null;
          };
          const next =
            me.worker?.balanceAddress?.trim().toLowerCase() ??
            me.worker?.ensResolvedAddress?.trim().toLowerCase() ??
            me.worker?.payoutAddress?.trim().toLowerCase() ??
            payout ??
            remembered;
          if (!cancelled) {
            setBalanceWallet(next);
            setPayeeMismatch(Boolean(me.worker?.payeeMismatch));
          }
        }
      } catch {
        // keep prior
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role, panel]);

  const {
    balance: liveBalance,
    loading: balanceLoading,
    reload: reloadBalance,
  } = useLiveWalletBalance(
    role === "Worker" && panel === "wallet" ? balanceWallet : null,
    12_000,
  );

  /**
   * Clears GitHub cookie + chrome and the remembered wallet session.
   * Inputs: none. Output: none. Errors: toast via walletNote.
   */
  async function onLogout(): Promise<void> {
    setLoggingOut(true);
    try {
      // Clear exclusive identity link + GitHub cookie (organiser or worker).
      await fetch("/api/identity/link", {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (role === "Worker") {
        disconnectGithub("worker");
      } else if (role === "Organiser") {
        disconnectGithub("organiser");
      }
      clearWalletSession();
      clearLandingRole();
      setSessionWallet(null);
      setPanel("none");
      /** Organiser and worker both return to the marketing landing. */
      window.location.assign("/?loggedOut=1");

    } catch {
      setWalletNote("Logout failed — try again");
      setLoggingOut(false);
    }
  }

  const connectedGithub =
    role === "Worker"
      ? session.workerGithubConnected
        ? session.workerGithub
        : null
      : role === "Organiser"
        ? session.organiserGithubConnected
          ? session.organiserGithub
          : null
        : null;
  const isConnected = Boolean(connectedGithub?.login);
  const githubLabel = connectedGithub?.login ?? null;
  const githubAvatar = connectedGithub?.avatarUrl || undefined;
  const githubDisplay =
    connectedGithub?.displayName && connectedGithub.displayName !== connectedGithub.login
      ? connectedGithub.displayName
      : null;

  /**
   * Closes from a pointer move on the blur, after the panel has popped in.
   * A move during the open click is ignored so the dialog can finish appearing.
   * Inputs: none.
   * Output: panel returns to none once the pop has settled.
   * Errors: none.
   */
  function closeIfMoved() {
    if (performance.now() - openedAt.current < 280) return;
    closeNow();
  }

  /**
   * Drops the open dialog immediately and clears any pending dismiss.
   * Inputs: none.
   * Output: panel returns to none, which unmounts the blur.
   * Errors: none.
   */
  function closeNow() {
    clearCloseTimer(closeTimer.current);
    closeTimer.current = null;
    setPanel("none");
  }

  /**
   * Dismisses the dialog shortly after the pointer leaves the cluster,
   * so a move from the button onto the panel does not snap it shut.
   * Inputs: none.
   * Output: a timeout that calls `closeNow`.
   * Errors: none.
   */
  function closeSoon() {
    clearCloseTimer(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setPanel("none");
    }, 140);
  }

  /**
   * Cancels a pending dismiss when the pointer comes back onto the cluster.
   * Inputs: none.
   * Output: none.
   * Errors: none.
   */
  function keepOpen() {
    clearCloseTimer(closeTimer.current);
    closeTimer.current = null;
  }

  useEffect(() => {
    return () => clearCloseTimer(closeTimer.current);
  }, []);

  useEffect(() => {
    if (panel === "none") return;
    /**
     * Escape restores the page. A click outside the cluster does the same.
     */
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeNow();
    }
    function onDocClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) closeNow();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocClick);
    };
  }, [panel]);

  useLayoutEffect(() => {
    if (panel === "none") return;
    openedAt.current = performance.now();
    const el = panelRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.opacity = "1";
      el.style.transform = "none";
      return;
    }
    const tween = gsap.fromTo(
      el,
      { autoAlpha: 0, y: 12, scale: 0.94 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.28,
        ease: "back.out(1.6)",
        transformOrigin: "top right",
      },
    );
    return () => {
      tween.kill();
    };
  }, [panel]);

  const primaryName = isConnected && githubLabel ? `@${githubLabel}` : "Not connected";
  const truncatedWallet = truncateAddress(sessionWallet);
  const secondaryLine = isConnected
    ? role === "Worker"
      ? truncatedWallet || "Link wallet"
      : ens
    : "Connect to link GitHub + ENS";
  const openRing = "ring-2 ring-sky/30";

  if (role === "Guest") {
    return (
      <div ref={rootRef} className="relative z-[100] flex items-center gap-1.5">
        <Avatar
          src={profile?.avatar}
          name={profile?.githubLogin ?? profile?.displayName ?? ens}
          size="sm"
          alt={`${ens} avatar`}
        />
      </div>
    );
  }

  const showAgentCli = role === "Worker" || role === "Organiser";
  const agentSettingsHref =
    role === "Worker" ? "/worker/profile" : "/organiser/settings";

  if (!isConnected && connectIdentity) {
    return (
      <div ref={rootRef} className="relative z-[100] flex items-center gap-2">
        {showAgentCli ? (
          <button
            type="button"
            aria-label="Agent CLI"
            disabled
            className="relative grid h-10 w-10 place-items-center rounded-card border border-mist-line bg-white text-ink-faint opacity-60 dark:border-white/10 dark:bg-[#111827]"
          >
            <SquareTerminal className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Notifications"
          disabled
          className="relative grid h-10 w-10 place-items-center rounded-card border border-mist-line bg-white text-ink-faint opacity-60 dark:border-white/10 dark:bg-[#111827]"
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => connectIdentity.openConnect()}
          className="rounded-card bg-black-100 px-4 py-2.5 text-[13px] font-semibold text-white-100 transition hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky/40"
        >
          Connect
        </button>
      </div>
    );
  }

  return (
    <>
      {panel !== "none" ? (
        <div
          data-scrim="blur"
          className="fixed inset-0 z-[80] bg-slate-950/25 backdrop-blur-md"
          onMouseDown={closeNow}
          onMouseMove={closeIfMoved}
        />
      ) : null}
      <div
        ref={rootRef}
        className="relative z-[100] flex items-center gap-2"
        onMouseEnter={keepOpen}
        onMouseLeave={() => {
          if (panel !== "none") closeSoon();
        }}
      >
        {showAgentCli ? (
          <button
            type="button"
            aria-expanded={panel === "agentCli"}
            aria-controls={agentCliId}
            aria-label={
              agentOn
                ? "Agent CLI — agent on"
                : agentStatusLoading
                  ? "Agent CLI"
                  : "Agent CLI — agent off"
            }
            onClick={() =>
              setPanel((p) => (p === "agentCli" ? "none" : "agentCli"))
            }
            className={`relative grid h-10 w-10 place-items-center rounded-card border border-mist-line bg-white text-ink-mute transition duration-200 hover:bg-mist-inset hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 dark:border-white/10 dark:bg-[#111827] dark:hover:bg-white/5 dark:hover:text-white ${
              panel === "agentCli" ? openRing : ""
            }`}
          >
            <SquareTerminal className="h-4 w-4" strokeWidth={1.75} />
            {agentOn ? (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0f172a]" />
            ) : null}
          </button>
        ) : null}

        <button
          type="button"
          aria-expanded={panel === "notifications"}
          aria-controls={bellId}
          aria-label={unread ? `${unread} unread notifications` : "Notifications"}
          onClick={() =>
            setPanel((p) => (p === "notifications" ? "none" : "notifications"))
          }
          className={`relative grid h-10 w-10 place-items-center rounded-card border border-mist-line bg-white text-ink-mute transition duration-200 hover:bg-mist-inset hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 dark:border-white/10 dark:bg-[#111827] dark:hover:bg-white/5 dark:hover:text-white ${
            panel === "notifications" ? openRing : ""
          }`}
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
          {unread > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sky px-1 text-[10px] font-bold text-white">
              {unread}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          aria-expanded={panel === "wallet"}
          aria-controls={walletId}
          aria-label="Profile and wallet"
          onClick={() => setPanel((p) => (p === "wallet" ? "none" : "wallet"))}
          className={`flex items-center gap-2.5 rounded-card border border-mist-line bg-white py-1.5 pl-1.5 pr-3 text-left transition hover:bg-mist-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 dark:border-white/10 dark:bg-[#111827] dark:hover:bg-white/5 ${
            panel === "wallet" ? openRing : ""
          }`}
        >
          {githubAvatar ? (
            <Avatar
              src={githubAvatar}
              name={primaryName}
              size="md"
              alt={`${primaryName} avatar`}
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mist-inset text-ink dark:bg-white/10 dark:text-white">
              <UserRound className="h-4 w-4" strokeWidth={1.75} />
            </span>
          )}
          <span className="hidden min-w-0 sm:block">
            <span className="block text-[12px] font-semibold text-ink dark:text-white">
              {primaryName}
            </span>
            <span className="block truncate font-mono text-[10px] text-ink-faint">
              {secondaryLine}
            </span>
          </span>
          {role === "Worker" ? (
            <Wallet className="hidden h-3.5 w-3.5 text-ink-faint sm:block" strokeWidth={1.75} />
          ) : null}
        </button>

        {panel === "wallet" ? (
          <div ref={panelRef} className="absolute right-0 top-full z-[200] pt-2">
            <div
              id={walletId}
              role="dialog"
              aria-label={role === "Worker" ? "Agent wallet" : "Organiser identity"}
              className={panelShell}
            >
              <div className="flex items-center gap-3 bg-mist px-5 py-4">
                <Avatar
                  src={githubAvatar}
                  name={primaryName}
                  size="lg"
                  alt={`${primaryName} avatar`}
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-title font-semibold text-ink">
                    {primaryName}
                  </p>
                  <p className="truncate font-mono text-[12px] text-ink-mute">
                    {secondaryLine}
                  </p>
                  {isConnected && role !== "Worker" ? (
                    <p className="truncate font-mono text-[11px] text-ink-mute">{ens}</p>
                  ) : null}
                </div>
              </div>

              {role === "Worker" ? (
                <div className="space-y-4 px-5 py-4">
                  <p className="text-[13px] leading-relaxed text-ink-mute">
                    Live Sepolia wallet — address and on-chain balances for the payout wallet that
                    was paid.
                  </p>
                  {balanceWallet ?? sessionWallet ? (
                    <div className="space-y-3 rounded-card border border-mist-line bg-mist-inset/50 p-3">
                      <div>
                        <p className="label-caps">
                          {payeeMismatch ? "ENS payee address" : "Address"}
                        </p>
                        <p className="mt-1 break-all font-mono text-[12px] text-ink">
                          {balanceWallet ?? sessionWallet}
                        </p>
                        {payeeMismatch && sessionWallet ? (
                          <p className="mt-1 text-[11px] text-[#C5221F]">
                            Linked wallet differs ({sessionWallet.slice(0, 10)}…) —
                            USDC was sent to the ENS payee above.
                          </p>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="label-caps">ETH</p>
                          <p className="mt-1 font-display text-[15px] font-semibold tabular-nums text-ink">
                            {balanceLoading && !liveBalance
                              ? "…"
                              : `${formatBalanceDisplay(liveBalance?.eth ?? "0")} ETH`}
                          </p>
                        </div>
                        <div>
                          <p className="label-caps inline-flex items-center gap-1">
                            <UsdcMark
                              size={12}
                              title={liveBalance?.token?.symbol ?? "USDC"}
                            />
                            {liveBalance?.token?.symbol ?? "USDC"}
                          </p>
                          <p className="mt-1 font-display text-[15px] font-semibold tabular-nums text-ink">
                            {balanceLoading && !liveBalance
                              ? "…"
                              : liveBalance?.token
                                ? formatBalanceDisplay(liveBalance.token.formatted, 2)
                                : "—"}
                          </p>
                        </div>
                      </div>
                      <p className="text-[11px] text-ink-faint">
                        {liveBalance?.source === "live"
                          ? "Live · Sepolia"
                          : liveBalance?.error ?? "Balance unavailable"}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[12px] text-ink-faint">
                      No payout wallet linked yet — Connect to add one.
                    </p>
                  )}
                  {walletNote ? (
                    <p className="text-[12px] text-ink-mute" role="status">
                      {walletNote}
                    </p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    {sessionWallet ? (
                      <a
                        href={`https://sepolia.etherscan.io/address/${sessionWallet}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-card bg-black-100 px-3 py-2.5 text-center text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                        onClick={() => {
                          void reloadBalance();
                        }}
                      >
                        Open wallet
                        <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      </a>
                    ) : connectIdentity ? (
                      <button
                        type="button"
                        className="flex items-center justify-center gap-1.5 rounded-card bg-black-100 px-3 py-2.5 text-center text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                        onClick={() => {
                          setPanel("none");
                          connectIdentity.openConnect({ step: "wallet" });
                        }}
                      >
                        Open wallet
                      </button>
                    ) : (
                      <Link
                        href="/worker/profile"
                        className="flex items-center justify-center rounded-card bg-black-100 px-3 py-2.5 text-center text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                        onClick={() => setPanel("none")}
                      >
                        Open wallet
                      </Link>
                    )}
                    <button
                      type="button"
                      className="flex items-center justify-center gap-1.5 rounded-card border border-mist-line bg-white px-3 py-2.5 text-[13px] font-semibold text-[#C5221F] transition hover:bg-[#FFF1EF] disabled:opacity-50"
                      disabled={loggingOut}
                      onClick={() => void onLogout()}
                    >
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      {loggingOut ? "…" : "Log out"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-5 py-4">
                  <p className="text-[13px] leading-relaxed text-ink-mute">
                    Org GitHub connected. Deposit into the Bloxchain treasury from Wallet. Worker
                    payees resolve via ENSv2 only.
                  </p>
                  {sessionWallet ? (
                    <p className="mt-3 break-all font-mono text-[11px] text-ink-faint">
                      wallet {sessionWallet}
                    </p>
                  ) : null}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      href="/organiser/fund"
                      className="flex items-center justify-center gap-1.5 rounded-card bg-black-100 px-3 py-2.5 text-center text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                      onClick={() => setPanel("none")}
                    >
                      Open Wallet
                      <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    </Link>
                    <button
                      type="button"
                      className="flex items-center justify-center gap-1.5 rounded-card border border-mist-line bg-white px-3 py-2.5 text-[13px] font-semibold text-[#C5221F] transition hover:bg-[#FFF1EF] disabled:opacity-50"
                      disabled={loggingOut}
                      onClick={() => void onLogout()}
                    >
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      {loggingOut ? "…" : "Log out"}
                    </button>
                  </div>
                </div>
              )}

              {role !== "Worker" && !(isConnected || sessionWallet) ? (
                <div className="border-t border-mist-line px-5 py-3">
                  {connectIdentity ? (
                    <button
                      type="button"
                      className="flex w-full items-center justify-center rounded-card bg-black-100 px-3 py-2.5 text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                      onClick={() => {
                        setPanel("none");
                        connectIdentity.openConnect();
                      }}
                    >
                      Connect
                    </button>
                  ) : (
                    <Link
                      href="/organiser/settings"
                      className="flex w-full items-center justify-center rounded-card bg-black-100 px-3 py-2.5 text-[13px] font-semibold text-white-100 transition hover:bg-ink"
                      onClick={() => setPanel("none")}
                    >
                      Connect in Settings
                    </Link>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {panel === "agentCli" && showAgentCli && liveAudience ? (
          <div ref={panelRef} className="absolute right-0 top-full z-[200] pt-2">
            <AgentCliPanel
              role={liveAudience}
              agentOn={agentOn}
              modeHints={modeHints}
              notifications={notes}
              panelId={agentCliId}
              settingsHref={agentSettingsHref}
              busy={agentBusy}
              onToggleAgent={setAgentOn}
            />
          </div>
        ) : null}

        {panel === "notifications" ? (
          <div ref={panelRef} className="absolute right-0 top-full z-[200] pt-2">
            <div id={bellId} role="dialog" aria-label="Notifications" className={panelShell}>
              <div className="flex items-center justify-between gap-3 border-b border-mist-line bg-white-100 px-4 py-3.5">
                <p className="font-display text-title font-semibold text-ink">
                  Notifications
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Mark all as read"
                    disabled={unread === 0}
                    onClick={() => {
                      void markAllRead();
                    }}
                    className="grid h-8 w-8 place-items-center rounded-card text-sky-deep transition hover:bg-mist-inset disabled:text-ink-faint disabled:hover:bg-transparent"
                  >
                    <CheckCheck className="h-4 w-4" strokeWidth={2} />
                  </button>
                  {unread > 0 ? (
                    <span className="rounded-full bg-sky px-2 py-0.5 text-[11px] font-semibold text-white">
                      {unread} new
                    </span>
                  ) : (
                    <span className="text-[12px] text-ink-mute">All caught up</span>
                  )}
                </div>
              </div>
              <ul className="max-h-80 overflow-y-auto bg-white-100 [scrollbar-color:rgba(15,23,42,0.28)_transparent] [scrollbar-width:thin]">
                {notes.length === 0 ? (
                  <li className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                    <Bell className="h-5 w-5 text-ink-faint" strokeWidth={1.75} />
                    <p className="text-[13px] text-ink-mute">No notifications yet.</p>
                  </li>
                ) : (
                  visibleNotes.map((note) => {
                    const href =
                      role === "Worker"
                        ? note.taskId
                          ? `/worker/tasks/${note.taskId}`
                          : "/worker"
                        : note.taskId
                          ? `/organiser/proofs/${note.taskId}`
                          : "/organiser";
                    return (
                      <li
                        key={note.id}
                        className={`border-b border-mist-line last:border-b-0 ${
                          note.read ? "bg-white-100" : "bg-[#E5F1FF]"
                        }`}
                      >
                        <div className="flex gap-3 px-4 py-3.5">
                          <Link
                            href={href}
                            onClick={() => setPanel("none")}
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-card ${
                              note.read
                                ? "text-ink-faint"
                                : "bg-white-100 text-sky-deep shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                            }`}
                            aria-label={note.title}
                          >
                            <KindIcon kind={note.kind} />
                          </Link>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-3">
                              <Link
                                href={href}
                                onClick={() => setPanel("none")}
                                className={`truncate text-[13px] text-ink hover:underline ${
                                  note.read ? "font-medium" : "font-semibold"
                                }`}
                              >
                                {note.title}
                              </Link>
                              <time
                                dateTime={note.at}
                                className="shrink-0 text-[11px] text-ink-faint"
                              >
                                {formatNoteTime(note.at)}
                              </time>
                            </span>
                            <span className="mt-0.5 block text-[12px] leading-5 text-ink-mute">
                              <TxHashText text={note.body} />
                            </span>
                          </span>
                          {!note.read ? (
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky" />
                          ) : null}
                        </div>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
