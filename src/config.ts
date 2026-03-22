import * as fs from 'fs';
import * as path from 'path';

export interface CommandMapping {
  name: string;
  description: string;
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  selector?: string;
  outputFormat?: 'json' | 'text' | 'table';
  cache?: {
    enabled: boolean;
    ttl: number; // Time to live in seconds
  };
}

export interface Config {
  commands: CommandMapping[];
  defaultOutputFormat: 'json' | 'text' | 'table';
  cacheDir: string;
  defaultCacheTTL: number;
}

const DEFAULT_CONFIG: Config = {
  commands: [],
  defaultOutputFormat: 'text',
  cacheDir: './.cache',
  defaultCacheTTL: 300, // 5 minutes
};

let configInstance: Config | null = null;

export function loadConfig(configPath?: string): Config {
  if (configInstance) {
    return configInstance;
  }

  const pathToUse = configPath || process.env.CLI_ANYTHING_CONFIG || './cli-anything.config.json';
  
  try {
    if (fs.existsSync(pathToUse)) {
      const content = fs.readFileSync(pathToUse, 'utf-8');
      configInstance = { ...DEFAULT_CONFIG, ...JSON.parse(content) };
    } else {
      configInstance = { ...DEFAULT_CONFIG };
    }
  } catch (error) {
    console.error(`Error loading config from ${pathToUse}:`, error);
    configInstance = { ...DEFAULT_CONFIG };
  }

  return configInstance!;
}

export function saveConfig(config: Config, configPath?: string): void {
  const pathToUse = configPath || process.env.CLI_ANYTHING_CONFIG || './cli-anything.config.json';
  fs.writeFileSync(pathToUse, JSON.stringify(config, null, 2), 'utf-8');
}

export function getCommandByName(name: string): CommandMapping | undefined {
  const config = loadConfig();
  return config.commands.find(cmd => cmd.name === name);
}

export function ensureCacheDir(): string {
  const config = loadConfig();
  const cacheDir = path.resolve(config.cacheDir);
  
  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }
  
  return cacheDir;
}
