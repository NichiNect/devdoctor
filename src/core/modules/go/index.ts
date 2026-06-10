import type { ProjectContext, RuntimeInfo, StackModule } from "../../types.js";
import { runReadOnlyCommand } from "../../utils/commands.js";
import { goBasicChecker } from "./checkers/basic.js";

export async function detectGoProject(ctx: ProjectContext): Promise<{
  detected: boolean;
  runtimes: RuntimeInfo[];
}> {
  const detected = ctx.files.goMod !== undefined || ctx.files.goSumPath !== undefined;

  if (!detected) {
    return {
      detected: false,
      runtimes: [],
    };
  }

  const runtimeResult = await runReadOnlyCommand("go", ["version"]);

  return {
    detected: true,
    runtimes: [
      {
        name: "go",
        version: runtimeResult.failedToStart || runtimeResult.timedOut
          ? undefined
          : runtimeResult.stdout || undefined,
        source: ctx.files.goModPath ?? ctx.files.goSumPath,
      },
    ],
  };
}

export const goStackModule: StackModule = {
  id: "go",
  name: "Go",
  async detect(ctx: ProjectContext): Promise<boolean> {
    const result = await detectGoProject(ctx);
    return result.detected;
  },
  checkers: [goBasicChecker],
};
