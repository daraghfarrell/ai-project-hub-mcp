import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { listProjects } from './listProjects.js';
import { createTestFixture, TestFixture } from '../test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../test-utils/mock-config.js';

describe('listProjects', () => {
  let fixture: TestFixture;
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
  });
  
  it('should list all projects', async () => {
    const projects = await listProjects();
    
    expect(projects).toHaveLength(1);
    expect(projects[0]).toMatchObject({
      id: 'test-project',
      name: 'Test Project',
    });
    expect(projects[0].path).toContain('test-project');
  });
  
  it('should return empty array when no projects exist', async () => {
    const { rm } = await import('fs/promises');
    const { join } = await import('path');
    await rm(join(fixture.root, 'projects', 'test-project'), { recursive: true, force: true });
    
    const projects = await listProjects();
    expect(projects).toHaveLength(0);
  });
  
  it('should use project ID as name fallback when manifest missing', async () => {
    const { rm } = await import('fs/promises');
    const { join } = await import('path');
    await rm(join(fixture.root, 'projects', 'test-project', 'manifest.yaml'), { force: true });
    
    const projects = await listProjects();
    expect(projects[0].name).toBe('test-project');
  });
  
  it('should handle errors when reading directory fails', async () => {
    // Test error handling path
    // This covers the catch block in listProjects
    const invalidRoot = '/nonexistent/path/that/does/not/exist';
    mockConfig(invalidRoot);
    
    await expect(listProjects()).rejects.toThrow();
    
    restoreConfig();
  });
});

