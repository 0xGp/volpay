"use client";

import { useCallback, useEffect, useState } from "react";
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
  resolve?: { address: string | null; source: string; error?: string | null };
}

const STEP_ORDER: ConnectModalStep[] = ["github", "wallet", "link", "done"];

/**
 * Human label for a connect step.
 * Inputs: step. Output: short title. Errors: exhaustive never.
 */
function stepTitle(step: ConnectModalStep): string {
  switch (step) {
    case "github":
      return "Connect GitHub";
    case "wallet":
      return "Connect wallet";
    case "link":
      return "Link ENS";
    case "done":
      return "Connected";
    default: {
      const _never: never = step;
      return _never;
    }
  }
}

/**
 * Multi-step Connect identity modal: GitHub → viem wallet → link ENS → done.
 * On return visits with an existing link, advances straight to done after GitHub.
 */
export function ConnectIdentityModal() {
  const { open, step, role, closeConnect, setStep } = useConnectIdentity();

  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [walletAvailable, setWalletAvailable] = useState(false);

  const generatedEns = github
    ? payeeEnsFromGithubLogin(github.login)
    : identity?.ensName ?? payeeEnsFromGithubLogin("you");

  /**
   * Loads GitHub session + linked identity; picks the right modal step.
   * Inputs: optional forceStep. Output: none. Errors: sets error string.
   */
  const reload = useCallback(
    async (forceStep?: ConnectModalStep) => {
      setSyncing(true);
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
          setSyncing(false);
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
          setWalletAddress((prev) => prev ?? data.identity!.payoutAddress);
        }

        if (forceStep) {
          setStep(forceStep);
          return;
        }

        // Returning user: GitHub + existing exclusive link → show names immediately.
        if (data.github && data.identity?.ensName && data.identity.payoutAddress) {
          setStep("done");
          return;
        }
        if (data.github && remembered) {
          setStep("link");
          return;
        }
        if (data.github) {
          setStep("wallet");
          return;
        }
        setStep("github");
      } catch {
        setError("Could not load identity");
      } finally {
        setSyncing(false);
      }
    },
    [setStep],
  );

  useEffect(() => {
    if (!open) return;
    void reload();
  }, [open, reload]);

  /**
   * Starts GitHub OAuth (returns into this modal) or mock-connects when unset.
   * Inputs: none. Output: none. Errors: toast via error state.
   */
  async function onConnectGithub(): Promise<void> {
    setBusy(true);
    setError(null);
    setSyncing(true);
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
        setSyncing(false);
        setStep("wallet");
      }
    } catch {
      setError("Could not start GitHub connect");
      setSyncing(false);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Opens the browser wallet (EIP-1193 / viem-compatible) and advances to link.
   * Inputs: none. Output: none. Errors: sets error.
   */
  async function onConnectWallet(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      if (!hasBrowserWallet()) {
        setError("Install MetaMask or another Sepolia wallet");
        return;
      }
      const wallet = await connectBrowserWallet();
      setWalletAddress(wallet.address);
      setChainId(wallet.chainId);
      rememberWalletSession(wallet);
      if (wallet.chainId !== null && wallet.chainId !== 11155111) {
        setError("Switch the wallet to Sepolia (chain 11155111), then continue");
      }

      if (identity?.ensName && identity.payoutAddress) {
        setStep("done");
        window.dispatchEvent(new Event("volpay:identity-updated"));
        return;
      }
      setStep("link");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Wallet connect failed");
    } finally {
      setBusy(false);
    }
  }

  /**
   * POSTs exclusive GitHub ↔ wallet ↔ ENS link, then shows done.
   * Inputs: none. Output: none. Errors: sets error.
   */
  async function onLinkEns(): Promise<void> {
    if (!walletAddress) {
      setError("Connect a wallet first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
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
      if (data.github) setGithub(data.github);
      setStep("done");
      window.dispatchEvent(new Event("volpay:identity-updated"));
    } catch {
      setError("Link failed");
    } finally {
      setBusy(false);
    }
  }

  /**
   * Clears the remembered wallet so the user can pick another account.
   * Inputs: none. Output: none. Errors: none.
   */
  function onSwitchWallet(): void {
    clearWalletSession();
    setWalletAddress(null);
    setChainId(null);
    setStep("wallet");
  }

  if (!open) return null;

  const stepIndex = STEP_ORDER.indexOf(step);
  const displayGithub = github?.login ?? identity?.githubLogin ?? null;
  const displayEns = identity?.ensName ?? (displayGithub ? generatedEns : null);
  const avatarUrl =
    github?.avatarUrl ||
    (displayGithub ? `https://github.com/${displayGithub}.png` : undefined);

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
            <h2 className="font-display text-title font-semibold">{stepTitle(step)}</h2>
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
          {syncing ? (
            <div className="flex items-center gap-3 rounded-card border border-mist-line px-4 py-3 dark:border-white/10">
              <Loader2 className="h-4 w-4 animate-spin text-sky" strokeWidth={1.75} />
              <p className="text-[13px] text-ink-mute">Syncing identity…</p>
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
                Connect your GitHub account. You will return here to finish wallet and ENS.
              </p>
              <Pressable
                type="button"
                className="btn-primary flex w-full items-center justify-center gap-2"
                disabled={busy || syncing}
                onClick={() => void onConnectGithub()}
              >
                {busy || syncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Github className="h-4 w-4" strokeWidth={1.75} />
                )}
                {busy || syncing ? "Connecting GitHub…" : "Continue with GitHub"}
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
                Choose a Sepolia wallet. This address binds to your exclusive ENSv2 name.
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
                        MetaMask / EIP-1193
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
              <div className="space-y-2 rounded-card border border-mist-line p-4 dark:border-white/10">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-faint">
                  Binding
                </p>
                <p className="font-mono text-[13px]">
                  @{displayGithub ?? "…"} → {generatedEns}
                </p>
                <p className="break-all font-mono text-[11px] text-ink-mute">
                  {walletAddress ?? "no wallet"}
                  {chainId !== null ? ` · chain ${chainId}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <Pressable
                  type="button"
                  className="flex-1 rounded-card border border-mist-line px-3 py-2.5 text-[13px] font-semibold transition hover:bg-mist-inset dark:border-white/10"
                  disabled={busy}
                  onClick={onSwitchWallet}
                >
                  Switch wallet
                </Pressable>
                <Pressable
                  type="button"
                  className="btn-primary flex flex-1 items-center justify-center gap-2"
                  disabled={busy || !walletAddress}
                  onClick={() => void onLinkEns()}
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Link2 className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  Link ENS
                </Pressable>
              </div>
            </div>
          ) : null}

          {step === "done" ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-card bg-[#E8F8EE] px-4 py-3 text-[#15803D]">
                <Check className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                <p className="text-[13px] font-semibold">Identity ready</p>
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
