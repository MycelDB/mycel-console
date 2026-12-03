import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreatePhase3CredentialInput,
  Phase3ControlPlaneResponse,
} from "../../../types/inference";
import { ManagedInferenceControlPlane } from "./ManagedInferenceControlPlane";

const response: Phase3ControlPlaneResponse = {
  profiles: [],
  credentials: [],
  budgets: [],
  analyzers: [],
  grants: [],
  policies: [],
  unresolvedEmbeddingClaims: 1,
};

test("gates writes and surfaces unresolved retirement claims", async () => {
  render(
    <ManagedInferenceControlPlane
      canManageCredentials={false}
      getControlPlaneService={async () => response}
    />,
  );

  expect(
    await screen.findByText(/unresolved embedding usage claim/i),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create managed credential" }),
  ).not.toBeInTheDocument();
});

test("submits write-only bytes and clears the secret input", async () => {
  let submittedSecret: number[] = [];
  const createCredentialService = jest.fn(
    async (input: CreatePhase3CredentialInput) => {
      submittedSecret = [...input.secretValue];
      return {
        resourceId: "credential-1",
        key: "provider",
        displayName: "Provider",
        activeVersionId: "1",
        state: "active",
        spaceId: "space-1",
        domainId: "",
        etag: [] as never,
      };
    },
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({ ...response, unresolvedEmbeddingClaims: 0 })}
      createCredentialService={createCredentialService}
    />,
  );

  fireEvent.click(
    await screen.findByRole("button", { name: "Create managed credential" }),
  );
  fireEvent.change(screen.getByLabelText("Space scope"), { target: { value: "space-1" } });
  fireEvent.change(screen.getByLabelText("Credential key"), { target: { value: "provider" } });
  fireEvent.change(screen.getByLabelText("Endpoint ID"), { target: { value: "endpoint-1" } });
  const secret = screen.getByLabelText("Secret (write-only)") as HTMLInputElement;
  fireEvent.change(secret, { target: { value: "top-secret" } });
  const createButton = screen.getByRole("button", {
    name: "Create and clear secret",
  });
  await waitFor(() => expect(createButton).not.toBeDisabled());
  fireEvent.click(createButton);

  await waitFor(() => expect(createCredentialService).toHaveBeenCalled());
  expect(submittedSecret).toEqual([
    116, 111, 112, 45, 115, 101, 99, 114, 101, 116,
  ]);
  expect(createCredentialService.mock.calls[0][0].secretValue).toEqual(
    Array(10).fill(0),
  );
  expect(secret.value).toBe("");
});
