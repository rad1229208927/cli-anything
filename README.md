# CLI-Anything

Convert any website or API into CLI commands. Define mappings once, then access web resources directly from your terminal.

## Features

- 🌐 **Web Scraping**: Automatically extract content from websites using Playwright
- 🔌 **API Integration**: Call REST APIs with custom methods, headers, and bodies
- 💾 **Caching**: Built-in caching mechanism to reduce requests and improve speed
- 🎨 **Colored Output**: Beautiful terminal output with multiple format options
- ⚙️ **Configurable**: JSON-based configuration for easy command management
- 📊 **Multiple Formats**: Support for JSON, Text, and Table output formats

## Installation

```bash
# Clone the repository
git clone https://github.com/rad1229208927/cli-anything.git
cd cli-anything

# Install dependencies
npm install

# Build the project
npm run build

# Install globally (optional)
npm install -g .
```

## Quick Start

```bash
# Create a sample configuration
npx cli-anything init

# List available commands
npx cli-anything list

# Run a command
npx cli-anything run weather
npx cli-anything run hackernews
```

## Configuration

Create a `cli-anything.config.json` file in your project directory:

```json
{
  "commands": [
    {
      "name": "weather",
      "description": "Get current weather from wttr.in",
      "url": "https://wttr.in/?format=j1",
      "method": "GET",
      "outputFormat": "json",
      "cache": {
        "enabled": true,
        "ttl": 600
      }
    },
    {
      "name": "github-repo",
      "description": "Get GitHub repository info",
      "url": "https://api.github.com/repos/rad1229208927/cli-anything",
      "method": "GET",
      "headers": {
        "Accept": "application/vnd.github.v3+json"
      },
      "outputFormat": "table",
      "cache": {
        "enabled": true,
        "ttl": 300
      }
    },
    {
      "name": "post-data",
      "description": "POST data to an API",
      "url": "https://jsonplaceholder.typicode.com/posts",
      "method": "POST",
      "headers": {
        "Content-Type": "application/json"
      },
      "body": {
        "title": "foo",
        "body": "bar",
        "userId": 1
      },
      "outputFormat": "json"
    }
  ],
  "defaultOutputFormat": "text",
  "cacheDir": "./.cache",
  "defaultCacheTTL": 300
}
```

## Command Reference

### `cli-anything run <command>`

Execute a configured command.

**Options:**
- `-f, --format <format>` - Output format (json|text|table)
- `-c, --config <path>` - Path to config file (default: ./cli-anything.config.json)
- `--no-color` - Disable colored output
- `--cache` - Enable caching (overrides config)
- `--no-cache` - Disable caching (overrides config)

**Examples:**
```bash
cli-anything run weather
cli-anything run weather --format json
cli-anything run github-repo --format table
cli-anything run weather --no-cache
```

### `cli-anything list`

List all available commands.

**Options:**
- `-c, --config <path>` - Path to config file
- `--no-color` - Disable colored output

### `cli-anything init`

Create a sample configuration file.

**Options:**
- `-c, --config <path>` - Path to config file (default: ./cli-anything.config.json)

## Command Configuration Options

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Command name (used to invoke) |
| `description` | string | No | Command description |
| `url` | string | Yes | Target URL |
| `method` | string | No | HTTP method (GET, POST, PUT, DELETE) |
| `headers` | object | No | Custom HTTP headers |
| `body` | any | No | Request body (for POST/PUT) |
| `selector` | string | No | CSS selector for web scraping |
| `outputFormat` | string | No | Output format (json|text|table) |
| `cache.enabled` | boolean | No | Enable caching |
| `cache.ttl` | number | No | Cache TTL in seconds |

## Output Formats

### JSON
```json
{
  "temp": "22°C",
  "condition": "Sunny"
}
```

### Text
```
temp: 22°C
condition: Sunny
```

### Table
```
temp    │ condition
────────┼──────────
22°C    │ Sunny
```

## Examples

### Weather API
```json
{
  "name": "weather",
  "description": "Get current weather",
  "url": "https://wttr.in/?format=j1",
  "method": "GET",
  "outputFormat": "json",
  "cache": {
    "enabled": true,
    "ttl": 600
  }
}
```

### Web Scraping
```json
{
  "name": "news",
  "description": "Get latest news headlines",
  "url": "https://example.com/news",
  "selector": ".headline",
  "outputFormat": "text"
}
```

### API with Authentication
```json
{
  "name": "user-profile",
  "description": "Get user profile",
  "url": "https://api.example.com/user/me",
  "method": "GET",
  "headers": {
    "Authorization": "Bearer YOUR_TOKEN"
  },
  "outputFormat": "json"
}
```

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Run built version
node dist/index.js
```

## Project Structure

```
cli-anything/
├── src/
│   ├── index.ts        # CLI entry point
│   ├── config.ts       # Configuration management
│   ├── scraper.ts      # Web scraping with Playwright
│   ├── api.ts          # API client
│   └── formatter.ts    # Output formatting
├── dist/               # Compiled JavaScript
├── .cache/             # Cache directory
├── package.json
├── tsconfig.json
└── README.md
```

## License

ISC

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
