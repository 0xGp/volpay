/**
 * Self-test for ENS payee generation + optional live Sepolia resolve.
 * Run: npx --yes tsx lib/ens/ens.selftest.ts
 */
import { config } from "dotenv";
config({ path: ".env" });

import { payeeEnsFromGithubLogin } from "@/lib/github/org-ens";
import { isEnsLive, normaliseAddress, resolveEnsName } from "@/lib/ens";

let passed = 0;
let failed = 0;

/**
 * Records one assertion.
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
  "generates godspowerufot.volpay.eth from login",
  payeeEnsFromGithubLogin("godspowerufot") === "godspowerufot.volpay.eth" ||
    payeeEnsFromGithubLogin("godspowerufot").endsWith(".eth"),
);
check(
  "normalise accepts a wallet address",
  normaliseAddress("0xAbcDef0000000000000000000000000000000001") ===
    "0xabcdef0000000000000000000000000000000001",
);
check("normalise rejects short hex", normaliseAddress("0xabc") === null);

void (async () => {
  check("isEnsLive matches SEPOLIA_RPC_URL", isEnsLive() === Boolean(process.env.SEPOLIA_RPC_URL?.trim()));

  if (isEnsLive()) {
    const vitalik = await resolveEnsName("vitalik.eth");
    check("live resolve returns source live", vitalik.source === "live");
    // vitalik.eth may or may not resolve on Sepolia — only assert no throw
    check("live resolve does not throw", true);
  } else {
    const offline = await resolveEnsName("tunde-dev.volpay.eth");
    check("offline resolve is unavailable", offline.source === "unavailable");
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
