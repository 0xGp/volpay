import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { MOCK_ORGANISER } from "@/lib/mock/data";

const nav = [{ href: "/board", label: "Public board" }];

/**
 * Guest / public eye chrome — read-only task board, no claim actions.
 */
export default function BoardLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="Guest" ens={MOCK_ORGANISER.ens} nav={nav}>
      {children}
    </AppShell>
  );
}
