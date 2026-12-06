/**
 * Offline self-test for Bloxchain mint helpers (no chain write).
 * Run: npx --yes tsx lib/bloxchain/mint-account.selftest.ts
 */
let failed = 0;
function check(label: string, ok: boolean) {
  if (!ok) {
    console.error("FAIL", label);
    failed += 1;
    return;
  }
  console.log("ok", label);
}

/**
 * Loads official Sepolia mint addresses via dynamic ESM import.
 * Inputs: none. Output: exit 0/1. Errors: printed then exit 1.
 */
async function main(): Promise<void> {
  const [
    { default: officialAddresses },
    { basicFactorySendGasLimit, getOfficialBasicMint, resolveOfficialNetwork },
  ] = await Promise.all([
    import("@bloxchain/contracts/official-deployed-addresses.json", {
      with: { type: "json" },
    }),
    import("@bloxchain/sdk"),
  ]);

  const network = resolveOfficialNetwork(
    officialAddresses as Parameters<typeof resolveOfficialNetwork>[0],
    "sepolia",
  );
  const mint = getOfficialBasicMint(network);
  const gas = basicFactorySendGasLimit(network);

  check(
    "BasicFactory Sepolia address",
    mint.factory.toLowerCase() === "0xd0b7fb73518a6f02a06213c909ecb9f410c48da8",
  );
  check(
    "BasicAccount template Sepolia",
    mint.implementation.toLowerCase() === "0xcd82b509a099b69e612ebc8c20bbe9f900b17402",
  );
  check("send gas overlay is 100M on Sepolia", gas === BigInt(100_000_000));

  if (failed) process.exit(1);
  console.log("mint-account.selftest passed");
  process.exit(0);
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
