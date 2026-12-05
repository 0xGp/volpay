import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { MOCK_WORKER } from "@/lib/mock/data";

const nav = [
  { href: "/worker", label: "Bounties" },
  { href: "/worker/submit", label: "Submit" },
  { href: "/worker/payouts", label: "Payouts" },
  { href: "/worker/settings", label: "GitHub & wallet" },
];

/**
 * Worker dashboard chrome.
 */
export default function WorkerLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="Worker" ens={MOCK_WORKER.ens} nav={nav}>
      {children}
    </AppShell>
  );
}
