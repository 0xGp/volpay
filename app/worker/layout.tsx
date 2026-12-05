"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConnectIdentityRoot } from "@/components/identity/connect-identity-root";
import { getOrgEnsParent, payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

const nav = [
  { href: "/worker", label: "Bounties" },
  { href: "/worker/submit", label: "Submit" },
  { href: "/worker/payouts", label: "Payouts" },
  { href: "/worker/settings", label: "GitHub & wallet" },
];

/**
 * Worker dashboard chrome with Connect (GitHub → wallet → link payout address).
 * ENS label is the org payee `{login}.{parent}` after link — no personal ENS required.
 */
export default function WorkerLayout({ children }: { children: ReactNode }) {
  const [ens, setEns] = useState(`worker.${getOrgEnsParent()}`);

  useEffect(() => {
    let cancelled = false;
    /**
     * Reloads navbar ENS from the linked worker identity.
     * Inputs: none. Output: updates ens. Errors: keeps prior label.
     */
    async function refreshEns(): Promise<void> {
      try {
        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          identity?: { ensName?: string; githubLogin?: string } | null;
          github?: { login?: string } | null;
        };
        if (cancelled) return;
        if (data.identity?.ensName) {
          setEns(data.identity.ensName);
          return;
        }
        const login = data.github?.login ?? data.identity?.githubLogin;
        if (login) {
          setEns(payeeEnsFromGithubLogin(login));
          return;
        }
        setEns(`worker.${getOrgEnsParent()}`);
      } catch {
        // keep default
      }
    }
    void refreshEns();
    function onIdentityUpdated() {
      void refreshEns();
    }
    window.addEventListener("volpay:identity-updated", onIdentityUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("volpay:identity-updated", onIdentityUpdated);
    };
  }, []);

  return (
    <ConnectIdentityRoot role="worker">
      <AppShell role="Worker" ens={ens} nav={nav}>
        {children}
      </AppShell>
    </ConnectIdentityRoot>
  );
}
