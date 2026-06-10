import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

export async function safeReadText(filePath: string): Promise<string | undefined> {
  try {
    return await readFile(filePath, "utf8");
  } catch {
    return undefined;
  }
}

export function toRelativePath(root: string, targetPath: string): string {
  const relativePath = path.relative(root, targetPath);
  return relativePath === "" ? "." : relativePath;
}
