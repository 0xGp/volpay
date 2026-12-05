"use client";

import { useMemo, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Avatar } from "@/components/ui/avatar";
import { mockEns } from "@/lib/mock/data";

/**
 * ENS lookup — mock resolve to address + agent text records.
 */
export default function EnsLookupPage() {
  const [query, setQuery] = useState("payout.volpay.eth");
  const match = useMemo(
    () => mockEns.find((r) => r.name === query.trim().toLowerCase()) ?? null,
    [query],
  );

  return (
    <PageEnter className="mx-auto max-w-2xl space-y-6">
      <div data-enter>
        <h1 className="font-display text-3xl font-semibold tracking-tight dark:text-white">
          ENS lookup
        </h1>
        <p className="mt-2 text-ink-mute dark:text-slate-400">
          Live demo will resolve on Sepolia — mock records for UI now.
        </p>
      </div>

      <div data-enter className="surface space-y-4 p-6">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
            Name
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            list="ens-suggestions"
            className="focus-ring w-full rounded-xl border border-mist-line bg-white px-3 py-2.5 font-mono text-sm dark:border-[#1e2a3f] dark:bg-[#0c1322]"
          />
          <datalist id="ens-suggestions">
            {mockEns.map((r) => (
              <option key={r.name} value={r.name} />
            ))}
          </datalist>
        </label>

        {match ? (
          <div className="space-y-3 rounded-xl border border-mist-line bg-mist/60 p-4 dark:border-[#1e2a3f] dark:bg-[#0c1322]">
            <div className="flex items-center gap-3">
              <Avatar
                src={match.avatar}
                name={match.githubLogin ? `@${match.githubLogin}` : match.displayName}
                size="lg"
                alt={`${match.name} avatar`}
              />
              <div>
                <p className="font-display text-title font-semibold text-ink dark:text-white">
                  {match.githubLogin ? `@${match.githubLogin}` : match.displayName}
                </p>
                <p className="font-mono text-[12px] text-ink-mute">ENSv2 payee · {match.name}</p>
              </div>
            </div>
            {match.personalEns ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-ink-mute">
                  Personal / legacy ENS
                </p>
                <p className="mt-1 font-mono text-sm dark:text-white">{match.personalEns}</p>
                <p className="mt-1 text-[11px] text-ink-mute">Display only — not the payee</p>
              </div>
            ) : null}
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-mute">Address</p>
              <p className="mt-1 break-all font-mono text-sm dark:text-white">{match.address}</p>
            </div>
            {match.agentContext ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-ink-mute">agent-context</p>
                <p className="mt-1 text-sm dark:text-slate-200">{match.agentContext}</p>
              </div>
            ) : null}
            {match.agentEndpointWeb ? (
              <div>
                <p className="text-xs uppercase tracking-wide text-ink-mute">
                  agent-endpoint[web]
                </p>
                <p className="mt-1 font-mono text-sm text-sky-deep dark:text-sky-soft">
                  {match.agentEndpointWeb}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-status-waiting">No mock record for that name.</p>
        )}
      </div>
    </PageEnter>
  );
}
