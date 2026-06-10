import type {
  PackageManagerInfo,
  ProjectContext,
  RuntimeInfo,
  StackId,
} from "./types.js";

const LOCKFILE_PACKAGE_MANAGERS = [
  { fileName: "bun.lock", name: "bun" },
  { fileName: "bun.lockb", name: "bun" },
  { fileName: "yarn.lock", name: "yarn" },
  { fileName: "pnpm-lock.yaml", name: "pnpm" },
  { fileName: "package-lock.json", name: "npm" },
] as const satisfies ReadonlyArray<{
  fileName: string;
  name: PackageManagerInfo["name"];
}>;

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

export async function detectStacks(ctx: ProjectContext): Promise<void> {
  const detectedStacks: StackId[] = [];
  const runtimes: RuntimeInfo[] = [];
  const packageManagers: PackageManagerInfo[] = [];

  for (const lockfile of LOCKFILE_PACKAGE_MANAGERS) {
    if (ctx.files.rootEntries[lockfile.fileName]) {
      packageManagers.push({
        name: lockfile.name,
        source: "lockfile",
        evidence: [lockfile.fileName],
      });
    }
  }

  if (ctx.files.packageJson !== undefined || packageManagers.length > 0) {
    pushUniqueStack(detectedStacks, "js");
    pushRuntime(runtimes, {
      name: packageManagers.some((entry) => entry.name === "bun") ? "bun" : "node",
      source: ctx.files.packageJsonPath ?? packageManagers[0]?.evidence[0],
    });
  }

  if (ctx.files.denoConfig !== undefined) {
    pushUniqueStack(detectedStacks, "deno");
    pushRuntime(runtimes, {
      name: "deno",
      source: ctx.files.denoConfigPath,
    });
  }

  if (ctx.files.goMod !== undefined) {
    pushUniqueStack(detectedStacks, "go");
    pushRuntime(runtimes, {
      name: "go",
      source: ctx.files.goModPath,
    });
  }

  if (
    ctx.files.composerJson !== undefined ||
    ctx.files.composerLockPath !== undefined ||
    ctx.files.artisanPath !== undefined
  ) {
    pushUniqueStack(detectedStacks, "php");
    pushRuntime(runtimes, {
      name: "php",
      source: ctx.files.composerJsonPath ?? ctx.files.artisanPath ?? ctx.files.composerLockPath,
    });
  }

  if (ctx.files.dockerFilePath !== undefined || ctx.files.dockerComposePath !== undefined) {
    pushUniqueStack(detectedStacks, "docker");
  }

  if (ctx.files.readme !== undefined) {
    pushUniqueStack(detectedStacks, "docs");
  }

  ctx.detected.stacks = detectedStacks;
  ctx.detected.runtimes = runtimes;
  ctx.detected.packageManagers = packageManagers;
}
