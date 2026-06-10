import type { PackageManagerInfo, ProjectContext, RuntimeInfo, StackModule } from "../../types.js";
import { runReadOnlyCommand } from "../../utils/commands.js";
import { dependencyInstalledChecker } from "./checkers/dependencyInstalled.js";
import { envExampleChecker } from "./checkers/envExample.js";
import { envUsageChecker } from "./checkers/envUsage.js";
import { packageManagerChecker } from "./checkers/packageManager.js";
import { portConflictChecker } from "./checkers/portConflict.js";
import { readmeMismatchChecker } from "./checkers/readmeMismatch.js";
import { runtimeVersionChecker } from "./checkers/runtimeVersion.js";
import { scriptsChecker } from "./checkers/scripts.js";
import { workspaceChecker } from "./checkers/workspace.js";

const LOCKFILE_PACKAGE_MANAGERS = [
  { fileName: "bun.lock", name: "bun" },
  { fileName: "bun.lockb", name: "bun" },
  { fileName: "yarn.lock", name: "yarn" },
  { fileName: "pnpm-lock.yaml", name: "pnpm" },
  { fileName: "package-lock.json", name: "npm" },
] as const satisfies ReadonlyArray<{
  fileName: keyof ProjectContext["files"]["rootEntries"];
  name: PackageManagerInfo["name"];
}>;

function dedupePackageManagers(packageManagers: PackageManagerInfo[]): PackageManagerInfo[] {
  const byName = new Map<PackageManagerInfo["name"], PackageManagerInfo>();

  for (const entry of packageManagers) {
    const existing = byName.get(entry.name);
    if (existing === undefined) {
      byName.set(entry.name, entry);
      continue;
    }

    existing.evidence = [...new Set([...existing.evidence, ...entry.evidence])];
  }

  return [...byName.values()];
}

export async function detectJsProject(ctx: ProjectContext): Promise<{
  detected: boolean;
  packageManagers: PackageManagerInfo[];
  runtimes: RuntimeInfo[];
}> {
  const lockfileManagers = LOCKFILE_PACKAGE_MANAGERS
    .filter((entry) => ctx.files.rootEntries[entry.fileName])
    .map<PackageManagerInfo>((entry) => ({
      name: entry.name,
      source: "lockfile",
      evidence: [entry.fileName],
    }));

  const packageManagers = dedupePackageManagers(lockfileManagers);
  const detected = ctx.files.packageJson !== undefined || packageManagers.length > 0;

  if (!detected) {
    return {
      detected: false,
      packageManagers: [],
      runtimes: [],
    };
  }

  if (packageManagers.length === 0) {
    packageManagers.push({
      name: "unknown",
      source: "unknown",
      evidence: [],
    });
  }

  const prefersBun = packageManagers.some((entry) => entry.name === "bun");
  const runtimeCommand = prefersBun ? "bun" : "node";
  const runtimeResult = await runReadOnlyCommand(runtimeCommand, ["--version"]);

  return {
    detected: true,
    packageManagers,
    runtimes: [
      {
        name: prefersBun ? "bun" : "node",
        version: runtimeResult.failedToStart || runtimeResult.timedOut
          ? undefined
          : runtimeResult.stdout || undefined,
        requiredVersion: prefersBun
          ? ctx.files.packageJson?.engines?.bun
          : ctx.files.packageJson?.engines?.node,
        source: ctx.files.packageJsonPath ?? packageManagers[0]?.evidence[0],
      },
    ],
  };
}

export const jsStackModule: StackModule = {
  id: "js",
  name: "JavaScript / TypeScript / Node.js / Bun",
  async detect(ctx: ProjectContext): Promise<boolean> {
    const result = await detectJsProject(ctx);
    return result.detected;
  },
  checkers: [
    packageManagerChecker,
    runtimeVersionChecker,
    scriptsChecker,
    dependencyInstalledChecker,
    envExampleChecker,
    envUsageChecker,
    portConflictChecker,
    workspaceChecker,
    readmeMismatchChecker,
  ],
};
