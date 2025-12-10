# Backlog: Project Context MCP Server

This backlog tracks features and improvements for the MCP server itself.

---

## M1 – Read-only server ✅

- [x] Initialise TS Node project (package.json, tsconfig, basic server.ts)
- [x] Implement config to resolve `AI_PROJECTS_ROOT` (default `../ai-projects`)
- [x] Implement `list_projects`
- [x] Implement `get_manifest`
- [x] Implement `get_file`
- [x] Implement basic error handling and logging
- [x] Document API in README

**Status:** Complete

---

## M2 – Write tools ✅

- [x] Implement `append_log`
- [x] Implement `append_decision`
- [x] Implement `update_file_segment` with marker support
- [x] Add simple unit tests for these operations

**Status:** Complete

---

## M3 – Search & ergonomics ✅

- [x] Implement `search_repo` with basic text search
- [x] Add configuration for ignored directories and file extensions
- [x] Add a healthcheck endpoint `/health`
- [x] Improve README with examples of how Codex / ChatGPT connector would call these tools

**Status:** Complete

---

## M4 – Testing ✅

- [x] Unit tests for all tools
- [x] E2E tests for HTTP API
- [x] Test fixtures and utilities
- [x] Test coverage configuration

**Status:** Complete

---

## M5 – Future (note only, don't build yet)

- [ ] Optional auth or token for write tools
- [ ] Structured logging to a file
- [ ] Docs/script to integrate with a ChatGPT Business MCP connector
- [ ] Rate limiting for write operations
- [ ] Batch operations (e.g., append multiple log entries)
- [ ] File watching/change notifications
- [ ] GraphQL endpoint option
- [ ] WebSocket support for real-time updates
- [ ] Metrics and monitoring endpoint
- [ ] Docker containerization
- [ ] CI/CD pipeline


