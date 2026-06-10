import type { CheckResult, Checker, ProjectContext, WorkspacePatterns } from "../../../types.js";

function normalizeWorkspacePatterns(workspaces: WorkspacePatterns | undefined): string[] {
  if (workspaces === undefined) {
    return [];
  }

  if (Array.isArray(workspaces)) {
    return workspaces;
  }

  const packages = workspaces.packages;
  return Array.isArray(packages) ? packages : [];
}

function parsePnpmWorkspacePatterns(text: string | undefined): string[] {
  if (text === undefined) {
    return [];
  }

  return text
    .split(/\r?\n/u)
    .map((line) => /^\s*-\s+(.+)\s*$/u.exec(line)?.[1]?.trim())
    .filter((line): line is string => line !== undefined && line !== "");
}

export const workspaceChecker: Checker = {
  id: "js-workspace",
  title: "Workspace detection",
  category: "workspace",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const packageJsonPatterns = normalizeWorkspacePatterns(ctx.files.packageJson?.workspaces);
    const pnpmPatterns = parsePnpmWorkspacePatterns(ctx.files.pnpmWorkspace);
    const patterns = [...new Set([...packageJsonPatterns, ...pnpmPatterns])];

    if (patterns.length === 0) {
      return [];
    }

    return [{
      id: "js-workspace-detected",
      stack: "js",
      title: "Workspace detected",
      status: "info",
      severity: "low",
      category: "workspace",
      message: "Workspace configuration detected. Deep workspace scanning is not supported yet.",
      evidence: patterns.map((pattern) => `workspace: ${pattern}`),
      suggestion: "Run DevDoctor inside a specific workspace package for now.",
      commands: ["cd apps/web", "npx devdoctor scan"],
    }];
  },
};
