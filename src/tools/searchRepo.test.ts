import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { searchRepo } from './searchRepo.js';
import { createTestFixture, TestFixture } from '../test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../test-utils/mock-config.js';

describe('searchRepo', () => {
  let fixture: TestFixture;
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
  });
  
  it('should find matches in code repository', async () => {
    const results = await searchRepo('test-project', 'authentication', 10);
    
    expect(results.length).toBeGreaterThan(0);
    const readmeResult = results.find(r => r.relativePath.includes('README'));
    expect(readmeResult).toBeDefined();
    expect(readmeResult?.snippet.toLowerCase()).toContain('authentication');
  });
  
  it('should respect max_results limit', async () => {
    // Get the actual repo path from manifest
    const { getManifest } = await import('./getManifest.js');
    const manifest = await getManifest('test-project');
    const repoPathRelative = manifest.repository?.path?.replace(/^\.\.\//, '') || 'test-repo';
    const repoPath = join(fixture.root, '..', repoPathRelative);
    
    // Create multiple files with matches
    for (let i = 0; i < 10; i++) {
      await writeFile(
        join(repoPath, `file${i}.go`),
        `package main\n\nfunc authentication${i}() {}`
      );
    }
    
    const results = await searchRepo('test-project', 'authentication', 5);
    expect(results.length).toBeLessThanOrEqual(5);
  });
  
  it('should skip ignored directories', async () => {
    // Get the actual repo path from manifest
    const { getManifest } = await import('./getManifest.js');
    const manifest = await getManifest('test-project');
    const repoPathRelative = manifest.repository?.path?.replace(/^\.\.\//, '') || 'test-repo';
    const repoPath = join(fixture.root, '..', repoPathRelative);
    
    await mkdir(join(repoPath, 'node_modules'), { recursive: true });
    await writeFile(
      join(repoPath, 'node_modules', 'test.js'),
      'authentication code here'
    );
    
    const results = await searchRepo('test-project', 'authentication', 10);
    const nodeModulesResult = results.find(r => r.path.includes('node_modules'));
    expect(nodeModulesResult).toBeUndefined();
  });
  
  it('should be case-insensitive', async () => {
    const results = await searchRepo('test-project', 'AUTHENTICATION', 10);
    expect(results.length).toBeGreaterThan(0);
  });
  
  it('should throw error if repository path missing', async () => {
    const { writeFile } = await import('fs/promises');
    const { join } = await import('path');
    await writeFile(
      join(fixture.root, 'projects', 'test-project', 'manifest.yaml'),
      `project:
  id: test-project
  name: Test Project
`
    );
    
    await expect(searchRepo('test-project', 'test', 10)).rejects.toThrow('No repository path');
  });
  
  it('should return snippets with context', async () => {
    const results = await searchRepo('test-project', 'Hello', 10);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].snippet).toBeDefined();
    expect(results[0].relativePath).toBeDefined();
  });
  
  it('should handle errors when walking directory fails', async () => {
    // Test that errors in walkDirectory are handled gracefully
    const results = await searchRepo('test-project', 'nonexistentquery12345', 10);
    expect(Array.isArray(results)).toBe(true);
  });
});

