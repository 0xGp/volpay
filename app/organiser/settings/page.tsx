"use client";

import { useCallback, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { useTheme } from "@/components/theme/theme-provider";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import {
  readGithubCallbackParams,
  startGithubOAuthOrMock,
} from "@/lib/github/connect-client";
import { connectOrganiserGithub } from "@/lib/mock/session-store";
import {
  clearWalletSession,
  connectBrowserWallet,
  hasBrowserWallet,
  readWalletSession,
} from "@/lib/wallet/connect-client";
import type { LinkedIdentity } from "@/lib/workers/workers";

type IdentityStep = "connect_github" | "connect_wallet" | "linked";

interface IdentityResponse {
  github?: {
    login: string;
    displayName: string;
    avatarUrl: string;
  } | null;
  identity?: LinkedIdentity | null;
  step?: IdentityStep;
  error?: string;
  resolve?: { address: string | null; source: string; error?: string | null };
}

/**
 * Organiser settings: appearance + live GitHub → wallet → ENS link.
 */
export default function OrganiserSettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toasts, notify } = useToasts();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);
  const [step, setStep] = useState<IdentityStep>("connect_github");
  const [walletPreview, setWalletPreview] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);

  const reload = useCallback(async () => {
    try {
      const remembered = readWalletSession();
      const res = await fetch("/api/identity/link", { cache: "no-store" });
      const data = (await res.json()) as IdentityResponse;
      if (!res.ok) {
        setLoading(false);
        return;
      }
      setGithub(data.github ?? null);
      setIdentity(data.identity ?? null);
      setStep(data.step ?? "connect_github");
      if (!data.github) {
        clearWalletSession();
        setWalletPreview(null);
        setChainId(null);
      } else if (remembered) {
        setWalletPreview(remembered.address);
        setChainId(remembered.chainId);
      } else if (data.identity?.payoutAddress) {
        setWalletPreview(data.identity.payoutAddress);
      }
    } catch {
      // keep prior
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search.replace(/^\?/, ""));
    if (params.get("loggedOut") === "1") {
      window.history.replaceState({}, "", "/organiser/settings");
      clearWalletSession();
      setGithub(null);
      setIdentity(null);
      setWalletPreview(null);
      setChainId(null);
      setStep("connect_github");
      notify("success", "Logged out — connect GitHub again when ready");
      return;
    }
    const cb = readGithubCallbackParams(window.location.search.replace(/^\?/, ""));
    if (!cb.status) return;
    window.history.replaceState({}, "", "/organiser/settings");
    if (cb.status === "connected" && cb.login) {
      connectOrganiserGithub({
        login: cb.login,
        displayName: cb.login,
        avatarUrl: `https://github.com/${cb.login}.png`,
      });
      notify("success", `GitHub @${cb.login} connected`);
      void reload();
    } else if (cb.status === "error") {
      notify("error", `GitHub connect failed (${cb.reason ?? "oauth"})`);
    }
  }, [notify, reload]);

  /**
   * Starts organiser GitHub OAuth (or mock when env is missing).
   */
  async function onConnectGithub(): Promise<void> {
    setBusy(true);
    try {
      await startGithubOAuthOrMock("organiser");
    } catch {
      notify("error", "Could not start GitHub connect");
    } finally {
      setBusy(false);
    }
  }

  /**
   * Opens the browser wallet and stores the address locally until link.
   */
  async function onConnectWallet(): Promise<void> {
    setBusy(true);
    try {
      if (!hasBrowserWallet()) {
        notify("error", "Install MetaMask or another Sepolia wallet");
        return;
      }
      const wallet = await connectBrowserWallet();
      setWalletPreview(wallet.address);
      setChainId(wallet.chainId);
      if (wallet.chainId !== null && wallet.chainId !== 11155111) {
        notify("error", "Switch the wallet to Sepolia (chain 11155111), then link");
      } else {
        notify("success", `Wallet ${wallet.address.slice(0, 10)}…`);
      }
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Wallet connect failed");
    } finally {
      setBusy(false);
    }
  }

  /**
   * Generates `{github}.{parent}` and binds it exclusively to this GitHub + wallet.
   */
  async function onLinkEns(): Promise<void> {
    if (!walletPreview) {
      notify("error", "Connect a wallet first");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/identity/link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ walletAddress: walletPreview }),
      });
      const data = (await res.json()) as IdentityResponse;
      if (!res.ok) {
        notify("error", data.error ?? "Could not link ENS");
        return;
      }
      setIdentity(data.identity ?? null);
      setStep(data.step ?? "linked");
      notify(
        "success",
        data.identity
          ? `Linked @${data.identity.githubLogin} → ${data.identity.ensName}`
          : "Identity linked",
      );
      if (data.resolve && !data.resolve.address) {
        notify(
          "error",
          "Name is reserved in Volpay. Register it on Sepolia ENS so on-chain resolve works.",
        );
      }
      void reload();
    } catch {
      notify("error", "Link failed");
    } finally {
      setBusy(false);
    }
  }

  const generatedEns = github
    ? payeeEnsFromGithubLogin(github.login)
    : payeeEnsFromGithubLogin("your-login");

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Organiser"
        title="Settings"
        description="Connect GitHub, then your wallet, then link the generated ENSv2 name. That binding is exclusive."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section data-enter className="surface space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-title font-semibold text-ink dark:text-white">
            Identity
          </h2>
          <ol className="space-y-4">
            <li className="rounded-card border border-mist-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-faint">
                    1 · GitHub
                  </p>
                  <p className="mt-1 text-[13px] text-ink-mute">
                    Connect the organiser GitHub account first.
                  </p>
                </div>
                {github ? (
                  <Chip tone="info">Connected</Chip>
                ) : (
                  <Pressable
                    type="button"
                    className="btn-primary"
                    disabled={busy}
                    onClick={() => void onConnectGithub()}
                  >
                    Connect GitHub
                  </Pressable>
                )}
              </div>
              {github ? (
                <div className="mt-3 flex items-center gap-3">
                  <Avatar
                    src={github.avatarUrl || `https://github.com/${github.login}.png`}
                    name={github.displayName}
                    size="md"
                    alt={`@${github.login}`}
                  />
                  <div>
                    <p className="font-semibold text-ink dark:text-white">
                      @{github.login}
                    </p>
                    <p className="font-mono text-[11px] text-ink-faint">
                      {github.displayName}
                    </p>
                  </div>
                </div>
              ) : null}
            </li>

            <li className="rounded-card border border-mist-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-faint">
                    2 · Wallet
                  </p>
                  <p className="mt-1 text-[13px] text-ink-mute">
                    Sepolia address that will sit behind the ENS payee.
                  </p>
                </div>
                <Pressable
                  type="button"
                  className="btn-primary"
                  disabled={busy || !github}
                  onClick={() => void onConnectWallet()}
                >
                  {walletPreview ? "Switch wallet" : "Connect wallet"}
                </Pressable>
              </div>
              {walletPreview ? (
                <p className="mt-3 break-all font-mono text-[12px] text-ink dark:text-white">
                  {walletPreview}
                  {chainId !== null ? ` · chain ${chainId}` : ""}
                </p>
              ) : (
                <p className="mt-3 text-[12px] text-ink-faint">
                  {github ? "Waiting for wallet" : "Connect GitHub first"}
                </p>
              )}
            </li>

            <li className="rounded-card border border-mist-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-faint">
                    3 · Generate &amp; link ENS
                  </p>
                  <p className="mt-1 text-[13px] text-ink-mute">
                    Auto name <span className="font-mono">{generatedEns}</span>. Nobody
                    else can take this GitHub or this ENS in Volpay.
                  </p>
                </div>
                <Pressable
                  type="button"
                  className="btn-primary"
                  disabled={busy || !github || !walletPreview || step === "linked"}
                  onClick={() => void onLinkEns()}
                >
                  {step === "linked" ? "Linked" : "Link ENS"}
                </Pressable>
              </div>
              {identity ? (
                <div className="mt-3 space-y-2 text-[13px]">
                  <p className="font-mono text-ink dark:text-white">
                    @{identity.githubLogin} → {identity.ensName}
                  </p>
                  <p className="break-all font-mono text-[12px] text-ink-mute">
                    pay → {identity.payoutAddress}
                  </p>
                  <p className="text-[12px] text-ink-mute">
                    On-chain resolve:{" "}
                    {identity.onChainAddress ? (
                      <span className="font-mono text-ink dark:text-white">
                        {identity.onChainAddress}
                      </span>
                    ) : (
                      "not registered on Sepolia yet — Volpay link is live"
                    )}
                  </p>
                </div>
              ) : loading ? (
                <p className="mt-3 text-[12px] text-ink-faint">Loading…</p>
              ) : null}
            </li>
          </ol>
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

          <section data-enter className="surface space-y-3 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Live desk
            </h2>
            <p className="text-[13px] text-ink-mute">
              Boards read Postgres only. Mock seed tasks are off. Create a task after identity
              is linked.
            </p>
          </section>
        </div>
      </div>
    </PageEnter>
  );
}
