import type { CheckResult, DevDoctorReport, ScoreInfo, StackId } from "../types.js";

function symbolForGrade(grade: ScoreInfo["grade"]): string {
  switch (grade) {
    case "healthy":
      return "✅";
    case "warning":
      return "⚠️";
    case "critical":
      return "❌";
    case "info":
      return "ℹ️";
  }
}

function linesForResults(prefix: string, results: CheckResult[], limit = 5): string[] {
  return results.slice(0, limit).map((result) => `  ${prefix} ${result.title}`);
}

export function buildTerminalReport(report: DevDoctorReport, writtenPaths: string[]): string {
  const failed = report.results.filter((result) => result.status === "failed");
  const warnings = report.results.filter((result) => result.status === "warning");
  const info = report.results.filter((result) => result.status === "info");

  const lines = [
    "🩺 DevDoctor report",
    "",
    `📦 Project: ${report.project.name ?? report.project.root}`,
    `🧩 Stacks: ${report.project.detectedStacks.join(", ") || "none"}`,
    `📊 Overall score: ${report.scores.overall.value}/${report.scores.overall.max} ${symbolForGrade(report.scores.overall.grade)} ${report.scores.overall.grade}`,
    "",
  ];

  for (const [stackId, score] of Object.entries(report.scores.stacks) as Array<[StackId, ScoreInfo | undefined]>) {
    if (score === undefined) {
      continue;
    }
    lines.push(`${symbolForGrade(score.grade)} ${stackId.toUpperCase()} score: ${score.value}/${score.max} ${score.grade}`);
  }

  if (Object.keys(report.scores.stacks).length > 0) {
    lines.push("");
  }

  if (failed.length > 0) {
    lines.push("❌ Failed");
    lines.push(...linesForResults("✖", failed));
    lines.push("");
  }

  if (warnings.length > 0) {
    lines.push("⚠️ Warnings");
    lines.push(...linesForResults("⚠", warnings));
    lines.push("");
  }

  if (info.length > 0) {
    lines.push("ℹ️ Info");
    lines.push(...linesForResults("ℹ", info));
    lines.push("");
  }

  lines.push("📄 Report written to:");
  for (const writtenPath of writtenPaths) {
    lines.push(`  ${writtenPath}`);
  }

  return `${lines.join("\n")}`.trimEnd();
}

export function reportTerminal(report: DevDoctorReport, writtenPaths: string[]): void {
  console.log(buildTerminalReport(report, writtenPaths));
}
