# SKILLS.md

This file is an implementation guide for AI coding agents working on DevDoctor.

Read this file before making code changes.

## Project Summary

DevDoctor is a zero-config local project setup scanner.

The user runs:

```bash
npx devdoctor scan
```

DevDoctor scans the current project and generates:

```txt
.devdoctor/report.json
```

Optionally, it can also generate:

```txt
custom JSON report via --output
Markdown report via --markdown
```

The user can run:

```bash
npx devdoctor serve
```

This serves a static dashboard that reads `.devdoctor/report.json`.

## Product Principles

1. DevDoctor is zero-config first.
2. DevDoctor should diagnose and suggest before trying to change anything.
3. DevDoctor should be safe for local projects.
4. DevDoctor should avoid destructive behavior.
5. DevDoctor must not store secret values.
6. DevDoctor should use evidence-based check results.
7. DevDoctor should be modular and easy to extend.
8. DevDoctor should keep dashboard behavior read-only unless a future feature explicitly adds safe command execution.
9. DevDoctor should support multiple project ecosystems through stack modules.
10. DevDoctor should keep terminal output friendly, compact, and actionable.

## Chosen Tech Stack

Use:

- Yarn as package manager
- Node.js + TypeScript for CLI/scanner
- Commander for CLI commands
- Ora for loading spinners
- Vite + React + TypeScript for dashboard
- JSON as source-of-truth report format
- Markdown as generated secondary report format

## Required CLI Commands

Implement:

```bash
devdoctor scan
devdoctor scan --json
devdoctor scan --output <path>
devdoctor scan --markdown <path>
devdoctor serve
```

Do not implement potentially destructive commands unless explicitly requested later.

Avoid implementing these by default:

```bash
devdoctor fix
devdoctor doctor --apply
```

## Package Binary Requirement

The package must expose a `devdoctor` binary through `package.json`.

```json
{
  "bin": {
    "devdoctor": "./dist/cli.js"
  }
}
```

The CLI entry file must include a Node shebang:

```ts
#!/usr/bin/env node
```

## Recommended Folder Structure

Use this simple structure:

```txt
devdoctor/
  src/
    cli.ts
    commands/
      scan.ts
      serve.ts
    core/
      types.ts
      scanner.ts
      detector.ts
      diagnosis.ts
      scoring.ts
      modules/
        js/
        deno/
        go/
        php/
        docker/
      checkers/
      reporters/
        terminal.ts
        json.ts
        markdown.ts
    dashboard/
      index.html
      src/
        App.tsx
        main.tsx
        components/
```

It is acceptable to adjust the structure, but keep responsibilities separate.

## Core Type Contract

Create and use these types.

```ts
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
```

Do not invent an incompatible report shape without updating all reporters and dashboard code.

## Scanner Context

Create a `ProjectContext` that contains:

```ts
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
```

Keep paths relative in report evidence when possible.

## Stack Module Contract

Each stack module should follow this shape:

```ts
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
```

## Stack Support Strategy

DevDoctor should support multiple project ecosystems through stack modules.

Recommended module groups:

- JavaScript / TypeScript / Node.js / Bun
- Deno
- Go
- PHP / Composer
- Docker / Docker Compose
- Docs / README checks
- General system checks

Some modules may start with basic detection before deeper diagnostics are added. Basic detection should usually produce `info` results and should not reduce score unless it identifies a concrete problem.

## Recommended Checkers

### JavaScript / Node.js / Bun

Implement these checkers:

1. Stack detection checker
2. Package manager detection checker
3. Runtime version checker
4. Scripts checker
5. Dependency installed checker
6. Env example checker
7. Env usage checker
8. Port conflict checker
9. Workspace detection checker
10. README mismatch checker

### Deno

Implement:

- Detect `deno.json`
- Detect `deno.jsonc`
- Detect `deno.lock`
- Try `deno --version`
- Detect `tasks` from Deno config if available
- Return info-only results unless a concrete issue is found

### Go

Implement:

- Detect `go.mod`
- Detect `go.sum`
- Try `go version`
- Return info-only results unless a concrete issue is found

### PHP

Implement:

- Detect `composer.json`
- Detect `composer.lock`
- Detect `artisan`
- Try `php -v`
- Try `composer --version`
- Return info-only results unless a concrete issue is found

### Docker

Implement:

