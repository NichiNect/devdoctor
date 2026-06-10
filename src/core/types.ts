export type StackId =
  | "js"
  | "deno"
  | "go"
  | "php"
  | "docker"
  | "docs"
  | "general";

export type RuntimeName =
  | "node"
  | "bun"
  | "deno"
  | "go"
  | "php"
  | "unknown";

export type RuntimeInfo = {
  name: RuntimeName;
  version?: string;
  requiredVersion?: string;
  source?: string;
};

export type PackageManagerInfo = {
  name: "npm" | "yarn" | "pnpm" | "bun" | "unknown";
  version?: string;
  source: "lockfile" | "detected" | "unknown";
  evidence: string[];
};

export type ScoreInfo = {
  value: number;
  max: 100;
  grade: "healthy" | "warning" | "critical" | "info";
  includedInOverall: boolean;
};

export type CheckStatus = "passed" | "warning" | "failed" | "info";
export type Severity = "low" | "medium" | "high";

export type CheckCategory =
  | "runtime"
  | "package-manager"
  | "dependency"
  | "env"
  | "port"
  | "workspace"
  | "docker"
  | "docs"
  | "config"
  | "general";

export type CheckResult = {
  id: string;
  stack: StackId;
  title: string;
  status: CheckStatus;
  severity: Severity;
  category: CheckCategory;
  message: string;
  evidence: string[];
  suggestion?: string;
  commands?: string[];
};

export type DevDoctorReport = {
  schemaVersion: "1.0";
  generatedAt: string;
  project: {
    name?: string;
    root: string;
    detectedStacks: StackId[];
    runtimes: RuntimeInfo[];
    packageManagers: PackageManagerInfo[];
  };
  scores: {
    overall: ScoreInfo;
    stacks: Partial<Record<StackId, ScoreInfo>>;
  };
  summary: {
    passed: number;
    warnings: number;
    failed: number;
    info: number;
  };
  results: CheckResult[];
};

export type ProjectContext = {
  root: string;
  files: {
    packageJson?: unknown;
    packageJsonPath?: string;
    readme?: string;
    readmePath?: string;
    env?: Record<string, string>;
    envExample?: Record<string, string>;
    dockerCompose?: unknown;
    dockerComposePath?: string;
    denoConfig?: unknown;
    denoConfigPath?: string;
    composerJson?: unknown;
    composerJsonPath?: string;
    goMod?: string;
    goModPath?: string;
  };
  detected: {
    stacks: StackId[];
    runtimes: RuntimeInfo[];
    packageManagers: PackageManagerInfo[];
  };
};

export type StackModule = {
  id: StackId;
  name: string;
  detect(ctx: ProjectContext): Promise<boolean>;
  checkers: Checker[];
};

export type Checker = {
  id: string;
  title: string;
  category: CheckCategory;
  run(ctx: ProjectContext): Promise<CheckResult[]>;
};
