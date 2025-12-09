import { mkdir, writeFile, rm } from 'fs/promises';
import path, { join } from 'path';
import { tmpdir } from 'os';

export interface TestFixture {
  root: string;
  cleanup: () => Promise<void>;
}

export async function createTestFixture(): Promise<TestFixture> {
  const testId = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  const root = join(tmpdir(), `mcp-test-${testId}`);
  const testRepoName = `test-repo-${testId}`;
  
  // Create directory structure
  await mkdir(root, { recursive: true });
  await mkdir(join(root, 'projects'), { recursive: true });
  await mkdir(join(root, 'standards'), { recursive: true });
  
  // Create a test project
  const testProjectId = 'test-project';
  const testProjectDir = join(root, 'projects', testProjectId);
  await mkdir(testProjectDir, { recursive: true });
  
  // Create a mock code repo (sibling to root, like real structure)
  // root is like ai-projects, so test-repo should be sibling
  const rootParent = path.dirname(root);
  const testRepoDir = path.resolve(rootParent, testRepoName);
  await mkdir(testRepoDir, { recursive: true });
  
  // Create manifest.yaml with the unique repo path
  await writeFile(
    join(testProjectDir, 'manifest.yaml'),
    `project:
  id: ${testProjectId}
  name: Test Project
  status: active
repository:
  path: ../${testRepoName}/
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
  
  // Create repo files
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
      try {
        await rm(root, { recursive: true, force: true });
      } catch (e) {
        // Ignore cleanup errors
      }
      try {
        await rm(testRepoDir, { recursive: true, force: true });
      } catch (e) {
        // Ignore cleanup errors
      }
    },
  };
}

