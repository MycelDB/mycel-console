import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type {
  CreatePhase3CredentialInput,
  DeletePhase3CredentialInput,
  Phase3ControlPlaneResponse,
  Phase3CredentialSummary,
  RotatePhase3CredentialInput,
  SetPhase3CredentialStatusInput,
} from "../../../types/inference";
import { ManagedInferenceControlPlane } from "./ManagedInferenceControlPlane";

const credential: Phase3CredentialSummary = {
  inferenceCredentialId: "credential-1",
  key: "provider",
  displayName: "Provider",
  endpointId: "endpoint-1",
  authType: "bearer",
  status: "active",
  currentSecretVersion: "9007199254740993",
  secretSuffix: "1234abcd",
  spaceId: "space-1",
  domainId: "",
  createTime: "1",
  updateTime: "1",
  rotateTime: "",
  revokeTime: "",
};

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
      return credential;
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

test("clears an unsent credential secret when creation is cancelled", async () => {
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        unresolvedEmbeddingClaims: 0,
      })}
    />,
  );

  fireEvent.click(
    await screen.findByRole("button", { name: "Create managed credential" }),
  );
  const secret = screen.getByLabelText("Secret (write-only)") as HTMLInputElement;
  fireEvent.change(secret, { target: { value: "unsent-secret" } });
  fireEvent.click(screen.getByRole("button", { name: "Cancel managed credential" }));
  expect(screen.queryByLabelText("Secret (write-only)")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Create managed credential" }));
  expect(screen.getByLabelText("Secret (write-only)")).toHaveValue("");
});

test("rotates through a fresh server precondition without exposing etags", async () => {
  let submittedSecret: number[] = [];
  const rotateCredentialService = jest.fn(
    async (input: RotatePhase3CredentialInput) => {
      submittedSecret = [...input.secretValue];
      return { ...credential, currentSecretVersion: "9007199254740994" };
    },
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        credentials: [credential],
        unresolvedEmbeddingClaims: 0,
      })}
      rotateCredentialService={rotateCredentialService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Rotate" }));
  const secret = screen.getByLabelText(
    "New secret for provider (write-only)",
  ) as HTMLInputElement;
  fireEvent.change(secret, { target: { value: "replacement" } });
  fireEvent.click(screen.getByRole("button", { name: "Rotate and clear secret" }));

  await waitFor(() => expect(rotateCredentialService).toHaveBeenCalledTimes(1));
  const submitted = rotateCredentialService.mock.calls[0][0];
  expect(submittedSecret).toEqual([
    114, 101, 112, 108, 97, 99, 101, 109, 101, 110, 116,
  ]);
  expect(submitted.secretValue).toEqual(Array(11).fill(0));
  expect("etag" in submitted).toBe(false);
  expect(secret.value).toBe("");
});

test("requires explicit review for credential disable and supplies no etag", async () => {
  const setCredentialStatusService = jest.fn(
    async (_input: SetPhase3CredentialStatusInput) => ({
      ...credential,
      status: "disabled" as const,
    }),
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        credentials: [credential],
        unresolvedEmbeddingClaims: 0,
      })}
      setCredentialStatusService={setCredentialStatusService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Disable" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm disable" }));
  expect(
    await screen.findByText(/explicit credential lifecycle confirmation/i),
  ).toBeInTheDocument();
  expect(setCredentialStatusService).not.toHaveBeenCalled();

  fireEvent.click(
    screen.getByLabelText(/reviewed the credential scope/i),
  );
  fireEvent.click(screen.getByRole("button", { name: "Confirm disable" }));
  await waitFor(() => expect(setCredentialStatusService).toHaveBeenCalledTimes(1));
  expect(setCredentialStatusService.mock.calls[0][0]).toEqual(
    expect.objectContaining({
      inferenceCredentialId: "credential-1",
      status: "disabled",
    }),
  );
  expect("etag" in setCredentialStatusService.mock.calls[0][0]).toBe(false);
});

test("requires a reason and confirmation for irreversible credential revocation", async () => {
  const setCredentialStatusService = jest.fn(
    async (_input: SetPhase3CredentialStatusInput) => ({
      ...credential,
      status: "revoked" as const,
    }),
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        credentials: [credential],
        unresolvedEmbeddingClaims: 0,
      })}
      setCredentialStatusService={setCredentialStatusService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
  fireEvent.click(screen.getByLabelText(/reviewed the credential scope/i));
  fireEvent.click(screen.getByRole("button", { name: "Confirm revoke" }));
  expect(await screen.findByText(/revocation requires a reason/i)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Credential lifecycle reason"), {
    target: { value: "provider access withdrawn" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Confirm revoke" }));

  await waitFor(() => expect(setCredentialStatusService).toHaveBeenCalledTimes(1));
  expect(setCredentialStatusService.mock.calls[0][0]).toEqual(
    expect.objectContaining({
      status: "revoked",
      reason: "provider access withdrawn",
    }),
  );
});

test("deletes only a reviewed revoked credential without client evidence", async () => {
  const deleteCredentialService = jest.fn(
    async (_input: DeletePhase3CredentialInput) => ({
      inferenceCredentialId: "credential-1",
      deleteTime: "20",
    }),
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        credentials: [{ ...credential, status: "revoked", revokeTime: "10" }],
        unresolvedEmbeddingClaims: 0,
      })}
      deleteCredentialService={deleteCredentialService}
    />,
  );

  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  fireEvent.click(
    screen.getByLabelText(/reviewed credential grants, profile routes/i),
  );
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

  await waitFor(() => expect(deleteCredentialService).toHaveBeenCalledTimes(1));
  const submitted = deleteCredentialService.mock.calls[0][0];
  expect(submitted.inferenceCredentialId).toBe("credential-1");
  expect("etag" in submitted).toBe(false);
  expect("authorizationRevision" in submitted).toBe(false);
});

test("creates credential-free authentication without a secret channel", async () => {
  const createCredentialService = jest.fn(
    async (_input: CreatePhase3CredentialInput) => ({
      ...credential,
      authType: "none" as const,
      currentSecretVersion: "0",
      secretSuffix: "",
    }),
  );
  render(
    <ManagedInferenceControlPlane
      canManageCredentials
      getControlPlaneService={async () => ({
        ...response,
        unresolvedEmbeddingClaims: 0,
      })}
      createCredentialService={createCredentialService}
    />,
  );

  fireEvent.click(
    await screen.findByRole("button", { name: "Create managed credential" }),
  );
  fireEvent.change(screen.getByLabelText("Space scope"), {
    target: { value: "space-1" },
  });
  fireEvent.change(screen.getByLabelText("Credential key"), {
    target: { value: "local" },
  });
  fireEvent.change(screen.getByLabelText("Endpoint ID"), {
    target: { value: "endpoint-1" },
  });
  fireEvent.change(screen.getByLabelText("Authentication type"), {
    target: { value: "none" },
  });
  expect(screen.queryByLabelText("Secret (write-only)")).not.toBeInTheDocument();
  const createButton = screen.getByRole("button", {
    name: "Create and clear secret",
  });
  await waitFor(() => expect(createButton).not.toBeDisabled());
  fireEvent.click(createButton);

  await waitFor(() => expect(createCredentialService).toHaveBeenCalledTimes(1));
  expect(createCredentialService.mock.calls[0][0]).toEqual(
    expect.objectContaining({ authType: "none", secretValue: [] }),
  );
});
