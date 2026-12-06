"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ConnectIdentityRoot } from "@/components/identity/connect-identity-root";

const nav = [
  { href: "/worker", label: "Bounties" },
  { href: "/worker/claims", label: "Claims" },
  { href: "/worker/profile", label: "Profile" },
  { href: "/worker/submit", label: "Submit" },
  { href: "/worker/payouts", label: "Payouts" },
  { href: "/worker/settings", label: "GitHub & wallet" },
];

/**
 * Worker dashboard chrome with Connect (GitHub → wallet → link payout address).
 * Profile chrome shows truncated wallet only — not `{login}.volpay.eth`.
 */
export default function WorkerLayout({ children }: { children: ReactNode }) {
  return (
    <ConnectIdentityRoot role="worker">
      <AppShell role="Worker" ens="worker" nav={nav}>
        {children}
      </AppShell>
    </ConnectIdentityRoot>
  );
}
