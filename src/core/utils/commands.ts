import { spawn } from "node:child_process";

export type CommandResult = {
  command: string;
  args: string[];
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  failedToStart: boolean;
};

export async function runReadOnlyCommand(
  command: string,
  args: string[],
  options?: {
    timeoutMs?: number;
  },
): Promise<CommandResult> {
  const timeoutMs = options?.timeoutMs ?? 2_000;

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;

    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    const finish = (result: CommandResult): void => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", () => {
      finish({
        command,
        args,
        stdout,
        stderr,
        exitCode: null,
        timedOut: false,
        failedToStart: true,
      });
    });

    child.on("close", (exitCode) => {
      finish({
        command,
        args,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode,
        timedOut,
        failedToStart: false,
      });
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
  });
}
