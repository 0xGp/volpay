"use client";

import { PageEnter } from "@/components/motion/page-enter";
import { OrganiserFundPanel } from "@/components/payout/organiser-fund-panel";
import { PageHeader } from "@/components/ui/page-header";

/**
 * Organiser Wallet — live Particle USDC + credited bounty fund.
 */
export default function OrganiserWalletFundPage() {
  return (
    <PageEnter className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow="Sepolia" title="Wallet" />
      <div data-enter className="surface p-5 sm:p-6">
        <OrganiserFundPanel />
      </div>
    </PageEnter>
  );
}
