import { CASE_PACKAGES } from "../lib/cases";
import { validateCasePackage } from "../packages/shared/src/index";

let hasErrors = false;

for (const packageData of CASE_PACKAGES) {
  const report = validateCasePackage(packageData);
  const errors = report.issues.filter((issue) => issue.severity === "error");
  const warnings = report.issues.filter((issue) => issue.severity === "warning");
  console.log(
    `${report.valid ? "PASS" : "FAIL"} ${packageData.id} — ${packageData.title} `
    + `(${report.metrics.characters} characters, ${report.metrics.evidence} evidence, `
    + `${report.metrics.rules} rules, ${warnings.length} warnings)`,
  );
  for (const issue of report.issues) {
    console.log(`  ${issue.severity.toUpperCase()} ${issue.code} ${issue.path}: ${issue.message}`);
  }
  hasErrors ||= errors.length > 0;
}

if (hasErrors) process.exitCode = 1;
else console.log(`Validated ${CASE_PACKAGES.length} Case Package v2 files.`);
