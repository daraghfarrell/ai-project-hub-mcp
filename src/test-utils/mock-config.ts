import { config } from '../config.js';

let originalRoot: string;

export function mockConfig(testRoot: string) {
  originalRoot = config.AI_PROJECTS_ROOT;
  (config as any).AI_PROJECTS_ROOT = testRoot;
}

export function restoreConfig() {
  (config as any).AI_PROJECTS_ROOT = originalRoot;
}


