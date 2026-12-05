"use client";

import { useCallback, useEffect, useState } from "react";
import type { MockNotification } from "@/lib/mock/data";

/**
 * Polls live desk notifications from Postgres.
 * Inputs: audience + optional pollMs. Outputs: notes + reload.
 */
export function useLiveNotifications(
  audience: "organiser" | "worker" | null,
  pollMs = 5000,
) {
  const [notifications, setNotifications] = useState<MockNotification[]>([]);
  const [loading, setLoading] = useState(Boolean(audience));
  const [source, setSource] = useState<"live" | "unavailable">("unavailable");

  const reload = useCallback(async () => {
    if (!audience) {
      setNotifications([]);
      setSource("unavailable");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/notifications?audience=${encodeURIComponent(audience)}`,
        { cache: "no-store" },
      );
      const data = (await res.json()) as {
        notifications?: MockNotification[];
        source?: string;
        error?: string;
      };
      if (!res.ok) {
        setSource("unavailable");
        return;
      }
      setNotifications(data.notifications ?? []);
      setSource(data.source === "live" ? "live" : "unavailable");
    } catch {
      setSource("unavailable");
    } finally {
      setLoading(false);
    }
  }, [audience]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!audience || !pollMs || pollMs < 1000) return;
    const id = window.setInterval(() => {
      void reload();
    }, pollMs);
    return () => window.clearInterval(id);
  }, [audience, pollMs, reload]);

  return { notifications, loading, source, reload };
}