- Detect `Dockerfile`
- Detect `docker-compose.yml`
- Detect `compose.yml`
- Try `docker --version`
- Try `docker compose version`
- Parse service names from compose file when possible
- Return info-only results unless Docker is clearly required and unavailable

Avoid Docker logs or container health checks unless that deeper diagnostic behavior is explicitly added.

## Package Manager Detection Rules

Because DevDoctor is zero-config, detect package manager using lockfiles only.

```txt
bun.lock / bun.lockb   => bun
yarn.lock              => yarn
pnpm-lock.yaml         => pnpm
package-lock.json      => npm
no lockfile            => unknown
multiple lockfiles     => warning
```

If multiple lockfiles exist, return a warning.

Recommended severity:

```txt
status: warning
severity: medium
category: package-manager
```

## Runtime Version Rules

For Node.js:

- Read current version from `node --version`
- Read required version from `package.json` `engines.node` if available
- If required version exists and current version does not satisfy it, return failed/high

For Bun:

- Read current version from `bun --version`
- If Bun lockfile exists but Bun is not installed, return failed/high
- If Bun project has scripts but Bun is missing, return failed/high

For Deno/Go/PHP:

- Read runtime version if available
- Return info-only unless a clear error is found

Use semver-compatible checks for Node engine constraints.

## Scripts Checker Rules

For Node/Bun projects, inspect `package.json` scripts.

Important scripts:

```txt
dev
start
build
test
lint
```

If no runnable script exists, return warning/medium.

If `dev` is missing but `start` exists, return info or warning low.

Do not execute project scripts by default.

## Dependency Installed Checker Rules

For Node package managers:

```txt
npm/yarn/pnpm:
  node_modules exists => passed
  node_modules missing => warning medium

bun:
  node_modules exists or bun.lock exists => passed/info depending context
```

Do not run install commands.

Only suggest commands.

Examples:

```txt
npm install
yarn install
pnpm install
bun install
```

## Env Checker Rules

Read:

```txt
.env.example
.env
```

Compare keys only.

If `.env.example` exists but `.env` does not exist:

```txt
status: warning
severity: medium
suggestion: copy .env.example to .env and fill required values
```

If `.env` exists but keys are missing:

```txt
status: failed
severity: high
```

Never store env values.

Good evidence:

```txt
.env.example: DATABASE_URL is required
.env: DATABASE_URL is missing
```

Bad evidence:

```txt
DATABASE_URL=postgres://user:password@localhost:5432/app
```

## Env Usage Scanner Rules

Scan source text for common env usage patterns.

Node:

```txt
process.env.MY_KEY
```

Bun:

```txt
Bun.env.MY_KEY
process.env.MY_KEY
```

Deno:

```txt
Deno.env.get("MY_KEY")
Deno.env.get('MY_KEY')
```

Exclude:

```txt
node_modules
.git
.devdoctor
dist
build
coverage
```

If a key is used in code but missing from `.env.example`, return warning/medium.

Do not scan huge files. Add size guard.

## Port Conflict Checker Rules

Detect likely ports from:

- `.env` key names like `PORT`, `APP_PORT`, `WEB_PORT`
- common defaults: `3000`, `3001`, `5173`, `8080`, `5432`, `3306`, `6379`
- package scripts when obvious

Check whether the port is in use.

Make the implementation cross-platform as much as possible. If full process detection is not reliable, at least detect whether the port is open/bound.

Do not kill processes.

## Workspace Detection Rules

Detect workspaces from:

- `package.json` `workspaces`
- `pnpm-workspace.yaml`

Return info-only by default.

Example message:

```txt
Workspace detected. Deep workspace scanning is not supported yet.
```

Suggestion:

```txt
Run DevDoctor inside a specific workspace package for now.
```

Do not reduce score unless a workspace layout prevents reliable scanning.

## README Mismatch Checker Rules

Read `README.md` when available.

Detect simple mismatches:

- README says `npm install` but `yarn.lock` exists
- README says `npm install` but `pnpm-lock.yaml` exists
- README says `npm install` but `bun.lock` or `bun.lockb` exists
- `.env.example` exists but README does not mention `.env`
- README mentions command not found in `package.json` scripts

Return warning low/medium depending confidence.

Avoid aggressive or speculative warnings.

## Docker Basic Rules

Detect only unless deeper diagnostics are explicitly implemented.

Do not run:

```txt
docker compose up
docker compose logs
docker compose down
```

Allowed read-only commands:

```txt
docker --version
docker compose version
```

Use timeouts.

## External Command Execution Rules

