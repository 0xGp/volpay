import { NextResponse } from "next/server";
import { setAgentModes } from "@/lib/agents/modes";
import { isDatabaseConfigured } from "@/lib/db";
import { verifyGithubHardFacts } from "@/lib/github/hard-facts";
import type { AiVerdict, MockGithubProofReceipt } from "@/lib/mock/data";
import { createDeskNotification } from "@/lib/notifications/notifications";
import { getLiveProof, listLiveProofsByTask, submitLiveProof } from "@/lib/proofs/proofs";
import { getLiveTask } from "@/lib/tasks/tasks";

/**
 * GET /api/proofs?taskId= — one proof, or all proofs map when omitted.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  const taskId = new URL(request.url).searchParams.get("taskId");
  try {
    if (taskId) {
      const proof = await getLiveProof(taskId);
      return NextResponse.json({ source: "live", proof });
    }
    const proofs = await listLiveProofsByTask();
    return NextResponse.json({ source: "live", proofs });
  } catch (err) {
    console.error(
      "[api/proofs] get failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to load proofs" }, { status: 500 });
  }
}

/**
 * POST /api/proofs — submit signed receipt; runs live GitHub hard facts when possible.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }
  try {
    const body = (await request.json()) as {
      taskId?: string;
      proofType?: "github_security_pr" | "signed_check_in";
      receipt?: MockGithubProofReceipt;
      payload?: string;
      aiVerdict?: AiVerdict;
      aiReasons?: string[];
    };

    const taskId = body.taskId?.trim();
    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 });
    }
    const task = await getLiveTask(taskId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const proofType = body.proofType ?? task.proofType;
    let hardFacts: { label: string; ok: boolean }[] = [];
    let aiVerdict: AiVerdict = body.aiVerdict ?? "unsure";
    let aiReasons: string[] = body.aiReasons ?? [];

    if (proofType === "github_security_pr") {
      if (!body.receipt) {
        return NextResponse.json(
          { error: "receipt is required for github_security_pr" },
          { status: 400 },
        );
      }
      if (!task.workerEns?.trim()) {
        return NextResponse.json(
          { error: "Task is not assigned — cannot submit proof" },
          { status: 409 },
        );
      }
      const verify = await verifyGithubHardFacts(body.receipt, {
        id: task.id,
        repo: task.repo,
        issue: task.issue,
        workerEns: task.workerEns,
        status: task.status,
      });
      hardFacts = verify.hardFacts;
      if (!verify.allHardFactsPass) {
        aiVerdict = "fail";
        aiReasons = [
          ...hardFacts.filter((f) => !f.ok).map((f) => `Hard fact held: ${f.label}`),
          "Fix receipt bindings before re-submit",
        ];
      } else if (!body.aiVerdict) {
        aiVerdict = "unsure";
        aiReasons = [
          "Security checklist covered in diff",
          "Regression signals present",
          "Unsure: organiser should confirm edge cases",
        ];
      }
    } else {
      hardFacts = [
        { label: "Check-in payload present", ok: Boolean(body.payload) },
        { label: "Task not paid before", ok: task.status !== "paid" },
      ];
    }

    const proof = await submitLiveProof({
      taskId,
      proofType,
      receipt: body.receipt,
      payload: body.payload,
      hardFacts,
      aiVerdict,
      aiReasons,
      submittedAt: body.receipt?.signedAt,
    });

    /** Wake organiser payout agent so the top-right CLI goes active on review. */
    try {
      await setAgentModes({ payoutAgentOn: true, particleGuardOn: true });
    } catch (err) {
      console.error(
        "[api/proofs] wake agent modes failed",
        err instanceof Error ? err.message : "unknown",
      );
    }
    try {
      await createDeskNotification({
        audience: "organiser",
        kind: "proof",
        title: "Proof submitted for review",
        body: `“${task.title}” · verdict ${aiVerdict} · payout agent started`,
        taskId,
      });
      await createDeskNotification({
        audience: "organiser",
        kind: "agent",
        title: "Payout agent started",
        body: `Reviewing hard facts + checklist on “${task.title}”`,
        taskId,
      });
      await createDeskNotification({
        audience: "worker",
        kind: "proof",
        title: "Proof submitted",
        body: `Organiser reviewing “${task.title}” · verdict ${aiVerdict}`,
        taskId,
      });
    } catch (err) {
      console.error(
        "[api/proofs] notify desks failed",
        err instanceof Error ? err.message : "unknown",
      );
    }

    return NextResponse.json(
      {
        source: "live",
        proof,
        hardFacts,
        allHardFactsPass: hardFacts.every((f) => f.ok),
        agentWoken: true,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error(
      "[api/proofs] submit failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit proof" },
      { status: 500 },
    );
  }
}
