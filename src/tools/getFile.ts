import { readFile } from 'fs/promises';
import { join, normalize } from 'path';
import { config, resolveProjectPath, validateProjectPath } from '../config.js';
import { FileContent } from '../types.js';

export async function getFile(projectId: string, relPath: string): Promise<FileContent> {
  // Validate project ID
  if (projectId.includes('..') || projectId.includes('/') || projectId.includes('\\')) {
    throw new Error('Invalid project_id: path traversal not allowed');
  }
  
  // Normalize and validate relPath
  // Check for path traversal before normalization
  if (relPath.includes('..')) {
    throw new Error('Invalid rel_path: path traversal not allowed');
  }
  const normalizedPath = normalize(relPath);
  
  const projectDir = join(resolveProjectPath('projects'), projectId);
  const filePath = join(projectDir, normalizedPath);
  
  // Ensure the resolved path is within the project directory
  const projectDirResolved = resolveProjectPath(join('projects', projectId));
  if (!filePath.startsWith(projectDirResolved + '/') && filePath !== projectDirResolved) {
    throw new Error('Invalid path: file must be within project directory');
  }
  
  try {
    const content = await readFile(filePath, 'utf-8');
    return {
      path: filePath,
      content,
    };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error(`File not found: ${relPath} in project ${projectId}`);
    }
    throw new Error(`Failed to read file: ${error.message}`);
  }
}

