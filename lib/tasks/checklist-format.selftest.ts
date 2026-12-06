/**
 * Offline checks for checklist paste formatting.
 * Run: npx --yes tsx lib/tasks/checklist-format.selftest.ts
 */
import {
  formatChecklistLines,
  formatChecklistText,
} from "@/lib/tasks/checklist-format";

let failed = 0;

function check(label: string, ok: boolean): void {
  if (!ok) {
    failed += 1;
    console.error(`FAIL ${label}`);
    return;
  }
  console.log(`PASS ${label}`);
}

const slashPaste =
  "Add button component / Show copied feedback / Add unit test / Merged PR";
check(
  "slash-separated paste → 4 lines",
  formatChecklistLines(slashPaste).length === 4 &&
    formatChecklistLines(slashPaste)[0] === "Add button component" &&
    formatChecklistLines(slashPaste)[3] === "Merged PR",
);

check(
  "newline paste kept",
  formatChecklistText("Reproduce\nPatch\nMerged PR") ===
    "Reproduce\nPatch\nMerged PR",
);

check(
  "path slash not split",
  formatChecklistLines("fix auth bypass in /api/session").length === 1 &&
    formatChecklistLines("fix auth bypass in /api/session")[0] ===
      "fix auth bypass in /api/session",
);

check(
  "bullet prefixes stripped",
  formatChecklistLines("- Reproduce / * Patch").join("|") === "Reproduce|Patch",
);

check(
  "empty / noise collapsed",
  formatChecklistLines("  /  A /  / B  ").join("|") === "A|B",
);

console.log(failed === 0 ? "checklist-format selftest passed" : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
