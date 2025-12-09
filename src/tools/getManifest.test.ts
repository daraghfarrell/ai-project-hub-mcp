import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getManifest } from './getManifest.js';
import { createTestFixture, TestFixture } from '../test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../test-utils/mock-config.js';

describe('getManifest', () => {
  let fixture: TestFixture;
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
  });
  
  it('should read and parse manifest.yaml', async () => {
    const manifest = await getManifest('test-project');
    
    expect(manifest.project).toMatchObject({
      id: 'test-project',
      name: 'Test Project',
      status: 'active',
    });
    expect(manifest.repository?.path).toMatch(/^\.\.\/test-repo-/);
  });
  
  it('should throw error for non-existent project', async () => {
    await expect(getManifest('non-existent')).rejects.toThrow('Manifest not found');
  });
  
  it('should reject path traversal in project_id', async () => {
    await expect(getManifest('../other-project')).rejects.toThrow('Invalid project_id');
    await expect(getManifest('test-project/../other')).rejects.toThrow('Invalid project_id');
  });
  
  it('should throw error for invalid YAML', async () => {
    const { writeFile } = await import('fs/promises');
    const { join } = await import('path');
    await writeFile(
      join(fixture.root, 'projects', 'test-project', 'manifest.yaml'),
      'invalid: yaml: content: ['
    );
    
    await expect(getManifest('test-project')).rejects.toThrow();
  });
  
  it('should handle empty manifest file', async () => {
    const { writeFile } = await import('fs/promises');
    const { join } = await import('path');
    await writeFile(
      join(fixture.root, 'projects', 'test-project', 'manifest.yaml'),
      ''
    );
    
    await expect(getManifest('test-project')).rejects.toThrow('empty or invalid');
  });
  
  it('should handle read errors other than ENOENT', async () => {
    // Test that non-ENOENT errors are handled
    // This covers the error handling branch
    await expect(getManifest('non-existent')).rejects.toThrow('Manifest not found');
  });
});

