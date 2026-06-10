import type { CheckResult, DevDoctorReport, ScoreGrade, ScoreInfo, StackId } from "./types.js";

const MAX_SCORE = 100;

const PENALTIES: Record<CheckResult["status"], Record<CheckResult["severity"], number>> = {
  failed: { high: 25, medium: 15, low: 8 },
  warning: { high: 12, medium: 8, low: 3 },
  info: { high: 0, medium: 0, low: 0 },
  passed: { high: 0, medium: 0, low: 0 },
};

const BASIC_ONLY_STACKS = new Set<StackId>(["deno", "go", "php", "docker", "docs", "general"]);

function clampScore(value: number): number {
  return Math.max(0, Math.min(MAX_SCORE, Math.round(value)));
}

function gradeFromScore(value: number): ScoreGrade {
  if (value >= 85) {
    return "healthy";
  }

  if (value >= 60) {
    return "warning";
  }

  return "critical";
}

function getPenalty(result: CheckResult): number {
  return PENALTIES[result.status][result.severity];
}

export function calculateStackScore(stackId: StackId, results: CheckResult[]): ScoreInfo {
  const totalPenalty = results.reduce((sum, result) => sum + getPenalty(result), 0);
  const value = clampScore(MAX_SCORE - totalPenalty);

  return {
    value,
    max: MAX_SCORE,
    grade: gradeFromScore(value),
    includedInOverall: !BASIC_ONLY_STACKS.has(stackId),
  };
}

export function calculateScores(report: DevDoctorReport): void {
  const stackIds = [...new Set([...report.project.detectedStacks, ...report.results.map((result) => result.stack)])];
  const stacks: Partial<Record<StackId, ScoreInfo>> = {};

  for (const stackId of stackIds) {
    stacks[stackId] = calculateStackScore(
      stackId,
      report.results.filter((result) => result.stack === stackId),
    );
  }

  const overallCandidates = Object.values(stacks).filter(
    (score): score is ScoreInfo => score !== undefined && score.includedInOverall,
  );
  const overallValue = overallCandidates.length === 0
    ? MAX_SCORE
    : clampScore(overallCandidates.reduce((sum, score) => sum + score.value, 0) / overallCandidates.length);

  report.scores = {
    overall: {
      value: overallValue,
      max: MAX_SCORE,
      grade: gradeFromScore(overallValue),
      includedInOverall: true,
    },
    stacks,
  };
}

export function calculateSummary(results: CheckResult[]): DevDoctorReport["summary"] {
  return results.reduce<DevDoctorReport["summary"]>(
    (summary, result) => {
      if (result.status === "passed") {
        summary.passed += 1;
      } else if (result.status === "warning") {
        summary.warnings += 1;
      } else if (result.status === "failed") {
        summary.failed += 1;
      } else if (result.status === "info") {
        summary.info += 1;
      }

      return summary;
    },
    { passed: 0, warnings: 0, failed: 0, info: 0 },
  );
}
