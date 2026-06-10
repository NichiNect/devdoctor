import type { CheckResult, Checker, PackageManagerName, ProjectContext } from "../../../types.js";

const README_INSTALL_MISMATCHES: ReadonlyArray<{
  packageManager: PackageManagerName;
  patterns: RegExp[];
}> = [
  { packageManager: "yarn", patterns: [/npm install/iu, /npm ci/iu] },
  { packageManager: "pnpm", patterns: [/npm install/iu, /npm ci/iu] },
  { packageManager: "bun", patterns: [/npm install/iu, /npm ci/iu] },
];

function getPrimaryPackageManager(ctx: ProjectContext): PackageManagerName {
  return ctx.detected.packageManagers.find((entry) => entry.name !== "unknown")?.name ?? "unknown";
}

function getReadmeScriptMentions(readme: string): string[] {
  const matches = new Set<string>();
  const patterns = [
    /npm run ([a-z0-9:_-]+)/giu,
    /yarn ([a-z0-9:_-]+)/giu,
    /pnpm ([a-z0-9:_-]+)/giu,
    /bun run ([a-z0-9:_-]+)/giu,
  ];

  for (const pattern of patterns) {
    for (const match of readme.matchAll(pattern)) {
      const scriptName = match[1];
      if (scriptName !== undefined && !["install", "ci"].includes(scriptName)) {
        matches.add(scriptName);
      }
    }
  }

  return [...matches];
}

export const readmeMismatchChecker: Checker = {
  id: "js-readme-mismatch",
  title: "README setup consistency",
  category: "docs",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js") || ctx.files.readme === undefined) {
      return [];
    }

    const readme = ctx.files.readme;
    const packageManager = getPrimaryPackageManager(ctx);
    const scripts = ctx.files.packageJson?.scripts ?? {};
    const evidence: string[] = [];

    for (const rule of README_INSTALL_MISMATCHES) {
      if (packageManager !== rule.packageManager) {
        continue;
      }

      if (rule.patterns.some((pattern) => pattern.test(readme))) {
        evidence.push(`README mentions npm install while ${packageManager} lockfile is present`);
      }
    }

    if (ctx.files.envExample !== undefined && !/\.env\b/iu.test(readme)) {
      evidence.push("README does not mention .env setup, but .env.example exists");
    }

    for (const scriptName of getReadmeScriptMentions(readme)) {
      if (typeof scripts[scriptName] !== "string") {
        evidence.push(`README references missing script: ${scriptName}`);
      }
    }

    if (evidence.length === 0) {
      return [{
        id: "js-readme-consistent",
        stack: "js",
        title: "README setup looks consistent",
        status: "passed",
        severity: "low",
        category: "docs",
        message: "README instructions match the detected JS project setup at a basic level.",
        evidence: [],
      }];
    }

    return [{
      id: "js-readme-mismatch-found",
      stack: "js",
      title: "README setup mismatch detected",
      status: "warning",
      severity: evidence.some((line) => line.includes("missing script")) ? "medium" : "low",
      category: "docs",
      message: "README instructions do not fully match the detected project setup.",
      evidence,
      suggestion: "Update the README so new contributors follow the current setup path.",
    }];
  },
};
