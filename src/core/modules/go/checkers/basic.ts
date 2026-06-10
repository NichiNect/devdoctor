import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { runReadOnlyCommand } from "../../../utils/commands.js";

function getDetectionEvidence(ctx: ProjectContext): string[] {
  const evidence: string[] = [];

  if (ctx.files.goModPath !== undefined) {
    evidence.push(ctx.files.goModPath);
  }
  if (ctx.files.goSumPath !== undefined) {
    evidence.push(ctx.files.goSumPath);
  }

  return evidence;
}

export const goBasicChecker: Checker = {
  id: "go-basic",
  title: "Go project detection",
  category: "runtime",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("go")) {
      return [];
    }

    const evidence = getDetectionEvidence(ctx);
    const runtimeResult = await runReadOnlyCommand("go", ["version"]);

    if (!runtimeResult.failedToStart && !runtimeResult.timedOut && runtimeResult.stdout !== "") {
      evidence.push(runtimeResult.stdout);
    } else {
      evidence.push("go runtime not available");
    }

    return [{
      id: "go-basic-detected",
      stack: "go",
      title: "Go files detected",
      status: "info",
      severity: "low",
      category: "runtime",
      message: "Detected a Go project.",
      evidence,
    }];
  },
};
