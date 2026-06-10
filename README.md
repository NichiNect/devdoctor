# DevDoctor

DevDoctor is a zero-config local project setup scanner for developers.

It helps answer a common developer onboarding question:

> “Why can’t this project run on my machine?”

DevDoctor scans a local project, detects the stack, checks common setup problems, generates a friendly terminal report, writes a JSON report, optionally writes a Markdown report, and provides a static dashboard to inspect the result.

## Why DevDoctor Exists

Many projects fail to run locally not because the application code is broken, but because the setup is incomplete or unclear.

Common problems include:

- Wrong runtime version
- Missing dependencies
- Missing `.env` values
- Multiple lockfiles
- Outdated README setup instructions
- Ports already in use
- Docker or Docker Compose not available
- Workspace/monorepo structure that is not obvious
- Required tools not installed on the machine

DevDoctor turns those hidden setup issues into an evidence-based diagnosis.

## Goals

DevDoctor is designed to be:

- **Zero config first** — users should be able to run `npx devdoctor scan` without creating a config file.
- **Local-first** — scanning happens on the user’s machine.
- **Safe by default** — DevDoctor should diagnose and suggest, not unexpectedly modify a project.
- **Developer friendly** — terminal output should be clear, friendly, and actionable.
- **Evidence-based** — every warning or failure should include the reason behind it.
- **Extensible** — scanner logic should support multiple stacks through stack modules.
- **Privacy-conscious** — reports must never store secret values.

## Supported Project Types

DevDoctor is built to support multiple project ecosystems through modular stack scanners.

Current focus areas:

- JavaScript / TypeScript projects
- Node.js projects
- Bun projects
- Deno projects
- Go projects
- PHP / Composer projects
- Docker / Docker Compose based projects

Some ecosystems may start with basic detection before receiving deeper diagnostics. The architecture should make it easy to add more checks over time.

## Tech Stack

DevDoctor itself uses:

- Node.js
- TypeScript
- Yarn
- Commander for CLI command handling
- Ora for terminal loading spinners
- Vite + React + TypeScript for the static dashboard

## Installation / Usage

DevDoctor is designed for `npx` usage first.

```bash
npx devdoctor scan
```

You can also run the dashboard after generating a report:

```bash
npx devdoctor serve
```

## Commands

### `devdoctor scan`

Scan the current working directory and write the default JSON report.

```bash
npx devdoctor scan
```

Default output:

```txt
.devdoctor/report.json
```

### `devdoctor scan --output <path>`

Write the default report and duplicate the JSON report to a custom path.

```bash
npx devdoctor scan --output ./reports/devdoctor-report.json
```

This writes both:

```txt
.devdoctor/report.json
reports/devdoctor-report.json
```

### `devdoctor scan --markdown <path>`

Write the default JSON report and generate a Markdown summary.

```bash
npx devdoctor scan --markdown ./reports/devdoctor-report.md
```

This writes:

```txt
.devdoctor/report.json
reports/devdoctor-report.md
```

### `devdoctor scan --json`

Print the JSON report to stdout while still writing `.devdoctor/report.json`.

```bash
npx devdoctor scan --json
```

### `devdoctor serve`

Serve the static dashboard locally.

```bash
npx devdoctor serve
```

The dashboard reads:

```txt
.devdoctor/report.json
```

If the report does not exist, the dashboard should show a friendly warning and a copyable command:

```bash
npx devdoctor scan
```

The dashboard should be read-only by default.

## Expected Terminal Output

Default terminal output should be compact, friendly, and actionable.

```txt
🩺 DevDoctor report

📦 Project: my-app
🧩 Stacks: js, docker
📊 Overall score: 76/100 ⚠️ warning

🟨 JS score: 68/100 warning
🟩 Docker score: 90/100 healthy

❌ Failed
  ✖ Node version mismatch
  ✖ Missing env variables: DATABASE_URL, JWT_SECRET

⚠️ Warnings
  ⚠ Multiple lockfiles detected
  ⚠ Port 3000 is already in use

ℹ️ Info
  ℹ Workspace detected, deep workspace scanning is not supported yet

📄 Report written to:
  .devdoctor/report.json
```

Loading states should use `ora`.

```txt
🔍 Detecting project stack...
📦 Checking package manager...
🧪 Running setup diagnostics...
📝 Writing report...
```

## Project Structure

Use a simple single-package structure.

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

The structure may evolve, but keep the same separation of responsibilities:

- `commands/` handles CLI commands.
- `core/` contains scanner logic, types, scoring, and report generation.
- `dashboard/` contains the static dashboard app.

## Scanner Architecture

DevDoctor should use modular stack scanning.

```txt
CLI command
  ↓
Project scanner
  ↓
Stack detectors
  ↓
Stack modules
  ↓
Checkers
  ↓
Diagnosis/scoring
  ↓
Reporters
  ↓
JSON / Markdown / terminal / dashboard
```

## Stack Modules

Each stack should be represented as a module.

```ts
type StackModule = {
  id: StackId;
  name: string;
  detect(ctx: ProjectContext): Promise<StackDetection | null>;
  checkers: Checker[];
};
```

Initial modules:

```txt
js       JavaScript / TypeScript / Node.js / Bun checks
deno     Deno detection and diagnostics
go       Go detection and diagnostics
php      PHP / Composer detection and diagnostics
docker   Docker / Docker Compose detection and diagnostics
```

## Checker Contract

Each checker returns one or more `CheckResult` objects.

```ts
type Checker = {
  id: string;
  title: string;
  category: CheckCategory;
  run(ctx: ProjectContext): Promise<CheckResult[]>;
};
```

