export type GetDomainSchemaInput = {
  domainId: string;
};

export type DomainSchemaInfo = {
  domainId: string;
  gwl: string;
};

export type DeleteDomainSchemaInput = {
  domainId: string;
};

export type SchemaDraftInput = {
  domainId: string;
  gwl: string;
  baseRevision?: string;
};

export type SchemaDiagnosticInfo = Readonly<{
  code: string;
  severity: string;
  path: string;
  message: string;
  metadata: Record<string, string>;
}>;

export type SchemaValidationIssueInfo = Readonly<{
  severity: string;
  path: string;
  message: string;
}>;

export type ValidateDomainSchemaResponse = Readonly<{
  valid: boolean;
  validatedRevision: string;
  issues: SchemaValidationIssueInfo[];
  diagnostics: SchemaDiagnosticInfo[];
}>;

export type SchemaPlanActionInfo = Readonly<{
  kind: string;
  path: string;
  resourceType: string;
  resourceId: string;
  versionId: string;
  previousName: string;
  nextName: string;
  dynamicPath: string;
  destructive: boolean;
  diagnostics: SchemaDiagnosticInfo[];
}>;

declare const schemaPlanTokenBrand: unique symbol;
export type SchemaPlanToken = string & {
  readonly [schemaPlanTokenBrand]: never;
};

export type PlanDomainSchemaResponse = Readonly<{
  planToken: SchemaPlanToken;
  schemaPlanId: string;
  domainId: string;
  baseRevision: string;
  applicable: boolean;
  createTime: string;
  expireTime: string;
  actions: SchemaPlanActionInfo[];
  dependencyDiagnostics: SchemaDiagnosticInfo[];
  ambiguityDiagnostics: SchemaDiagnosticInfo[];
  destructiveChangeDiagnostics: SchemaDiagnosticInfo[];
}>;

export type ApplyDomainSchemaPlanInput = Readonly<{
  planToken: SchemaPlanToken;
  idempotencyKey: string;
}>;

export type ResourceIdentityInfo = Readonly<{
  resourceType: string;
  resourceId: string;
  versionId: string;
  spaceId: string;
  domainId: string;
}>;

export type ApplyDomainSchemaPlanResponse = Readonly<{
  schemaPlanId: string;
  schemaRevision: string;
  createdResources: ResourceIdentityInfo[];
}>;
