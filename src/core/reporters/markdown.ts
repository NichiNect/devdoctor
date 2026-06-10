import path from "node:path";

import type { CheckResult, DevDoctorReport } from "../types.js";
import { writeTextFile } from "../utils/fs.js";

export const DEFAULT_MARKDOWN_REPORT_PATH = path.join(".devdoctor", "report.md");

function sectionLines(title: string, results: CheckResult[]): string[] {
  const lines = [`## ${title}`, ""];

  if (results.length === 0) {
    lines.push("None.", "");
    return lines;
  }

  for (const result of results) {
    lines.push(`- **${result.title}** (${result.stack}, ${result.severity})`);
    lines.push(`  ${result.message}`);
    if (result.evidence.length > 0) {
      lines.push(`  Evidence: ${result.evidence.join("; ")}`);
    }
    if (result.suggestion !== undefined) {
      lines.push(`  Suggestion: ${result.suggestion}`);
    }
  }

  lines.push("");
  return lines;
}

function getSuggestedCommands(report: DevDoctorReport): string[] {
  const commands = new Set<string>();

  for (const result of report.results) {
    for (const command of result.commands ?? []) {
      commands.add(command);
    }
  }

  return [...commands];
}

export function buildMarkdownReport(report: DevDoctorReport): string {
  const failed = report.results.filter((result) => result.status === "failed");
  const warnings = report.results.filter((result) => result.status === "warning");
  const info = report.results.filter((result) => result.status === "info");
  const passed = report.results.filter((result) => result.status === "passed");
  const commands = getSuggestedCommands(report);

  const lines = [
    "# DevDoctor Report",
    "",
    "## Summary",
    "",
    `- Project: ${report.project.name ?? report.project.root}`,
    `- Root: ${report.project.root}`,
    `- Stacks: ${report.project.detectedStacks.join(", ") || "none"}`,
    `- Generated at: ${report.generatedAt}`,
    `- Passed: ${report.summary.passed}`,
    `- Warnings: ${report.summary.warnings}`,
    `- Failed: ${report.summary.failed}`,
    `- Info: ${report.summary.info}`,
    "",
    "## Scores",
    "",
    `- Overall: ${report.scores.overall.value}/${report.scores.overall.max} ${report.scores.overall.grade}`,
  ];

  for (const [stackId, score] of Object.entries(report.scores.stacks)) {
    if (score === undefined) {
      continue;
    }
    lines.push(
      `- ${stackId}: ${score.value}/${score.max} ${score.grade}${score.includedInOverall ? "" : " (excluded from overall)"}`,
    );
  }

  lines.push("");
  lines.push(...sectionLines("Failed Checks", failed));
  lines.push(...sectionLines("Warnings", warnings));
  lines.push(...sectionLines("Info", info));
  lines.push(...sectionLines("Passed Checks", passed));
  lines.push("## Suggested Commands", "");

  if (commands.length === 0) {
    lines.push("None.", "");
  } else {
    for (const command of commands) {
      lines.push(`- \`${command}\``);
    }
    lines.push("");
  }

  return `${lines.join("\n")}`.trimEnd() + "\n";
}

export async function reportMarkdown(report: DevDoctorReport, outputPath: string): Promise<string> {
  const resolvedOutputPath = path.join(".devdoctor", path.basename(outputPath));
  const markdown = buildMarkdownReport(report);
  await writeTextFile(resolvedOutputPath, markdown);
  return resolvedOutputPath;
}
