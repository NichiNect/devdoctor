import { stackModules } from "./detector.js";
import type { CheckResult, ProjectContext } from "./types.js";

export async function runDiagnosis(ctx: ProjectContext): Promise<CheckResult[]> {
  const results: CheckResult[] = [];

  for (const module of stackModules) {
    if (!ctx.detected.stacks.includes(module.id)) {
      continue;
    }

    for (const checker of module.checkers) {
      const checkerResults = await checker.run(ctx);
      results.push(...checkerResults);
    }
  }

  return results;
}
