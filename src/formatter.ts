import chalk from 'chalk';

export type OutputFormat = 'json' | 'text' | 'table';

export interface FormatOptions {
  format: OutputFormat;
  color?: boolean;
  pretty?: boolean;
}

export class Formatter {
  private color: boolean;

  constructor(color: boolean = true) {
    this.color = color;
  }

  public enableColor(text: string): string {
    return this.color ? text : text.replace(/\x1b\[[0-9;]*m/g, '');
  }

  public format(data: any, options: FormatOptions): string {
    const format = options.format || 'text';
    this.color = options.color ?? true;

    switch (format) {
      case 'json':
        return this.formatJSON(data, options.pretty ?? true);
      case 'table':
        return this.formatTable(data);
      case 'text':
      default:
        return this.formatText(data);
    }
  }

  private formatJSON(data: any, pretty: boolean): string {
    if (pretty) {
      return this.enableColor(chalk.blue(JSON.stringify(data, null, 2)));
    }
    return this.enableColor(chalk.blue(JSON.stringify(data)));
  }

  private formatText(data: any): string {
    if (typeof data === 'string') {
      return this.enableColor(chalk.white(data));
    }

    if (typeof data === 'object' && data !== null) {
      const lines: string[] = [];
      
      for (const [key, value] of Object.entries(data)) {
        const keyColored = this.enableColor(chalk.green(key));
        const valueColored = this.enableColor(chalk.white(String(value)));
        lines.push(`${keyColored}: ${valueColored}`);
      }
      
      return lines.join('\n');
    }

    return this.enableColor(chalk.white(String(data)));
  }

  private formatTable(data: any): string {
    // Handle array of objects
    if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
      return this.formatObjectArray(data);
    }

    // Handle single object
    if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
      return this.formatObject(data);
    }

    // Handle array of primitives
    if (Array.isArray(data)) {
      return data.map(item => this.enableColor(chalk.white(String(item)))).join('\n');
    }

    return this.enableColor(chalk.white(String(data)));
  }

  private formatObjectArray(data: Array<Record<string, any>>): string {
    if (data.length === 0) {
      return this.enableColor(chalk.gray('No data'));
    }

    // Get all keys
    const keys = new Set<string>();
    data.forEach(item => {
      Object.keys(item).forEach(key => keys.add(key));
    });

    const headers = Array.from(keys);
    
    // Calculate column widths
    const widths = headers.map(header => {
      const values = data.map(item => String(item[header] || ''));
      return Math.max(header.length, ...values.map(v => v.length));
    });

    // Build table
    const lines: string[] = [];

    // Header row
    const headerRow = headers
      .map((h, i) => this.enableColor(chalk.bold.cyan(h.padEnd(widths[i]))))
      .join(' │ ');
    lines.push(headerRow);

    // Separator
    const separator = widths.map(w => '─'.repeat(w)).join('─┼─');
    lines.push(this.enableColor(chalk.gray(separator)));

    // Data rows
    data.forEach(item => {
      const row = headers
        .map((h, i) => this.enableColor(chalk.white(String(item[h] || '').padEnd(widths[i]))))
        .join(' │ ');
      lines.push(row);
    });

    return lines.join('\n');
  }

  private formatObject(data: Record<string, any>): string {
    const lines: string[] = [];
    const entries = Object.entries(data);

    const maxKeyLength = Math.max(...entries.map(([key]) => key.length));

    entries.forEach(([key, value]) => {
      const keyColored = this.enableColor(chalk.green(key.padEnd(maxKeyLength)));
      const valueColored = this.enableColor(chalk.white(String(value)));
      lines.push(`${keyColored} │ ${valueColored}`);
    });

    return lines.join('\n');
  }

  public formatError(message: string): string {
    return this.enableColor(chalk.red(`✖ Error: ${message}`));
  }

  public formatSuccess(message: string): string {
    return this.enableColor(chalk.green(`✓ ${message}`));
  }

  public formatInfo(message: string): string {
    return this.enableColor(chalk.blue(`ℹ ${message}`));
  }

  public formatWarning(message: string): string {
    return this.enableColor(chalk.yellow(`⚠ ${message}`));
  }
}
