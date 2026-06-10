import path from "node:path";

import type { CheckResult, Checker, PackageManagerName, ProjectContext } from "../../../types.js";
import { fileExists } from "../../../utils/fs.js";

function getInstallCommand(packageManager: PackageManagerName): string {
  switch (packageManager) {
    case "yarn":
      return "yarn install";
    case "pnpm":
      return "pnpm install";
    case "bun":
      return "bun install";
    case "npm":
    case "unknown":
      return "npm install";
  }
}

function getPrimaryPackageManager(ctx: ProjectContext): PackageManagerName {
  return ctx.detected.packageManagers.find((entry) => entry.name !== "unknown")?.name ?? "unknown";
}

export const dependencyInstalledChecker: Checker = {
  id: "js-dependencies-installed",
  title: "Dependencies installed",
  category: "dependency",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const nodeModulesPath = path.join(ctx.root, "node_modules");
    const hasNodeModules = await fileExists(nodeModulesPath);
    const packageManager = getPrimaryPackageManager(ctx);
    const installCommand = getInstallCommand(packageManager);

    if (packageManager === "bun") {
      if (hasNodeModules) {
        return [{
          id: "js-dependencies-bun-installed",
          stack: "js",
          title: "Dependencies directory detected",
          status: "passed",
          severity: "low",
          category: "dependency",
          message: "node_modules is present for this Bun project.",
          evidence: ["node_modules"],
        }];
      }

      return [{
        id: "js-dependencies-bun-lock-only",
        stack: "js",
        title: "Bun lockfile detected",
        status: "info",
        severity: "low",
        category: "dependency",
        message: "Bun lockfile is present, but node_modules was not found.",
        evidence: ["bun.lock or bun.lockb"],
        suggestion: "Install dependencies if this machine has not been set up yet.",
        commands: [installCommand],
      }];
    }

    if (hasNodeModules) {
      return [{
        id: "js-dependencies-installed",
        stack: "js",
        title: "Dependencies directory detected",
        status: "passed",
        severity: "low",
        category: "dependency",
        message: "node_modules is present.",
        evidence: ["node_modules"],
      }];
    }

    return [{
      id: "js-dependencies-missing",
      stack: "js",
      title: "Dependencies directory missing",
      status: "warning",
      severity: "medium",
      category: "dependency",
      message: "node_modules was not found.",
      evidence: [],
      suggestion: "Install dependencies before trying to run the project.",
      commands: [installCommand],
    }];
  },
};
