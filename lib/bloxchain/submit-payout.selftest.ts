/**
 * Offline checks for payout submit helpers.
 * Run: npx --yes tsx lib/bloxchain/submit-payout.selftest.ts
 */
import { keccak256, toBytes } from "viem";
import { erc20TransferOperationType, payoutTokenUnits } from "./submit-payout";

let passed = 0;
let failed = 0;

/**
 * Records one assertion.
 * Inputs: label and whether it held. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

check(
  "ERC20_TRANSFER operation type matches EngineBlox string hash",
  erc20TransferOperationType() === keccak256(toBytes("ERC20_TRANSFER")),
);
check("$10 USDC is 10_000_000 base units", payoutTokenUnits(10, 6) === BigInt(10_000_000));
check("$1 with 18 decimals is 10^18", payoutTokenUnits(1, 18) === BigInt(10) ** BigInt(18));

try {
  payoutTokenUnits(0, 6);
  check("zero dollars throws", false);
} catch {
  check("zero dollars throws", true);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
