import Link from "next/link";
import { notFound } from "next/navigation";
import { PageEnter } from "@/components/motion/page-enter";
import { Avatar } from "@/components/ui/avatar";
import { Chip, DataRow } from "@/components/ui/chip";
import { TaskStatusBadge, VerdictBadge } from "@/components/ui/status-badge";
import {
  getEnsProfile,
  getTask,
  mockProofs,
  profileLabelForEns,
} from "@/lib/mock/data";
import {
  verifyGithubProof,
  type HardFactResult,
} from "@/lib/mock/verify-proof";

/**
 * Builds the organiser “validation debate” gate from hard facts + AI.
 * @param hardFacts - layer-1 results
 * @param aiVerdict - layer-2 AI checklist
 * @returns whether auto-pay is allowed and a short reason
 */
function debateGate(
  hardFacts: HardFactResult[],
  aiVerdict: "pass" | "fail" | "unsure",
): { passed: boolean; summary: string } {
  const factsOk = hardFacts.every((f) => f.ok);
  if (!factsOk) {
    return { passed: false, summary: "Hard facts failed — no payout." };
  }
  switch (aiVerdict) {
    case "pass":
      return { passed: true, summary: "Hard facts + AI pass — eligible for auto-pay if listed." };
    case "fail":
      return { passed: false, summary: "AI failed checklist — reject or request rework." };
    case "unsure":
      return {
        passed: false,
        summary: "AI unsure — organiser must debate and approve or reject.",
      };
    default: {
      const _exhaustive: never = aiVerdict;
      return _exhaustive;
    }
  }
}

/**
 * Proof review: receipt + signature + hard facts + AI debate + ENSv2 payee.
 */
