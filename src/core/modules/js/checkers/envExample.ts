import type { CheckResult, Checker, ProjectContext } from "../../../types.js";

function getKeys(record: Record<string, true> | undefined): string[] {
  return record === undefined ? [] : Object.keys(record).sort();
}

export const envExampleChecker: Checker = {
  id: "js-env-example",
  title: "Environment file coverage",
  category: "env",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const exampleKeys = getKeys(ctx.files.envExample);
    const envKeys = getKeys(ctx.files.env);

    if (exampleKeys.length === 0) {
      return [];
    }

    if (envKeys.length === 0) {
      return [{
        id: "js-env-missing-file",
        stack: "js",
        title: ".env file missing",
        status: "warning",
        severity: "medium",
        category: "env",
        message: ".env.example exists, but .env was not found.",
        evidence: exampleKeys.map((key) => `.env.example requires ${key}`),
        suggestion: "Copy .env.example to .env and fill the required values.",
      }];
    }

    const missingKeys = exampleKeys.filter((key) => !envKeys.includes(key));
    if (missingKeys.length > 0) {
      return [{
        id: "js-env-missing-keys",
        stack: "js",
        title: "Missing required environment variables",
        status: "failed",
        severity: "high",
        category: "env",
        message: ".env is missing keys required by .env.example.",
        evidence: missingKeys.map((key) => `.env is missing ${key}`),
        suggestion: "Add the missing keys to .env without committing secret values.",
      }];
    }

    return [{
      id: "js-env-complete",
      stack: "js",
      title: "Environment file looks complete",
      status: "passed",
      severity: "low",
      category: "env",
      message: ".env includes all keys from .env.example.",
      evidence: exampleKeys.map((key) => `.env includes ${key}`),
    }];
  },
};
