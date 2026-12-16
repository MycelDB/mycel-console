import {
  PHASE0_FORBIDDEN_SERIALIZED_KEYS,
  PHASE0_TARGET_CONTRACT_FIXTURE,
} from "./phase0TargetFixtures";

test("phase 0 target revisions remain opaque decimal strings", () => {
  const revisions = PHASE0_TARGET_CONTRACT_FIXTURE.revisionEvidence;

  expect(typeof revisions.requestedRevision).toBe("string");
  expect(typeof revisions.servedRevision).toBe("string");
  expect(typeof revisions.visibleRevision).toBe("string");
  expect(revisions.requestedRevision).toBe("9007199254740993");
  expect(BigInt(revisions.requestedRevision)).toBeGreaterThan(BigInt(Number.MAX_SAFE_INTEGER));
  expect(BigInt(Number(revisions.requestedRevision).toFixed(0))).not.toBe(BigInt(revisions.requestedRevision));
});

test("phase 0 target errors preserve unknown structured reasons", () => {
  const error = PHASE0_TARGET_CONTRACT_FIXTURE.error;

  expect(error.domain).toBe("myceldb.io");
  expect(error.reason).toBe("FUTURE_REASON_NOT_KNOWN_TO_THIS_CONSOLE");
  expect(error.retryDisposition).toBe("OPERATOR_ACTION");
});

test("phase 0 serialized target fixture contains no sensitive payload fields", () => {
  const sentinelValues = [
    "phase0-secret-sentinel",
    "phase0-query-text-sentinel",
    "phase0-raw-vector-sentinel",
  ];
  const serialized = JSON.stringify(PHASE0_TARGET_CONTRACT_FIXTURE);

  for (const sentinel of sentinelValues) {
    expect(serialized).not.toContain(sentinel);
  }
  expectForbiddenKeysAbsent(PHASE0_TARGET_CONTRACT_FIXTURE);
  expect(PHASE0_TARGET_CONTRACT_FIXTURE.sensitiveInputPolicies).toEqual([
    { kind: "credential_secret", writeOnly: true, serialized: false },
    { kind: "query_text", memoryOnly: true, serialized: false },
    { kind: "raw_vector", memoryOnly: true, serialized: false },
  ]);
});

function expectForbiddenKeysAbsent(value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) expectForbiddenKeysAbsent(item);
    return;
  }
  if (!value || typeof value !== "object") return;

  for (const [key, nested] of Object.entries(value)) {
    expect(PHASE0_FORBIDDEN_SERIALIZED_KEYS.has(key)).toBe(false);
    expectForbiddenKeysAbsent(nested);
  }
}
