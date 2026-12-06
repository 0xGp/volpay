"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { UsdcMark } from "@/components/brand/usdc-mark";
import { Pressable } from "@/components/motion/pressable";

export interface WalletSendProps {
  /** Available Sepolia USDC balance ($1 = 1 token). */
  balanceUsd: number;
  /** Token label shown next to the mark. */
  tokenLabel?: string;
  /** Optional compact layout for popovers. */
  compact?: boolean;
  /** Called after a successful mock send with the amount. */
  onSent?: (amountUsd: number, to: string) => void;
  /** Surface toast / parent feedback. */
  onError?: (message: string) => void;
  /** Surface success feedback. */
  onSuccess?: (message: string) => void;
}

/**
 * Live USDC balance chip + Send funds control (UI-first send).
 * Inputs: balance and optional callbacks.
 * Output: send form that validates amount/to and reports success.
 * Errors: returned via onError (empty fields, over-balance).
 */
export function WalletSend(props: WalletSendProps) {
  const {
    balanceUsd,
    tokenLabel = "USDC",
    compact = false,
    onSent,
    onError,
    onSuccess,
  } = props;
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [remaining, setRemaining] = useState(balanceUsd);

  useEffect(() => {
    setRemaining(balanceUsd);
  }, [balanceUsd]);

  /**
   * Validates and applies a mock USDC send against local remaining balance.
   */
  function submitSend() {
    const value = Number(amount);
    const dest = to.trim();
    if (!dest) {
      onError?.("Enter an ENS name or address to send to.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      onError?.("Enter a positive USDC amount.");
      return;
    }
    if (value > remaining) {
      onError?.(
        `Not enough ${tokenLabel}. Balance ${remaining.toLocaleString("en-US", { maximumFractionDigits: 2 })}.`,
      );
      return;
    }
    setRemaining((prev) => Math.round((prev - value) * 100) / 100);
    setAmount("");
    setTo("");
    setOpen(false);
    onSent?.(value, dest);
    onSuccess?.(
      `Sent ${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${tokenLabel} → ${dest}`,
    );
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div
        className={`flex items-center justify-between gap-3 rounded-card bg-mist-inset ${
          compact ? "px-3 py-2.5" : "px-4 py-3"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <UsdcMark size={compact ? 32 : 36} title={tokenLabel} />
          <div className="min-w-0">
            <p
              className={`font-display font-semibold tabular-nums text-ink ${
                compact ? "text-title" : "text-metric"
              }`}
            >
              {remaining.toLocaleString("en-US", {
                maximumFractionDigits: 2,
              })}
            </p>
            <p className="text-[12px] text-ink-mute">{tokenLabel}</p>
          </div>
        </div>
        <Pressable
          type="button"
          className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-[12px]"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
          Send
        </Pressable>
      </div>

      {open ? (
        <div className="space-y-3 rounded-card border border-mist-line bg-white px-3 py-3 dark:border-white/10 dark:bg-[#111827]">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
              Amount ({tokenLabel})
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <UsdcMark size={18} title={tokenLabel} />
              </span>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="input-field focus-ring pl-10 font-mono tabular-nums"
              />
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-mute">
              To (ENS or address)
            </span>
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="amaka-vol.volpay.eth"
              className="input-field focus-ring font-mono"
            />
          </label>
          <div className="flex gap-2">
            <Pressable
              type="button"
              className="btn-ghost flex-1"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Pressable>
            <Pressable
              type="button"
              className="btn-primary flex flex-1 items-center justify-center gap-1.5"
              onClick={submitSend}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              Send {tokenLabel}
            </Pressable>
          </div>
        </div>
      ) : null}
    </div>
  );
}
