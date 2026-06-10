import net from "node:net";

export const COMMON_PORTS = [3000, 3001, 5173, 8080, 5432, 3306, 6379] as const;

export function extractPortsFromText(text: string): number[] {
  const matches = text.match(/\b(\d{2,5})\b/gu) ?? [];
  const ports = matches
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => value >= 1 && value <= 65535);

  return [...new Set(ports)];
}

export async function isPortBound(port: number, host = "127.0.0.1", timeoutMs = 300): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (result: boolean): void => {
      if (settled) {
        return;
      }

      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, host);
  });
}
