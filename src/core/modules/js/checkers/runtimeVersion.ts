import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { runReadOnlyCommand } from "../../../utils/commands.js";
import { satisfiesVersion } from "../../../utils/semver.js";

function hasBunLock(ctx: ProjectContext): boolean {
  return Boolean(ctx.files.rootEntries["bun.lock"] || ctx.files.rootEntries["bun.lockb"]);
}

export const runtimeVersionChecker: Checker = {
  id: "js-runtime-version",
  title: "Runtime version",
  category: "runtime",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const bunProject = hasBunLock(ctx);
    const command = bunProject ? "bun" : "node";
    const args = [bunProject ? "--version" : "--version"];
    const result = await runReadOnlyCommand(command, args);
    const runtimeLabel = bunProject ? "Bun" : "Node.js";
    const requiredVersion = bunProject
      ? ctx.files.packageJson?.engines?.bun
      : ctx.files.packageJson?.engines?.node;

    if (bunProject && (result.failedToStart || result.timedOut || result.stdout === "")) {
      return [{
        id: "js-runtime-bun-missing",
        stack: "js",
        title: "Bun runtime missing",
        status: "failed",
        severity: "high",
        category: "runtime",
        message: "Bun lockfile detected, but Bun is not available on this machine.",
        evidence: ["bun.lock or bun.lockb"],
        suggestion: "Install Bun before running this project.",
        commands: ["bun --version"],
      }];
    }

    if (result.failedToStart || result.timedOut || result.stdout === "") {
      return [{
        id: "js-runtime-missing",
        stack: "js",
        title: `${runtimeLabel} runtime unavailable`,
        status: "warning",
        severity: "medium",
        category: "runtime",
        message: `Could not read the current ${runtimeLabel} version.`,
        evidence: requiredVersion ? [`Required by package.json: ${requiredVersion}`] : [],
      }];
    }

    const version = result.stdout.split(/\r?\n/u)[0]?.trim();
    const evidence = [`Current ${runtimeLabel} version: ${version}`];

    if (requiredVersion !== undefined) {
      evidence.push(`Required by package.json: ${requiredVersion}`);
      if (!bunProject && !satisfiesVersion(version, requiredVersion)) {
        return [{
          id: "js-runtime-version-mismatch",
          stack: "js",
          title: "Node.js version mismatch",
          status: "failed",
          severity: "high",
          category: "runtime",
          message: "The current Node.js version does not satisfy package.json engines.node.",
          evidence,
          suggestion: "Switch to a compatible Node.js version before running the project.",
        }];
      }
    }

    return [{
      id: "js-runtime-version-ok",
      stack: "js",
      title: `${runtimeLabel} version detected`,
      status: "passed",
      severity: "low",
      category: "runtime",
      message: `Detected a usable ${runtimeLabel} runtime.`,
      evidence,
    }];
  },
};