Allowed for detection only:

```txt
node --version
bun --version
deno --version
go version
php -v
composer --version
docker --version
docker compose version
```

Rules:

- Use timeouts.
- Capture stdout/stderr.
- Do not throw if command is missing.
- Return structured result.
- Never execute commands derived from project files unless an explicit safe feature is designed.
- Never execute package scripts by default.

## Scoring Implementation

Use these penalties:

```txt
failed high      -25
failed medium    -15
failed low       -8
warning high     -12
warning medium   -8
warning low      -3
info              0
passed            0
```

Grade:

```txt
85-100  healthy
60-84   warning
0-59    critical
```

Basic-only stacks should usually be:

```ts
includedInOverall: false
```

Overall score should average only stack scores where `includedInOverall = true`.

## Reporter Requirements

### JSON reporter

Always write:

```txt
.devdoctor/report.json
```

If `--output` is provided, also write the same JSON to that path.

Use pretty JSON with two-space indentation.

### Markdown reporter

Generate Markdown from `DevDoctorReport`.

Minimum sections:

```md
# DevDoctor Report

## Summary

## Scores

## Failed Checks

## Warnings

## Info

## Passed Checks

## Suggested Commands
```

Do not include secret values.

### Terminal reporter

Use friendly output with emoji.

Default output should be compact.

```txt
🩺 DevDoctor report

📦 Project: my-app
🧩 Stacks: js, docker
📊 Overall score: 76/100 ⚠️ warning

❌ Failed
  ✖ Node version mismatch

⚠️ Warnings
  ⚠ Multiple lockfiles detected

ℹ️ Info
  ℹ Workspace detected

📄 Report written to:
  .devdoctor/report.json
```

Use `ora` for loading states.

## Dashboard Requirements

Dashboard should be a static Vite + React + TypeScript app.

It should read `.devdoctor/report.json` served by `devdoctor serve`.

It should display:

- Overall score
- Score per stack
- Project name/root
- Detected stacks
- Runtime info
- Package manager info
- Failed checks
- Warnings
- Info
- Passed checks
- Evidence
- Suggestions
- Suggested commands as copyable text

If report is missing, show:

```txt
No DevDoctor report found.
Run this command first:

npx devdoctor scan
```

Add a copy button for the command.

Do not implement a dashboard button that executes scan unless a safe command execution design is explicitly added.

## Serve Command Requirements

`devdoctor serve` should:

1. Start a local read-only static server.
2. Bind to localhost / 127.0.0.1 by default.
3. Serve dashboard assets.
4. Expose `.devdoctor/report.json` as a read-only file route or copy it into a static location before serving.
5. Show a terminal message with the local URL.

```txt
🌐 DevDoctor dashboard running at http://127.0.0.1:4123
```

Do not expose server on `0.0.0.0` by default.

## Build Requirements

The build should produce:

```txt
dist/
  cli.js
  dashboard/
    index.html
    assets/
```

The `bin` entry should point to the built CLI file.

## Testing Guidance

Write tests for:

- package manager detection
- multiple lockfile warning
- env key parsing
- env missing detection
- score calculation
- Markdown report generation
- report schema generation

Prefer small unit tests for core logic.

## Security and Privacy

Critical:

- Never print or store secret values.
- Never execute project scripts by default.
- Never run install commands automatically.
- Never modify files except report outputs.
- Never kill processes.
- Never run Docker state-changing commands.
- Never expose dashboard beyond localhost by default.

## Implementation Style

Use:

- TypeScript strict mode
- Small pure functions
- Explicit types
- Clear error handling
- Dependency injection for filesystem/command runner when useful
- Relative paths in evidence
- Friendly messages

Avoid:

- large god files
- speculative checks
- hidden side effects
- mutating user project files
- broad recursive scans without ignore rules
- storing raw file contents in report

## Definition of Done

The project is in a good initial state when:

1. `npx devdoctor scan` works on a simple Node project.
2. `npx devdoctor scan` works on a simple Bun project.
3. `.devdoctor/report.json` is generated.
4. `--output` duplicates the JSON report.
5. `--markdown` generates a Markdown report.
6. Terminal output is friendly and compact.
7. Deno/Go/PHP/Docker are detected at a basic level.
8. Workspace projects show an info-only unsupported message.
9. Dashboard can display an existing report.
10. Dashboard shows a helpful missing-report state.
11. No secret values are stored.
12. No auto-fix behavior exists by default.
