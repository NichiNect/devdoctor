import type { CheckResult, Checker, ProjectContext } from "../../../types.js";

const IMPORTANT_SCRIPTS = ["dev", "start", "build", "test", "lint"] as const;

export const scriptsChecker: Checker = {
  id: "js-scripts",
  title: "Package scripts",
  category: "general",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const scripts = ctx.files.packageJson?.scripts ?? {};
    const availableScripts = IMPORTANT_SCRIPTS.filter((name) => typeof scripts[name] === "string");

    if (availableScripts.length === 0) {
      return [{
        id: "js-scripts-missing",
        stack: "js",
        title: "No common scripts found",
        status: "warning",
        severity: "medium",
        category: "general",
        message: "package.json does not define common runnable scripts such as dev, start, build, test, or lint.",
        evidence: [],
      }];
    }

    if (!availableScripts.includes("dev") && availableScripts.includes("start")) {
      return [{
        id: "js-scripts-no-dev",
        stack: "js",
        title: "Development script missing",
        status: "info",
        severity: "low",
        category: "general",
        message: "A start script exists, but no dev script was found.",
        evidence: availableScripts.map((name) => `script: ${name}`),
      }];
    }

    return [{
      id: "js-scripts-present",
      stack: "js",
      title: "Common scripts detected",
      status: "passed",
      severity: "low",
      category: "general",
      message: "package.json includes runnable scripts for this project.",
      evidence: availableScripts.map((name) => `script: ${name}`),
    }];
  },
};
