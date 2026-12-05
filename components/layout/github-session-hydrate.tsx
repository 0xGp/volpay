"use client";

import { useEffect, useRef } from "react";
import { fetchGithubMe } from "@/lib/github/connect-client";
import {
  connectOrganiserGithub,
  connectWorkerGithub,
  type ConnectedGithubProfile,
} from "@/lib/mock/session-store";

/**
 * On mount, loads /api/github/me and mirrors the Connect cookie into the mock session
 * so nav / desks show the live GitHub login + avatar.
 */
export function GithubSessionHydrate() {
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void (async () => {
      try {
        const me = await fetchGithubMe();
        if (!me.session) return;
        const profile: ConnectedGithubProfile = {
          login: me.session.login,
          displayName: me.session.displayName || me.session.login,
          avatarUrl:
            me.session.avatarUrl ||
            `https://github.com/${me.session.login}.png`,
        };

        if (me.session.role === "worker") {
          connectWorkerGithub(profile);
        } else {
          connectOrganiserGithub(profile);
        }
      } catch {
        // Ignore — desks keep mock until Connect.
      }
    })();
  }, []);

  return null;
}