export default async function ProofReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const task = getTask(id);
  const proof = mockProofs[id];
  if (!task || !proof) notFound();

  const isGithub = task.proofType === "github_security_pr";
  const profile = getEnsProfile(task.workerEns);
  const githubLabel = profileLabelForEns(task.workerEns);

  let signatureOk: boolean | null = null;
  let hardFacts: HardFactResult[] = proof.hardFacts;

  if (isGithub && proof.receipt) {
    const live = verifyGithubProof(proof.receipt, task);
    signatureOk = live.signatureOk;
    hardFacts = live.hardFacts;
  }

  const gate = debateGate(hardFacts, proof.aiVerdict);

  switch (task.proofType) {
    case "github_security_pr":
    case "signed_check_in":
      break;
    default: {
      const _exhaustive: never = task.proofType;
      throw new Error(`Unhandled proof type: ${String(_exhaustive)}`);
    }
  }

  return (
    <PageEnter className="mx-auto max-w-5xl space-y-6">
      <div data-enter>
        <Link
          href="/organiser"
          className="text-body font-medium text-ink hover:underline dark:text-white"
        >
          ← Task board
        </Link>
        <h1 className="mt-3 font-display text-h1 font-semibold text-ink dark:text-white">
          Proof review
        </h1>
        <p className="mt-2 text-body text-ink-mute dark:text-slate-400">{task.title}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Avatar
            src={profile?.avatar}
            name={githubLabel}
            size="md"
            alt={`${githubLabel} avatar`}
          />
          <div>
            <p className="text-[13px] font-semibold text-ink dark:text-white">{githubLabel}</p>
            <p className="font-mono text-[11px] text-ink-faint">
              pay → {task.workerEns}
              {profile?.personalEns ? ` · personal ${profile.personalEns}` : ""}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <TaskStatusBadge status={task.status} />
          <VerdictBadge verdict={proof.aiVerdict} />
          <Chip tone={gate.passed ? "success" : "danger"}>
            Gate {gate.passed ? "passed" : "held"}
          </Chip>
          {signatureOk !== null ? (
            <Chip tone={signatureOk ? "info" : "danger"}>
              Signature {signatureOk ? "valid" : "invalid"}
            </Chip>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section data-enter className="surface p-5">
          <h2 className="font-display text-h3 font-semibold text-ink dark:text-white">
            {isGithub ? "Signed GitHub proof receipt" : "Submitted check-in proof"}
          </h2>

          {isGithub && proof.receipt ? (
            <pre className="mt-4 overflow-x-auto border border-mist-line p-4 font-mono text-[12px] dark:border-white/10">
              {JSON.stringify(proof.receipt, null, 2)}
            </pre>
          ) : (
            <div className="mt-4 border border-mist-line p-4 font-mono text-[12px] dark:border-white/10">
              {proof.payload}
            </div>
          )}

          <p className="mt-2 text-[12px] text-ink-mute">
            Submitted {new Date(proof.submittedAt).toLocaleString()}
          </p>

          {isGithub && proof.receipt ? (
            <>
              <h3 className="mt-6 font-medium text-ink dark:text-white">Signature</h3>
              <DataRow className="mt-3 flex items-center justify-between text-body">
                <span className="font-mono text-[12px]">{proof.receipt.signature}</span>
                <span
                  className={
                    signatureOk
                      ? "font-semibold text-[#15803D]"
                      : "font-semibold text-[#C5221F]"
                  }
                >
                  {signatureOk ? "Valid" : "Invalid"}
                </span>
              </DataRow>
            </>
          ) : null}

          <h3 className="mt-6 font-medium text-ink dark:text-white">Hard facts</h3>
          <div className="mt-3 space-y-2">
            {hardFacts.map((fact) => (
              <DataRow key={fact.label} className="flex items-center justify-between text-body">
                <span>{fact.label}</span>
                <span
                  className={
                    fact.ok ? "font-semibold text-[#15803D]" : "font-semibold text-[#C5221F]"
                  }
                >
                  {fact.ok ? "Pass" : "Fail"}
                </span>
              </DataRow>
            ))}
          </div>

          <h3 className="mt-6 font-medium text-ink dark:text-white">AI checklist verdict</h3>
          <div className="mt-2">
            <VerdictBadge verdict={proof.aiVerdict} />
          </div>
          <ul className="mt-3 space-y-2 text-body text-ink-mute dark:text-slate-300">
            {proof.aiReasons.map((reason) => (
              <li key={reason}>
                <DataRow>{reason}</DataRow>
              </li>
            ))}
          </ul>
        </section>

        <section data-enter className="surface space-y-4 p-5">
          <div>
            <p className="label-caps">Validation debate</p>
            <h2 className="mt-1 font-display text-h3 font-semibold text-ink dark:text-white">
              Did it pass the check?
            </h2>
            <p
              className={`mt-3 border px-3 py-3 text-[13px] ${
                gate.passed
                  ? "border-[#B7E8C6] bg-[#ECFDF5] text-[#15803D]"
                  : "border-[#F6C8C3] bg-[#FFF1EF] text-[#C5221F]"
              }`}
            >
              {gate.summary}
            </p>
          </div>

          <ol className="space-y-3 text-body text-ink-mute dark:text-slate-300">
            <li>
              <DataRow>
                1. Hard facts on{" "}
                {isGithub ? "signed receipt (merge SHA, binding, signature)" : "check-in"} —{" "}
                {hardFacts.every((f) => f.ok) ? "pass" : "fail"}.
              </DataRow>
            </li>
            <li>
              <DataRow>2. AI checklist — {proof.aiVerdict}.</DataRow>
            </li>
            <li>
              <DataRow>
                3. Resolve ENSv2 payee <span className="font-mono">{task.workerEns}</span> (not
                personal ENS).
              </DataRow>
            </li>
            <li>
              <DataRow>4. Bloxchain pays listed address or blocks unlisted.</DataRow>
            </li>
          </ol>

          <div className="grid gap-3">
            <button type="button" className="btn-primary w-full" disabled={!gate.passed && proof.aiVerdict === "fail"}>
              {gate.passed || proof.aiVerdict === "unsure"
                ? "Approve payout (mock)"
                : "Cannot approve — checks failed"}
            </button>
            <button type="button" className="btn-ghost w-full text-[#C5221F]">
              Reject proof
            </button>
          </div>
        </section>
      </div>
    </PageEnter>
  );
}
