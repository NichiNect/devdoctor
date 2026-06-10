import type { CheckResult, Checker, PackageManagerInfo, ProjectContext } from "../../../types.js";

const KNOWN_LOCKFILES = ["bun.lock", "bun.lockb", "yarn.lock", "pnpm-lock.yaml", "package-lock.json"] as const;

function getKnownLockfiles(ctx: ProjectContext): string[] {
  return KNOWN_LOCKFILES.filter((fileName) => ctx.files.rootEntries[fileName]);
}

function getKnownPackageManagers(ctx: ProjectContext): PackageManagerInfo[] {
  return ctx.detected.packageManagers.filter((entry) => entry.name !== "unknown");
}

export const packageManagerChecker: Checker = {
  id: "js-package-manager",
  title: "Package manager detection",
  category: "package-manager",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const lockfiles = getKnownLockfiles(ctx);
    const packageManagers = getKnownPackageManagers(ctx);

    if (lockfiles.length === 1 && packageManagers.length === 1) {
      return [{
        id: "js-package-manager-single-lockfile",
        stack: "js",
        title: "Package manager lockfile detected",
        status: "passed",
        severity: "low",
        category: "package-manager",
        message: `Detected ${packageManagers[0].name} from a single lockfile.`,
        evidence: lockfiles,
      }];
    }

    if (lockfiles.length > 1) {
      return [{
        id: "js-package-manager-multiple-lockfiles",
        stack: "js",
        title: "Multiple lockfiles detected",
        status: "warning",
        severity: "medium",
        category: "package-manager",
        message: "Multiple package manager lockfiles were found.",
        evidence: lockfiles,
        suggestion: "Keep one package manager per project to avoid inconsistent installs.",
      }];
    }

    return [{
      id: "js-package-manager-no-lockfile",
      stack: "js",
      title: "No lockfile detected",
      status: "info",
      severity: "low",
      category: "package-manager",
      message: "No known package manager lockfile was found.",
      evidence: [],
      suggestion: "Commit one lockfile so installs are reproducible across machines.",
    }];
  },
};
