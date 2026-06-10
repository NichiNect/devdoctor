import { Command } from "commander";
import ora from "ora";

import { runScan } from "../core/scanner.js";
import type { CheckResult, DevDoctorReport } from "../core/types.js";

function formatResults(results: CheckResult[], status: CheckResult["status"], limit: number): string[] {
  return results
    .filter((result) => result.status === status)
    .slice(0, limit)
    .map((result) => `- ${result.title}: ${result.message}`);
}

function printSummary(report: DevDoctorReport): void {
  console.log("\nDevDoctor report");
  console.log(`Project: ${report.project.name ?? report.project.root}`);
  console.log(
    `Stacks: ${report.project.detectedStacks.length > 0 ? report.project.detectedStacks.join(", ") : "none"}`,
  );
  console.log(
    `Overall score: ${report.scores.overall.value}/${report.scores.overall.max} ${report.scores.overall.grade}`,
  );
  console.log(
    `Summary: ${report.summary.failed} failed, ${report.summary.warnings} warnings, ${report.summary.info} info, ${report.summary.passed} passed`,
  );

  for (const line of formatResults(report.results, "failed", 5)) {
    console.log(line);
  }

  for (const line of formatResults(report.results, "warning", 5)) {
    console.log(line);
  }
}

export const scanCommand = new Command("scan")
  .description("Scan the current project setup")
  .option("--json", "Output report as JSON to stdout")
  .option("--output <path>", "Path to write the JSON report")
  .option("--markdown <path>", "Path to write the Markdown report")
  .action(async (options) => {
    const spinner = ora("Running DevDoctor scan...").start();
    const report = await runScan(process.cwd());
    spinner.succeed("Scan finished.");

    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
      return;
    }

    printSummary(report);

    if (options.output) {
      console.log(`JSON output path requested but writing is not implemented in this step: ${options.output}`);
    }

    if (options.markdown) {
      console.log(`Markdown output path requested but writing is not implemented in this step: ${options.markdown}`);
    }
  });
