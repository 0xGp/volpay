import { NextResponse } from "next/server";
import { generateAndResolvePayeeEns, resolveEnsName } from "@/lib/ens";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

/**
 * GET /api/ens/resolve?name=… or ?github=…
 * Resolves a Sepolia ENS name, or generates `{github}.{parent}` then resolves.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = url.searchParams.get("name")?.trim();
  const github = url.searchParams.get("github")?.trim();

  try {
    if (github) {
      const generated = await generateAndResolvePayeeEns(github);
      return NextResponse.json({
        source: generated.resolve.source,
        ensName: generated.ensName,
        generated: true,
        address: generated.resolve.address,
        error: generated.resolve.error ?? null,
        parentHint: payeeEnsFromGithubLogin("login"),
      });
    }
    if (!name) {
      return NextResponse.json(
        { error: "name or github query is required" },
        { status: 400 },
      );
    }
    const result = await resolveEnsName(name);
    return NextResponse.json({
      source: result.source,
      ensName: result.name,
      generated: false,
      address: result.address,
      error: result.error ?? null,
    });
  } catch (err) {
    console.error(
      "[api/ens/resolve] failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json({ error: "Failed to resolve ENS" }, { status: 500 });
  }
}
