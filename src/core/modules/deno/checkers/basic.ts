import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { runReadOnlyCommand } from "../../../utils/commands.js";

function getDetectionEvidence(ctx: ProjectContext): string[] {
  const evidence: string[] = [];

  if (ctx.files.rootEntries["deno.json"]) {
    evidence.push("deno.json");
  }
  if (ctx.files.rootEntries["deno.jsonc"]) {
    evidence.push("deno.jsonc");
  }
  if (ctx.files.rootEntries["deno.lock"]) {
    evidence.push("deno.lock");
  }

  return evidence;
}

export const denoBasicChecker: Checker = {
  id: "deno-basic",
  title: "Deno project detection",
  category: "runtime",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("deno")) {
      return [];
    }

    const evidence = getDetectionEvidence(ctx);
    const runtimeResult = await runReadOnlyCommand("deno", ["--version"]);
    const versionLine = runtimeResult.stdout.split(/\r?\n/u)[0]?.trim();
    const tasks = Object.keys(ctx.files.denoConfig?.tasks ?? {}).sort();
    const taskEvidence = tasks.map((task) => `deno task: ${task}`);

    if (versionLine !== undefined && versionLine !== "") {
      evidence.push(versionLine);
    } else {
      evidence.push("deno runtime not available");
    }

    evidence.push(...taskEvidence);

    return [{
      id: "deno-basic-detected",
      stack: "deno",
      title: "Deno files detected",
      status: "info",
      severity: "low",
      category: "runtime",
      message: tasks.length > 0
        ? "Detected a Deno project and found configured Deno tasks."
        : "Detected a Deno project.",
      evidence,
    }];
  },
};
