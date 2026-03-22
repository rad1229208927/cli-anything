import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';
import * as fs from 'fs';
import * as path from 'path';
import { CommandMapping, ensureCacheDir } from './config';

export interface APIResponse {
  url: string;
  data: any;
  statusCode: number;
  headers: Record<string, string>;
  timestamp: number;
}

export class APIClient {
  private cacheDir: string;

  constructor() {
    this.cacheDir = ensureCacheDir();
  }

  private getCacheKey(url: string, method: string, body?: any): string {
    const key = `${method}_${Buffer.from(url).toString('base64')}_${body ? Buffer.from(JSON.stringify(body)).toString('base64') : 'none'}`;
    return path.join(this.cacheDir, `${key}.json`);
  }

  private readCache(cachePath: string, ttl: number): APIResponse | null {
    try {
      if (fs.existsSync(cachePath)) {
        const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
        const now = Date.now();
        const age = (now - cached.timestamp) / 1000;
        
        if (age < ttl) {
          return cached;
        }
      }
    } catch (error) {
      console.error('Error reading cache:', error);
    }
    return null;
  }

  private writeCache(cachePath: string, response: APIResponse): void {
    try {
      fs.writeFileSync(cachePath, JSON.stringify(response), 'utf-8');
    } catch (error) {
      console.error('Error writing cache:', error);
    }
  }

  public async call(command: CommandMapping): Promise<APIResponse> {
    const cacheEnabled = command.cache?.enabled ?? false;
    const cacheTTL = command.cache?.ttl ?? 300;
    const cacheKey = this.getCacheKey(command.url, command.method || 'GET', command.body);

    // Check cache first (only for GET requests)
    if (cacheEnabled && (command.method === 'GET' || !command.method)) {
      const cached = this.readCache(cacheKey, cacheTTL);
      if (cached) {
        console.log('✓ Using cached API response');
        return cached;
      }
    }

    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(command.url);
      const isHttps = parsedUrl.protocol === 'https:';
      const lib = isHttps ? https : http;

      const options: any = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: command.method || 'GET',
        headers: command.headers || {},
      };

      if (command.body && (command.method === 'POST' || command.method === 'PUT')) {
        if (typeof command.body === 'object') {
          options.headers['Content-Type'] = 'application/json';
          options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(command.body));
        }
      }

      const req = lib.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            // Try to parse as JSON
            const parsedData = JSON.parse(data);
            const response: APIResponse = {
              url: command.url,
              data: parsedData,
              statusCode: res.statusCode || 200,
              headers: res.headers as Record<string, string>,
              timestamp: Date.now(),
            };

            // Write to cache if enabled and GET request
            if (cacheEnabled && (command.method === 'GET' || !command.method)) {
              this.writeCache(cacheKey, response);
            }

            resolve(response);
          } catch {
            // Not JSON, return as text
            const response: APIResponse = {
              url: command.url,
              data: data,
              statusCode: res.statusCode || 200,
              headers: res.headers as Record<string, string>,
              timestamp: Date.now(),
            };

            if (cacheEnabled && (command.method === 'GET' || !command.method)) {
              this.writeCache(cacheKey, response);
            }

            resolve(response);
          }
        });
      });

      req.on('error', (error) => {
        reject(new Error(`API call failed: ${error.message}`));
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      // Set timeout
      req.setTimeout(30000);

      // Write body if present
      if (command.body && (command.method === 'POST' || command.method === 'PUT')) {
        if (typeof command.body === 'object') {
          req.write(JSON.stringify(command.body));
        } else {
          req.write(command.body);
        }
      }

      req.end();
    });
  }
}
