"use client";

import { PageEnter } from "@/components/motion/page-enter";
import { Pressable } from "@/components/motion/pressable";
import { Avatar } from "@/components/ui/avatar";
import { Chip, PillLink } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { ToastViewport, useToasts } from "@/components/ui/toast";
import { WalletSend } from "@/components/ui/wallet-send";
import { useTheme } from "@/components/theme/theme-provider";
import { startGithubOAuthOrMock } from "@/lib/github/connect-client";
import { getEnsProfile, MOCK_WORKER, MOCK_WORKER_WALLET } from "@/lib/mock/data";
import { connectWorkerGithub, useMockSession } from "@/lib/mock/session-store";

/**
 * Worker settings in the left-aligned three-column board.
 * Profile is GitHub. Payouts settle to the assigned ENSv2 name.
 * Inputs: none.
 * Output: GitHub, ENS, wallet, and appearance cards.
 * Errors: none.
 */
export default function WorkerSettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toasts, notify } = useToasts();
  const session = useMockSession();
  const githubConnected = session.workerGithubConnected;
  const gh = session.workerGithub;
  const githubLogin = gh?.login ?? MOCK_WORKER.github.login;
  const githubName = gh?.displayName ?? MOCK_WORKER.name;
  const profile = getEnsProfile(MOCK_WORKER.ens);
  const githubAvatar =
    gh?.avatarUrl || `https://github.com/${githubLogin}.png` || profile?.avatar;

  return (
    <PageEnter className="space-y-6">
      <ToastViewport toasts={toasts} />
      <PageHeader
        eyebrow="Dev desk"
        title="Settings"
        description="Profile is GitHub. Payouts always settle to your assigned ENSv2 name."
      />

      <div data-layout="settings-board" className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <section data-enter className="surface space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-title font-semibold text-ink dark:text-white">
                GitHub profile
              </h2>
              <Chip tone={githubConnected ? "info" : "neutral"}>
                {githubConnected ? "Connected" : "Not connected"}
              </Chip>
            </div>
            <div className="flex items-center gap-3">
              <Avatar
                src={githubAvatar}
                name={`@${githubLogin}`}
                size="lg"
                alt={`@${githubLogin}`}
              />
              <div>
                <p className="font-medium text-ink dark:text-white">@{githubLogin}</p>
                {githubName !== githubLogin ? (
                  <p className="text-[13px] text-ink-mute">{githubName}</p>
                ) : null}
                <p className="text-[12px] text-ink-mute">Shown on every assigned task card</p>
              </div>
            </div>
            {githubConnected ? null : (
              <Pressable
                type="button"
                className="btn-primary"
                onClick={() => {
                  void (async () => {
                    try {
                      const mode = await startGithubOAuthOrMock("worker");
                      if (mode === "mock") {
                        const n = connectWorkerGithub();
                        notify(
                          "success",
                          n > 0
                            ? `${n} assignment${n === 1 ? "" : "s"} delivered to the bell`
                            : "GitHub connected (mock — add OAuth env for live)",
                        );
                      }
                    } catch {
                      notify("error", "Could not start GitHub connect");
                    }
                  })();
                }}
              >
                Connect GitHub
              </Pressable>
            )}
          </section>

        <section data-enter className="surface space-y-3 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              ENS identity
            </h2>
            <DataLine label="Personal / legacy ENS" value={MOCK_WORKER.personalEns ?? "—"} />
            <DataLine label="Payout ENSv2 (assigned)" value={MOCK_WORKER.ens} />
            <p className="text-[12px] text-ink-mute">
              Tasks may show different titles. Money always resolves to the ENSv2 above.
            </p>
            <p className="break-all font-mono text-[12px] text-ink-mute">{MOCK_WORKER.address}</p>
          </section>

        <section data-enter className="surface space-y-3 p-5">
            <h2 className="font-display text-title font-semibold text-ink dark:text-white">
              Agent wallet
            </h2>
            <WalletSend
              balanceUsd={MOCK_WORKER_WALLET.balanceUsd}
              tokenLabel={MOCK_WORKER_WALLET.tokenLabel}
              onError={(message) => notify("error", message)}
              onSuccess={(message) => notify("success", message)}
            />
            <p className="text-[12px] text-ink-mute">
              {MOCK_WORKER_WALLET.allowlisted
                ? "Allowlisted on the Bloxchain treasury"
                : "Not allowlisted. Payouts will revert."}
            </p>
            <PillLink href="/worker/payouts">Payments table</PillLink>
          </section>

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
                      ? "border-black-100 bg-black-100 text-white-100"
                      : "border-mist-line bg-white-100 text-ink dark:border-white/15 dark:bg-[#111827] dark:text-white-100"
                  }`}
                >
                  {mode}
                </Pressable>
              ))}
            </div>
          </section>
      </div>
    </PageEnter>
  );
}

/**
 * Compact settings key/value row.
 * Inputs: label and value.
 * Output: a stacked label and monospaced value.
 * Errors: none.
 */
function DataLine(props: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">{props.label}</p>
      <p className="mt-1 font-mono text-[13px] text-ink dark:text-white">{props.value}</p>
    </div>
  );
}
