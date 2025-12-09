import { mkdir, writeFile, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

export interface TestFixture {
  root: string;
  cleanup: () => Promise<void>;
}

export async function createTestFixture(): Promise<TestFixture> {
  const root = join(tmpdir(), `mcp-test-${Date.now()}-${Math.random().toString(36).substring(7)}`);
  
  // Create directory structure
  await mkdir(root, { recursive: true });
  await mkdir(join(root, 'projects'), { recursive: true });
  await mkdir(join(root, 'standards'), { recursive: true });
  
  // Create a test project
  const testProjectId = 'test-project';
  const testProjectDir = join(root, 'projects', testProjectId);
  await mkdir(testProjectDir, { recursive: true });
  
  // Create manifest.yaml
  const manifest = {
    project: {
      id: testProjectId,
      name: 'Test Project',
      status: 'active',
    },
    repository: {
      path: '../test-repo/',
    },
  };
  
  await writeFile(
    join(testProjectDir, 'manifest.yaml'),
    `project:
  id: ${testProjectId}
  name: Test Project
  status: active
repository:
  path: ../test-repo/
`
  );
  
  // Create project.md
  await writeFile(
    join(testProjectDir, 'project.md'),
    `# Test Project

<!-- BEGIN: ARCH_SUMMARY -->
Initial architecture summary
<!-- END: ARCH_SUMMARY -->

Some other content here.
`
  );
  
  // Create decisions.md
  await writeFile(
    join(testProjectDir, 'decisions.md'),
    `# Project Decisions

---

`
  );
  
  // Create a mock code repo
  const testRepoDir = join(root, '..', 'test-repo');
  await mkdir(testRepoDir, { recursive: true });
  await writeFile(
    join(testRepoDir, 'main.go'),
    `package main

import "fmt"

func main() {
    fmt.Println("Hello, World!")
}
`
  );
  
  await writeFile(
    join(testRepoDir, 'README.md'),
    `# Test Repo

This is a test repository for authentication.
`
  );
  
  return {
    root,
    cleanup: async () => {
      await rm(root, { recursive: true, force: true });
      await rm(testRepoDir, { recursive: true, force: true });
    },
  };
}

