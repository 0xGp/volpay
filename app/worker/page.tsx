"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import { StatCard } from "@/components/ui/stat-card";
import { TaskCard } from "@/components/ui/task-card";
import { IconBoard, IconPayout, IconTasks } from "@/components/ui/icons";
import { WalletSend } from "@/components/ui/wallet-send";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import {
  getPayoutsForWorker,
  MOCK_WORKER,
  MOCK_WORKER_WALLET,
  type AgentWorkPhase,
  type MockTask,
} from "@/lib/mock/data";
import { useMockSession } from "@/lib/mock/session-store";
import { useLiveWalletBalance } from "@/lib/live/use-live-wallet-balance";
import {
  readWalletSession,
  rememberWalletSession,
  SEPOLIA_CHAIN_ID,
} from "@/lib/wallet/connect-client";
import { truncateAddress } from "@/lib/wallet/format-address";

const phaseLabel: Record<AgentWorkPhase, string> = {
  awaiting_start: "Enter PR #",
  agent_working: "Checking merge",
  pr_ready: "PR ready — submit proof",
  proof_submitted: "Proof submitted",
  paid: "Paid",
};

/**
 * Worker desk — three KPI cards, then a personal Pinterest feed
 * (profile, payout, bounty pins). Pins differ in height from checklist length.
 * Profile = GitHub; payouts settle to ENSv2 only.
 */
