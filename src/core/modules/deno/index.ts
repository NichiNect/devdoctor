import type { ProjectContext, RuntimeInfo, StackModule } from "../../types.js";
import { runReadOnlyCommand } from "../../utils/commands.js";
import { denoBasicChecker } from "./checkers/basic.js";

export async function detectDenoProject(ctx: ProjectContext): Promise<{
  detected: boolean;
  runtimes: RuntimeInfo[];
}> {
  const detected = Boolean(
    ctx.files.rootEntries["deno.json"] ||
    ctx.files.rootEntries["deno.jsonc"] ||
    ctx.files.rootEntries["deno.lock"],
  );

  if (!detected) {
    return {
      detected: false,
      runtimes: [],
    };
  }

  const runtimeResult = await runReadOnlyCommand("deno", ["--version"]);
  const firstLine = runtimeResult.stdout.split(/\r?\n/u)[0]?.trim();

  return {
    detected: true,
    runtimes: [
      {
        name: "deno",
        version: runtimeResult.failedToStart || runtimeResult.timedOut ? undefined : firstLine || undefined,
        source: ctx.files.denoConfigPath ?? "deno.lock",
      },
    ],
  };
}

export const denoStackModule: StackModule = {
  id: "deno",
  name: "Deno",
  async detect(ctx: ProjectContext): Promise<boolean> {
    const result = await detectDenoProject(ctx);
    return result.detected;
  },
  checkers: [denoBasicChecker],
};
