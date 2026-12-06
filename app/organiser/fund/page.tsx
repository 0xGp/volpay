"use client";

import Link from "next/link";
import { PageEnter } from "@/components/motion/page-enter";
import { Chip, DataRow } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";

/**
 * Organiser Wallet — deposit into Bloxchain BasicAccount (no Uniswap).
 * Payouts still go through ENS resolve + allowlist.
 */
export default function OrganiserWalletFundPage() {
  const treasury =
    process.env.NEXT_PUBLIC_BLOXCHAIN_ACCOUNT_ADDRESS?.trim() ||
    "Deploy BasicAccount — see scripts/deploy-bloxchain-account.ts";

  return (
    <PageEnter className="space-y-6">
      <PageHeader
        eyebrow="Wallet · Sepolia"
        title="Wallet"
        description="Fund the Bloxchain treasury by direct deposit. Workers are paid later only via ENS + allowlist."
      />

      <div data-enter className="grid gap-4 lg:grid-cols-2">
        <section className="surface flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-ink dark:text-white">
              Treasury deposit
            </h2>
            <Chip tone="info">Sepolia</Chip>
          </div>
          <p className="text-sm text-ink-mute">
            Send Sepolia ETH or the payout ERC-20 to the governed BasicAccount. Uniswap fund
            rail is out of the demo target (ADR 009 superseded).
          </p>
          <div className="rounded-card bg-mist-inset px-4 py-3">
            <p className="label-caps">BasicAccount</p>
            <p className="mt-1 break-all font-mono text-[12px] text-ink dark:text-white">
              {treasury}
            </p>
          </div>
          <Link href="/organiser/payouts" className="btn-primary inline-flex justify-center">
            View payouts (allow / block)
          </Link>
        </section>

        <section className="surface flex flex-col gap-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink dark:text-white">
              Why Bloxchain account?
            </h2>
            <p className="mt-2 text-sm text-ink-mute">
              The governed account holds funds. The payout agent may only request; Owner /
              Broadcaster / Recovery stay separate. Workers are paid only if allowlisted and ENS
              resolves.
            </p>
          </div>
          <ol className="space-y-2 text-sm text-ink-mute">
            <li className="border border-mist-line px-3 py-2 dark:border-white/10">
              <span className="font-mono text-[11px] text-ink-faint">1</span> Deposit into
              BasicAccount
            </li>
            <li className="border border-mist-line px-3 py-2 dark:border-white/10">
              <span className="font-mono text-[11px] text-ink-faint">2</span> Worker proves work →
              AI verifies
            </li>
            <li className="border border-mist-line px-3 py-2 dark:border-white/10">
              <span className="font-mono text-[11px] text-ink-faint">3</span> Payout agent requests
              pay → Bloxchain allow / block
            </li>
          </ol>
          <DataRow>
            <p className="label-caps">Partner prizes</p>
            <p className="mt-1 text-sm font-semibold text-ink dark:text-white">
              ENS + ParticleCS
            </p>
          </DataRow>
        </section>
      </div>
    </PageEnter>
  );
}
