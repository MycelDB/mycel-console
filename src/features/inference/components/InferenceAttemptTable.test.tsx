import { fireEvent, render, screen } from "@testing-library/react";
import type { ManagedInferenceAttemptInfo } from "../../../types/inference";
import { InferenceAttemptTable } from "./InferenceAttemptTable";

const attempt: ManagedInferenceAttemptInfo = {
  inferenceAttemptId: "attempt-1",
  requestId: "request-1",
  duplicateOfAttemptId: "",
  spaceId: "space-1",
  domainId: "domain-1",
  workloadPrincipalId: "actor-1",
  operation: "chat",
  usageMode: "interactive",
  state: "ambiguous",
  inferenceProfileVersionId: "profile-version-1",
  endpointVersionId: "endpoint-version-1",
  modelVersionId: "model-version-1",
  capabilityVersionId: "capability-version-1",
  inferenceCredentialId: "credential-1",
  credentialGrantId: "grant-1",
  authorizationPolicyId: "policy-1",
  budgetPolicyVersionId: "budget-version-1",
  budgetReservationId: "reservation-1",
  priceDefinitionVersionId: "price-version-1",
  reservedCostMicros: 45,
  sequence: 3,
  providerStartFenced: true,
  usageKnown: false,
  outcomeKnown: false,
  providerDurationKnown: false,
  inputTokens: 100,
  outputTokens: 40,
  providerMillis: 1000,
  chargedCostMicros: 0,
  providerRequestId: "provider-request-1",
  errorReason: "provider_outcome_ambiguous",
  sanitizedEvidence: { route_priority: "0" },
  admittedTime: "100",
  providerStartTime: "101",
  completedTime: "102",
  updateTime: "102",
};

test("shows conservative ambiguous accounting without exposing provider content", () => {
  const onViewDetails = jest.fn();
  render(
    <InferenceAttemptTable
      attempts={[attempt]}
      onViewDetails={onViewDetails}
    />,
  );

  expect(screen.getByText("Ambiguous")).toBeInTheDocument();
  expect(screen.getByText("Provider start fenced")).toBeInTheDocument();
  expect(screen.getByText("Conservatively reserved")).toBeInTheDocument();
  expect(screen.getByText("45 currency micros reserved")).toBeInTheDocument();
  expect(screen.getByText("Price price-version-1")).toBeInTheDocument();
  expect(screen.getByText("Provider Outcome Ambiguous")).toBeInTheDocument();
  expect(screen.queryByText(/prompt|secret|response body/i)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(onViewDetails).toHaveBeenCalledWith(attempt);
});
