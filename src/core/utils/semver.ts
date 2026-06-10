type Operator = ">" | ">=" | "<" | "<=" | "=";

type Version = {
  major: number;
  minor: number;
  patch: number;
};

function normalizeVersionPart(value: string | undefined): number {
  if (value === undefined || value === "" || value === "x" || value === "*") {
    return 0;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function parseVersion(input: string): Version | undefined {
  const cleaned = input.trim().replace(/^[v=]+/u, "").split("-")[0];
  const match = /^(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/u.exec(cleaned);

  if (match === null) {
    return undefined;
  }

  return {
    major: normalizeVersionPart(match[1]),
    minor: normalizeVersionPart(match[2]),
    patch: normalizeVersionPart(match[3]),
  };
}

export function compareVersions(left: Version, right: Version): number {
  if (left.major !== right.major) {
    return left.major - right.major;
  }

  if (left.minor !== right.minor) {
    return left.minor - right.minor;
  }

  return left.patch - right.patch;
}

function testComparator(version: Version, operator: Operator, expected: Version): boolean {
  const comparison = compareVersions(version, expected);

  switch (operator) {
    case ">":
      return comparison > 0;
    case ">=":
      return comparison >= 0;
    case "<":
      return comparison < 0;
    case "<=":
      return comparison <= 0;
    case "=":
      return comparison === 0;
  }
}

function expandCaret(version: Version): Array<{ operator: Operator; version: Version }> {
  const upperBound = version.major > 0
    ? { major: version.major + 1, minor: 0, patch: 0 }
    : version.minor > 0
      ? { major: 0, minor: version.minor + 1, patch: 0 }
      : { major: 0, minor: 0, patch: version.patch + 1 };

  return [
    { operator: ">=", version },
    { operator: "<", version: upperBound },
  ];
}

function expandTilde(version: Version): Array<{ operator: Operator; version: Version }> {
  return [
    { operator: ">=", version },
    { operator: "<", version: { major: version.major, minor: version.minor + 1, patch: 0 } },
  ];
}

function parseToken(token: string): Array<{ operator: Operator; version: Version }> {
  const trimmed = token.trim();
  if (trimmed === "" || trimmed === "*") {
    return [];
  }

  const match = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/u.exec(trimmed);
  if (match === null) {
    return [];
  }

  const [, rawOperator = "=", rawVersion] = match;
  const version = parseVersion(rawVersion);

  if (version === undefined) {
    return [];
  }

  if (rawOperator === "^") {
    return expandCaret(version);
  }

  if (rawOperator === "~") {
    return expandTilde(version);
  }

  return [{ operator: rawOperator as Operator, version }];
}

export function satisfiesVersion(versionText: string, rangeText: string): boolean {
  const version = parseVersion(versionText);
  if (version === undefined) {
    return false;
  }

  const disjunctions = rangeText.split("||").map((entry) => entry.trim()).filter(Boolean);
  if (disjunctions.length === 0) {
    return true;
  }

  return disjunctions.some((group) => {
    const comparators = group
      .split(/\s+/u)
      .flatMap((token) => parseToken(token))
      .filter((entry) => entry.version !== undefined);

    if (comparators.length === 0) {
      return false;
    }

    return comparators.every((comparator) => testComparator(version, comparator.operator, comparator.version));
  });
}
