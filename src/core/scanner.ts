import { DevDoctorReport } from './types.js';

export async function runScan(root: string): Promise<DevDoctorReport> {
  const generatedAt = new Date().toISOString();
  return {
    schemaVersion: "1.0",
    generatedAt,
    project: {
      root,
      detectedStacks: [],
      runtimes: [],
      packageManagers: [],
    },
    scores: {
      overall: {
        value: 100,
        max: 100,
        grade: "healthy",
        includedInOverall: true,
      },
      stacks: {},
    },
    summary: {
      passed: 0,
      warnings: 0,
      failed: 0,
      info: 0,
    },
    results: [],
  };
}
