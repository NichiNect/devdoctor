import { Command } from 'commander';

export const serveCommand = new Command('serve')
  .description('Serve the static dashboard')
  .option('--port <number>', 'Port to run the dashboard server on', '4123')
  .action(async (options) => {
    console.log('DevDoctor serve command executed (placeholder).');
    console.log(`[Placeholder] Dashboard server is not implemented yet. (Configured Port: ${options.port})`);
  });
