import { Command } from "commander";
import ora from "ora";

import { reportJson } from "../core/reporters/json.js";
import { reportMarkdown } from "../core/reporters/markdown.js";
import { reportTerminal } from "../core/reporters/terminal.js";
import { runScan } from "../core/scanner.js";

export const scanCommand = new Command("scan")
  .description("Scan the current project setup")
  .option("--json", "Output report as JSON to stdout")
  .option("--output <path>", "Filename for an additional JSON report in .devdoctor")
  .option("--markdown <path>", "Filename for a Markdown report in .devdoctor")
  .action(async (options) => {
    const spinner = ora("Detecting project stack...").start();
    const report = await runScan(process.cwd());
    spinner.text = "Writing report...";
    const writtenJsonPaths = await reportJson(report, options.output);

    let markdownPath: string | undefined;
    if (options.markdown) {
      markdownPath = await reportMarkdown(report, options.markdown);
    }

    spinner.succeed("Scan finished.");

    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const writtenPaths = markdownPath === undefined
        ? writtenJsonPaths
        : [...writtenJsonPaths, markdownPath];
      reportTerminal(report, writtenPaths);
    }
  });
