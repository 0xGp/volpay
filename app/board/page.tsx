"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { BoardStatusFilter } from "@/components/ui/board-status-filter";
import { Chip } from "@/components/ui/chip";
import { Masonry, MasonryPin } from "@/components/ui/masonry";
import {
  CardGridSkeleton,
  StatRowSkeleton,
} from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { TaskCard } from "@/components/ui/task-card";
import { IconBoard } from "@/components/ui/icons";
import {
  countBoardFilters,
  filterBoardTasks,
  type BoardFilterId,
} from "@/lib/market/board-filter";
import { MOCK_CONNECTED_GITHUB } from "@/lib/mock/data";
import { useLiveTasks } from "@/lib/live/use-live-tasks";

const columns = [
  { id: "open", label: "Open", filterId: "open" as const },
  { id: "submitted", label: "Submitted", filterId: "submitted" as const },
  { id: "reviewing", label: "Review", filterId: "review" as const },
  { id: "paid", label: "Paid", filterId: "paid" as const },
] as const;

/**
 * Public guest board: live Postgres tasks shared with organiser/worker.
 * Read-only — no assign, bid, claim, or proof submit. Filter by status.
 */
export default function PublicBoardPage() {
  const { tasks, loading, source } = useLiveTasks(10000);
  const [boardFilter, setBoardFilter] = useState<BoardFilterId>("all");
  const visible = tasks.filter((t) => t.status !== "blocked" && t.status !== "rejected");
  const open = visible.filter((t) => t.status === "open").length;
  const paid = visible.filter((t) => t.status === "paid").length;
  const filterCounts = useMemo(() => countBoardFilters(visible), [visible]);
  const filteredTasks = useMemo(
    () => filterBoardTasks(visible, boardFilter),
    [visible, boardFilter],
  );
  const visibleColumns = useMemo(() => {
    if (boardFilter === "all") return [...columns];
    if (boardFilter === "working" || boardFilter === "claims") {
      return [{ id: boardFilter, label: boardFilter === "working" ? "Working" : "Claims", filterId: boardFilter }];
    }
    return columns.filter((c) => c.filterId === boardFilter);
  }, [boardFilter]);

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Public eye"
        title="Live market board"
        description={`${MOCK_CONNECTED_GITHUB.org} · source ${source}${loading ? " · loading…" : ` · ${visible.length} tasks`}. Guest view — listed market bounties and assigned ENS payees.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/organiser" className="btn-ghost">
              Organiser
            </Link>
            <Link href="/worker" className="btn-primary">
              Worker desk
            </Link>
          </div>
        }
      />

      {loading ? (
        <>
          <StatRowSkeleton />
          <CardGridSkeleton cards={6} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Open"
              value={String(open)}
              hint="awaiting proof"
              tone="sky"
              icon={<IconBoard className="h-3.5 w-3.5" />}
            />
            <StatCard label="Paid" value={String(paid)} hint="settled" tone="lilac" />
            <StatCard
              label="Visibility"
              value="Public"
              hint="read-only · ENSv2 payees"
              tone="white"
            />
          </div>

          <BoardStatusFilter
            value={boardFilter}
            counts={filterCounts}
            onChange={setBoardFilter}
          />

          <Masonry>
            {boardFilter === "all" ? (
              <MasonryPin>
                <div className="surface p-4">
                  <p className="label-caps">Guest</p>
                  <p className="mt-1 text-[13px] text-ink dark:text-white">
                    Live DB board · GitHub profile on cards · payout via ENSv2
                  </p>
                  <div className="mt-3">
                    <Chip tone={source === "live" ? "info" : "neutral"}>
                      {source === "live" ? "Live" : "Unavailable"}
                    </Chip>
                  </div>
                </div>
              </MasonryPin>
            ) : null}
            {visibleColumns.map((column) => {
              const items =
                column.id === "working" || column.id === "claims"
                  ? filteredTasks
                  : filteredTasks.filter((task) => task.status === column.id);
              return (
                <MasonryPin key={column.id}>
                  <div className="surface p-4">
                    <div className="mb-4 flex items-center justify-between gap-2 border-b border-mist-line pb-3 dark:border-white/10">
                      <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                        {column.label}
                      </h2>
                      <Chip>
                        {items.length} {items.length === 1 ? "task" : "tasks"}
                      </Chip>
                    </div>
                    <div className="space-y-3">
                      {items.length === 0 ? (
                        <p className="text-[12px] text-ink-mute">No tasks in this filter.</p>
                      ) : (
                        items.map((item) => (
                          <TaskCard key={item.id} task={item} compact />
                        ))
                      )}
                    </div>
                  </div>
                </MasonryPin>
              );
            })}
          </Masonry>
        </>
      )}
    </PageEnter>
  );
}
