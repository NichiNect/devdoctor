import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { runReadOnlyCommand } from "../../../utils/commands.js";

function getDetectionEvidence(ctx: ProjectContext): string[] {
  const evidence: string[] = [];

  if (ctx.files.composerJsonPath !== undefined) {
    evidence.push(ctx.files.composerJsonPath);
  }
  if (ctx.files.composerLockPath !== undefined) {
    evidence.push(ctx.files.composerLockPath);
  }
  if (ctx.files.artisanPath !== undefined) {
    evidence.push(ctx.files.artisanPath);
  }

  return evidence;
}

export const phpBasicChecker: Checker = {
  id: "php-basic",
  title: "PHP project detection",
  category: "runtime",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("php")) {
      return [];
    }

    const evidence = getDetectionEvidence(ctx);
    const [phpResult, composerResult] = await Promise.all([
      runReadOnlyCommand("php", ["-v"]),
      runReadOnlyCommand("composer", ["--version"]),
    ]);

    const phpVersion = phpResult.stdout.split(/\r?\n/u)[0]?.trim();
    const composerVersion = composerResult.stdout.split(/\r?\n/u)[0]?.trim();

    evidence.push(phpVersion && !phpResult.failedToStart && !phpResult.timedOut ? phpVersion : "php runtime not available");

    if (ctx.files.composerJsonPath !== undefined || ctx.files.composerLockPath !== undefined) {
      evidence.push(
        composerVersion && !composerResult.failedToStart && !composerResult.timedOut
          ? composerVersion
          : "composer not available",
      );
    }

    return [{
      id: "php-basic-detected",
      stack: "php",
      title: "PHP files detected",
      status: "info",
      severity: "low",
      category: "runtime",
      message: "Detected a PHP / Composer project.",
      evidence,
    }];
  },
};
