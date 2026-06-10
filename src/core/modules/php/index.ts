import type { PackageManagerInfo, ProjectContext, RuntimeInfo, StackModule } from "../../types.js";
import { runReadOnlyCommand } from "../../utils/commands.js";
import { phpBasicChecker } from "./checkers/basic.js";

export async function detectPhpProject(ctx: ProjectContext): Promise<{
  detected: boolean;
  packageManagers: PackageManagerInfo[];
  runtimes: RuntimeInfo[];
}> {
  const detected = Boolean(
    ctx.files.composerJson !== undefined ||
    ctx.files.composerLockPath !== undefined ||
    ctx.files.artisanPath !== undefined,
  );

  if (!detected) {
    return {
      detected: false,
      packageManagers: [],
      runtimes: [],
    };
  }

  const [phpResult, composerResult] = await Promise.all([
    runReadOnlyCommand("php", ["-v"]),
    runReadOnlyCommand("composer", ["--version"]),
  ]);

  const runtimes: RuntimeInfo[] = [
    {
      name: "php",
      version: phpResult.failedToStart || phpResult.timedOut
        ? undefined
        : phpResult.stdout.split(/\r?\n/u)[0]?.trim() || undefined,
      source: ctx.files.composerJsonPath ?? ctx.files.artisanPath ?? ctx.files.composerLockPath,
    },
  ];

  const packageManagers: PackageManagerInfo[] = [];

  if (ctx.files.composerJson !== undefined || ctx.files.composerLockPath !== undefined) {
    packageManagers.push({
      name: "unknown",
      version: composerResult.failedToStart || composerResult.timedOut
        ? undefined
        : composerResult.stdout.split(/\r?\n/u)[0]?.trim() || undefined,
      source: composerResult.failedToStart ? "unknown" : "detected",
      evidence: [ctx.files.composerJsonPath ?? ctx.files.composerLockPath ?? "composer.json"],
    });
  }

  return {
    detected: true,
    packageManagers,
    runtimes,
  };
}

export const phpStackModule: StackModule = {
  id: "php",
  name: "PHP / Composer",
  async detect(ctx: ProjectContext): Promise<boolean> {
    const result = await detectPhpProject(ctx);
    return result.detected;
  },
  checkers: [phpBasicChecker],
};
