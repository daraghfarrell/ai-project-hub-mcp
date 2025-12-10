import { readFile, writeFile } from 'fs/promises';
import { join, normalize } from 'path';
import { config, resolveProjectPath, validateProjectPath } from '../config.js';
import { FileSegmentUpdate } from '../types.js';

export async function updateFileSegment(update: FileSegmentUpdate): Promise<void> {
  const { project_id, path: filePath, marker, new_text } = update;
  
  // Validate project ID
  if (project_id.includes('..') || project_id.includes('/') || project_id.includes('\\')) {
    throw new Error('Invalid project_id: path traversal not allowed');
  }
  
  // Normalize and validate file path
  const normalizedPath = normalize(filePath).replace(/^\.\./, '');
  if (normalizedPath.includes('..')) {
    throw new Error('Invalid path: path traversal not allowed');
  }
  
  const projectDir = join(resolveProjectPath('projects'), project_id);
  const fullPath = join(projectDir, normalizedPath);
  
  // Ensure path is within project directory
  const projectDirResolved = resolveProjectPath(join('projects', project_id));
  if (!fullPath.startsWith(projectDirResolved + '/') && fullPath !== projectDirResolved) {
    throw new Error('Invalid path: file must be within project directory');
  }
  
  // Read file
  let content: string;
  try {
    content = await readFile(fullPath, 'utf-8');
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error(`File not found: ${filePath} in project ${project_id}`);
    }
    throw new Error(`Failed to read file: ${error.message}`);
  }
  
  // Find markers
  const beginMarker = `<!-- BEGIN: ${marker} -->`;
  const endMarker = `<!-- END: ${marker} -->`;
  
  const beginIndex = content.indexOf(beginMarker);
  const endIndex = content.indexOf(endMarker);
  
  if (beginIndex === -1) {
    throw new Error(`Begin marker not found: ${beginMarker}`);
  }
  
  if (endIndex === -1) {
    throw new Error(`End marker not found: ${endMarker}`);
  }
  
  if (endIndex <= beginIndex) {
    throw new Error(`End marker appears before begin marker`);
  }
  
  // Replace content between markers
  const before = content.substring(0, beginIndex + beginMarker.length);
  const after = content.substring(endIndex);
  
  const newContent = before + '\n' + new_text + '\n' + after;
  
  try {
    await writeFile(fullPath, newContent, 'utf-8');
  } catch (error: any) {
    throw new Error(`Failed to write file: ${error.message}`);
  }
}


