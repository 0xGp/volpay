import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { MOCK_ORGANISER } from "@/lib/mock/data";

const nav = [
  { href: "/organiser", label: "Task board" },
  { href: "/organiser/tasks/new", label: "Create task" },
  { href: "/organiser/fund", label: "Fund treasury" },
  { href: "/organiser/payouts", label: "Payouts" },
  { href: "/organiser/ens", label: "ENS lookup" },
  { href: "/organiser/audit", label: "Audit log" },
  { href: "/organiser/settings", label: "Settings" },
];

/**
 * Organiser dashboard chrome.
 */
export default function OrganiserLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="Organiser" ens={MOCK_ORGANISER.ens} nav={nav}>
      {children}
    </AppShell>
  );
}
