/**
 * Self-test: Sepolia tx link helpers.
 */
import {
  isTxHash,
  notificationBodyWithTx,
  sepoliaTxUrl,
  shortTxHash,
  splitTextWithTxHashes,
} from "@/lib/wallet/tx-link";

let passed = 0;
let failed = 0;

/**
 * Asserts a condition and prints PASS/FAIL.
 */
function check(label: string, ok: boolean) {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

const hash =
  "0xabcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";

check("isTxHash accepts 66-char", isTxHash(hash));
check("isTxHash rejects short", !isTxHash("0xabc"));
check(
  "sepoliaTxUrl",
  sepoliaTxUrl(hash) === `https://sepolia.etherscan.io/tx/${hash}`,
);
check("shortTxHash", shortTxHash(hash) === "0xabcdef01…456789");
check(
  "split finds hash",
  splitTextWithTxHashes(`Paid · tx ${hash}`).some((p) => p.type === "tx"),
);
check(
  "notificationBodyWithTx appends",
  notificationBodyWithTx("Allowed", hash).includes(hash),
);
check(
  "notificationBodyWithTx idempotent",
  notificationBodyWithTx(`Allowed · tx ${hash}`, hash) === `Allowed · tx ${hash}`,
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
