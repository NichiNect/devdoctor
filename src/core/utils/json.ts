import { safeReadText } from "./fs.js";

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function stripJsonComments(text: string): string {
  let result = "";
  let inString = false;
  let isEscaped = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let index = 0; index < text.length; index += 1) {
    const current = text[index];
    const next = text[index + 1];

    if (inLineComment) {
      if (current === "\n") {
        inLineComment = false;
        result += current;
      }
      continue;
    }

    if (inBlockComment) {
      if (current === "*" && next === "/") {
        inBlockComment = false;
        index += 1;
      }
      continue;
    }

    if (!inString && current === "/" && next === "/") {
      inLineComment = true;
      index += 1;
      continue;
    }

    if (!inString && current === "/" && next === "*") {
      inBlockComment = true;
      index += 1;
      continue;
    }

    result += current;

    if (current === "\"" && !isEscaped) {
      inString = !inString;
    }

    isEscaped = current === "\\" && !isEscaped;
    if (current !== "\\") {
      isEscaped = false;
    }
  }

  return result;
}

function stripTrailingCommas(text: string): string {
  return text.replace(/,\s*([}\]])/gu, "$1");
}

export function parseJsonText<T>(text: string): T | undefined {
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

export function parseJsonLikeText<T>(text: string): T | undefined {
  const normalizedText = stripTrailingCommas(stripJsonComments(stripBom(text)));
  return parseJsonText<T>(normalizedText);
}

export async function safeReadJson<T>(
  filePath: string,
  options?: {
    allowComments?: boolean;
  },
): Promise<T | undefined> {
  const text = await safeReadText(filePath);

  if (text === undefined) {
    return undefined;
  }

  if (options?.allowComments) {
    return parseJsonLikeText<T>(text);
  }

  return parseJsonText<T>(stripBom(text));
}
