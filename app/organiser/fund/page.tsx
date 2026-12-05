"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { Chip, DataRow } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { SwapModal } from "@/components/ui/swap-modal";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { mockLastSwap } from "@/lib/mock/data";

/**
 * Organiser Wallet — two columns: Uniswap fund swap | Bloxchain destination + last tx.
 * Simulate opens a blurred modal with ETH ↔ USDC motion, then a success toast.
 */
export default function OrganiserWalletFundPage() {
  const [swapOpen, setSwapOpen] = useState(false);
  const { toasts, notify } = useToasts();

  /**
   * Closes the modal and announces a successful mock fund into BasicAccount.
   */
  const finishSwap = useCallback(() => {
    setSwapOpen(false);
    notify(
      "success",
      "Swap successful — MockUSDC funded into Bloxchain BasicAccount.",
    );
  }, [notify]);

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <SwapModal
        open={swapOpen}
        amountIn={mockLastSwap.amountIn}
        amountOut={mockLastSwap.amountOut}
        onClose={() => setSwapOpen(false)}
        onComplete={finishSwap}
      />

      <PageHeader
        eyebrow="Wallet · Uniswap · Sepolia"
        title="Wallet"
        description="Swap on Uniswap to fund the treasury. Payouts to workers still go through Bloxchain allowlist + ENS."
      />

      <div data-enter className="grid gap-4 lg:grid-cols-2">
        <section className="surface flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-ink dark:text-white">
              Uniswap fund
            </h2>
            <Chip tone="info">Sepolia</Chip>
          </div>
          <p className="text-sm text-ink-mute">
            Convert ETH (or token A) into the payout token. You sign the swap; output lands in the
            Bloxchain account — not in a worker wallet.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="label-caps">From</span>
              <input defaultValue="0.40 ETH" readOnly className="input-field" />
            </label>
            <label className="block space-y-1.5">
              <span className="label-caps">To</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                  <UsdcMark size={18} title="MockUSDC" />
                </span>
                <input
                  defaultValue="820 MockUSDC"
                  readOnly
                  className="input-field pl-10"
                />
              </div>
            </label>
          </div>

          <Pressable
            type="button"
            className="btn-primary w-full"
            onClick={() => setSwapOpen(true)}
          >
            Simulate swap (mock)
          </Pressable>

          <p className="text-[12px] text-ink-faint">
            Prize path: Uniswap = fund rail only (ADR 009). Does not set who gets paid.
          </p>
        </section>

        <section className="surface flex flex-col gap-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink dark:text-white">
              Why Bloxchain account?
            </h2>
            <p className="mt-2 text-sm text-ink-mute">
              The swap <span className="font-medium text-ink dark:text-white">recipient</span> is
              the governed BasicAccount. That is the treasury the payout agent may request from.
              Workers are paid later only if they are on the allowlist and ENS resolves.
            </p>
          </div>

          <ol className="space-y-2 text-sm text-ink-mute">
            <li className="border border-mist-line px-3 py-2 dark:border-white/10">
              <span className="font-mono text-[11px] text-ink-faint">1</span>{" "}
              Uniswap converts → MockUSDC into BasicAccount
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

          <div className="rounded-card bg-mist-inset px-4 py-3">
            <p className="label-caps">Swap destination</p>
            <p className="mt-1 font-mono text-[12px] text-ink dark:text-white">
              {mockLastSwap.destination}
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-ink dark:text-white">
              Last swap
            </h3>
            <dl className="mt-3 grid gap-3 text-body">
              <DataRow className="flex justify-between gap-4">
                <dt className="text-ink-mute">Pair</dt>
                <dd className="font-medium">{mockLastSwap.pair}</dd>
              </DataRow>
              <DataRow className="flex justify-between gap-4">
                <dt className="text-ink-mute">In / out</dt>
                <dd className="font-medium">
                  {mockLastSwap.amountIn} → {mockLastSwap.amountOut}
                </dd>
              </DataRow>
              <DataRow className="flex flex-col gap-1">
                <dt className="text-ink-mute">Tx</dt>
                <dd className="break-all font-mono text-[12px] text-ink-mute dark:text-slate-300">
                  {mockLastSwap.txHash}
                </dd>
              </DataRow>
            </dl>
          </div>

          <Link href="/organiser/payouts" className="btn-primary w-full">
            View payouts (allow / block)
          </Link>
        </section>
      </div>
    </PageEnter>
  );
}
