/**
 * Self-test: free-typed market tags + rules match (no DB).
 * Run: npx --yes tsx lib/market/tags.selftest.ts
 */
import {
  MAX_MARKET_TAGS,
  marketTagLabel,
  normalizeMarketTags,
  overlappingTags,
  slugifyMarketTag,
  tagsMatch,
} from "./tags";

let passed = 0;
let failed = 0;

function check(label: string, ok: boolean): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}`);
  }
}

check("slugify spaces", slugifyMarketTag("Cyber Security") === "cyber-security");
check(
  "normalize free tags",
  normalizeMarketTags(["Cybersecurity", "  software ", "XSS"]).join(",") ===
    "cybersecurity,software,xss",
);
check(
  "normalize caps at 3",
  normalizeMarketTags(["a", "b", "c", "d"]).length === MAX_MARKET_TAGS,
);
check(
  "match on overlap",
  tagsMatch(["cybersecurity", "software"], ["software", "research"]),
);
check("no match when disjoint", !tagsMatch(["cybersecurity"], ["frontend"]));
check("no match when task untagged", !tagsMatch([], ["cybersecurity"]));
check(
  "overlap list",
  overlappingTags(["cybersecurity", "devops"], ["devops", "research"]).join(
    ",",
  ) === "devops",
);
check("label display", marketTagLabel("smart-contracts") === "Smart Contracts");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
