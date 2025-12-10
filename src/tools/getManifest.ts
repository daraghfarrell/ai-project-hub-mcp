import { readFile } from 'fs/promises';
import { join } from 'path';
import yaml from 'js-yaml';
import { config, resolveProjectPath, validateProjectPath } from '../config.js';
import { ManifestData } from '../types.js';

export async function getManifest(projectId: string): Promise<ManifestData> {
  // Validate project ID doesn't contain path traversal
  if (projectId.includes('..') || projectId.includes('/') || projectId.includes('\\')) {
    throw new Error('Invalid project_id: path traversal not allowed');
  }
  
  const manifestPath = join(resolveProjectPath('projects'), projectId, 'manifest.yaml');
  
  // Ensure path is within AI_PROJECTS_ROOT
  if (!validateProjectPath(join('projects', projectId, 'manifest.yaml'))) {
    throw new Error('Invalid project path');
  }
  
  try {
    const content = await readFile(manifestPath, 'utf-8');
    const manifest = yaml.load(content) as ManifestData;
    
    if (!manifest) {
      throw new Error('Manifest is empty or invalid');
    }
    
    return manifest;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      throw new Error(`Manifest not found for project: ${projectId}`);
    }
    throw new Error(`Failed to read manifest: ${error.message}`);
  }
}


