import { readdir, readFile, stat } from 'fs/promises';
import path, { join, relative } from 'path';
import { getManifest } from './getManifest.js';
import { config } from '../config.js';
import { SearchResult } from '../types.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  'venv',
  '.venv',
  '__pycache__',
  '.next',
  '.nuxt',
  '.cache',
  'target',
  'bin',
  'obj',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.yaml', '.yml',
  '.go', '.py', '.java', '.kt', '.swift', '.rs', '.rb', '.php',
  '.html', '.css', '.scss', '.sql', '.sh', '.bash', '.zsh',
  '.txt', '.xml', '.toml', '.ini', '.conf',
]);

function isTextFile(filePath: string): boolean {
  const ext = filePath.substring(filePath.lastIndexOf('.'));
  return TEXT_EXTENSIONS.has(ext.toLowerCase());
}

async function searchInFile(
  filePath: string,
  query: string,
  repoRoot: string
): Promise<SearchResult[]> {
  try {
    const content = await readFile(filePath, 'utf-8');
    const lowerQuery = query.toLowerCase();
    const lowerContent = content.toLowerCase();
    
    if (!lowerContent.includes(lowerQuery)) {
      return [];
    }
    
    // Find all occurrences
    const lines = content.split('\n');
    const results: SearchResult[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.toLowerCase().includes(lowerQuery)) {
        // Create a snippet (line with some context)
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 2);
        const snippet = lines.slice(start, end).join('\n');
        
        results.push({
          path: filePath,
          relativePath: relative(repoRoot, filePath),
          snippet,
          score: 1, // Simple scoring for now
        });
      }
    }
    
    return results;
  } catch (error) {
    // Skip files we can't read (binary, permissions, etc.)
    return [];
  }
}

async function walkDirectory(
  dirPath: string,
  repoRoot: string,
  query: string,
  maxResults: number,
  results: SearchResult[]
): Promise<void> {
  if (results.length >= maxResults) {
    return;
  }
  
  try {
    const entries = await readdir(dirPath);
    
    for (const entry of entries) {
      if (results.length >= maxResults) {
        break;
      }
      
      const entryPath = join(dirPath, entry);
      const stats = await stat(entryPath);
      
      if (stats.isDirectory()) {
        if (!IGNORED_DIRS.has(entry)) {
          await walkDirectory(entryPath, repoRoot, query, maxResults, results);
        }
      } else if (stats.isFile() && isTextFile(entryPath)) {
        const fileResults = await searchInFile(entryPath, query, repoRoot);
        results.push(...fileResults);
      }
    }
  } catch (error) {
    // Skip directories we can't read
  }
}

export async function searchRepo(
  projectId: string,
  query: string,
  maxResults: number = 50
): Promise<SearchResult[]> {
  const manifest = await getManifest(projectId);
  
  if (!manifest.repository?.path) {
    throw new Error(`No repository path found in manifest for project: ${projectId}`);
  }
  
  // Resolve repo path relative to AI_PROJECTS_ROOT's parent directory
  // If manifest has "../test-repo/", it means "sibling to ai-projects"
  // So we resolve relative to AI_PROJECTS_ROOT's parent
  const repoPathRelative = manifest.repository.path;
  let repoPath: string;
  if (repoPathRelative.startsWith('../')) {
    // Remove the leading ../ and resolve relative to AI_PROJECTS_ROOT's parent
    const relativePart = repoPathRelative.replace(/^\.\.\//, '');
    const aiProjectsParent = path.dirname(config.AI_PROJECTS_ROOT);
    repoPath = path.resolve(aiProjectsParent, relativePart);
  } else {
    // Absolute or relative path (relative to AI_PROJECTS_ROOT's parent)
    const aiProjectsParent = path.dirname(config.AI_PROJECTS_ROOT);
    repoPath = path.resolve(aiProjectsParent, repoPathRelative);
  }
  
  const results: SearchResult[] = [];
  await walkDirectory(repoPath, repoPath, query, maxResults, results);
  
  return results.slice(0, maxResults);
}

