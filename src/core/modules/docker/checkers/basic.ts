import type { CheckResult, Checker, ProjectContext } from "../../../types.js";
import { runReadOnlyCommand } from "../../../utils/commands.js";

function getDetectionEvidence(ctx: ProjectContext): string[] {
  const evidence: string[] = [];

  if (ctx.files.dockerFilePath !== undefined) {
    evidence.push(ctx.files.dockerFilePath);
  }
  if (ctx.files.dockerComposePath !== undefined) {
    evidence.push(ctx.files.dockerComposePath);
  }

  return evidence;
}

export const dockerBasicChecker: Checker = {
  id: "docker-basic",
  title: "Docker project detection",
  category: "docker",
  async run(ctx: ProjectContext): Promise<CheckResult[]> {
    if (!ctx.detected.stacks.includes("docker")) {
      return [];
    }

    const evidence = getDetectionEvidence(ctx);
    const [dockerResult, composeResult] = await Promise.all([
      runReadOnlyCommand("docker", ["--version"]),
      runReadOnlyCommand("docker", ["compose", "version"]),
    ]);
    const serviceNames = Object.keys(ctx.files.dockerCompose?.services ?? {}).sort();

    if (!dockerResult.failedToStart && !dockerResult.timedOut && dockerResult.stdout !== "") {
      evidence.push(dockerResult.stdout);
    } else {
      evidence.push("docker runtime not available");
    }

    if (ctx.files.dockerComposePath !== undefined) {
      if (!composeResult.failedToStart && !composeResult.timedOut && composeResult.stdout !== "") {
        evidence.push(composeResult.stdout);
      } else {
        evidence.push("docker compose not available");
      }
    }

    evidence.push(...serviceNames.map((service) => `compose service: ${service}`));

    const dockerMissing = dockerResult.failedToStart || dockerResult.timedOut || dockerResult.stdout === "";
    if (dockerMissing) {
      return [{
        id: "docker-basic-runtime-missing",
        stack: "docker",
        title: "Docker files detected but Docker is unavailable",
        status: "warning",
        severity: "medium",
        category: "docker",
        message: "Project files indicate Docker is used, but Docker is not available on this machine.",
        evidence,
      }];
    }

    return [{
      id: "docker-basic-detected",
      stack: "docker",
      title: "Docker files detected",
      status: "info",
      severity: "low",
      category: "docker",
      message: serviceNames.length > 0
        ? "Detected Docker configuration and parsed Compose service names."
        : "Detected Docker configuration.",
      evidence,
    }];
  },
};
