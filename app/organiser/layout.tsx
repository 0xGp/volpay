"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConnectIdentityRoot } from "@/components/identity/connect-identity-root";
import { getOrgEnsParent } from "@/lib/github/org-ens";

const nav = [
  { href: "/organiser", label: "Task board" },
  { href: "/organiser/tasks/new", label: "Create task" },
  { href: "/organiser/fund", label: "Wallet" },
  { href: "/organiser/payouts", label: "Payouts" },
  { href: "/organiser/ens", label: "ENS lookup" },
  { href: "/organiser/audit", label: "Audit log" },
  { href: "/organiser/settings", label: "Settings" },
];

/**
 * Organiser dashboard chrome. ENS label comes from the live identity link.
 * Wraps the desk in Connect identity (one Connect → GitHub → wallet → ENS).
 */
export default function OrganiserLayout({ children }: { children: ReactNode }) {
  const [ens, setEns] = useState(`organiser.${getOrgEnsParent()}`);

  useEffect(() => {
    let cancelled = false;
    /**
     * Reloads navbar ENS from the live identity link.
     * Inputs: none. Output: updates ens state. Errors: keeps prior label.
     */
    async function refreshEns(): Promise<void> {
      try {
        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          identity?: { ensName?: string } | null;
          github?: { login?: string } | null;
        };
        if (cancelled) return;
        if (data.github?.login && data.identity?.ensName) {
          setEns(data.identity.ensName);
        } else if (data.github?.login) {
          setEns(`${data.github.login}.${getOrgEnsParent()}`);
        } else {
          setEns(`organiser.${getOrgEnsParent()}`);
        }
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
    <ConnectIdentityRoot role="organiser">
      <AppShell role="Organiser" ens={ens} nav={nav}>
        {children}
      </AppShell>
    </ConnectIdentityRoot>
  );
}
