/**
 * Self-test for lockLightTheme.
 * Run: npx --yes tsx lib/theme/lock-light.selftest.ts
 */
import { lockLightTheme, THEME_STORAGE_KEY } from "./lock-light";

let failed = 0;

/**
 * Records a failed check. Inputs: label and whether it passed. Output: none.
 */
function check(label: string, ok: boolean): void {
  if (!ok) {
    console.error("FAIL", label);
    failed += 1;
    return;
  }
  console.log("ok", label);
}

const removed: string[] = [];
const removedKeys: string[] = [];
lockLightTheme(
  { classList: { remove: (token) => removed.push(token) } },
  { removeItem: (key) => removedKeys.push(key) },
);

check("removes the dark class", removed.length === 1 && removed[0] === "dark");
check(
  "drops the saved theme key",
  removedKeys.length === 1 && removedKeys[0] === THEME_STORAGE_KEY,
);

if (failed) {
  process.exit(1);
}
console.log("lock-light.selftest passed");
