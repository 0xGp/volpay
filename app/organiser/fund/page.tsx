import { PageEnter } from "@/components/motion/page-enter";
import { DataRow } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { mockLastSwap } from "@/lib/mock/data";

/**
 * Flat treasury funding panel.
 */
export default function FundTreasuryPage() {
  return (
    <PageEnter className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Uniswap · Sepolia"
        title="Fund treasury"
        description="Convert into the payout token held by the Bloxchain account. This does not choose the worker payee."
      />

      <div data-enter className="surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="label-caps">From</span>
            <input defaultValue="0.40 ETH" readOnly className="input-field" />
          </label>
          <label className="block space-y-1.5">
            <span className="label-caps">To</span>
            <input defaultValue="820 MockUSDC" readOnly className="input-field" />
          </label>
        </div>
        <p className="mt-4 text-body text-ink-mute">Destination: <span className="font-medium text-ink dark:text-white">{mockLastSwap.destination}</span></p>
        <button type="button" className="btn-primary mt-5 w-full">Simulate swap (mock)</button>
      </div>

      <div data-enter className="surface p-6">
        <h2 className="font-display text-h3 font-semibold text-ink dark:text-white">Last swap</h2>
        <dl className="mt-4 grid gap-3 text-body">
          <DataRow className="flex justify-between gap-4"><dt className="text-ink-mute">Pair</dt><dd className="font-medium">{mockLastSwap.pair}</dd></DataRow>
          <DataRow className="flex justify-between gap-4"><dt className="text-ink-mute">In / out</dt><dd className="font-medium">{mockLastSwap.amountIn} → {mockLastSwap.amountOut}</dd></DataRow>
          <DataRow className="flex flex-col gap-1"><dt className="text-ink-mute">Tx</dt><dd className="break-all font-mono text-[12px] text-ink-mute dark:text-slate-300">{mockLastSwap.txHash}</dd></DataRow>
        </dl>
      </div>
    </PageEnter>
  );
}
