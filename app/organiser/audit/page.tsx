import { PageEnter } from "@/components/motion/page-enter";
import { PageHeader } from "@/components/ui/page-header";
import { Chip } from "@/components/ui/chip";
import { DataTableShell, Td, Th, Tr } from "@/components/ui/data-table";
import { KindPill } from "@/components/ui/status-badge";
import { mockAudit } from "@/lib/mock/data";

/**
 * Audit log as a clean pill-status table.
 */
export default function AuditLogPage() {
  return (
    <PageEnter className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Proof facts, AI verdicts, swaps, and payout decisions in one place."
        actions={<Chip tone="neutral">{mockAudit.length} events</Chip>}
      />

      <DataTableShell>
        <thead>
          <tr>
            <Th>When</Th>
            <Th>Kind</Th>
            <Th>Detail</Th>
            <Th>Task</Th>
          </tr>
        </thead>
        <tbody>
          {mockAudit.map((entry) => (
            <Tr key={entry.id}>
              <Td className="whitespace-nowrap text-[13px] text-ink-mute">
                {new Date(entry.at).toLocaleString()}
              </Td>
              <Td>
                <KindPill kind={entry.kind} />
              </Td>
              <Td>
                <p className="max-w-xl text-[13px] text-ink dark:text-slate-200">{entry.detail}</p>
              </Td>
              <Td className="font-mono text-[12px] text-ink-mute">
                {entry.taskId ?? "—"}
              </Td>
            </Tr>
          ))}
        </tbody>
      </DataTableShell>
    </PageEnter>
  );
}
