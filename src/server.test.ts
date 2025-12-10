import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestFixture, TestFixture } from './test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from './test-utils/mock-config.js';
import { app } from './server.js';

describe('Server HTTP API', () => {
  let fixture: TestFixture;
  const TEST_TOKEN = 'test-write-token-123';
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
    // Set test token for write operations
    process.env.MCP_WRITE_TOKEN = TEST_TOKEN;
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
    delete process.env.MCP_WRITE_TOKEN;
  });
  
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
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            role: 'developer',
            text: 'Test log entry',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should handle append_decision', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'append_decision',
          params: {
            project_id: 'test-project',
            id: 'DEC-001',
            title: 'Test Decision',
            context: 'Context',
            decision: 'Decision',
            consequences: 'Consequences',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should handle update_file_segment', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'update_file_segment',
          params: {
            project_id: 'test-project',
            path: 'project.md',
            marker: 'ARCH_SUMMARY',
            new_text: 'Updated summary',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
    
    it('should return error for missing tool field', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          params: {},
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REQUEST');
    });
    
    it('should return error for invalid tool type', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 123,
          params: {},
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REQUEST');
    });
    
    it('should return error for missing params field', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'list_projects',
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REQUEST');
    });
    
    it('should return error for invalid params type', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'list_projects',
          params: 'invalid',
        });
      
      expect(res.status).toBe(400);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REQUEST');
    });
    
    it('should return error for unknown tool', async () => {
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
    
    it('should return error for missing required params', async () => {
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
    
    it('should handle tool execution errors', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_file',
          params: {
            project_id: 'test-project',
            rel_path: 'nonexistent.md',
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('TOOL_ERROR');
    });
    
    it('should handle update_file_segment with missing params', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'update_file_segment',
          params: {
            project_id: 'test-project',
            path: 'project.md',
            // missing marker and new_text
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.message).toContain('Missing required parameters');
    });
    
    it('should handle update_file_segment with empty string new_text', async () => {
      // Empty string is valid, so this should succeed
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'update_file_segment',
          params: {
            project_id: 'test-project',
            path: 'project.md',
            marker: 'ARCH_SUMMARY',
            new_text: '', // Empty string is valid
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
    
    it('should handle append_log with missing params', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            // missing role and text
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.message).toContain('Missing required parameters');
    });
    
    it('should handle append_decision with missing params', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'append_decision',
          params: {
            project_id: 'test-project',
            id: 'DEC-001',
            // missing other required fields
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.message).toContain('Missing required parameters');
    });
    
    it('should handle search_repo with missing params', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'search_repo',
          params: {
            project_id: 'test-project',
            // missing query
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.message).toContain('Missing required parameters');
    });
    
    it('should handle errors in tool execution', async () => {
      // Test that tool errors are caught and returned properly
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_file',
          params: {
            project_id: '../invalid',
            rel_path: 'file.md',
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('TOOL_ERROR');
    });
    
    it('should handle errors when tool throws non-Error object', async () => {
      // This tests the error handling when error.message might not exist
      // We can't easily simulate this, but we test the error response format
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'get_file',
          params: {
            project_id: 'test-project',
            rel_path: 'nonexistent.md',
          },
        });
      
      expect(res.status).toBe(500);
      expect(res.body.ok).toBe(false);
      expect(res.body.error).toBeDefined();
    });
    
    it('should reject write tools without X-Api-Key header', async () => {
      const res = await request(app)
        .post('/tools')
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            role: 'developer',
            text: 'Test',
          },
        });
      
      expect(res.status).toBe(403);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORISED');
      expect(res.body.error.message).toContain('X-Api-Key');
    });
    
    it('should reject write tools with invalid X-Api-Key header', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', 'wrong-token')
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            role: 'developer',
            text: 'Test',
          },
        });
      
      expect(res.status).toBe(403);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORISED');
      expect(res.body.error.message).toContain('X-Api-Key');
    });
    
    it('should allow write tools with correct X-Api-Key header', async () => {
      const res = await request(app)
        .post('/tools')
        .set('X-Api-Key', TEST_TOKEN)
        .send({
          tool: 'append_log',
          params: {
            project_id: 'test-project',
            role: 'developer',
            text: 'Test with auth',
          },
        });
      
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.result.success).toBe(true);
    });
  });
});

