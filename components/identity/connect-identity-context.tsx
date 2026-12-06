"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  readGithubCallbackParams,
  type GithubConnectRole,
} from "@/lib/github/connect-client";
import {
  connectOrganiserGithub,
  connectWorkerGithub,
} from "@/lib/mock/session-store";

export type ConnectModalStep =
  | "github"
  | "wallet"
  | "link"
  | "agent"
  | "done";

interface ConnectIdentityContextValue {
  open: boolean;
  step: ConnectModalStep;
  role: GithubConnectRole;
  /**
   * Opens the Connect identity modal.
   * Inputs: optional starting step. Output: none. Errors: none.
   */
  openConnect: (opts?: { step?: ConnectModalStep }) => void;
  /**
   * Closes the modal. Inputs: none. Output: none. Errors: none.
   */
  closeConnect: () => void;
  /**
   * Sets the active step inside an open modal.
   * Inputs: step. Output: none. Errors: none.
   */
  setStep: (step: ConnectModalStep) => void;
}

const ConnectIdentityContext =
  createContext<ConnectIdentityContextValue | null>(null);

/**
 * Provides one Connect button → multi-step identity modal for a desk role.
 * Also reopens the modal after GitHub OAuth when `?connect=1` is present.
 * Inputs: role, children. Output: provider + modal. Errors: none.
 */
export function ConnectIdentityProvider({
  role,
  children,
}: {
  role: GithubConnectRole;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<ConnectModalStep>("github");

  const openConnect = useCallback((opts?: { step?: ConnectModalStep }) => {
    setStep(opts?.step ?? "github");
    setOpen(true);
  }, []);

  const closeConnect = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const search = window.location.search.replace(/^\?/, "");
    const params = new URLSearchParams(search);
    const cb = readGithubCallbackParams(search);
    const loggedOut = params.get("loggedOut") === "1";

    if (!cb.connectModal && !cb.status && !loggedOut) return;

    const path = window.location.pathname;
    window.history.replaceState({}, "", path);

    if (cb.status === "connected" && cb.login) {
      const profile = {
        login: cb.login,
        displayName: cb.login,
        avatarUrl: `https://github.com/${cb.login}.png`,
      };
      if (role === "organiser") {
        connectOrganiserGithub(profile);
      } else {
        connectWorkerGithub(profile);
      }
    }

    if (cb.connectModal || cb.status === "connected") {
      // After OAuth, land on wallet (or done if already linked — modal resolves).
      setStep(cb.status === "error" ? "github" : "wallet");
      setOpen(true);
    }
  }, [role]);

  const value = useMemo(
    () => ({
      open,
      step,
      role,
      openConnect,
      closeConnect,
      setStep,
    }),
    [open, step, role, openConnect, closeConnect],
  );

  return (
    <ConnectIdentityContext.Provider value={value}>
      {children}
    </ConnectIdentityContext.Provider>
  );
}

/**
 * Hook for the Connect identity modal.
 * Inputs: none. Output: context. Errors: throws outside provider.
 */
export function useConnectIdentity(): ConnectIdentityContextValue {
  const ctx = useContext(ConnectIdentityContext);
  if (!ctx) {
    throw new Error("useConnectIdentity must be used within ConnectIdentityProvider");
  }
  return ctx;
}

/**
 * Optional hook when Connect may be unavailable (e.g. guest chrome).
 * Inputs: none. Output: context or null. Errors: none.
 */
export function useConnectIdentityOptional(): ConnectIdentityContextValue | null {
  return useContext(ConnectIdentityContext);
}
