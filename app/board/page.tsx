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
  BOARD_FILTER_OPTIONS,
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
 * Read-only — filter keeps multi-column masonry pins (not a single lane).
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
  const filterLabel =
    BOARD_FILTER_OPTIONS.find((o) => o.id === boardFilter)?.label ?? "All";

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
              <>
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
                {columns.map((column) => {
                  const items = visible.filter((task) => task.status === column.id);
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
                            <p className="text-[12px] text-ink-mute">No tasks yet.</p>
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
              </>
            ) : (
              <>
                <MasonryPin>
                  <section className="surface p-4">
                    <p className="label-caps">Filtered</p>
                    <h2 className="mt-0.5 font-display text-title font-semibold text-ink dark:text-white">
                      {filterLabel}
                    </h2>
                    <div className="mt-3">
                      <Chip tone={filteredTasks.length ? "info" : "neutral"}>
                        {filteredTasks.length}{" "}
                        {filteredTasks.length === 1 ? "task" : "tasks"}
                      </Chip>
                    </div>
                  </section>
                </MasonryPin>
                {filteredTasks.map((item) => (
                  <MasonryPin key={item.id}>
                    <div className="border border-mist-line bg-white dark:border-white/10 dark:bg-[#111827]">
                      <TaskCard
                        task={item}
                        compact
                        className="border-0 bg-transparent dark:bg-transparent"
                      />
                    </div>
                  </MasonryPin>
                ))}
                {filteredTasks.length === 0 ? (
                  <MasonryPin>
                    <p className="surface px-4 py-5 text-[13px] text-ink-mute">
                      No {filterLabel.toLowerCase()} tasks right now.
                    </p>
                  </MasonryPin>
                ) : null}
              </>
            )}
          </Masonry>
        </>
      )}
    </PageEnter>
  );
}
