import { denoStackModule, detectDenoProject } from "./modules/deno/index.js";
import { detectDockerProject, dockerStackModule } from "./modules/docker/index.js";
import { detectGoProject, goStackModule } from "./modules/go/index.js";
import { detectJsProject, jsStackModule } from "./modules/js/index.js";
import { detectPhpProject, phpStackModule } from "./modules/php/index.js";
import type { PackageManagerInfo, ProjectContext, RuntimeInfo, StackId, StackModule } from "./types.js";

function pushUniqueStack(stacks: StackId[], stack: StackId): void {
  if (!stacks.includes(stack)) {
    stacks.push(stack);
  }
}

function pushRuntime(runtimes: RuntimeInfo[], runtime: RuntimeInfo): void {
  if (!runtimes.some((existing) => existing.name === runtime.name)) {
    runtimes.push(runtime);
  }
}

function pushPackageManager(packageManagers: PackageManagerInfo[], packageManager: PackageManagerInfo): void {
  const existing = packageManagers.find((entry) => entry.name === packageManager.name);

  if (existing === undefined) {
    packageManagers.push(packageManager);
    return;
  }

  existing.version ??= packageManager.version;
  existing.source = existing.source === "unknown" ? packageManager.source : existing.source;
  existing.evidence = [...new Set([...existing.evidence, ...packageManager.evidence])];
}

export const stackModules: StackModule[] = [
  jsStackModule,
  denoStackModule,
  goStackModule,
  phpStackModule,
  dockerStackModule,
];

export async function detectStacks(ctx: ProjectContext): Promise<void> {
  const detectedStacks: StackId[] = [];
  const runtimes: RuntimeInfo[] = [];
  const packageManagers: PackageManagerInfo[] = [];

  if (ctx.files.readme !== undefined) {
    pushUniqueStack(detectedStacks, "docs");
  }

  const [jsResult, denoResult, goResult, phpResult, dockerResult] = await Promise.all([
    detectJsProject(ctx),
    detectDenoProject(ctx),
    detectGoProject(ctx),
    detectPhpProject(ctx),
    detectDockerProject(ctx),
  ]);

  if (jsResult.detected) {
    pushUniqueStack(detectedStacks, "js");
    for (const runtime of jsResult.runtimes) {
      pushRuntime(runtimes, runtime);
    }
    for (const packageManager of jsResult.packageManagers) {
      pushPackageManager(packageManagers, packageManager);
    }
  }

  if (denoResult.detected) {
    pushUniqueStack(detectedStacks, "deno");
    for (const runtime of denoResult.runtimes) {
      pushRuntime(runtimes, runtime);
    }
  }

  if (goResult.detected) {
    pushUniqueStack(detectedStacks, "go");
    for (const runtime of goResult.runtimes) {
      pushRuntime(runtimes, runtime);
    }
  }

  if (phpResult.detected) {
    pushUniqueStack(detectedStacks, "php");
    for (const runtime of phpResult.runtimes) {
      pushRuntime(runtimes, runtime);
    }
    for (const packageManager of phpResult.packageManagers) {
      pushPackageManager(packageManagers, packageManager);
    }
  }

  if (dockerResult.detected) {
    pushUniqueStack(detectedStacks, "docker");
    for (const runtime of dockerResult.runtimes) {
      pushRuntime(runtimes, runtime);
    }
  }

  ctx.detected.stacks = detectedStacks;
  ctx.detected.runtimes = runtimes;
  ctx.detected.packageManagers = packageManagers;
}
