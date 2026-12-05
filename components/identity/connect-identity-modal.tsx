"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Github, Link2, Loader2, Wallet, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Pressable } from "@/components/motion/pressable";
import {
  useConnectIdentity,
  type ConnectModalStep,
} from "@/components/identity/connect-identity-context";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import { startGithubOAuthOrMock } from "@/lib/github/connect-client";
import {
  connectOrganiserGithub,
  connectWorkerGithub,
} from "@/lib/mock/session-store";
import { MOCK_ORGANISER, MOCK_WORKER } from "@/lib/mock/data";
import {
  rememberWalletSession,
  clearWalletSession,
  readWalletSession,
  connectBrowserWallet,
  hasBrowserWallet,
  SEPOLIA_CHAIN_ID,
} from "@/lib/wallet/connect-client";
import type { LinkedIdentity } from "@/lib/workers/workers";

interface IdentityResponse {
  github?: {
    login: string;
    displayName: string;
    avatarUrl: string;
  } | null;
  identity?: LinkedIdentity | null;
  step?: "connect_github" | "connect_wallet" | "linked";
  error?: string;
  ensSource?: "wallet" | "generated" | "body";
  resolve?: { address: string | null; source: string; error?: string | null };
}

const STEP_ORDER: ConnectModalStep[] = ["github", "wallet", "link", "done"];

type SyncPhase =
  | null
  | "identity"
  | "github"
  | "wallet"
  | "sepolia"
  | "ens"
  | "binding"
  | "linking";

/**
 * Human label for a connect step.
 * Inputs: step. Output: short title. Errors: exhaustive never.
 */
/**
 * Step title; worker skips personal ENS wording.
 * Inputs: step + role. Output: title. Errors: exhaustive never.
 */
function stepTitle(
  step: ConnectModalStep,
  role: "organiser" | "worker",
): string {
  switch (step) {
    case "github":
      return "Connect GitHub";
    case "wallet":
      return "Connect wallet";
    case "link":
      return role === "organiser" ? "Link ENS" : "Link wallet";
    case "done":
      return "Connected";
    default: {
      const _never: never = step;
      return _never;
    }
  }
}

/**
 * Copy for the syncing banner by phase.
 * Inputs: phase. Output: status string or null. Errors: exhaustive never for known phases.
 */
function syncLabel(phase: SyncPhase): string | null {
  switch (phase) {
    case null:
      return null;
    case "identity":
      return "Syncing identity…";
    case "github":
      return "Connecting GitHub…";
    case "wallet":
      return "Connecting wallet…";
    case "sepolia":
      return "Switching wallet to Sepolia…";
    case "ens":
      return "Reading ENS name on this wallet…";
    case "binding":
      return "Syncing GitHub ↔ wallet ↔ ENS…";
    case "linking":
      return "Linking GitHub ↔ wallet…";
    default: {
      const _never: never = phase;
      return _never;
    }
  }
}

/**
 * Multi-step Connect identity modal: GitHub → viem wallet → link ENS → done.
 * Auto-switches the wallet to Sepolia; link step shows a short syncing effect.
 */
