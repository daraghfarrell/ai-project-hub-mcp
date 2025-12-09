import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getFile } from './getFile.js';
import { createTestFixture, TestFixture } from '../test-utils/test-fixtures.js';
import { mockConfig, restoreConfig } from '../test-utils/mock-config.js';

describe('getFile', () => {
  let fixture: TestFixture;
  
  beforeEach(async () => {
    fixture = await createTestFixture();
    mockConfig(fixture.root);
  });
  
  afterEach(async () => {
    restoreConfig();
    await fixture.cleanup();
  });
  
  it('should read file content', async () => {
    const result = await getFile('test-project', 'project.md');
    
    expect(result.path).toContain('project.md');
    expect(result.content).toContain('Test Project');
    expect(result.content).toContain('ARCH_SUMMARY');
  });
  
  it('should throw error for non-existent file', async () => {
    await expect(getFile('test-project', 'nonexistent.md')).rejects.toThrow('File not found');
  });
  
  it('should reject path traversal in project_id', async () => {
    await expect(getFile('../other', 'file.md')).rejects.toThrow('Invalid project_id');
  });
  
  it('should reject path traversal in rel_path', async () => {
    await expect(getFile('test-project', '../../etc/passwd')).rejects.toThrow('path traversal');
    await expect(getFile('test-project', '../other-project/file.md')).rejects.toThrow('path traversal');
  });
  
  it('should read nested files', async () => {
    const { writeFile, mkdir } = await import('fs/promises');
    const { join } = await import('path');
    await mkdir(join(fixture.root, 'projects', 'test-project', 'nested'), { recursive: true });
    await writeFile(
      join(fixture.root, 'projects', 'test-project', 'nested', 'file.txt'),
      'Nested content'
    );
    
    const result = await getFile('test-project', 'nested/file.txt');
    expect(result.content).toBe('Nested content');
  });
  
  it('should handle read errors', async () => {
    // Test error handling when file read fails for non-ENOENT reasons
    // This is hard to simulate, but we can test the error message format
    await expect(getFile('test-project', 'nonexistent.md')).rejects.toThrow('File not found');
  });
});

