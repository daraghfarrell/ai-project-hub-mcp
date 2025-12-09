import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { appendLog } from './appendLog.js';
import { createTestFixture, TestFixture } from '../test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../test-utils/mock-config.js';

describe('appendLog', () => {
  let fixture: TestFixture;
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
  });
  
  it('should create log.md and append entry', async () => {
    await appendLog({
      project_id: 'test-project',
      role: 'developer',
      text: 'Test log entry',
    });
    
    const logPath = join(fixture.root, 'projects', 'test-project', 'log.md');
    const content = await readFile(logPath, 'utf-8');
    
    expect(content).toContain('role: developer');
    expect(content).toContain('Test log entry');
    expect(content).toMatch(/## \d{4}-\d{2}-\d{2}T/); // ISO timestamp
    expect(content).toContain('---');
  });
  
  it('should append multiple entries', async () => {
    await appendLog({
      project_id: 'test-project',
      role: 'developer',
      text: 'First entry',
    });
    
    await appendLog({
      project_id: 'test-project',
      role: 'pm',
      text: 'Second entry',
    });
    
    const logPath = join(fixture.root, 'projects', 'test-project', 'log.md');
    const content = await readFile(logPath, 'utf-8');
    
    const entries = content.split('---').filter(s => s.trim());
    expect(entries.length).toBeGreaterThanOrEqual(2);
    expect(content).toContain('First entry');
    expect(content).toContain('Second entry');
  });
  
  it('should reject path traversal in project_id', async () => {
    await expect(
      appendLog({
        project_id: '../other',
        role: 'developer',
        text: 'Test',
      })
    ).rejects.toThrow('Invalid project_id');
  });
  
  it('should create project directory if missing', async () => {
    const { rm } = await import('fs/promises');
    const { join } = await import('path');
    await rm(join(fixture.root, 'projects', 'test-project'), { recursive: true, force: true });
    
    await appendLog({
      project_id: 'new-project',
      role: 'developer',
      text: 'Test',
    });
    
    const logPath = join(fixture.root, 'projects', 'new-project', 'log.md');
    const content = await readFile(logPath, 'utf-8');
    expect(content).toContain('Test');
  });
  
  it('should handle directory creation when it already exists', async () => {
    // Test that EEXIST error is handled gracefully
    await appendLog({
      project_id: 'test-project',
      role: 'developer',
      text: 'First entry',
    });
    
    // Second call should handle EEXIST
    await appendLog({
      project_id: 'test-project',
      role: 'developer',
      text: 'Second entry',
    });
    
    const logPath = join(fixture.root, 'projects', 'test-project', 'log.md');
    const content = await readFile(logPath, 'utf-8');
    expect(content).toContain('First entry');
    expect(content).toContain('Second entry');
  });
  
  it('should handle invalid project path validation', async () => {
    // This tests the validateProjectPath error path
    // We can't easily trigger this without mocking, but we verify the function works
    const { validateProjectPath } = await import('../config.js');
    const invalidPath = join('projects', '..', '..', 'etc', 'passwd');
    expect(validateProjectPath(invalidPath)).toBe(false);
  });
});

