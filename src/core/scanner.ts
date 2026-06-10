import path from "node:path";

import { detectStacks } from "./detector.js";
import { runDiagnosis } from "./diagnosis.js";
import { calculateScores, calculateSummary } from "./scoring.js";
import { parseEnvKeys } from "./utils/env.js";
import { fileExists, safeReadText, toRelativePath } from "./utils/fs.js";
import { safeReadJson } from "./utils/json.js";
import type {
  ComposerJsonMetadata,
  DenoConfigMetadata,
  DevDoctorReport,
  DockerComposeMetadata,
  PackageJsonMetadata,
  ProjectContext,
  RootFileName,
} from "./types.js";

const ROOT_FILES: readonly RootFileName[] = [
  ".env",
  ".env.example",
  "Dockerfile",
  "README.md",
  "artisan",
  "bun.lock",
  "bun.lockb",
  "compose.yml",
  "composer.json",
  "composer.lock",
  "deno.json",
  "deno.jsonc",
  "deno.lock",
  "docker-compose.yml",
  "go.mod",
  "go.sum",
  "package-lock.json",
  "package.json",
  "pnpm-workspace.yaml",
  "pnpm-lock.yaml",
  "yarn.lock",
];

async function loadEnvKeys(filePath: string): Promise<Record<string, true> | undefined> {
  const text = await safeReadText(filePath);
  return text === undefined ? undefined : parseEnvKeys(text);
}

function isNonEmptyObject(value: object | undefined): boolean {
  return value !== undefined && Object.keys(value).length > 0;
}

