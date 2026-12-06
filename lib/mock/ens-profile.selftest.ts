/**
 * Self-test: mock ENS profiles — GitHub profile + ENSv2 payee + personal ENS display.
 * Run: npx --yes tsx lib/mock/ens-profile.selftest.ts
 */
import {
  getEnsProfile,
  mockEns,
  payoutEnsForTask,
  profileLabelForEns,
  getTask,
} from "./data";

let passed = 0;
let failed = 0;

/**
 * Asserts a condition and prints a line.
 * @param label - check name
 * @param ok - whether the check passed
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

check("all mock ENS records have displayName + avatar", mockEns.every((r) => Boolean(r.displayName && r.avatar)));
check("amaka profile resolves", getEnsProfile("amaka-vol.volpay.eth")?.avatar === "/avatars/amaka.svg");
check("tunde has github + personal ENS", (() => {
  const t = getEnsProfile("tunde-dev.volpay.eth");
  return t?.githubLogin === "tunde-dev" && t?.personalEns === "tunde.eth";
})());
check("profile label prefers GitHub", profileLabelForEns("tunde-dev.volpay.eth") === "@tunde-dev");
check("unknown ENS returns undefined", getEnsProfile("nobody.volpay.eth") === undefined);
check("payout agent has avatar", getEnsProfile("payout.volpay.eth")?.avatar === "/avatars/payout.svg");

const task = getTask("tsk_06");
check("task payout ENS is ENSv2 assignment", Boolean(task && payoutEnsForTask(task) === "tunde-dev.volpay.eth"));
check(
  "personal ENS is not the payee field",
  Boolean(task && payoutEnsForTask(task) !== getEnsProfile(task.workerEns)?.personalEns),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
