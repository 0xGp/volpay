"use client";

import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { useTheme } from "@/components/theme/theme-provider";
import { Chip, PillLink } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { MOCK_CONNECTED_GITHUB, MOCK_ORGANISER } from "@/lib/mock/data";

/**
 * Organiser settings in the left-aligned three-column board.
 * Inputs: none. Theme comes from the theme provider.
 * Output: appearance, identity, GitHub, and demo cards.
 * Errors: none.
 */
export default function OrganiserSettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Organiser"
        title="Settings"
        description="Dashboard preferences. No secrets stored in the browser for the demo."
      />

      <div data-layout="settings-board" className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section data-enter className="surface space-y-4 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Appearance
            </h2>
            <div className="flex flex-wrap gap-2">
              {(["light", "dark"] as const).map((mode) => (
                <Pressable
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`rounded-full border px-4 py-1.5 text-[12px] font-semibold capitalize ${
                    theme === mode
                      ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink"
                      : "border-mist-line bg-white-100 text-ink dark:border-white/15 dark:bg-[#111827] dark:text-white"
                  }`}
                >
                  {mode}
                </Pressable>
              ))}
            </div>
          </section>

        <section data-enter className="surface space-y-3 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Identity
            </h2>
            <p className="text-[13px] text-ink-mute">Organiser</p>
            <p className="font-medium text-ink dark:text-white">{MOCK_ORGANISER.name}</p>
            <p className="font-mono text-[13px] text-ink dark:text-white">{MOCK_ORGANISER.ens}</p>
            <p className="text-[12px] text-ink-mute">
              Role: {MOCK_ORGANISER.role} on the Bloxchain account
            </p>
            <PillLink href="/organiser/payouts">Payments table</PillLink>
          </section>

        <section data-enter className="surface space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                GitHub
              </h2>
              <Chip tone="info">Connected</Chip>
            </div>
            <p className="text-[13px] text-ink-mute">
              Org bounties bind to this repo. Workers submit a signed proof receipt for an assigned
              ENS.
            </p>
            <div className="space-y-2 text-[13px]">
              <GithubRow label="Organisation" value={MOCK_CONNECTED_GITHUB.org} />
              <GithubRow label="Default repo" value={MOCK_CONNECTED_GITHUB.repo} />
              <GithubRow label="Default branch" value={MOCK_CONNECTED_GITHUB.defaultBranch} />
              <GithubRow
                label="Connected at"
                value={new Date(MOCK_CONNECTED_GITHUB.connectedAt).toLocaleString()}
                mono={false}
              />
            </div>
            <p className="text-[12px] text-ink-mute">
              Mock fixture only. Live GitHub OAuth is out of MVP.
            </p>
            <button type="button" className="btn-ghost w-full opacity-50" disabled>
              Disconnect (disabled in demo)
            </button>
          </section>

        <section data-enter className="surface space-y-3 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Demo data
            </h2>
            <p className="text-[13px] text-ink-mute">
              The desk reads <code className="font-mono text-[12px]">lib/mock/data.ts</code> and
              checks receipts in{" "}
              <code className="font-mono text-[12px]">lib/mock/verify-proof.ts</code>.
            </p>
          </section>
      </div>
    </PageEnter>
  );
}

/**
 * One GitHub connection fact on the organiser settings card.
 * Inputs: label, value, and whether the value is monospaced.
 * Output: a bordered key/value row.
 * Errors: none.
 */
function GithubRow({
  label,
  value,
  mono = true,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3 border border-mist-line bg-white-100 px-3 py-2 dark:border-white/10 dark:bg-[#111827]">
      <span className="text-ink-mute">{label}</span>
      <span className={`font-medium text-ink dark:text-white ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
