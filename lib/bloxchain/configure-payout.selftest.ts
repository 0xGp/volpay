/**
 * Offline check for the agent role hash.
 * Run: npx --yes tsx lib/bloxchain/configure-payout.selftest.ts
 */
import { keccak256, toBytes } from "viem";
import { agentRequesterRoleHash } from "./configure-payout";

const expected = keccak256(toBytes("AGENT_REQUESTER"));
if (agentRequesterRoleHash() !== expected) {
  console.error("FAIL  role hash");
  process.exit(1);
}
if (agentRequesterRoleHash() === keccak256(toBytes("OWNER_ROLE"))) {
  console.error("FAIL  role hash collided with owner");
  process.exit(1);
}
console.log("PASS  AGENT_REQUESTER role hash");
