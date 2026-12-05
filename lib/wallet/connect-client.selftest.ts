/**
 * Self-test: Sepolia chain constants for auto wallet switch.
 * Run: npx --yes tsx lib/wallet/connect-client.selftest.ts
 */

import {
  SEPOLIA_CHAIN_ID,
  SEPOLIA_CHAIN_ID_HEX,
} from "@/lib/wallet/connect-client";

let failed = 0;

/**
 * Asserts a condition; logs FAIL when false.
 * Inputs: label, condition. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) console.log(`PASS ${label}`);
  else {
    console.error(`FAIL ${label}`);
    failed += 1;
  }
}

check("Sepolia chain id", SEPOLIA_CHAIN_ID === 11155111);
check(
  "Sepolia hex matches decimal",
  Number.parseInt(SEPOLIA_CHAIN_ID_HEX, 16) === SEPOLIA_CHAIN_ID,
);

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("connect-client.selftest OK");
