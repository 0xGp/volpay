/**
 * Smoke-test: write ETH addr records for demo ENSv2 subnames on Sepolia.
 *
 * Requires ENS_OWNER_PRIVATE_KEY (wallet that controls volpay.eth Permissioned Resolver).
 * Never logs or commits the private key.
 *
 * Run:
 *   npx --yes tsx scripts/resolve-smoke-subnames.ts
 *   npx --yes tsx scripts/resolve-smoke-subnames.ts 0xWorkerPayoutAddress
 */
import { config } from "dotenv";
config({ path: ".env" });

import { spawnSync } from "node:child_process";
import { resolveEnsName } from "@/lib/ens/resolve";

/** Demo subnames that must resolve for SCOPE ENS evidence. */
const SMOKE_NAMES = [
  "payout.volpay.eth",
  "amaka-vol.volpay.eth",
  "tunde-dev.volpay.eth",
  "0xgp.volpay.eth",
] as const;

/**
 * Runs set-ens-subname-addr for each unresolved smoke name.
 * Inputs: optional shared target address argv[2]. Output: stdout summary. Errors: exit 1.
 */
async function main(): Promise<void> {
  const target = process.argv[2]?.trim();
  const parent = await resolveEnsName("volpay.eth");
  if (!parent.address) {
    console.error("volpay.eth does not resolve — register parent first");
    process.exit(1);
  }

  let failed = 0;
  for (const name of SMOKE_NAMES) {
    const before = await resolveEnsName(name);
    if (before.address) {
      console.log(`ok already ${name} → ${before.address}`);
      continue;
    }
    console.log(`write ${name}…`);
    const args = ["--yes", "tsx", "scripts/set-ens-subname-addr.ts", name];
    if (target) args.push(target);
    const result = spawnSync("npx", args, {
      stdio: "inherit",
      env: process.env,
    });
    if (result.status !== 0) {
      failed += 1;
      console.error(`FAIL ${name}`);
      continue;
    }
    const after = await resolveEnsName(name);
    console.log(
      after.address
        ? `ok ${name} → ${after.address}`
        : `WARN ${name} tx sent but still unresolved`,
    );
  }

  if (failed) {
    console.error(`${failed} subname write(s) failed`);
    process.exit(1);
  }
  console.log("smoke subnames done");
  process.exit(0);
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
