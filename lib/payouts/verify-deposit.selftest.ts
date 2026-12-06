/**
 * Offline checks for organiser deposit matching.
 * Run: npx --yes tsx lib/payouts/verify-deposit.selftest.ts
 */
import {
  depositCoversOrganiser,
  requiredTokenUnits,
  wholeDollarsFromTokenUnits,
  type TransferLog,
} from "./verify-deposit";

const TOKEN = "0x1111111111111111111111111111111111111111";
const TREASURY = "0x2222222222222222222222222222222222222222";
const ADA = "0x3333333333333333333333333333333333333333";
const BOLA = "0x4444444444444444444444444444444444444444";
const TRANSFER =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

let failed = 0;

/**
 * Records one assertion. Inputs: label and result. Output: none. Errors: none.
 */
function check(label: string, ok: boolean): void {
  if (ok) {
    console.log(`PASS  ${label}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${label}`);
}

/**
 * Builds one Transfer log. Inputs: from, to, units. Output: log. Errors: none.
 */
function log(from: string, to: string, units: bigint): TransferLog {
  return {
    address: TOKEN,
    topics: [
      TRANSFER,
      `0x${from.slice(2).padStart(64, "0")}`,
      `0x${to.slice(2).padStart(64, "0")}`,
    ],
    data: `0x${units.toString(16).padStart(64, "0")}`,
  };
}

check("ten dollars is 10 tokens at 6 decimals", requiredTokenUnits(10, 6) === BigInt(10_000_000));

const adaPays = depositCoversOrganiser({
  logs: [log(ADA, TREASURY, BigInt(10_000_000))],
  token: TOKEN,
  treasury: TREASURY,
  from: ADA,
  amountUsd: 10,
  decimals: 6,
});
check("Ada's transfer covers Ada's $10", adaPays.ok === true);

const bolaPays = depositCoversOrganiser({
  logs: [log(BOLA, TREASURY, BigInt(50_000_000))],
  token: TOKEN,
  treasury: TREASURY,
  from: ADA,
  amountUsd: 10,
  decimals: 6,
});
check("Bola's transfer does not credit Ada", bolaPays.ok === false);

const short = depositCoversOrganiser({
  logs: [log(ADA, TREASURY, BigInt(1))],
  token: TOKEN,
  treasury: TREASURY,
  from: ADA,
  amountUsd: 10,
  decimals: 6,
});
check("a dust transfer does not cover $10", short.ok === false);

check(
  "10_000_000 units at 6 decimals is $10",
  wholeDollarsFromTokenUnits(BigInt(10_000_000), 6) === 10,
);
check(
  "dust under one whole token credits $0",
  wholeDollarsFromTokenUnits(BigInt(999_999), 6) === 0,
);

console.log(failed === 0 ? "deposit selftest passed" : `${failed} failed`);
if (failed > 0) process.exit(1);
