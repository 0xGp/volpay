"use client";

import { useCallback, useEffect, useState } from "react";
import type { MockTask } from "@/lib/mock/data";

/**
 * Fetches the live task board from Postgres via /api/tasks.
 * Inputs: optional pollMs. Outputs: tasks + loading/error + reload.
 */
export function useLiveTasks(pollMs = 0) {
  const [tasks, setTasks] = useState<MockTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"live" | "unavailable">("unavailable");

  const reload = useCallback(async (opts?: { showLoading?: boolean }) => {
    if (opts?.showLoading) setLoading(true);
    try {
      const res = await fetch("/api/tasks", { cache: "no-store" });
      const data = (await res.json()) as {
        tasks?: MockTask[];
        source?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load tasks");
        setSource("unavailable");
        setTasks([]);
        return;
      }
      setTasks(data.tasks ?? []);
      setSource(data.source === "live" ? "live" : "unavailable");
      setError(null);
    } catch {
      setError("Failed to load tasks");
      setSource("unavailable");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!pollMs || pollMs < 1000) return;
    const id = window.setInterval(() => {
      void reload();
    }, pollMs);
    return () => window.clearInterval(id);
  }, [pollMs, reload]);

  return { tasks, loading, error, source, reload };
}
