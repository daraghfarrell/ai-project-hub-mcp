import { appendFile, mkdir, readFile } from 'fs/promises';
import { join } from 'path';
import { config, resolveProjectPath, validateProjectPath } from '../config.js';
import { DecisionEntry } from '../types.js';

const DECISIONS_HEADER = `# Project Decisions

This file contains Architecture Decision Records (ADRs) for this project.

---

`;

export async function appendDecision(entry: DecisionEntry): Promise<void> {
  const { project_id, id, title, context, decision, consequences } = entry;
  
  // Validate project ID
  if (project_id.includes('..') || project_id.includes('/') || project_id.includes('\\')) {
    throw new Error('Invalid project_id: path traversal not allowed');
  }
  
  const projectDir = join(resolveProjectPath('projects'), project_id);
  const decisionsPath = join(projectDir, 'decisions.md');
  
  // Ensure path is within AI_PROJECTS_ROOT
  if (!validateProjectPath(join('projects', project_id, 'decisions.md'))) {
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
  
  // Check if decisions.md exists, create with header if not
  let fileExists = true;
  try {
    await readFile(decisionsPath, 'utf-8');
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      fileExists = false;
    } else {
      throw new Error(`Failed to check decisions file: ${error.message}`);
    }
  }
  
  // Format decision entry
  const decisionEntry = `## [${id}] ${title}\n\n**Context**\n\n${context}\n\n**Decision**\n\n${decision}\n\n**Consequences**\n\n${consequences}\n\n---\n\n`;
  
  try {
    if (!fileExists) {
      await appendFile(decisionsPath, DECISIONS_HEADER + decisionEntry, 'utf-8');
    } else {
      await appendFile(decisionsPath, decisionEntry, 'utf-8');
    }
  } catch (error: any) {
    throw new Error(`Failed to append decision: ${error.message}`);
  }
}


