import type { ServerCompatibility } from "./auth";

export type ClientQueryLoginInput = { addr: string; username: string; password: string };
export type ClientQuerySessionInfo = { addr: string; username: string; compatibility?: ServerCompatibility };
export type ExecuteGqlInput = { spaceId: string; domainId: string; query: string; pageSize?: number; pageToken?: string; readWrite?: boolean };
export type ExecuteGqlResponse = { result: unknown };
export type ExecuteGqlScriptInput = { spaceId: string; domainId: string; script: string; pageSize?: number; stopOnError?: boolean; readWrite?: boolean };
export type ExecuteGqlScriptResponse = { statements: unknown[]; result: unknown };
export type ExecuteGraphQueryInput = { spaceId: string; domainId: string; queryJson: string; pageSize?: number; pageToken?: string };
export type ExecuteGraphQueryResponse = { rows: unknown; nextPageToken: string };
export type CreateBlobAttachmentInput = {
  spaceId: string;
  domainId: string;
  parentNodeId: string;
  fileName: string;
  mimeType?: string;
  content: number[];
  labels?: string[];
  properties?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};
export type BlobAttachmentResponse = {
  node: unknown;
  blob: unknown;
  edge: unknown;
};
