"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { IdentityCardSkeleton } from "@/components/ui/skeleton";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { useConnectIdentity } from "@/components/identity/connect-identity-context";
import { clearWalletSession } from "@/lib/wallet/connect-client";
import { truncateAddress } from "@/lib/wallet/format-address";
import type { LinkedIdentity } from "@/lib/workers/workers";

interface IdentityResponse {
  github?: {
    login: string;
    displayName: string;
    avatarUrl: string;
  } | null;
  identity?: LinkedIdentity | null;
}

/**
 * Worker settings: Connect GitHub + payout wallet. Agent profile lives on /worker/profile.
 */
export default function WorkerSettingsPage() {
  const { toasts, notify } = useToasts();
  const { openConnect } = useConnectIdentity();
  const [loading, setLoading] = useState(true);
  const [github, setGithub] = useState<IdentityResponse["github"]>(null);
  const [identity, setIdentity] = useState<LinkedIdentity | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/identity/link", { cache: "no-store" });
      const data = (await res.json()) as IdentityResponse;
      if (!res.ok) {
        setLoading(false);
        return;
      }
      setGithub(data.github ?? null);
      setIdentity(data.identity ?? null);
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
      window.history.replaceState({}, "", "/worker/settings");
      clearWalletSession();
      setGithub(null);
      setIdentity(null);
      notify("success", "Logged out — Connect again when ready");
    }
  }, [notify]);

  const linked = Boolean(github?.login && identity?.payoutAddress);
  const truncatedWallet = truncateAddress(identity?.payoutAddress);

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="Settings"
        description="Connect GitHub and payout wallet. Agent tags and the Dev agent switch are on Profile."
      />

      <div className="grid gap-4">
        <section data-enter className="surface space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                Identity
              </h2>
              <p className="mt-1 text-[13px] text-ink-mute">
                GitHub → wallet. Funds settle to this connected address.
              </p>
            </div>
            {linked ? (
              <Chip tone="info">Linked</Chip>
            ) : (
              <Pressable type="button" className="btn-primary" onClick={() => openConnect()}>
                Connect
              </Pressable>
            )}
          </div>

          {loading ? (
            <IdentityCardSkeleton />
          ) : linked && github && identity ? (
            <div className="flex items-center gap-3 rounded-card border border-mist-line p-4 dark:border-white/10">
              <Avatar
                src={github.avatarUrl || `https://github.com/${github.login}.png`}
                name={github.displayName}
                size="md"
                alt={`@${github.login}`}
              />
              <div className="min-w-0">
                <p className="font-semibold text-ink dark:text-white">@{github.login}</p>
                <p className="truncate font-mono text-[12px] text-ink-mute">
                  {truncatedWallet || "Wallet linked"}
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-ink-faint">
                  {identity.payoutAddress}
                </p>
              </div>
            </div>
          ) : github ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-mist-line p-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Avatar
                  src={github.avatarUrl || `https://github.com/${github.login}.png`}
                  name={github.displayName}
                  size="md"
                  alt={`@${github.login}`}
                />
                <div>
                  <p className="font-semibold text-ink dark:text-white">@{github.login}</p>
                  <p className="text-[12px] text-ink-mute">Finish wallet link in Connect</p>
                </div>
              </div>
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => openConnect({ step: "wallet" })}
              >
                Link payout wallet
              </Pressable>
            </div>
          ) : (
            <p className="text-[13px] text-ink-mute">Not connected yet.</p>
          )}

          <p className="text-[12px] text-ink-mute">
            Manage agent tags and the Dev agent switch on{" "}
            <Link href="/worker/profile" className="font-semibold text-ink underline dark:text-white">
              Profile
            </Link>
            .
          </p>
        </section>
      </div>
    </PageEnter>
  );
}
