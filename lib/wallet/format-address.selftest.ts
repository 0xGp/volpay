/**
 * Self-test for truncateAddress.
 * Run: npx --yes tsx lib/wallet/format-address.selftest.ts
 */
import { truncateAddress } from "./format-address";

let failed = 0;
function check(label: string, ok: boolean) {
  if (!ok) {
    console.error("FAIL", label);
    failed += 1;
    return;
  }
  console.log("ok", label);
}

check(
  "truncates checksum address",
  truncateAddress("0xafCe445f1f00000000000000000000000000f000") === "0xafCe…f000" ||
    truncateAddress("0xafce445f1f00000000000000000000000000f000") === "0xafce…f000",
);
check(
  "exact sample",
  truncateAddress("0x1234567890abcdef1234567890abcdef12345678") === "0x1234…5678",
);
check("empty on null", truncateAddress(null) === "");
check("empty on short", truncateAddress("0xabc") === "");
check("empty on missing 0x", truncateAddress("1234567890abcdef1234567890abcdef12345678") === "");

if (failed) {
  process.exit(1);
}
console.log("format-address.selftest passed");
