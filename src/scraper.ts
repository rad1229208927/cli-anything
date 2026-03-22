import { chromium, Browser, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { CommandMapping, ensureCacheDir } from './config';

export interface ScrapedContent {
  url: string;
  content: string;
  timestamp: number;
  title?: string;
}

export class Scraper {
  private browser: Browser | null = null;
  private cacheDir: string;

  constructor() {
    this.cacheDir = ensureCacheDir();
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }
    return this.browser;
  }

  private getCacheKey(url: string, selector?: string): string {
    const key = `${Buffer.from(url).toString('base64')}_${selector || 'none'}`;
    return path.join(this.cacheDir, `${key}.json`);
  }

  private readCache(cachePath: string): ScrapedContent | null {
    try {
      if (fs.existsSync(cachePath)) {
        const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
        const config = { defaultCacheTTL: 300 }; // Will be replaced with actual config
        const now = Date.now();
        const age = (now - cached.timestamp) / 1000;
        
        if (age < config.defaultCacheTTL) {
          return cached;
        }
      }
    } catch (error) {
      console.error('Error reading cache:', error);
    }
    return null;
  }

  private writeCache(cachePath: string, content: ScrapedContent): void {
    try {
      fs.writeFileSync(cachePath, JSON.stringify(content), 'utf-8');
    } catch (error) {
      console.error('Error writing cache:', error);
    }
  }

  public async scrape(command: CommandMapping): Promise<ScrapedContent> {
    const cacheEnabled = command.cache?.enabled ?? false;
    const cacheTTL = command.cache?.ttl ?? 300;
    const cacheKey = this.getCacheKey(command.url, command.selector);

    // Check cache first
    if (cacheEnabled) {
      const cached = this.readCache(cacheKey);
      if (cached) {
        console.log('✓ Using cached content');
        return cached;
      }
    }

    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      // Set headers if provided
      if (command.headers) {
        await page.setExtraHTTPHeaders(command.headers);
      }

      // Navigate to URL
      await page.goto(command.url, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });

      // Extract content based on selector or full page
      let content: string;
      let title: string | undefined;

      if (command.selector) {
        content = await page.$eval(command.selector, el => el.textContent || '').catch(() => '');
      } else {
        content = await page.content();
        title = await page.title();
      }

      const scrapedContent: ScrapedContent = {
        url: command.url,
        content,
        timestamp: Date.now(),
        title,
      };

      // Write to cache if enabled
      if (cacheEnabled) {
        this.writeCache(cacheKey, scrapedContent);
      }

      return scrapedContent;
    } catch (error) {
      throw new Error(`Failed to scrape ${command.url}: ${error}`);
    } finally {
      await page.close();
    }
  }

  public async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
