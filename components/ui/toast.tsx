"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TxHashText } from "@/components/ui/tx-hash-text";

export type ToastTone = "success" | "error";

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  message: string;
}

/**
 * Holds short-lived success and error toasts for one screen.
 * Output: the current list and a notify function.
 * Errors: none. Timers are cleared when the caller unmounts.
 */
export function useToasts(): {
  toasts: ToastMessage[];
  notify: (tone: ToastTone, message: string) => void;
} {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  /**
   * Slides a toast in from the top left, then removes it.
   * Inputs: tone and the message the person should read.
   * Stable identity so effects depending on notify do not loop.
   */
  const notify = useCallback((tone: ToastTone, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((list) => [...list, { id, tone, message }]);
    const timer = window.setTimeout(() => {
      setToasts((list) => list.filter((item) => item.id !== id));
    }, 4200);
    timers.current.push(timer);
  }, []);

  return { toasts, notify };
}

/**
 * Renders toasts on the document body so page motion cannot trap them.
 * Inputs: toast list from useToasts.
 * Output: a top-left stack, or nothing before the page has mounted.
 */
export function ToastViewport(props: { toasts: ToastMessage[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || props.toasts.length === 0) return null;

  return createPortal(
    <div className="pointer-events-none fixed left-4 top-4 z-[400] flex w-[min(100vw-2rem,360px)] flex-col gap-2">
      {props.toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === "success" ? "status" : "alert"}
          className="toast-slide pointer-events-auto flex items-start gap-3 rounded-card bg-white-100 px-4 py-3 text-ink shadow-[0_16px_40px_-18px_rgba(15,23,42,0.45)]"
        >
          <ToastTonePill tone={toast.tone} />
          <p className="pt-0.5 text-sm leading-snug">
            <TxHashText text={toast.message} />
          </p>
        </div>
      ))}
    </div>,
    document.body,
  );
}

/**
 * Solid label on a toast so success and error read at a glance.
 * Inputs: tone.
 * Output: a small pill.
 */
function ToastTonePill(props: { tone: ToastTone }) {
  const label = props.tone === "success" ? "Success" : "Error";
  const toneClass =
    props.tone === "success"
      ? "bg-[#DCFCE7] text-[#15803D]"
      : "bg-[#FCE8E6] text-[#C5221F]";
  return (
    <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${toneClass}`}>
      {label}
    </span>
  );
}
