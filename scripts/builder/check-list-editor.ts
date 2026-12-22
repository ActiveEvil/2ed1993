import { listEditorCases } from "@/scripts/builder/list-editor-cases";
import { listWarningCases } from "@/scripts/builder/list-warning-cases";

const cases = [...listEditorCases, ...listWarningCases];

let failures = 0;
for (const listEditorCase of cases) {
  let problems: string[];
  try {
    problems = listEditorCase.run();
  } catch (error) {
    problems = [error instanceof Error ? error.message : "case threw"];
  }
  console.log(
    `${problems.length === 0 ? "ok  " : "FAIL"} ${listEditorCase.id} ${listEditorCase.label} (${listEditorCase.source})`,
  );
  for (const problem of problems) {
    console.log(`    ${problem}`);
  }
  if (problems.length > 0) {
    failures += 1;
  }
}
console.log(`cases failed ${failures} of ${cases.length}`);
process.exit(failures > 0 ? 1 : 0);
