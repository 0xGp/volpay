"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { PageHeader } from "@/components/ui/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import {
  CardGridSkeleton,
  StatRowSkeleton,
} from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { TaskCard } from "@/components/ui/task-card";
import { IconBoard, IconPayout, IconTasks } from "@/components/ui/icons";
import { WalletSend } from "@/components/ui/wallet-send";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import { marketTagLabel } from "@/lib/market/tags";
import {
  getPayoutsForWorker,
  MOCK_WORKER,
  MOCK_WORKER_WALLET,
  type AgentWorkPhase,
  type MockTask,
  type MockTaskClaim,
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
  const [marketTasks, setMarketTasks] = useState<MockTask[]>([]);
  const [myClaims, setMyClaims] = useState<MockTaskClaim[]>([]);
  const [claimBusy, setClaimBusy] = useState<string | null>(null);
  const [takeoverBusy, setTakeoverBusy] = useState(false);
  const [skillTags, setSkillTags] = useState<string[]>([]);
  const [agentCapacity, setAgentCapacity] = useState<{
    remaining: number;
    unresolved: number;
    maxUnresolved: number;
    pickupsToday: number;
    maxPickupsPerDay: number;
    error: string | null;
  } | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [deskLoading, setDeskLoading] = useState(true);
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
          market?: MockTask[];
          claims?: MockTaskClaim[];
          worker?: { ensName?: string; skillTags?: string[] };
          capacity?: {
            remaining: number;
            unresolved: number;
            maxUnresolved: number;
            pickupsToday: number;
            maxPickupsPerDay: number;
            error: string | null;
          };
        };
        if (cancelled) return;
        if (!res.ok) {
          setDeskLoading(false);
          return;
        }
        setLiveConnected(Boolean(data.connected));
        setLiveTasks(data.tasks ?? []);
        setMarketTasks(data.market ?? []);
        setMyClaims(data.claims ?? []);
        setSkillTags(data.worker?.skillTags ?? []);
        setAgentCapacity(data.capacity ?? null);
        setDeskLoading(false);
      } catch {
        if (!cancelled) {
          setLiveConnected(false);
          setLiveTasks([]);
          setMarketTasks([]);
          setMyClaims([]);
          setSkillTags([]);
          setAgentCapacity(null);
          setDeskLoading(false);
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
  const claimedIds = new Set(myClaims.map((c) => c.taskId));
  const openMarket = marketTasks.filter((t) => !claimedIds.has(t.id));

  async function claimListing(taskId: string) {
    if (!githubConnected) {
      openConnect();
      return;
    }
    setClaimBusy(taskId);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/claims`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { claim?: MockTaskClaim; error?: string };
      if (!res.ok) {
        notify("error", data.error ?? "Claim failed");
        await refreshCapacity();
        return;
      }
      if (data.claim) setMyClaims((prev) => [data.claim!, ...prev]);
      setMarketTasks((prev) => prev.filter((t) => t.id !== taskId));
      await refreshCapacity();
      notify("success", "Claimed — waiting for organiser assign");
    } catch {
      notify("error", "Claim failed");
    } finally {
      setClaimBusy(null);
    }
  }

  async function refreshCapacity() {
    try {
      const res = await fetch("/api/workers/me", { cache: "no-store" });
      const data = (await res.json()) as {
        capacity?: {
          remaining: number;
          unresolved: number;
          maxUnresolved: number;
          pickupsToday: number;
          maxPickupsPerDay: number;
          error: string | null;
        };
      };
      if (res.ok) setAgentCapacity(data.capacity ?? null);
    } catch {
      /* keep prior capacity */
    }
  }

  async function takeOver() {
    if (!githubConnected) {
      openConnect();
      return;
    }
    if (skillTags.length === 0) {
      notify("error", "Set skill tags in Settings first");
      return;
    }
    setTakeoverBusy(true);
    try {
      const res = await fetch("/api/workers/me/takeover", { method: "POST" });
      const data = (await res.json()) as {
        claimed?: MockTaskClaim[];
        error?: string;
        capacity?: {
          remaining: number;
          unresolved: number;
          maxUnresolved: number;
          pickupsToday: number;
          maxPickupsPerDay: number;
          error: string | null;
        };
      };
      if (!res.ok) {
        notify("error", data.error ?? "Take over failed");
        if (data.capacity) setAgentCapacity(data.capacity);
        else await refreshCapacity();
        return;
      }
      const n = data.claimed?.length ?? 0;
      if (data.claimed?.length) {
        setMyClaims((prev) => [...(data.claimed ?? []), ...prev]);
        const claimedIds = new Set((data.claimed ?? []).map((c) => c.taskId));
        setMarketTasks((prev) => prev.filter((t) => !claimedIds.has(t.id)));
      }
      if (data.capacity) setAgentCapacity(data.capacity);
      else await refreshCapacity();
      notify(
        "success",
        n === 0
          ? "Agent found no tag matches"
          : `Agent claimed ${n} matching listing${n === 1 ? "" : "s"}`,
      );
    } catch {
      notify("error", "Take over failed");
    } finally {
      setTakeoverBusy(false);
    }
  }

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="Market + assignments"
        description={
          linkedWallet
            ? `@${githubLogin}${githubName !== githubLogin ? ` · ${githubName}` : ""} — set tags, Take over, then PR watch → proof.`
            : githubConnected
              ? `@${githubLogin} — set skill tags, Take over matching listings, then link wallet.`
              : "Connect GitHub → skill tags → Take over → wallet → PR + proof."
        }
        actions={
          githubConnected ? (
            <div className="flex flex-wrap items-center gap-2">
              <Pressable
                type="button"
                className="btn-primary"
                disabled={
                  takeoverBusy || (agentCapacity?.remaining ?? 1) <= 0
                }
                onClick={() => void takeOver()}
                title={agentCapacity?.error ?? undefined}
              >
                {takeoverBusy
                  ? "Agent claiming…"
                  : (agentCapacity?.remaining ?? 1) <= 0
                    ? "At capacity"
                    : "Take over"}
              </Pressable>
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
                    {skillTags.length
                      ? skillTags.map(marketTagLabel).join(" · ")
                      : truncatedWallet || "Set tags"}
                  </p>
                </div>
              </div>
            </div>
          ) : undefined
        }
      />

      {deskLoading ? (
        <>
          <StatRowSkeleton />
          <CardGridSkeleton cards={5} includeProfile />
        </>
      ) : (
        <>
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
              Market claims + assignments notify the bell. Add agent skills in Settings.
              {liveConnected ? " · Live DB connected." : ""}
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

        {openMarket.length > 0 ? (
          <MasonryPin>
            <section className="surface space-y-3 p-4">
              <p className="label-caps">Open market</p>
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Listed bounties
              </h2>
              {agentCapacity ? (
                <p
                  className={`text-[12px] ${agentCapacity.error ? "text-[#C5221F]" : "text-ink-mute"}`}
                  role={agentCapacity.error ? "alert" : undefined}
                >
                  {agentCapacity.error ??
                    `Capacity: ${agentCapacity.unresolved}/${agentCapacity.maxUnresolved} open · ${agentCapacity.pickupsToday}/${agentCapacity.maxPickupsPerDay} today`}
                </p>
              ) : null}
              <div className="space-y-3">
                {openMarket.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-card border border-mist-line p-3 dark:border-white/10"
                  >
                    <p className="font-medium text-ink dark:text-white">{task.title}</p>
                    <p className="mt-1 font-mono text-[11px] text-ink-faint">
                      ${task.bountyUsd}
                      {task.repo ? ` · ${task.repo}` : ""}
                      {task.issue ? ` · ${task.issue}` : ""}
                    </p>
                    {task.tags?.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {task.tags.map((tag) => (
                          <Chip key={tag} tone="info">
                            {marketTagLabel(tag)}
                          </Chip>
                        ))}
                      </div>
                    ) : null}
                    <Pressable
                      type="button"
                      className="btn-primary mt-2 px-3 py-1.5 text-[12px]"
                      disabled={
                        claimBusy === task.id ||
                        (agentCapacity?.remaining ?? 1) <= 0
                      }
                      onClick={() => void claimListing(task.id)}
                    >
                      {claimBusy === task.id
                        ? "Claiming…"
                        : (agentCapacity?.remaining ?? 1) <= 0
                          ? "At capacity"
                          : "Claim interest"}
                    </Pressable>
                  </div>
                ))}
              </div>
            </section>
          </MasonryPin>
        ) : null}

        {myClaims.some((c) => c.status === "pending") ? (
          <MasonryPin>
            <section className="surface space-y-2 p-4">
              <p className="label-caps">My claims</p>
              {myClaims
                .filter((c) => c.status === "pending")
                .map((c) => (
                  <p key={c.id} className="text-[13px] text-ink-mute">
                    Pending on {c.taskId} → {c.workerEns}
                  </p>
                ))}
            </section>
          </MasonryPin>
        ) : null}

        {!githubConnected ? (
          <MasonryPin>
            <p className="surface px-4 py-5 text-[13px] text-ink-mute">
              Connect GitHub to claim market listings and receive assignments (bell, top-right).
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
        </>
      )}
    </PageEnter>
  );
}
