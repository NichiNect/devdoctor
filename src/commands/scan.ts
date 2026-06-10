import { Command } from 'commander';
import ora from 'ora';

export const scanCommand = new Command('scan')
  .description('Scan the current project setup')
  .option('--json', 'Output report as JSON to stdout')
  .option('--output <path>', 'Path to write the JSON report')
  .option('--markdown <path>', 'Path to write the Markdown report')
  .action(async (options) => {
    if (options.json) {
      // Print valid placeholder JSON report matching the schema
      const placeholderReport = {
        schemaVersion: "1.0",
        generatedAt: new Date().toISOString(),
        project: {
          name: "devdoctor-placeholder",
          root: process.cwd(),
          detectedStacks: ["js"],
          runtimes: [
            {
              name: "node",
              version: process.version,
            }
          ],
          packageManagers: [
            {
              name: "yarn",
              source: "lockfile",
              evidence: ["yarn.lock"],
            }
          ]
        },
        scores: {
          overall: {
            value: 100,
            max: 100,
            grade: "healthy",
            includedInOverall: true
          },
          stacks: {
            js: {
              value: 100,
              max: 100,
              grade: "healthy",
              includedInOverall: true
            }
          }
        },
        summary: {
          passed: 1,
          warnings: 0,
          failed: 0,
          info: 0
        },
        results: [
          {
            id: "js-placeholder",
            stack: "js",
            title: "Placeholder scan",
            status: "passed",
            severity: "low",
            category: "general",
            message: "Scan placeholder completed successfully.",
            evidence: []
          }
        ]
      };
      console.log(JSON.stringify(placeholderReport, null, 2));
      return;
    }

    // Interactive spinner simulation
    const spinner = ora('Detecting project stack...').start();
    await new Promise((resolve) => setTimeout(resolve, 300));
    spinner.text = 'Checking package manager...';
    await new Promise((resolve) => setTimeout(resolve, 300));
    spinner.text = 'Running setup diagnostics...';
    await new Promise((resolve) => setTimeout(resolve, 300));
    spinner.succeed('Scanning steps finished.');

    console.log('\n🩺 DevDoctor report (Placeholder)');
    console.log('Scanning is not fully implemented yet.');

    if (options.output) {
      console.log(`[Placeholder] Would write JSON report to: ${options.output}`);
    }
    if (options.markdown) {
      console.log(`[Placeholder] Would write Markdown report to: ${options.markdown}`);
    }
  });