Checkers should be small, independent, evidence-based, safe, and deterministic where possible.

## Report Schema

The JSON report is the source of truth for terminal output, Markdown output, and dashboard rendering.

```ts
type StackId =
  | "js"
  | "deno"
  | "go"
  | "php"
  | "docker"
  | "docs"
  | "general";

type RuntimeInfo = {
  name: "node" | "bun" | "deno" | "go" | "php" | "unknown";
  version?: string;
  requiredVersion?: string;
  source?: string;
};

type PackageManagerInfo = {
  name: "npm" | "yarn" | "pnpm" | "bun" | "unknown";
  version?: string;
  source: "lockfile" | "detected" | "unknown";
  evidence: string[];
};

type ScoreInfo = {
  value: number;
  max: 100;
  grade: "healthy" | "warning" | "critical" | "info";
  includedInOverall: boolean;
};

type CheckResult = {
  id: string;
  stack: StackId;
  title: string;
  status: "passed" | "warning" | "failed" | "info";
  severity: "low" | "medium" | "high";
  category:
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
  message: string;
  evidence: string[];
  suggestion?: string;
  commands?: string[];
};

type DevDoctorReport = {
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

## Scoring Rules

Use score per stack and global score.

Start each supported stack at 100.

Suggested penalties:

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

Minimum score is 0.

Grade:

```txt
85-100  healthy
60-84   warning
0-59    critical
```

Overall score is calculated from stack scores where `includedInOverall = true`.

Basic-only detections should use:

```ts
includedInOverall: false
```

This prevents incomplete modules from unfairly reducing the project score.

## Recommended Checks

### JavaScript / Node.js / Bun

Recommended checks:

- Stack detection
- Package manager detection
- Runtime version
- Scripts
- Dependency installation
- `.env.example` vs `.env`
- Environment variable usage
- Port conflict
- Workspace detection
- README mismatch

### Deno

Recommended checks:

- Detect `deno.json`
- Detect `deno.jsonc`
- Detect `deno.lock`
- Read `deno --version` when available
- Detect tasks from Deno config when available

### Go

Recommended checks:

- Detect `go.mod`
- Detect `go.sum`
- Read `go version` when available

### PHP

Recommended checks:

- Detect `composer.json`
- Detect `composer.lock`
- Detect `artisan`
- Read `php -v` when available
- Read `composer --version` when available

### Docker

Recommended checks:

- Detect `Dockerfile`
- Detect `docker-compose.yml`
- Detect `compose.yml`
- Read `docker --version` when available
- Read `docker compose version` when available
- Parse service names from Compose files when possible

## Package Manager Detection

Because DevDoctor is zero-config, package manager detection should be based on lockfiles.

```txt
bun.lock / bun.lockb   => bun
yarn.lock              => yarn
pnpm-lock.yaml         => pnpm
package-lock.json      => npm
no lockfile            => unknown
multiple lockfiles     => warning
```

Multiple lockfiles should produce a warning because different package managers can resolve and install dependency trees differently.

## Workspace Detection

Workspace detection should be safe and lightweight.

Detect workspaces from:

- `package.json` `workspaces`
- `pnpm-workspace.yaml`

Example output:

```txt
ℹ️ Workspace detected
Deep workspace scanning is not supported yet.

Detected workspace patterns:
- apps/*
- packages/*

Suggestion:
Run DevDoctor inside a specific workspace package for now:

cd apps/web
npx devdoctor scan
```

Workspace detection should not reduce the score unless it directly prevents DevDoctor from producing a reliable report.

## Privacy and Safety Rules

DevDoctor must never store secret values.

For `.env` checks, report only variable names and status.

Good:

```json
{
  "missing": ["DATABASE_URL", "JWT_SECRET"],
  "present": ["NEXT_PUBLIC_API_URL"]
}
```

Bad:

```json
{
  "DATABASE_URL": "postgres://user:password@localhost:5432/app"
}
```

Other safety rules:

- Do not auto-fix by default.
- Do not kill processes.
- Do not install dependencies.
- Do not modify user project files except report outputs.
- Do not execute arbitrary commands from dashboard.
- External commands used for detection must have timeouts.
- Prefer read-only checks.

## Dashboard Requirements

The dashboard should be a static Vite + React + TypeScript app.

It should display:

- Overall score
- Score per stack
- Project metadata
- Runtime info
- Package manager info
- Failed checks
- Warnings
- Info checks
- Passed checks
- Evidence
- Suggestions
- Suggested commands as copyable text

If `.devdoctor/report.json` does not exist, show:

```txt
No DevDoctor report found.

Run this command first:

npx devdoctor scan
```

The dashboard should not execute the command by default.

## Markdown Report

The Markdown report should be generated from the same `DevDoctorReport`.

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

Markdown reports must not include secret values.

## Development

Install dependencies:

```bash
yarn install
```

Run CLI in development:

```bash
yarn dev scan
```

Build:

```bash
yarn build
```

Run tests:

```bash
yarn test
```

The exact scripts may be adjusted during implementation.

## Roadmap Ideas

DevDoctor can evolve in several directions:

- Better dashboard filtering
- More README mismatch rules
- More environment variable usage patterns
- Better Windows compatibility
- Deeper Go diagnostics
- Deeper PHP diagnostics
- Docker Compose health diagnostics
- Optional config file for advanced projects
- Optional dashboard rescan API
- Monorepo workspace deep scan
- Safe guided fix mode with confirmation

## Philosophy

DevDoctor should feel like a calm senior developer helping a teammate onboard a project.

It should not only say what is wrong. It should show evidence, explain impact, and suggest a safe next step.
