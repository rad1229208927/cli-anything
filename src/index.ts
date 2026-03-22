#!/usr/bin/env node

import { Command } from 'commander';
import { loadConfig, getCommandByName, CommandMapping } from './config';
import { Scraper } from './scraper';
import { APIClient } from './api';
import { Formatter, OutputFormat } from './formatter';

const program = new Command();

program
  .name('cli-anything')
  .description('Convert any website/API into CLI commands')
  .version('1.0.0');

program
  .command('run <commandName>')
  .description('Execute a configured command')
  .option('-f, --format <format>', 'Output format (json|text|table)', 'text')
  .option('-c, --config <path>', 'Path to config file', './cli-anything.config.json')
  .option('--no-color', 'Disable colored output')
  .option('--cache', 'Enable caching (overrides config)')
  .option('--no-cache', 'Disable caching (overrides config)')
  .action(async (commandName: string, options: any) => {
    try {
      // Load configuration
      const config = loadConfig(options.config);
      
      // Find command
      const command = getCommandByName(commandName);
      if (!command) {
        const formatter = new Formatter(options.color !== false);
        console.log(formatter.formatError(`Command "${commandName}" not found`));
        console.log(formatter.formatInfo('Available commands:'));
        config.commands.forEach(cmd => {
          console.log(`  - ${cmd.name}: ${cmd.description || 'No description'}`);
        });
        process.exit(1);
      }

      // Override cache setting if specified
      if (options.cache !== undefined) {
        command.cache = { 
          enabled: options.cache,
          ttl: command.cache?.ttl ?? config.defaultCacheTTL 
        };
      }

      const formatter = new Formatter(options.color !== false);
      const outputFormat: OutputFormat = (options.format as OutputFormat) || command.outputFormat || 'text';

      console.log(formatter.formatInfo(`Executing: ${command.name}`));
      console.log(formatter.formatInfo(`URL: ${command.url}`));

      let result: any;

      // Determine if it's an API call or web scraping
      const isAPI = command.headers || command.body || command.method !== 'GET';

      if (isAPI) {
        // API call
        const apiClient = new APIClient();
        const response = await apiClient.call(command);
        
        if (response.statusCode >= 400) {
          console.log(formatter.formatError(`API returned status ${response.statusCode}`));
          process.exit(1);
        }
        
        result = response.data;
      } else {
        // Web scraping
        const scraper = new Scraper();
        const scraped = await scraper.scrape(command);
        result = scraped.content;
      }

      // Format and output
      const formatted = formatter.format(result, {
        format: outputFormat,
        color: options.color !== false,
        pretty: true,
      });

      console.log(formatted);
      console.log(formatter.formatSuccess('Command completed successfully'));

    } catch (error: any) {
      const formatter = new Formatter(options?.color !== false);
      console.log(formatter.formatError(error.message));
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List all available commands')
  .option('-c, --config <path>', 'Path to config file', './cli-anything.config.json')
  .option('--no-color', 'Disable colored output')
  .action((options: any) => {
    try {
      const config = loadConfig(options.config);
      const formatter = new Formatter(options.color !== false);

      if (config.commands.length === 0) {
        console.log(formatter.formatInfo('No commands configured'));
        console.log(formatter.formatInfo('Create a config file to get started'));
        return;
      }

      console.log(formatter.formatSuccess(`Available commands (${config.commands.length}):`));
      console.log('');

      config.commands.forEach((cmd, index) => {
        console.log(`${index + 1}. ${formatter.enableColor(chalk.bold(cmd.name))}`);
        console.log(`   Description: ${cmd.description || 'No description'}`);
        console.log(`   URL: ${cmd.url}`);
        console.log(`   Format: ${cmd.outputFormat || config.defaultOutputFormat}`);
        console.log(`   Cache: ${cmd.cache?.enabled ? 'Enabled' : 'Disabled'}`);
        console.log('');
      });

    } catch (error: any) {
      const formatter = new Formatter(options?.color !== false);
      console.log(formatter.formatError(error.message));
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Create a sample configuration file')
  .option('-c, --config <path>', 'Path to config file', './cli-anything.config.json')
  .action((options: any) => {
    try {
      const fs = require('fs');
      const formatter = new Formatter();

      const sampleConfig = {
        commands: [
          {
            name: 'weather',
            description: 'Get current weather from wttr.in',
            url: 'https://wttr.in/?format=j1',
            method: 'GET',
            outputFormat: 'json',
            cache: {
              enabled: true,
              ttl: 600,
            },
          },
          {
            name: 'hackernews',
            description: 'Get top stories from Hacker News',
            url: 'https://hacker-news.firebaseio.com/v0/topstories.json',
            method: 'GET',
            outputFormat: 'json',
            cache: {
              enabled: true,
              ttl: 300,
            },
          },
          {
            name: 'quote',
            description: 'Get a random quote',
            url: 'https://api.quotable.io/random',
            method: 'GET',
            outputFormat: 'text',
            selector: '.quote-content',
            cache: {
              enabled: false,
              ttl: 0,
            },
          },
        ],
        defaultOutputFormat: 'text',
        cacheDir: './.cache',
        defaultCacheTTL: 300,
      };

      fs.writeFileSync(options.config, JSON.stringify(sampleConfig, null, 2), 'utf-8');
      console.log(formatter.formatSuccess(`Created sample config at ${options.config}`));
      console.log(formatter.formatInfo('Run "cli-anything list" to see available commands'));
      console.log(formatter.formatInfo('Run "cli-anything run <command>" to execute a command'));

    } catch (error: any) {
      const formatter = new Formatter();
      console.log(formatter.formatError(`Failed to create config: ${error.message}`));
      process.exit(1);
    }
  });

// Import chalk dynamically for the list command
import('chalk').then(({ default: chalk }) => {
  global.chalk = chalk;
  program.parse(process.argv);
}).catch((error) => {
  console.error('Failed to load chalk:', error);
  program.parse(process.argv);
});

// Add chalk to global for use in commands
declare global {
  var chalk: any;
}
