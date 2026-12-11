import {
  canDeleteEmbeddingType,
  canReactivateEmbeddingType,
  canReserveEmbeddingType,
  canRetireEmbeddingType,
  type EmbeddingType,
} from "../../../types/semanticRefactoring";

const embeddingType = (lifecycle: EmbeddingType["lifecycle"]): EmbeddingType => ({
  embeddingTypeId: "type-1",
  key: "fixture",
  displayName: "Fixture",
  spaceId: "fixture/space/v1",
  dimensions: 8,
  componentFormat: "float32",
  metric: "cosine",
  normalization: "none",
  structuralFingerprint: "opaque-fingerprint",
  lifecycle,
  etag: "opaque-etag" as EmbeddingType["etag"],
  labels: {},
});

test("phase 3 embedding type actions follow lifecycle fences", () => {
  expect(canReserveEmbeddingType(embeddingType("active"))).toBe(true);
  expect(canReserveEmbeddingType(embeddingType("deprecated"))).toBe(false);
  expect(canReactivateEmbeddingType(embeddingType("deprecated"))).toBe(true);
  expect(canRetireEmbeddingType(embeddingType("deprecated"))).toBe(true);
  expect(canDeleteEmbeddingType(embeddingType("retired"))).toBe(true);
  expect(canDeleteEmbeddingType(embeddingType("active"))).toBe(false);
});
