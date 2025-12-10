import { IncomingHttpHeaders } from 'http';

/**
 * Checks write authorization using MCP_WRITE_TOKEN from environment.
 * 
 * If MCP_WRITE_TOKEN is not set, allows writes but logs a warning.
 * If MCP_WRITE_TOKEN is set, requires X-Api-Key header to match.
 * 
 * @param headers - HTTP request headers
 * @throws Error with code 'UNAUTHORISED' if auth fails
 */
export function checkWriteAuth(headers: IncomingHttpHeaders): void {
  const token = process.env.MCP_WRITE_TOKEN;
  
  // If no token is configured, allow writes but warn
  if (!token || token.trim() === '') {
    console.warn('⚠️  Warning: MCP_WRITE_TOKEN not set. Write operations are unguarded.');
    return;
  }
  
  // Get X-Api-Key header (case-insensitive)
  const apiKey = headers['x-api-key'] || headers['X-Api-Key'];
  
  if (!apiKey) {
    throw new Error('Missing or invalid X-Api-Key for write tool');
  }
  
  // Compare tokens (case-sensitive)
  if (apiKey !== token) {
    throw new Error('Missing or invalid X-Api-Key for write tool');
  }
}