export default function WorkerTasksPage() {
  const session = useMockSession();
  const { toasts, notify } = useToasts();
  const { openConnect } = useConnectIdentity();
  const githubConnected = session.workerGithubConnected;
  const gh = session.workerGithub;
  const githubLogin = gh?.login ?? (githubConnected ? "" : MOCK_WORKER.github.login);
  const githubName = gh?.displayName ?? (githubConnected ? githubLogin : MOCK_WORKER.name);
  const githubAvatar =
    gh?.avatarUrl ||
    (githubLogin ? `https://github.com/${githubLogin}.png` : undefined);
  const [liveTasks, setLiveTasks] = useState<MockTask[]>([]);
  const [liveConnected, setLiveConnected] = useState(false);
  const [linkedWallet, setLinkedWallet] = useState<string | null>(null);
  const truncatedWallet = truncateAddress(linkedWallet);
  const needsPayoutWallet = githubConnected && !linkedWallet;
  const { balance: liveBalance, loading: balanceLoading } =
    useLiveWalletBalance(linkedWallet, 15_000);
  const liveEthLabel = liveBalance
    ? `${Number(liveBalance.eth).toLocaleString("en-US", { maximumFractionDigits: 4 })} ETH`
    : balanceLoading
      ? "…"
      : "—";
  const liveTokenLabel = liveBalance?.token
    ? `${Number(liveBalance.token.formatted).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${liveBalance.token.symbol}`
    : null;

  useEffect(() => {
    let cancelled = false;
    async function loadMe() {
      try {
        const res = await fetch("/api/workers/me", { cache: "no-store" });
        const data = (await res.json()) as {
          connected?: boolean;
          tasks?: MockTask[];
          worker?: { ensName?: string };
        };
        if (cancelled || !res.ok) return;
        setLiveConnected(Boolean(data.connected));
        setLiveTasks(data.tasks ?? []);
      } catch {
        if (!cancelled) {
          setLiveConnected(false);
          setLiveTasks([]);
        }
      }
    }
    void loadMe();
    const id = window.setInterval(() => {
      void loadMe();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [githubConnected, githubLogin]);

  useEffect(() => {
    let cancelled = false;
    /**
     * Loads stored payout wallet (DB first, then local cache).
     */
    async function loadPayoutWallet() {
      try {
        const remembered = readWalletSession()?.address ?? null;
        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (!res.ok || cancelled) {
          if (!cancelled) setLinkedWallet(remembered);
          return;
        }
        const data = (await res.json()) as {
          identity?: { payoutAddress?: string | null } | null;
        };
        const payout = data.identity?.payoutAddress?.trim().toLowerCase() ?? null;
        if (payout) {
          rememberWalletSession({
            address: payout,
            chainId: readWalletSession()?.chainId ?? SEPOLIA_CHAIN_ID,
          });
        }
        if (!cancelled) setLinkedWallet(payout ?? remembered);
      } catch {
        if (!cancelled) setLinkedWallet(readWalletSession()?.address ?? null);
      }
    }
    void loadPayoutWallet();
    const onIdentity = () => {
      void loadPayoutWallet();
    };
    window.addEventListener("volpay:identity-updated", onIdentity);
    return () => {
      cancelled = true;
      window.removeEventListener("volpay:identity-updated", onIdentity);
    };
  }, [githubConnected]);

  const tasks = liveTasks;
  const awaiting = tasks.filter((t) => t.agentPhase === "awaiting_start").length;
  const inFlight = tasks.filter(
    (t) =>
      t.agentPhase === "agent_working" ||
      t.agentPhase === "pr_ready" ||
      t.agentPhase === "proof_submitted",
  ).length;
  const received = getPayoutsForWorker(MOCK_WORKER.ens).filter((p) => p.badge === "allowed")
    .length;

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="GitHub bounty flow"
        description={
          linkedWallet
            ? `@${githubLogin}${githubName !== githubLogin ? ` · ${githubName}` : ""} — payout wallet saved · assignment notify → PR + proof.`
            : githubConnected
              ? `@${githubLogin} — next: link a Sepolia wallet once for payouts (stored for next time).`
              : "Connect GitHub → link payout wallet once → assignment notify → PR + proof."
        }
        actions={
          githubConnected ? (
            <div className="flex items-center gap-2 rounded-md border border-mist-line bg-white px-3 py-2 dark:border-white/10 dark:bg-[#111827]">
              <Avatar
                src={githubAvatar}
                name={`@${githubLogin}`}
                size="md"
                alt={`@${githubLogin} avatar`}
              />
              <div>
                <p className="text-[12px] font-semibold text-ink dark:text-white">
                  @{githubLogin}
                </p>
                <p className="font-mono text-[11px] text-ink-faint">
                  {truncatedWallet || "Link wallet"}
                </p>
              </div>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="To start"
          value={String(awaiting)}
          hint="agent idle"
          tone="sky"
          icon={<IconTasks className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="In flight"
          value={String(inFlight)}
          hint="work / PR / review"
          tone="lilac"
          icon={<IconBoard className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Wallet"
          value={liveTokenLabel ?? liveEthLabel}
          hint={
            linkedWallet
              ? liveBalance?.source === "live"
                ? `Live Sepolia · ${received} paid`
                : `On-chain · ${received} paid`
              : "Link payout wallet"
          }
          tone="white"
          icon={<IconPayout className="h-3.5 w-3.5" />}
        />
      </div>

      <Masonry>
        <MasonryPin>
          <section className="surface flex flex-col gap-3 p-4">
            <div className="flex items-center gap-3">
              <Avatar
                src={githubAvatar}
                name={`@${githubLogin}`}
                size="md"
                alt={`@${githubLogin} avatar`}
              />
              <div>
                <p className="label-caps">Profile</p>
                <p className="font-display text-title font-semibold text-ink dark:text-white">
                  {githubConnected
                    ? `GitHub @${githubLogin}`
                    : "Connect GitHub to show your profile"}
                </p>
                {githubConnected && githubName !== githubLogin ? (
                  <p className="text-[12px] text-ink-mute">{githubName}</p>
                ) : null}
              </div>
            </div>
            <p className="font-mono text-[12px] text-ink-mute">
              {truncatedWallet
                ? truncatedWallet
                : githubConnected
                  ? "Link payout wallet next"
                  : "—"}
            </p>
            <p className="text-[12px] text-ink-mute">
              Assignments notify the bell. Payout wallet is stored after Connect — next visit you
              skip wallet.
              {liveConnected ? " · Live DB: GitHub connected." : ""}
            </p>
            {linkedWallet ? (
              <Chip tone="success" className="self-start">
                Payout wallet saved
              </Chip>
            ) : needsPayoutWallet ? (
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect({ step: "wallet" })}
              >
                Link payout wallet
              </Pressable>
            ) : githubConnected ? (
              <Chip tone="info" className="self-start">
                {liveConnected ? "Connected · live" : "Connected"}
              </Chip>
            ) : (
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect()}
              >
                Connect GitHub
              </Pressable>
            )}
            {!githubConnected && session.pendingAssignmentCount > 0 ? (
              <p className="text-[12px] text-ink-mute">
                {session.pendingAssignmentCount} assignment
                {session.pendingAssignmentCount === 1 ? "" : "s"} waiting — connect to open the
                bell.
              </p>
            ) : null}
          </section>
        </MasonryPin>

        <MasonryPin>
          <section className="surface space-y-3 p-4">
            <p className="label-caps">Live wallet</p>
            {linkedWallet ? (
              <div className="space-y-2 rounded-card border border-mist-line bg-mist-inset/50 p-3 dark:border-white/10">
                <p className="break-all font-mono text-[11px] text-ink-mute">{linkedWallet}</p>
                <p className="font-display text-title font-semibold tabular-nums text-ink dark:text-white">
                  {liveEthLabel}
                </p>
                {liveTokenLabel ? (
                  <p className="text-[13px] font-semibold tabular-nums text-ink-mute">
                    {liveTokenLabel}
                  </p>
                ) : null}
                <a
                  href={`https://sepolia.etherscan.io/address/${linkedWallet}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex px-3 py-2 text-[13px]"
                >
                  Open wallet
                </a>
              </div>
            ) : (
              <p className="text-[13px] text-ink-mute">
                Link a payout wallet in Connect to see live on-chain balance.
              </p>
            )}
            <WalletSend
              compact
              balanceUsd={
                liveBalance?.token
                  ? Number(liveBalance.token.formatted) || MOCK_WORKER_WALLET.balanceUsd
                  : MOCK_WORKER_WALLET.balanceUsd
              }
              tokenLabel={liveBalance?.token?.symbol ?? MOCK_WORKER_WALLET.tokenLabel}
              onError={(message) => notify("error", message)}
              onSuccess={(message) => notify("success", message)}
            />
          </section>
        </MasonryPin>

        {!githubConnected ? (
          <MasonryPin>
            <p className="surface px-4 py-5 text-[13px] text-ink-mute">
              Connect GitHub, then link a payout wallet once. Assignments notify the bell
              (top-left).
            </p>
          </MasonryPin>
        ) : needsPayoutWallet ? (
          <MasonryPin>
            <p className="surface px-4 py-5 text-[13px] text-ink-mute">
              GitHub is connected. Link your Sepolia wallet for payouts — we store it so you
              won&apos;t need to reconnect next time.
            </p>
            <Pressable
              type="button"
              className="btn-primary mt-3"
              onClick={() => openConnect({ step: "wallet" })}
            >
              Link payout wallet
            </Pressable>
          </MasonryPin>
        ) : (
          tasks.map((task) => {
            const phase = task.agentPhase ?? "awaiting_start";
            const action =
              phase === "awaiting_start" || phase === "agent_working"
                ? "Record PR"
                : phase === "pr_ready"
                  ? "Submit proof"
                  : "Open";
            return (
              <MasonryPin key={task.id}>
                <div className="border border-mist-line bg-white dark:border-white/10 dark:bg-[#111827]">
                  <TaskCard
                    task={task}
                    href={
                      phase === "pr_ready" ||
                      phase === "proof_submitted" ||
                      phase === "paid"
                        ? `/worker/submit/${task.id}`
                        : `/worker/tasks/${task.id}`
                    }
                    actionLabel={action}
                    className="border-0 bg-transparent dark:bg-transparent"
                  />
                  <div className="px-3 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip tone={phase === "paid" ? "info" : "neutral"}>{phaseLabel[phase]}</Chip>
                      {task.repo ? <Chip tone="info">{task.repo}</Chip> : null}
                      {task.issue && task.repo ? (
                        <a
                          href={`https://github.com/${task.repo}/issues/${task.issue.replace(/^#/, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex"
                        >
                          <Chip tone="neutral">{task.issue}</Chip>
                        </a>
                      ) : task.issue ? (
                        <Chip tone="neutral">{task.issue}</Chip>
                      ) : null}
                      {task.agentPrNumber && task.repo ? (
                        <a
                          href={`https://github.com/${task.repo}/pull/${task.agentPrNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex"
                        >
                          <Chip tone="info">PR #{task.agentPrNumber}</Chip>
                        </a>
                      ) : task.agentPrNumber ? (
                        <Chip tone="info">PR #{task.agentPrNumber}</Chip>
                      ) : null}
                      {task.agentMergeSha ? (
                        <Chip tone="neutral">{task.agentMergeSha.slice(0, 8)}…</Chip>
                      ) : null}
                    </div>
                    <ul className="mt-3 space-y-1.5 border-t border-mist-line pt-3 dark:border-white/10">
                      {task.checklist.map((item) => (
                        <li key={item} className="text-[12px] text-ink-mute">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </MasonryPin>
            );
          })
        )}
      </Masonry>
    </PageEnter>
  );
}
