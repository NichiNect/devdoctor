import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const IGNORED_DIRECTORIES = new Set([
  ".devdoctor",
  ".git",
  "build",
  "coverage",
  "dist",
  "node_modules",
]);

const DEFAULT_EXTENSIONS = new Set([
  ".cjs",
  ".cts",
  ".env",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".tsx",
  ".ts",
]);

export async function scanSourceFiles(
  root: string,
  options?: {
    maxFileSizeBytes?: number;
    allowedExtensions?: ReadonlySet<string>;
  },
): Promise<Array<{ path: string; content: string }>> {
  const maxFileSizeBytes = options?.maxFileSizeBytes ?? 256 * 1024;
  const allowedExtensions = options?.allowedExtensions ?? DEFAULT_EXTENSIONS;
  const results: Array<{ path: string; content: string }> = [];

  async function walk(currentPath: string): Promise<void> {
    let entries;

    try {
      entries = await readdir(currentPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const absolutePath = path.join(currentPath, entry.name);

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) {
          continue;
        }

        await walk(absolutePath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const extension = path.extname(entry.name);
      if (!allowedExtensions.has(extension)) {
        continue;
      }

      let fileStat;
      try {
        fileStat = await stat(absolutePath);
      } catch {
        continue;
      }

      if (fileStat.size > maxFileSizeBytes) {
        continue;
      }

      let content: string;
      try {
        content = await readFile(absolutePath, "utf8");
      } catch {
        continue;
      }

      results.push({
        path: absolutePath,
        content,
      });
    }
  }

  await walk(root);
  return results;
}
