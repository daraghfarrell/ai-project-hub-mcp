# Project Context MCP Server

A local HTTP server that provides MCP-style tools for managing AI project context. This server acts as the "OS" for your AI studio, allowing LLM clients to read and write project context from a central `ai-projects` repository.

## Overview

This server exposes a simple HTTP JSON API that LLM clients (like Codex, ChatGPT Business via MCP connector, etc.) can use to:

- **Discover projects** - List all available projects
- **Read context** - Access manifests, project docs, decisions, and code repos
- **Write updates** - Append logs, decisions, and update file segments

All write operations are scoped to the `ai-projects` repository only - code repos are read-only.

## Quick Start

### Prerequisites

- Node.js 20+ 
- npm or pnpm

### Installation

```bash
npm install
```

### Configuration

The server expects a sibling directory `../ai-projects` (relative to this repo) containing your project context. To override:

```bash
export AI_PROJECTS_ROOT=/path/to/ai-projects
export PORT=4000  # optional, defaults to 4000
export HOST=127.0.0.1  # optional, defaults to 127.0.0.1
```

#### Environment Variables

The server loads environment variables from `../.env` (the parent `ai_access` directory). This includes:

- `MCP_WRITE_TOKEN` - Required for write operations (see Security below)
- `AI_PROJECTS_ROOT` - Override default projects directory
- `PORT` - Server port (default: 4000)
- `HOST` - Server host (default: 127.0.0.1)

### Running

**Development mode** (with auto-reload):
```bash
npm run dev
```

**Production mode**:
```bash
npm run build
npm start
```

The server will start on `http://127.0.0.1:4000`

## Testing

Run all tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run with coverage:
```bash
npm run test:coverage
```

Run E2E tests:
```bash
npm run test:e2e
```

## API

### Endpoint: `POST /tools`

All tools are accessed via a single endpoint that accepts a JSON request:

```json
{
  "tool": "tool_name",
  "params": { ... }
}
```

**Success Response:**
```json
{
  "ok": true,
  "tool": "tool_name",
  "result": { ... }
}
```

**Error Response:**
```json
{
  "ok": false,
  "tool": "tool_name",
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

### Available Tools

#### Read-Only Tools

##### `list_projects`

Lists all available projects.

**Request:**
```json
{
  "tool": "list_projects",
  "params": {}
}
```

**Response:**
```json
{
  "ok": true,
  "tool": "list_projects",
  "result": [
    {
      "id": "clubhub",
      "name": "ClubHub",
      "path": "/absolute/path/to/ai-projects/projects/clubhub"
    }
  ]
}
```

##### `get_manifest`

Retrieves the manifest.yaml for a project.

**Request:**
```json
{
  "tool": "get_manifest",
  "params": {
    "project_id": "clubhub"
  }
}
```

**Response:**
```json
{
  "ok": true,
  "tool": "get_manifest",
  "result": {
    "project": {
      "id": "clubhub",
      "name": "ClubHub",
      "status": "active"
    },
    "repository": {
      "path": "../clubhub/"
    },
    ...
  }
}
```

##### `get_file`

Reads a file from within a project directory.

**Request:**
```json
{
  "tool": "get_file",
  "params": {
    "project_id": "clubhub",
    "rel_path": "project.md"
  }
}
```

**Response:**
```json
{
  "ok": true,
  "tool": "get_file",
  "result": {
    "path": "/absolute/path/to/file",
    "content": "File contents..."
  }
}
```

##### `search_repo`

Searches code repositories for a query string.

**Request:**
```json
{
  "tool": "search_repo",
  "params": {
    "project_id": "clubhub",
    "query": "authentication",
    "max_results": 20
  }
}
```

**Response:**
```json
{
  "ok": true,
  "tool": "search_repo",
  "result": [
    {
      "path": "/absolute/path/to/file.go",
      "relativePath": "internal/http/auth.go",
      "snippet": "func authenticate(...)",
      "score": 1
    }
  ]
}
```

#### Write Tools

**⚠️ Security Note:** All write tools require authentication via the `X-Api-Key` header. See [Security](#security) section below.

##### `append_log`

Appends a timestamped log entry to a project's log.md file.

**Request:**
```json
{
  "tool": "append_log",
  "params": {
    "project_id": "clubhub",
    "role": "developer",
    "text": "Completed authentication implementation"
  }
}
```

**Headers Required:**
```
X-Api-Key: <MCP_WRITE_TOKEN>
```

##### `append_decision`

Appends an ADR-style decision to a project's decisions.md file.

**Request:**
```json
{
  "tool": "append_decision",
  "params": {
    "project_id": "clubhub",
    "id": "DEC-2025-001",
    "title": "Use JWT for authentication",
    "context": "We need to secure API endpoints...",
    "decision": "We will use JWT tokens...",
    "consequences": "Simpler implementation, but requires token refresh logic..."
  }
}
```

##### `update_file_segment`

Updates a marked segment in a file. The file must contain HTML-style comment markers:

```markdown
<!-- BEGIN: ARCH_SUMMARY -->
Old content here
<!-- END: ARCH_SUMMARY -->
```

**Request:**
```json
{
  "tool": "update_file_segment",
  "params": {
    "project_id": "clubhub",
    "path": "project.md",
    "marker": "ARCH_SUMMARY",
    "new_text": "New content here"
  }
}
```

## Examples

### Using curl

```bash
# List projects
curl -X POST http://127.0.0.1:4000/tools \
  -H "Content-Type: application/json" \
  -d '{"tool": "list_projects", "params": {}}'

# Get manifest
curl -X POST http://127.0.0.1:4000/tools \
  -H "Content-Type: application/json" \
  -d '{"tool": "get_manifest", "params": {"project_id": "clubhub"}}'

# Append log (requires X-Api-Key header)
curl -X POST http://127.0.0.1:4000/tools \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: your-token-here" \
  -d '{
    "tool": "append_log",
    "params": {
      "project_id": "clubhub",
      "role": "developer",
      "text": "Fixed bug in payment processing"
    }
  }'
```

### Integration with ChatGPT Business MCP Connector

This server can be integrated with ChatGPT Business via an MCP connector. The connector would translate MCP protocol messages to HTTP POST requests to `/tools`.

## Safety & Security

### Path Validation

- All file paths are validated to prevent directory traversal attacks
- Write operations are restricted to the `ai-projects` directory only
- Code repositories are read-only (no writes to `../clubhub`, etc.)
- Project IDs and paths are sanitized before use

### Write Authentication

Write tools (`append_log`, `append_decision`, `update_file_segment`) are protected by an API key:

1. **Set `MCP_WRITE_TOKEN` in `../.env`** (the parent `ai_access` directory):
   ```bash
   MCP_WRITE_TOKEN=your-secret-token-here
   ```

2. **Include `X-Api-Key` header** in all write requests:
   ```bash
   curl -X POST http://127.0.0.1:4000/tools \
     -H "Content-Type: application/json" \
     -H "X-Api-Key: your-secret-token-here" \
     -d '{"tool": "append_log", "params": {...}}'
   ```

3. **If `MCP_WRITE_TOKEN` is not set**, writes are allowed but a warning is logged. This is intended for development only.

**Error Response (403) when auth fails:**
```json
{
  "ok": false,
  "tool": "append_log",
  "error": {
    "code": "UNAUTHORISED",
    "message": "Missing or invalid X-Api-Key for write tool"
  }
}
```

## Development

See `BACKLOG.md` for planned features and `DESIGN.md` for architecture details.

## License

MIT