export function ConnectIdentityModal() {
  const { open, step, role, closeConnect, setStep } = useConnectIdentity();

  const [busy, setBusy] = useState(false);
  const [syncPhase, setSyncPhase] = useState<SyncPhase>(null);
  const [error, setError] = useState<string | null>(null);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [walletAvailable, setWalletAvailable] = useState(false);
  /** Primary ENS already on the connected wallet (organiser prefers this). */
  const [walletEns, setWalletEns] = useState<string | null>(null);
  const autoLinkStarted = useRef(false);

  const generatedEns = github
    ? payeeEnsFromGithubLogin(github.login)
    : identity?.ensName ?? payeeEnsFromGithubLogin("you");
  const organiserEnsHint =
    walletEns ||
    identity?.ensName ||
    (role === "organiser" ? MOCK_ORGANISER.ens : null) ||
    generatedEns;

  /**
   * Loads GitHub session + linked identity; picks the right modal step.
   * Inputs: optional forceStep. Output: none. Errors: sets error string.
   */
  const reload = useCallback(
    async (forceStep?: ConnectModalStep) => {
      setSyncPhase("identity");
      setError(null);
      try {
        setWalletAvailable(hasBrowserWallet());
        const remembered = readWalletSession();
        if (remembered) {
          setWalletAddress(remembered.address);
          setChainId(remembered.chainId);
        }

        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (res.status === 503) {
          setSyncPhase(null);
          if (forceStep) setStep(forceStep);
          return;
        }
        const data = (await res.json()) as IdentityResponse;
        if (!res.ok) {
          setError(data.error ?? "Could not load identity");
          return;
        }
        setGithub(data.github ?? null);
        setIdentity(data.identity ?? null);

        if (data.identity?.payoutAddress) {
          const stored = data.identity.payoutAddress.trim().toLowerCase();
          setWalletAddress((prev) => prev ?? stored);
          // Keep browser cache in sync so next visit skips wallet connect.
          rememberWalletSession({
            address: stored,
            chainId: remembered?.chainId ?? SEPOLIA_CHAIN_ID,
          });
        }

        if (forceStep) {
          setStep(forceStep);
          return;
        }

        // Returning user: GitHub + stored payout wallet → done (no re-connect).
        if (data.github && data.identity?.payoutAddress) {
          setStep("done");
          return;
        }
        // GitHub connected, remembered wallet not yet linked → finish link once.
        if (data.github && remembered) {
          setStep("link");
          return;
        }
        // GitHub connected, no payout yet → connect wallet for payout.
        if (data.github) {
          setStep("wallet");
          return;
        }
        setStep("github");
      } catch {
        setError("Could not load identity");
      } finally {
        setSyncPhase(null);
      }
    },
    [setStep],
  );

  useEffect(() => {
    if (!open) {
      autoLinkStarted.current = false;
      return;
    }
    void reload();
  }, [open, reload]);

  /**
   * Starts GitHub OAuth (returns into this modal) or mock-connects when unset.
   * Inputs: none. Output: none. Errors: toast via error state.
   */
  async function onConnectGithub(): Promise<void> {
    setBusy(true);
    setError(null);
    setSyncPhase("github");
    try {
      const mode = await startGithubOAuthOrMock(role, { connectModal: true });
      if (mode === "mock") {
        const mock =
          role === "organiser"
            ? {
                login: MOCK_ORGANISER.github.login,
                displayName: MOCK_ORGANISER.github.login,
                avatarUrl: `https://github.com/${MOCK_ORGANISER.github.login}.png`,
              }
            : {
                login: MOCK_WORKER.github.login,
                displayName: MOCK_WORKER.github.login,
                avatarUrl: `https://github.com/${MOCK_WORKER.github.login}.png`,
              };
        if (role === "organiser") {
          connectOrganiserGithub(mock);
        } else {
          connectWorkerGithub(mock);
        }
        setGithub(mock);
        setSyncPhase(null);
        setStep("wallet");
      }
    } catch {
      setError("Could not start GitHub connect");
      setSyncPhase(null);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Reverse-resolves the wallet's primary ENS on Sepolia (organiser identity).
   * Inputs: wallet address. Output: ENS name or null. Errors: none — returns null.
   */
  async function fetchWalletEns(address: string): Promise<string | null> {
    try {
      const res = await fetch(
        `/api/ens/resolve?address=${encodeURIComponent(address)}`,
        { cache: "no-store" },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { ensName?: string | null };
      const name = data.ensName?.trim().toLowerCase() || null;
      setWalletEns(name);
      return name;
    } catch {
      setWalletEns(null);
      return null;
    }
  }

  /**
   * Opens the browser wallet, auto-switches to Sepolia, then advances to link.
   * Inputs: none. Output: none. Errors: sets error.
   */
  async function onConnectWallet(): Promise<void> {
    setBusy(true);
    setError(null);
    setSyncPhase("wallet");
    try {
      if (!hasBrowserWallet()) {
        setError("Install MetaMask or another Sepolia wallet");
        return;
      }
      setSyncPhase("sepolia");
      const wallet = await connectBrowserWallet();
      setWalletAddress(wallet.address);
      setChainId(wallet.chainId);
      rememberWalletSession(wallet);

      if (role === "organiser") {
        setSyncPhase("ens");
        const found = await fetchWalletEns(wallet.address);
        if (!found) {
          setError(
            "No ENS name on this wallet — set a primary Sepolia ENS, then continue",
          );
          return;
        }
      }

      // Always re-link organiser from wallet ENS → GitHub (server reverse-resolves).
      autoLinkStarted.current = false;
      setStep("link");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Wallet connect failed");
    } finally {
      setBusy(false);
      setSyncPhase(null);
    }
  }

  /**
   * POSTs GitHub ↔ wallet ENS link. Organiser: server looks up ENS from wallet address.
   * Inputs: none. Output: none. Errors: sets error.
   */
  const onLinkEns = useCallback(async (): Promise<void> => {
    if (!walletAddress) {
      setError("Connect a wallet first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (role === "organiser") {
        setSyncPhase("ens");
        const found = walletEns ?? (await fetchWalletEns(walletAddress));
        if (!found) {
          setError(
            "No ENS name on this wallet — set a primary Sepolia ENS, then link again",
          );
          return;
        }
      }
      setSyncPhase("linking");
      const res = await fetch("/api/identity/link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ walletAddress }),
      });
      const data = (await res.json()) as IdentityResponse;
      if (!res.ok) {
        setError(data.error ?? "Could not link ENS");
        return;
      }
      setIdentity(data.identity ?? null);
      if (data.identity?.ensName) setWalletEns(data.identity.ensName);
      if (data.github) setGithub(data.github);
      if (data.identity?.payoutAddress) {
        rememberWalletSession({
          address: data.identity.payoutAddress.trim().toLowerCase(),
          chainId: chainId ?? SEPOLIA_CHAIN_ID,
        });
      }
      setStep("done");
      window.dispatchEvent(new Event("volpay:identity-updated"));
    } catch {
      setError("Link failed");
    } finally {
      setBusy(false);
      setSyncPhase(null);
    }
  }, [walletAddress, walletEns, chainId, role, setStep]);

  /**
   * On the link step: brief syncing pulse, then auto-run the exclusive ENS link.
   */
  useEffect(() => {
    if (!open || step !== "link" || !walletAddress) return;
    if (autoLinkStarted.current) return;
    autoLinkStarted.current = true;
    setSyncPhase("binding");
    const timer = window.setTimeout(() => {
      void onLinkEns();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [open, step, walletAddress, onLinkEns]);

  /**
   * Clears the remembered wallet so the user can pick another account.
   * Inputs: none. Output: none. Errors: none.
   */
  function onSwitchWallet(): void {
    clearWalletSession();
    setWalletAddress(null);
    setChainId(null);
    setWalletEns(null);
    autoLinkStarted.current = false;
    setSyncPhase(null);
    setStep("wallet");
  }

  if (!open) return null;

  const stepIndex = STEP_ORDER.indexOf(step);
  const displayGithub = github?.login ?? identity?.githubLogin ?? null;
  const displayEns =
    identity?.ensName ??
    walletEns ??
    (role === "organiser" ? organiserEnsHint : displayGithub ? generatedEns : null);
  const avatarUrl =
    github?.avatarUrl ||
    (displayGithub ? `https://github.com/${displayGithub}.png` : undefined);
  const syncing = syncPhase !== null;
  const syncText = syncLabel(syncPhase);
  const linkSyncing =
    syncPhase === "binding" || syncPhase === "linking" || syncPhase === "ens";

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close connect modal"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
        onClick={closeConnect}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Connect identity"
        className="relative z-[301] w-full max-w-md overflow-hidden rounded-modal bg-white-100 text-ink shadow-[0_28px_64px_-20px_rgba(15,23,42,0.45)] dark:bg-[#0f172a] dark:text-white"
      >
        <div className="flex items-center justify-between border-b border-mist-line px-5 py-4 dark:border-white/10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
              Connect
            </p>
            <h2 className="font-display text-title font-semibold">
              {stepTitle(step, role)}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeConnect}
            className="grid h-9 w-9 place-items-center rounded-card text-ink-mute transition hover:bg-mist-inset hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex gap-1.5 px-5 pt-4">
          {STEP_ORDER.map((s, i) => (
            <span
              key={s}
              className={`h-1 flex-1 rounded-full transition ${
                i <= stepIndex ? "bg-sky" : "bg-mist-line dark:bg-white/10"
              }`}
            />
          ))}
        </div>

        <div className="space-y-4 px-5 py-5">
          {syncText ? (
            <div
              className="flex items-center gap-3 rounded-card border border-sky/25 bg-[#E5F1FF] px-4 py-3 dark:border-sky/30 dark:bg-sky/10"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-ink dark:text-white">{syncText}</p>
                {linkSyncing ? (
                  <span className="mt-2 block h-1 overflow-hidden rounded-full bg-sky/20">
                    <span className="block h-full w-1/2 animate-pulse rounded-full bg-sky" />
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="rounded-card bg-[#FFF1EF] px-3 py-2 text-[13px] text-[#C5221F]" role="alert">
              {error}
            </p>
          ) : null}

          {step === "github" ? (
            <div className="space-y-4">
              <p className="text-[13px] leading-relaxed text-ink-mute">
                {role === "organiser"
                  ? "Connect your GitHub account. You will return here to finish wallet and ENS."
                  : "Step 1 of 2: Connect GitHub. Next you will link a Sepolia wallet once for payouts — we store it so you skip this next time."}
              </p>
              <Pressable
                type="button"
                className="btn-primary flex w-full items-center justify-center gap-2"
                disabled={busy || syncing}
                onClick={() => void onConnectGithub()}
              >
                {busy || syncPhase === "github" ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Github className="h-4 w-4" strokeWidth={1.75} />
                )}
                {busy || syncPhase === "github" ? "Connecting GitHub…" : "Continue with GitHub"}
              </Pressable>
            </div>
          ) : null}

          {step === "wallet" ? (
            <div className="space-y-4">
              {displayGithub ? (
                <div className="flex items-center gap-3 rounded-card bg-mist px-3 py-2.5 dark:bg-white/5">
                  <Avatar
                    src={avatarUrl}
                    name={`@${displayGithub}`}
                    size="sm"
                    alt={`@${displayGithub}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">@{displayGithub}</p>
                    <p className="truncate font-mono text-[11px] text-ink-faint">
                      {generatedEns}
                    </p>
                  </div>
                </div>
              ) : null}
              <p className="text-[13px] leading-relaxed text-ink-mute">
                {role === "organiser"
                  ? "Choose a Sepolia wallet. Volpay reads the ENS name on that address, then links it to your GitHub."
                  : "Step 2 of 2: Connect the Sepolia wallet for payouts. We store it with your GitHub — next visit you will not need to connect wallet again."}
              </p>
              <ul className="space-y-2">
                <li>
                  <Pressable
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-card border border-mist-line bg-white px-4 py-3 text-left text-[13px] font-semibold transition hover:bg-mist-inset disabled:opacity-50 dark:border-white/10 dark:bg-[#111827] dark:hover:bg-white/5"
                    disabled={busy || !walletAvailable}
                    onClick={() => void onConnectWallet()}
                  >
                    <span className="flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-ink-mute" strokeWidth={1.75} />
                      Browser wallet
                    </span>
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <span className="text-[11px] font-medium text-ink-faint">
                        Auto → Sepolia
                      </span>
                    )}
                  </Pressable>
                </li>
                {!walletAvailable ? (
                  <li className="rounded-card border border-mist-line px-4 py-3 text-[13px] text-ink-mute dark:border-white/10">
                    No browser wallet found. Install MetaMask on Sepolia.
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}

          {step === "link" ? (
            <div className="space-y-4">
              <div
                className={`space-y-2 rounded-card border p-4 transition dark:border-white/10 ${
                  linkSyncing
                    ? "border-sky/40 bg-[#E5F1FF]/60 shadow-[0_0_0_1px_rgba(56,189,248,0.25)] dark:bg-sky/10"
                    : "border-mist-line"
                }`}
              >
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-faint">
                  Binding
                </p>
                <p className="font-mono text-[13px]">
                  @{displayGithub ?? "…"} →{" "}
                  {role === "organiser" ? organiserEnsHint : generatedEns}
                </p>
                {role === "organiser" && walletEns ? (
                  <p className="text-[12px] text-ink-mute">
                    Using the ENS already on this wallet
                  </p>
                ) : null}
                <p className="break-all font-mono text-[11px] text-ink-mute">
                  {walletAddress ?? "no wallet"}
                  {chainId !== null
                    ? ` · chain ${chainId}${chainId === SEPOLIA_CHAIN_ID ? " · Sepolia" : ""}`
                    : ""}
                </p>
                {linkSyncing ? (
                  <p className="pt-1 text-[12px] text-sky-deep dark:text-sky">
                    {syncPhase === "binding"
                      ? "Preparing exclusive map…"
                      : syncPhase === "ens"
                        ? "Looking up wallet ENS…"
                        : "Writing identity link…"}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Pressable
                  type="button"
                  className="flex-1 rounded-card border border-mist-line px-3 py-2.5 text-[13px] font-semibold transition hover:bg-mist-inset dark:border-white/10"
                  disabled={busy || linkSyncing}
                  onClick={onSwitchWallet}
                >
                  Switch wallet
                </Pressable>
                <Pressable
                  type="button"
                  className="btn-primary flex flex-1 items-center justify-center gap-2"
                  disabled={busy || !walletAddress || linkSyncing}
                  onClick={() => {
                    autoLinkStarted.current = true;
                    void onLinkEns();
                  }}
                >
                  {linkSyncing ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Link2 className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  {linkSyncing
                    ? "Syncing…"
                    : role === "worker"
                      ? "Save payout wallet"
                      : "Link ENS"}
                </Pressable>
              </div>
            </div>
          ) : null}

          {step === "done" ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-card bg-[#E8F8EE] px-4 py-3 text-[#15803D]">
                <Check className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                <p className="text-[13px] font-semibold">
                  {role === "worker"
                    ? "Payout wallet saved"
                    : "Identity ready"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Avatar
                  src={avatarUrl}
                  name={displayGithub ? `@${displayGithub}` : "Connected"}
                  size="lg"
                  alt={displayGithub ? `@${displayGithub}` : "Connected"}
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-title font-semibold">
                    {displayGithub ? `@${displayGithub}` : "Connected"}
                  </p>
                  <p className="truncate font-mono text-[12px] text-ink-mute">
                    {displayEns ?? "ENS pending"}
                  </p>
                  {walletAddress || identity?.payoutAddress ? (
                    <p className="mt-1 break-all font-mono text-[11px] text-ink-faint">
                      {(walletAddress ?? identity?.payoutAddress)?.slice(0, 10)}…
                    </p>
                  ) : null}
                </div>
              </div>
              <Pressable type="button" className="btn-primary w-full" onClick={closeConnect}>
                Done
              </Pressable>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
