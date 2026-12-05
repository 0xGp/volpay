"use client";

import { useEffect, useRef } from "react";
import { fetchGithubMe } from "@/lib/github/connect-client";
import {
  connectOrganiserGithub,
  connectWorkerGithub,
  disconnectGithub,
  type ConnectedGithubProfile,
} from "@/lib/mock/session-store";

/**
 * On mount, loads /api/github/me and mirrors the Connect cookie into the desk session.
 * No cookie → disconnect chrome so logout stays logged out.
 */
export function GithubSessionHydrate() {
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void (async () => {
      try {
        const me = await fetchGithubMe();
        if (!me.session) {
          disconnectGithub("organiser");
          disconnectGithub("worker");
          return;
        }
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
        disconnectGithub("organiser");
        disconnectGithub("worker");
      }
    })();
  }, []);

  return null;
}
