import path from "node:path";

import type { DevDoctorReport } from "../types.js";
import { writeTextFile } from "../utils/fs.js";

export const DEFAULT_JSON_REPORT_PATH = path.join(".devdoctor", "report.json");

function resolveJsonReportPath(outputPath: string): string {
  return path.join(".devdoctor", path.basename(outputPath));
}

export async function reportJson(report: DevDoctorReport, outputPath?: string): Promise<string[]> {
  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  const writtenPaths = [DEFAULT_JSON_REPORT_PATH];

  await writeTextFile(DEFAULT_JSON_REPORT_PATH, serialized);

  if (outputPath !== undefined) {
    const resolvedOutputPath = resolveJsonReportPath(outputPath);
    await writeTextFile(resolvedOutputPath, serialized);
    writtenPaths.push(resolvedOutputPath);
  }

  return writtenPaths;
}
