import path from "node:path";

import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { scanSourceFiles } from "../../../utils/sourceScan.js";

function findEnvKeys(content: string): Set<string> {
  const keys = new Set<string>();
  const patterns = [
    /process\.env\.([A-Z0-9_]+)/gu,
    /Bun\.env\.([A-Z0-9_]+)/gu,
    /Deno\.env\.get\(\s*["']([A-Z0-9_]+)["']\s*\)/gu,
  ];

  for (const pattern of patterns) {
    for (const match of content.matchAll(pattern)) {
      const key = match[1];
      if (key !== undefined) {
        keys.add(key);
      }
    }
  }

  return keys;
}

export const envUsageChecker: Checker = {
  id: "js-env-usage",
  title: "Environment variable usage",
  category: "env",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const sourceFiles = await scanSourceFiles(ctx.root);
    const usedKeys = new Map<string, string[]>();

    for (const file of sourceFiles) {
      const relativePath = path.relative(ctx.root, file.path);
      for (const key of findEnvKeys(file.content)) {
        const existing = usedKeys.get(key) ?? [];
        if (!existing.includes(relativePath)) {
          existing.push(relativePath);
        }
        usedKeys.set(key, existing);
      }
    }

    if (usedKeys.size === 0) {
      return [];
    }

    const documentedKeys = new Set(Object.keys(ctx.files.envExample ?? {}));
    const missingDocumentation = [...usedKeys.keys()].filter((key) => !documentedKeys.has(key)).sort();

    if (missingDocumentation.length > 0) {
      return [{
        id: "js-env-usage-undocumented",
        stack: "js",
        title: "Environment keys used in code are missing from .env.example",
        status: "warning",
        severity: "medium",
        category: "env",
        message: "Source code references environment variables that are not documented in .env.example.",
        evidence: missingDocumentation.map((key) => `${key} used in ${usedKeys.get(key)?.join(", ")}`),
        suggestion: "Document required environment keys in .env.example without adding secret values.",
      }];
    }

    return [{
      id: "js-env-usage-documented",
      stack: "js",
      title: "Environment usage is documented",
      status: "passed",
      severity: "low",
      category: "env",
      message: "Environment keys used in source files are covered by .env.example.",
      evidence: [...usedKeys.keys()].sort().map((key) => `${key} used in source files`),
    }];
  },
};
