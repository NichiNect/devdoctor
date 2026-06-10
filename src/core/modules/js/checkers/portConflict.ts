import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { COMMON_PORTS, extractPortsFromText, isPortBound } from "../../../utils/ports.js";

const ENV_PORT_HINTS: Readonly<Record<string, number>> = {
  APP_PORT: 3000,
  PORT: 3000,
  WEB_PORT: 3000,
};

function getCandidatePorts(ctx: ProjectContext): number[] {
  const ports = new Set<number>();
  const envKeys = Object.keys(ctx.files.env ?? {});

  for (const key of envKeys) {
    const hintedPort = ENV_PORT_HINTS[key];
    if (hintedPort !== undefined) {
      ports.add(hintedPort);
    }
  }

  const scripts = Object.values(ctx.files.packageJson?.scripts ?? {});
  for (const script of scripts) {
    for (const port of extractPortsFromText(script)) {
      ports.add(port);
    }
  }

  for (const port of COMMON_PORTS) {
    ports.add(port);
  }

  return [...ports].sort((left, right) => left - right);
}

export const portConflictChecker: Checker = {
  id: "js-port-conflict",
  title: "Port availability",
  category: "port",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("js")) {
      return [];
    }

    const candidatePorts = getCandidatePorts(ctx);
    const boundPorts: number[] = [];

    for (const port of candidatePorts) {
      if (await isPortBound(port)) {
        boundPorts.push(port);
      }
    }

    if (boundPorts.length > 0) {
      return [{
        id: "js-port-conflict-found",
        stack: "js",
        title: "Port already in use",
        status: "warning",
        severity: "medium",
        category: "port",
        message: "One or more likely application ports are already bound on localhost.",
        evidence: boundPorts.map((port) => `Port ${port} is in use`),
      }];
    }

    return [{
      id: "js-port-conflict-clear",
      stack: "js",
      title: "No likely port conflicts detected",
      status: "passed",
      severity: "low",
      category: "port",
      message: "Checked common and inferred ports and found no active conflicts.",
      evidence: candidatePorts.map((port) => `Checked port ${port}`),
    }];
  },
};
