// Shared types for tool inputs/outputs and errors

export interface ToolRequest {
  tool: string;
  params: Record<string, any>;
}

export interface ToolResponse {
  ok: boolean;
  tool: string;
  result?: any;
  error?: {
    code: string;
    message: string;
  };
}

export interface ProjectInfo {
  id: string;
  name: string;
  path: string;
}

export interface ManifestData {
  project: {
    id: string;
    name: string;
    status?: string;
    id_prefix?: string;
  };
  repository?: {
    path: string;
    type?: string;
    primary_branch?: string;
    develop_branch?: string;
  };
  tech_stack?: Record<string, any>;
  key_files?: Record<string, string>;
  epics?: Array<{
    id: string;
    name: string;
    folder?: string;
    status?: string;
  }>;
  [key: string]: any;
}

export interface FileContent {
  path: string;
  content: string;
}

export interface SearchResult {
  path: string;
  relativePath: string;
  snippet: string;
  score: number;
}

export interface LogEntry {
  project_id: string;
  role: string;
  text: string;
}

export interface DecisionEntry {
  project_id: string;
  id: string;
  title: string;
  context: string;
  decision: string;
  consequences: string;
}

export interface FileSegmentUpdate {
  project_id: string;
  path: string;
  marker: string;
  new_text: string;
}