function cleanYamlScalar(value: string): string {
  return value.trim().replace(/^['"]|['"]$/gu, "");
}

function parseDockerComposeText(text: string): DockerComposeMetadata {
  const metadata: DockerComposeMetadata = {};
  const services: NonNullable<DockerComposeMetadata["services"]> = {};
  const lines = text.split(/\r?\n/u);
  let inServicesBlock = false;
  let servicesIndent: number | undefined;

  for (const rawLine of lines) {
    const withoutComment = rawLine.replace(/\s+#.*$/u, "");
    const trimmedLine = withoutComment.trim();

    if (trimmedLine === "") {
      continue;
    }

    const indent = withoutComment.length - withoutComment.trimStart().length;

    if (trimmedLine.startsWith("services:")) {
      inServicesBlock = true;
      servicesIndent = indent;
      continue;
    }

    if (inServicesBlock) {
      if (indent <= (servicesIndent ?? 0)) {
        inServicesBlock = false;
      } else {
        const serviceMatch = /^([A-Za-z0-9._-]+):\s*$/u.exec(trimmedLine);
        if (serviceMatch !== null) {
          services[serviceMatch[1]] = {};
          continue;
        }
      }
    }

    const scalarMatch = /^([A-Za-z0-9._-]+):\s*(.+)\s*$/u.exec(trimmedLine);
    if (scalarMatch === null) {
      continue;
    }

    const [, key, value] = scalarMatch;

    if (key === "version") {
      metadata.version = cleanYamlScalar(value);
    }

    if (key === "name") {
      metadata.name = cleanYamlScalar(value);
    }
  }

  if (Object.keys(services).length > 0) {
    metadata.services = services;
  }

  return metadata;
}

export async function createProjectContext(root: string): Promise<ProjectContext> {
  const normalizedRoot = path.resolve(root);
  const resolveFromRoot = (fileName: string): string => path.join(normalizedRoot, fileName);
  const toRelative = (fileName: string): string => toRelativePath(normalizedRoot, resolveFromRoot(fileName));

  const rootEntries: Partial<Record<RootFileName, true>> = {};
  const filePresence = await Promise.all(
    ROOT_FILES.map(async (fileName) => [fileName, await fileExists(resolveFromRoot(fileName))] as const),
  );

  for (const [fileName, exists] of filePresence) {
    if (exists) {
      rootEntries[fileName] = true;
    }
  }

  const [
    packageJson,
    readme,
    env,
    envExample,
    dockerComposePrimaryText,
    composeAltText,
    denoJson,
    denoJsonc,
    goMod,
    composerJson,
    pnpmWorkspace,
  ] = await Promise.all([
    rootEntries["package.json"] ? safeReadJson<PackageJsonMetadata>(resolveFromRoot("package.json")) : undefined,
    rootEntries["README.md"] ? safeReadText(resolveFromRoot("README.md")) : undefined,
    rootEntries[".env"] ? loadEnvKeys(resolveFromRoot(".env")) : undefined,
    rootEntries[".env.example"] ? loadEnvKeys(resolveFromRoot(".env.example")) : undefined,
    rootEntries["docker-compose.yml"] ? safeReadText(resolveFromRoot("docker-compose.yml")) : undefined,
    rootEntries["compose.yml"] ? safeReadText(resolveFromRoot("compose.yml")) : undefined,
    rootEntries["deno.json"] ? safeReadJson<DenoConfigMetadata>(resolveFromRoot("deno.json")) : undefined,
    rootEntries["deno.jsonc"]
      ? safeReadJson<DenoConfigMetadata>(resolveFromRoot("deno.jsonc"), { allowComments: true })
      : undefined,
    rootEntries["go.mod"] ? safeReadText(resolveFromRoot("go.mod")) : undefined,
    rootEntries["composer.json"] ? safeReadJson<ComposerJsonMetadata>(resolveFromRoot("composer.json")) : undefined,
    rootEntries["pnpm-workspace.yaml"] ? safeReadText(resolveFromRoot("pnpm-workspace.yaml")) : undefined,
  ]);

  const dockerComposeFileName = rootEntries["docker-compose.yml"]
    ? "docker-compose.yml"
    : rootEntries["compose.yml"]
      ? "compose.yml"
      : undefined;
  const dockerComposeText = dockerComposeFileName === "docker-compose.yml"
    ? dockerComposePrimaryText
    : composeAltText;
  const dockerComposeMetadata = dockerComposeText !== undefined ? parseDockerComposeText(dockerComposeText) : undefined;
  const denoConfigFileName = rootEntries["deno.json"]
    ? "deno.json"
    : rootEntries["deno.jsonc"]
      ? "deno.jsonc"
      : undefined;
  const denoConfigMetadata = denoConfigFileName === "deno.json" ? denoJson : denoJsonc;

  const context: ProjectContext = {
    root: normalizedRoot,
    files: {
      packageJson,
      packageJsonPath: rootEntries["package.json"] ? toRelative("package.json") : undefined,
      readme,
      readmePath: rootEntries["README.md"] ? toRelative("README.md") : undefined,
      env: isNonEmptyObject(env) ? env : undefined,
      envExample: isNonEmptyObject(envExample) ? envExample : undefined,
      dockerFilePath: rootEntries["Dockerfile"] ? toRelative("Dockerfile") : undefined,
      dockerCompose: dockerComposeMetadata,
      dockerComposePath: dockerComposeFileName !== undefined ? toRelative(dockerComposeFileName) : undefined,
      denoConfig: denoConfigMetadata,
      denoConfigPath: denoConfigFileName !== undefined ? toRelative(denoConfigFileName) : undefined,
      composerJson,
      composerJsonPath: rootEntries["composer.json"] ? toRelative("composer.json") : undefined,
      composerLockPath: rootEntries["composer.lock"] ? toRelative("composer.lock") : undefined,
      artisanPath: rootEntries["artisan"] ? toRelative("artisan") : undefined,
      goMod,
      goModPath: rootEntries["go.mod"] ? toRelative("go.mod") : undefined,
      goSumPath: rootEntries["go.sum"] ? toRelative("go.sum") : undefined,
      pnpmWorkspace,
      pnpmWorkspacePath: rootEntries["pnpm-workspace.yaml"] ? toRelative("pnpm-workspace.yaml") : undefined,
      rootEntries,
    },
    detected: {
      stacks: [],
      runtimes: [],
      packageManagers: [],
    },
  };

  await detectStacks(context);

  return context;
}

export async function runScan(root: string): Promise<DevDoctorReport> {
  const context = await createProjectContext(root);
  const results = await runDiagnosis(context);
  const generatedAt = new Date().toISOString();
  const projectName = context.files.packageJson?.name ?? path.basename(context.root);

  const report: DevDoctorReport = {
    schemaVersion: "1.0",
    generatedAt,
    project: {
      name: projectName,
      root: context.root,
      detectedStacks: context.detected.stacks,
      runtimes: context.detected.runtimes,
      packageManagers: context.detected.packageManagers,
    },
    scores: {
      overall: {
        value: 100,
        max: 100,
        grade: "healthy",
        includedInOverall: true,
      },
      stacks: {},
    },
    summary: calculateSummary(results),
    results,
  };

  calculateScores(report);

  return report;
}
