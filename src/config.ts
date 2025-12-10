import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve AI_PROJECTS_ROOT relative to this repo
const DEFAULT_AI_PROJECTS_ROOT = path.resolve(__dirname, '../../ai-projects');

export const config = {
  AI_PROJECTS_ROOT: process.env.AI_PROJECTS_ROOT 
    ? path.resolve(process.env.AI_PROJECTS_ROOT)
    : DEFAULT_AI_PROJECTS_ROOT,
  PORT: parseInt(process.env.PORT || '4000', 10),
  HOST: process.env.HOST || '127.0.0.1',
};

// Validate that AI_PROJECTS_ROOT exists
if (!existsSync(config.AI_PROJECTS_ROOT)) {
  console.warn(
    `⚠️  Warning: AI_PROJECTS_ROOT does not exist: ${config.AI_PROJECTS_ROOT}\n` +
    `   Set AI_PROJECTS_ROOT environment variable to override.\n` +
    `   Expected structure: ${config.AI_PROJECTS_ROOT}/projects/<project-id>/`
  );
}

export function validateProjectPath(projectPath: string): boolean {
  const resolved = path.resolve(config.AI_PROJECTS_ROOT, projectPath);
  return resolved.startsWith(config.AI_PROJECTS_ROOT + path.sep) ||
         resolved === config.AI_PROJECTS_ROOT;
}

export function resolveProjectPath(relPath: string): string {
  return path.resolve(config.AI_PROJECTS_ROOT, relPath);
}


