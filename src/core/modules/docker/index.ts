import type { RuntimeInfo, ProjectContext, StackModule } from "../../types.js";
import { runReadOnlyCommand } from "../../utils/commands.js";
import { dockerBasicChecker } from "./checkers/basic.js";

export async function detectDockerProject(ctx: ProjectContext): Promise<{
  detected: boolean;
  runtimes: RuntimeInfo[];
}> {
  const detected = Boolean(ctx.files.dockerFilePath || ctx.files.dockerComposePath);

  if (!detected) {
    return {
      detected: false,
      runtimes: [],
    };
  }

  const [dockerResult, composeResult] = await Promise.all([
    runReadOnlyCommand("docker", ["--version"]),
    runReadOnlyCommand("docker", ["compose", "version"]),
  ]);

  const runtimes: RuntimeInfo[] = [
    {
      name: "unknown",
      version: dockerResult.failedToStart || dockerResult.timedOut
        ? undefined
        : dockerResult.stdout || undefined,
      source: ctx.files.dockerFilePath ?? ctx.files.dockerComposePath,
    },
  ];

  if (!composeResult.failedToStart && !composeResult.timedOut && composeResult.stdout !== "") {
    runtimes.push({
      name: "unknown",
      version: composeResult.stdout,
      source: ctx.files.dockerComposePath,
    });
  }

  return {
    detected: true,
    runtimes,
  };
}

export const dockerStackModule: StackModule = {
  id: "docker",
  name: "Docker / Docker Compose",
  async detect(ctx: ProjectContext): Promise<boolean> {
    const result = await detectDockerProject(ctx);
    return result.detected;
  },
  checkers: [dockerBasicChecker],
};
