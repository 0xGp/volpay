import { NextResponse } from "next/server";
import {
  GithubApiError,
  verifyGithubHardFacts,
  type GithubBoundTask,
  type GithubProofReceiptFields,
} from "@/lib/github";
import { verifyGithubReceiptSignature } from "@/lib/mock/verify-proof";
import type { MockGithubProofReceipt } from "@/lib/mock/data";

interface VerifyBody {
  receipt: MockGithubProofReceipt;
  task: GithubBoundTask;
  forceFixture?: boolean;
}

/**
 * POST /api/github/verify
 * Body: { receipt, task, forceFixture? }
 * Runs signature (mock) + hard facts (fixture or live PAT).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VerifyBody;
    if (!body?.receipt || !body?.task) {
      return NextResponse.json(
        { error: "receipt and task are required" },
        { status: 400 },
      );
    }

    const receipt = body.receipt;
    const fields: GithubProofReceiptFields = {
      taskId: receipt.taskId,
      workerEns: receipt.workerEns,
      repo: receipt.repo,
      prNumber: receipt.prNumber,
      mergeCommitSha: receipt.mergeCommitSha,
      issue: receipt.issue,
    };

    if (receipt.taskId !== body.task.id) {
      return NextResponse.json(
        { error: "receipt.taskId does not match task.id" },
        { status: 400 },
      );
    }

    const signatureOk = verifyGithubReceiptSignature(receipt);
    const result = await verifyGithubHardFacts(fields, body.task, {
      forceFixture: body.forceFixture,
    });

    const hardFacts = [
      { label: "Worker signature valid", ok: signatureOk },
      ...result.hardFacts,
    ];

    return NextResponse.json({
      signatureOk,
      hardFacts,
      allHardFactsPass: hardFacts.every((f) => f.ok),
      source: result.source,
      snapshot: result.snapshot,
    });
  } catch (err) {
    if (err instanceof GithubApiError) {
      return NextResponse.json(
        { error: "GitHub upstream error", status: err.status },
        { status: 502 },
      );
    }
    console.error(
      "[api/github/verify] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Verify failed" }, { status: 500 });
  }
}
