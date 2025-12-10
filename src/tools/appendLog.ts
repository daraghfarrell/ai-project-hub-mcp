import { appendFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { config, resolveProjectPath, validateProjectPath } from '../config.js';
import { LogEntry } from '../types.js';

export async function appendLog(entry: LogEntry): Promise<void> {
  const { project_id, role, text } = entry;
  
  // Validate project ID
  if (project_id.includes('..') || project_id.includes('/') || project_id.includes('\\')) {
    throw new Error('Invalid project_id: path traversal not allowed');
  }
  
  const projectDir = join(resolveProjectPath('projects'), project_id);
  const logPath = join(projectDir, 'log.md');
  
  // Ensure path is within AI_PROJECTS_ROOT
  if (!validateProjectPath(join('projects', project_id, 'log.md'))) {
    throw new Error('Invalid project path');
  }
  
  // Ensure project directory exists
  try {
    await mkdir(projectDir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') {
      throw new Error(`Failed to create project directory: ${error.message}`);
    }
  }
  
  // Format log entry
  const timestamp = new Date().toISOString();
  const logEntry = `## ${timestamp} – role: ${role}\n\n${text}\n\n---\n\n`;
  
  try {
    await appendFile(logPath, logEntry, 'utf-8');
  } catch (error: any) {
    throw new Error(`Failed to append log: ${error.message}`);
  }
}


