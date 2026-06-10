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

export type PackageManagerName = "npm" | "yarn" | "pnpm" | "bun" | "unknown";
export type ScoreGrade = "healthy" | "warning" | "critical" | "info";

export type RuntimeInfo = {
  name: RuntimeName;
  version?: string;
  requiredVersion?: string;
  source?: string;
};

export type PackageManagerInfo = {
  name: PackageManagerName;
  version?: string;
  source: "lockfile" | "detected" | "unknown";
  evidence: string[];
};

export type ScoreInfo = {
  value: number;
  max: 100;
  grade: ScoreGrade;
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

export type JsonObject = Record<string, unknown>;

export type WorkspacePatterns = string[] | Record<string, string[]>;

export type PackageJsonMetadata = JsonObject & {
  name?: string;
  private?: boolean;
  packageManager?: string;
  scripts?: Record<string, string>;
  engines?: {
    node?: string;
    bun?: string;
    [key: string]: string | undefined;
  };
  workspaces?: WorkspacePatterns;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

export type EnvKeyMap = Record<string, true>;

export type DockerComposeService = {
  image?: string;
  build?: string | JsonObject;
  ports?: Array<string | number>;
  dependsOn?: string[] | Record<string, unknown>;
  environment?: string[] | Record<string, unknown>;
};

export type DockerComposeMetadata = JsonObject & {
  version?: string;
  name?: string;
  services?: Record<string, DockerComposeService>;
};

export type DenoTaskMap = Record<string, string>;

export type DenoConfigMetadata = JsonObject & {
  tasks?: DenoTaskMap;
  imports?: Record<string, string>;
  workspace?: string[] | JsonObject;
  nodeModulesDir?: boolean | "auto" | "manual";
  lock?: string | boolean | JsonObject;
};

export type ComposerJsonMetadata = JsonObject & {
  name?: string;
  description?: string;
  require?: Record<string, string>;
  "require-dev"?: Record<string, string>;
  scripts?: Record<string, string | string[]>;
};

export type RootFileName =
  | ".env"
  | ".env.example"
  | "Dockerfile"
  | "README.md"
  | "artisan"
  | "bun.lock"
  | "bun.lockb"
  | "compose.yml"
  | "composer.json"
  | "composer.lock"
  | "deno.json"
  | "deno.jsonc"
  | "deno.lock"
  | "docker-compose.yml"
  | "go.mod"
  | "go.sum"
  | "package-lock.json"
  | "package.json"
  | "pnpm-workspace.yaml"
  | "pnpm-lock.yaml"
  | "yarn.lock";

export type ProjectContext = {
  root: string;
  files: {
    packageJson?: PackageJsonMetadata;
    packageJsonPath?: string;
    readme?: string;
    readmePath?: string;
    env?: EnvKeyMap;
    envExample?: EnvKeyMap;
    dockerFilePath?: string;
    dockerCompose?: DockerComposeMetadata;
    dockerComposePath?: string;
    denoConfig?: DenoConfigMetadata;
    denoConfigPath?: string;
    composerJson?: ComposerJsonMetadata;
    composerJsonPath?: string;
    composerLockPath?: string;
    artisanPath?: string;
    goMod?: string;
    goModPath?: string;
    goSumPath?: string;
    pnpmWorkspace?: string;
    pnpmWorkspacePath?: string;
    rootEntries: Partial<Record<RootFileName, true>>;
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
