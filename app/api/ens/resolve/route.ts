import { NextResponse } from "next/server";
import {
  generateAndResolvePayeeEns,
  getEnsResolverAddress,
  lookupEnsNameForAddress,
  resolveEnsName,
} from "@/lib/ens";
import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";

/**
 * GET /api/ens/resolve?name=… or ?github=… or ?address=0x…
 * Resolves a Sepolia ENS name, generates from GitHub, or reverse-resolves a wallet.
 * For name/github, also returns the Permissioned Resolver address for on-chain writes.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = url.searchParams.get("name")?.trim();
  const github = url.searchParams.get("github")?.trim();
  const address = url.searchParams.get("address")?.trim();

  try {
    if (address) {
      const reverse = await lookupEnsNameForAddress(address);
      return NextResponse.json({
        source: reverse.source,
        ensName: reverse.name,
        generated: false,
        reverse: true,
        address: reverse.address,
        error: reverse.error ?? null,
      });
    }
    if (github) {
      const generated = await generateAndResolvePayeeEns(github);
      const resolver = await getEnsResolverAddress(generated.ensName);
      return NextResponse.json({
        source: generated.resolve.source,
        ensName: generated.ensName,
        generated: true,
        address: generated.resolve.address,
        resolver,
        error: generated.resolve.error ?? null,
        parentHint: payeeEnsFromGithubLogin("login"),
      });
    }
    if (!name) {
      return NextResponse.json(
        { error: "name, github, or address query is required" },
        { status: 400 },
      );
    }
    const result = await resolveEnsName(name);
    const resolver = await getEnsResolverAddress(result.name);
    return NextResponse.json({
      source: result.source,
      ensName: result.name,
      generated: false,
      address: result.address,
      resolver,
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
