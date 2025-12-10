import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createTestFixture, TestFixture } from '../../src/test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../../src/test-utils/mock-config.js';
import { app } from '../../src/server.js';

let fixture: TestFixture;

beforeAll(async () => {
  fixture = await createTestFixture();
  mockConfig(fixture.root);
});

afterAll(async () => {
  restoreConfig();
  await fixture.cleanup();
});

describe('E2E: HTTP API', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: 'ok',
        service: 'project-context-mcp',
      });
    });
  });
  
  describe('POST /tools', () => {
    it('should handle list_projects', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'list_projects',
          params: {},
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.tool).toBe('list_projects');
      expect(Array.isArray(res.body.result)).toBe(true);
      expect(res.body.result.length).toBeGreaterThan(0);
    });
    
    it('should handle get_manifest', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_manifest',
          params: {
            project_id: 'test-project',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.project.id).toBe('test-project');
    });
    
    it('should handle get_file', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_file',
          params: {
            project_id: 'test-project',
            rel_path: 'project.md',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.content).toContain('Test Project');
    });
    
    it('should handle search_repo', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'search_repo',
          params: {
            project_id: 'test-project',
            query: 'authentication',
            max_results: 5,
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(Array.isArray(res.body.result)).toBe(true);
    });
    
    it('should handle append_log', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            role: 'developer',
            text: 'E2E test log entry',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should handle append_decision', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'append_decision',
          params: {
            project_id: 'test-project',
            id: 'DEC-E2E-001',
            title: 'E2E Test Decision',
            context: 'Testing',
            decision: 'We decided',
            consequences: 'It works',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should handle update_file_segment', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'update_file_segment',
          params: {
            project_id: 'test-project',
            path: 'project.md',
            marker: 'ARCH_SUMMARY',
            new_text: 'E2E updated summary',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should return error for missing tool', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'unknown_tool',
          params: {},
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('UNKNOWN_TOOL');
    });
    
    it('should return error for missing params', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_manifest',
          params: {},
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('TOOL_ERROR');
    });
    
    it('should return error for invalid request format', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          invalid: 'request',
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REQUEST');
    });
    
    it('should reject path traversal attempts', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_file',
          params: {
            project_id: '../other',
            rel_path: 'file.md',
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.message).toContain('Invalid project_id');
    });
  });
});


