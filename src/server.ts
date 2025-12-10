// Load environment variables from parent .env file FIRST
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from parent directory (ai_access root)
// Works both in dev (src/) and prod (dist/)
dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
});

import express from 'express';
import { config } from './config.js';
import { ToolRequest, ToolResponse } from './types.js';
import { checkWriteAuth } from './auth.js';
import { listProjects } from './tools/listProjects.js';
import { getManifest } from './tools/getManifest.js';
import { getFile } from './tools/getFile.js';
import { searchRepo } from './tools/searchRepo.js';
import { appendLog } from './tools/appendLog.js';
import { appendDecision } from './tools/appendDecision.js';
import { updateFileSegment } from './tools/updateFileSegment.js';

export const app = express();
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'project-context-mcp' });
});

// Main tools endpoint
app.post('/tools', async (req, res) => {
  try {
    const request: ToolRequest = req.body;
    
    if (!request.tool || typeof request.tool !== 'string') {
      return res.status(400).json({
        ok: false,
        tool: request.tool || 'unknown',
        error: {
          code: 'INVALID_REQUEST',
          message: 'Missing or invalid "tool" field',
        },
      });
    }
    
    if (!request.params || typeof request.params !== 'object') {
      return res.status(400).json({
        ok: false,
        tool: request.tool,
        error: {
          code: 'INVALID_REQUEST',
          message: 'Missing or invalid "params" field',
        },
      });
    }
    
    let result: any;
    
    switch (request.tool) {
      case 'list_projects':
        result = await listProjects();
        break;
        
      case 'get_manifest':
        if (!request.params.project_id) {
          throw new Error('Missing required parameter: project_id');
        }
        result = await getManifest(request.params.project_id);
        break;
        
      case 'get_file':
        if (!request.params.project_id || !request.params.rel_path) {
          throw new Error('Missing required parameters: project_id, rel_path');
        }
        result = await getFile(request.params.project_id, request.params.rel_path);
        break;
        
      case 'search_repo':
        if (!request.params.project_id || !request.params.query) {
          throw new Error('Missing required parameters: project_id, query');
        }
        result = await searchRepo(
          request.params.project_id,
          request.params.query,
          request.params.max_results || 50
        );
        break;
        
      case 'append_log':
        // Check write authorization
        checkWriteAuth(req.headers);
        if (!request.params.project_id || !request.params.role || !request.params.text) {
          throw new Error('Missing required parameters: project_id, role, text');
        }
        await appendLog({
          project_id: request.params.project_id,
          role: request.params.role,
          text: request.params.text,
        });
        result = { success: true };
        break;
        
      case 'append_decision':
        // Check write authorization
        checkWriteAuth(req.headers);
        if (!request.params.project_id || !request.params.id || 
            !request.params.title || !request.params.context ||
            !request.params.decision || !request.params.consequences) {
          throw new Error('Missing required parameters: project_id, id, title, context, decision, consequences');
        }
        await appendDecision({
          project_id: request.params.project_id,
          id: request.params.id,
          title: request.params.title,
          context: request.params.context,
          decision: request.params.decision,
          consequences: request.params.consequences,
        });
        result = { success: true };
        break;
        
      case 'update_file_segment':
        // Check write authorization
        checkWriteAuth(req.headers);
        if (!request.params.project_id || !request.params.path ||
            !request.params.marker || request.params.new_text === undefined) {
          throw new Error('Missing required parameters: project_id, path, marker, new_text');
        }
        await updateFileSegment({
          project_id: request.params.project_id,
          path: request.params.path,
          marker: request.params.marker,
          new_text: request.params.new_text,
        });
        result = { success: true };
        break;
        
      default:
        return res.status(400).json({
          ok: false,
          tool: request.tool,
          error: {
            code: 'UNKNOWN_TOOL',
            message: `Unknown tool: ${request.tool}`,
          },
        });
    }
    
    const response: ToolResponse = {
      ok: true,
      tool: request.tool,
      result,
    };
    
    res.json(response);
    
  } catch (error: any) {
    // Handle auth errors with 403 status
    const isAuthError = error.message && error.message.includes('X-Api-Key');
    const statusCode = isAuthError ? 403 : 500;
    const errorCode = isAuthError ? 'UNAUTHORISED' : (error.code || 'TOOL_ERROR');
    
    const response: ToolResponse = {
      ok: false,
      tool: req.body.tool || 'unknown',
      error: {
        code: errorCode,
        message: error.message || 'Unknown error occurred',
      },
    };
    
    res.status(statusCode).json(response);
  }
});

// Start server only when run directly (not when imported)
const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  const PORT = config.PORT;
  const HOST = config.HOST;

  app.listen(PORT, HOST, () => {
    console.log(`🚀 Project Context MCP Server running on http://${HOST}:${PORT}`);
    console.log(`📁 AI Projects Root: ${config.AI_PROJECTS_ROOT}`);
    console.log(`\nAvailable tools:`);
    console.log(`  - list_projects`);
    console.log(`  - get_manifest`);
    console.log(`  - get_file`);
    console.log(`  - search_repo`);
    console.log(`  - append_log`);
    console.log(`  - append_decision`);
    console.log(`  - update_file_segment`);
    console.log(`\nHealth check: http://${HOST}:${PORT}/health`);
  });
}

