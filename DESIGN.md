# Design: Project Context MCP Server

## Architecture Overview

This server provides a simple HTTP JSON API that acts as a bridge between LLM clients and the `ai-projects` context repository. It follows an MCP-style tool interface where all operations are exposed as named tools with parameters.

```
┌─────────────┐
│ LLM Client  │
│ (Codex,     │
│  ChatGPT)   │
└──────┬──────┘
       │ HTTP POST /tools
       │ { tool, params }
       ▼
┌─────────────────────┐
│  MCP Server         │
│  (this repo)        │
│  ┌───────────────┐  │
│  │ Tool Router   │  │
│  └───────┬───────┘  │
│          │          │
│  ┌───────▼───────┐  │
│  │ Tool Handlers │  │
│  └───────┬───────┘  │
└──────────┼──────────┘
           │
           ├──► Read/Write
           │    ai-projects/
           │
           └──► Read-only
                ../clubhub/
                ../pipelinesage/
                etc.
```

## Design Principles

1. **Simplicity over cleverness** - Small, testable modules
2. **Safety first** - All paths validated, write operations scoped
3. **Read-only code repos** - Only `ai-projects` is writable
4. **Consistent API** - Single endpoint with tool-based routing
5. **Clear errors** - Structured error responses with codes

## Tool Design

### Read Tools

Read tools operate on both `ai-projects` and code repositories:

- **list_projects** - Discovers projects from directory structure
- **get_manifest** - Reads YAML manifest (validates structure)
- **get_file** - Reads any file within project directory (path validated)
- **search_repo** - Recursively searches code repos (respects ignores)

### Write Tools

Write tools operate ONLY on `ai-projects`:

- **append_log** - Appends timestamped entries to `log.md`
- **append_decision** - Appends ADR entries to `decisions.md`
- **update_file_segment** - Updates content between HTML comment markers

All write tools:
- Validate project_id (no path traversal)
- Ensure target path is within `AI_PROJECTS_ROOT`
- Create directories if needed (for logs/decisions)
- Preserve existing file structure

## Path Validation

All file operations use a two-layer validation:

1. **Input sanitization** - Remove/reject `..`, `/`, `\` in project IDs
2. **Path resolution** - Resolve to absolute path, verify it's within allowed root

Example:
```typescript
// Project ID validation
if (projectId.includes('..')) throw Error('Invalid project_id');

// Path resolution and check
const resolved = path.resolve(AI_PROJECTS_ROOT, 'projects', projectId, file);
if (!resolved.startsWith(AI_PROJECTS_ROOT)) throw Error('Path outside root');
```

## Error Handling

Errors follow a consistent structure:

```typescript
{
  ok: false,
  tool: "tool_name",
  error: {
    code: "ERROR_CODE",  // e.g., FILE_NOT_FOUND, INVALID_PATH
    message: "Human-readable message"
  }
}
```

Common error codes:
- `INVALID_REQUEST` - Malformed request
- `UNKNOWN_TOOL` - Tool name not recognized
- `FILE_NOT_FOUND` - File doesn't exist
- `INVALID_PATH` - Path validation failed
- `TOOL_ERROR` - Generic tool execution error

## Configuration

Configuration is centralized in `src/config.ts`:

- `AI_PROJECTS_ROOT` - Root directory for project context (default: `../ai-projects`)
- `PORT` - Server port (default: 4000)
- `HOST` - Server host (default: 127.0.0.1)

All config can be overridden via environment variables.

## Search Implementation

The `search_repo` tool uses a simple recursive directory walk:

1. Read `manifest.yaml` to get `repository.path`
2. Resolve path relative to `AI_PROJECTS_ROOT/..`
3. Walk directory tree, skipping ignored dirs (`node_modules`, `.git`, etc.)
4. For each text file, do case-insensitive substring search
5. Return matches with snippets (line + context)

Future improvements:
- Full-text indexing (e.g., with `minisearch`)
- Regex support
- Language-aware search
- Ranking/scoring improvements

## File Segment Updates

The `update_file_segment` tool uses HTML comment markers:

```markdown
<!-- BEGIN: MARKER_NAME -->
Content to replace
<!-- END: MARKER_NAME -->
```

This allows LLMs to update specific sections of files without touching surrounding content. The markers must exist - if not found, an error is returned (no guessing).

## Testing Strategy

### Unit Tests

Each tool has comprehensive unit tests that:
- Use temporary test fixtures (isolated from real `ai-projects`)
- Mock configuration to point to test fixtures
- Test happy paths and error cases
- Validate path traversal protection
- Clean up after themselves

### E2E Tests

E2E tests verify the full HTTP API:
- Test all tools via HTTP requests
- Verify request/response formats
- Test error handling
- Validate security (path traversal attempts)

## Future Considerations

- **Authentication** - Add optional API key/token for write operations
- **Rate limiting** - Prevent abuse of write endpoints
- **Batch operations** - Allow multiple operations in one request
- **WebSocket support** - Real-time updates for file watching
- **GraphQL** - Alternative query interface
- **Caching** - Cache manifests and project lists
- **Validation** - Validate YAML structure, markdown syntax
- **Backup** - Automatic git commits for write operations


