"use client";

import type { ReactNode } from "react";
import { ConnectIdentityProvider } from "@/components/identity/connect-identity-context";
import { ConnectIdentityModal } from "@/components/identity/connect-identity-modal";
import type { GithubConnectRole } from "@/lib/github/connect-client";

/**
 * Connect identity modal for a desk (organiser or worker).
 * Inputs: role, children. Output: provider tree with modal. Errors: none.
 */
export function ConnectIdentityRoot({
  role,
  children,
}: {
  role: GithubConnectRole;
  children: ReactNode;
}) {
  return (
    <ConnectIdentityProvider role={role}>
      {children}
      <ConnectIdentityModal />
    </ConnectIdentityProvider>
  );
}
