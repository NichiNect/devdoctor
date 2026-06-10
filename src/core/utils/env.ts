import type { EnvKeyMap } from "../types.js";

const ENV_KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function parseEnvKeys(text: string): EnvKeyMap {
  const keys: EnvKeyMap = {};

  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.trim();

    if (line === "" || line.startsWith("#")) {
      continue;
    }

    const withoutExport = line.startsWith("export ")
      ? line.slice("export ".length).trimStart()
      : line;
    const equalsIndex = withoutExport.indexOf("=");

    if (equalsIndex <= 0) {
      continue;
    }

    const key = withoutExport.slice(0, equalsIndex).trim();

    if (ENV_KEY_PATTERN.test(key)) {
      keys[key] = true;
    }
  }

  return keys;
}
