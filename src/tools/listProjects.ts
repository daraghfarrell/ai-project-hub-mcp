import { readdir, stat } from 'fs/promises';
import { join } from 'path';
import { config, resolveProjectPath } from '../config.js';
import { ProjectInfo } from '../types.js';

export async function listProjects(): Promise<ProjectInfo[]> {
  const projectsDir = resolveProjectPath('projects');
  
  try {
    const entries = await readdir(projectsDir);
    const projects: ProjectInfo[] = [];
    
    for (const entry of entries) {
      const entryPath = join(projectsDir, entry);
      const stats = await stat(entryPath);
      
      if (stats.isDirectory()) {
        // Try to read manifest.yaml to get the name
        let name = entry; // fallback to ID
        try {
          const { readFile } = await import('fs/promises');
          const manifestPath = join(entryPath, 'manifest.yaml');
          const manifestContent = await readFile(manifestPath, 'utf-8');
          const yaml = await import('js-yaml');
          const manifest = yaml.load(manifestContent) as any;
          if (manifest?.project?.name) {
            name = manifest.project.name;
          }
        } catch (e) {
          // If manifest doesn't exist or can't be parsed, use ID as name
        }
        
        projects.push({
          id: entry,
          name,
          path: entryPath,
        });
      }
    }
    
    return projects.sort((a, b) => a.id.localeCompare(b.id));
  } catch (error: any) {
    throw new Error(`Failed to list projects: ${error.message}`);
  }
}


