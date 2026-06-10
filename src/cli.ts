#!/usr/bin/env node
import { Command } from 'commander';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { scanCommand } from './commands/scan.js';
import { serveCommand } from './commands/serve.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let version = '0.1.0';
try {
  const packageJsonPath = join(__dirname, '../package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  version = packageJson.version || version;
} catch (error) {
  // Fallback to default version if reading package.json fails
}

const program = new Command();

program
  .name('devdoctor')
  .description('DevDoctor: A zero-config local project setup scanner')
  .version(version)
  .showHelpAfterError(true);

program.addCommand(scanCommand);
program.addCommand(serveCommand);

// If no command is provided, show help
if (process.argv.length <= 2) {
  program.help();
}

program.parse(process.argv);
