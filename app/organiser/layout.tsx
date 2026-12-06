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
  /** Prefer linked wallet ENS; placeholder until Connect finishes. */
  const [ens, setEns] = useState(getOrgEnsParent());

  useEffect(() => {
    let cancelled = false;
    /**
     * Reloads navbar ENS from the live identity link (wallet ENS for organiser).
     * Inputs: none. Output: updates ens state. Errors: keeps prior label.
     */
    async function refreshEns(): Promise<void> {
      try {
        const res = await fetch("/api/identity/link", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          identity?: {
            ensName?: string;
            payoutAddress?: string | null;
          } | null;
          github?: { login?: string } | null;
        };
        if (cancelled) return;
        if (data.identity?.ensName) {
          setEns(data.identity.ensName);
          return;
        }
        if (data.identity?.payoutAddress) {
          const reverse = await fetch(
            `/api/ens/resolve?address=${encodeURIComponent(data.identity.payoutAddress)}`,
            { cache: "no-store" },
          );
          if (!cancelled && reverse.ok) {
            const body = (await reverse.json()) as { ensName?: string | null };
            if (body.ensName) {
              setEns(body.ensName);
              return;
            }
          }
        }
        if (data.github?.login) {
          setEns(`${data.github.login}.${getOrgEnsParent()}`);
        } else {
          setEns(getOrgEnsParent());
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
