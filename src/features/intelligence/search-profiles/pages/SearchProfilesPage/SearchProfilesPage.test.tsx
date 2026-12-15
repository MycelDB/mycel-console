import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchProfilesPage } from "./SearchProfilesPage";
import type {
  SearchProfileInfo,
  SearchProfileVersionInfo,
} from "../../../../../types/searchProfiles";

const profile: SearchProfileInfo = {
  searchProfileId: "profile-1",
  key: "notes",
  displayName: "Notes",
  description: "",
  activeVersionId: "",
  labels: {},
  createTime: "1",
  updateTime: "1",
};
const version: SearchProfileVersionInfo = {
  searchProfileVersionId: "version-1",
  searchProfileId: "profile-1",
  version: "1",
  parameterNames: ["query"],
  pathIds: ["lexical"],
  graphTraversalIds: [],
  projectionTarget: "MatchedEntity",
  fusionInputs: [{ pathId: "lexical", weight: 1 }],
  resultLimit: 20,
  lifecycle: "Preparing",
  readiness: "Ready",
  structuralFingerprintHex: "abcd",
  dependencies: [
    {
      kind: "INDEX_VERSION",
      resourceId: "index-1",
      versionId: "index-version-1",
      fingerprintHex: "dcba",
    },
  ],
  diagnostics: [],
  createTime: "1",
  updateTime: "1",
};
const principal = {
  session: {
    addr: "127.0.0.1:19091",
    principalId: "principal-1",
    username: "operator",
  },
  roles: [],
  capabilities: ["search.profile.read", "search.profile.manage"],
  capabilityState: {
    kind: "complete" as const,
    capabilities: [
      { capability: "search.profile.read" },
      { capability: "search.profile.manage" },
    ],
  },
  warnings: [],
};

test("reviews validation evidence before activating an immutable version", async () => {
  const validateService = jest
    .fn()
    .mockResolvedValue({
      validationPlanId: "plan-1",
      searchProfileVersionId: "version-1",
      baseRevision: "7",
      valid: true,
      validationDigestHex: "cafe",
      diagnostics: [],
      dependencies: version.dependencies,
      expireTime: "9",
    });
  const manageService = jest
    .fn()
    .mockResolvedValue({ ...version, lifecycle: "Active" });
  render(
    <SearchProfilesPage
      principalContext={principal}
      listSpacesService={jest
        .fn()
        .mockResolvedValue({
          spaces: [{ spaceId: "space-1", name: "Space" }],
          nextPageToken: "",
        })}
      listDomainsService={jest
        .fn()
        .mockResolvedValue({
          domains: [
            {
              spaceId: "space-1",
              domainId: "domain-1",
              key: "main",
              name: "Main",
              description: "",
              state: "DOMAIN_STATE_ACTIVE",
              isDefault: true,
              system: false,
            },
          ],
          nextPageToken: "",
        })}
      listService={jest.fn().mockResolvedValue([profile])}
      listVersionsService={jest.fn().mockResolvedValue([version])}
      validateService={validateService}
      manageService={manageService}
    />,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Validate for activation" }),
  );
  expect(await screen.findByRole("dialog")).toHaveTextContent(
    "Validation plan plan-1 is valid",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Apply validated plan" }),
  );
  await waitFor(() =>
    expect(manageService).toHaveBeenCalledWith(
      expect.objectContaining({
        searchProfileVersionId: "version-1",
        action: "activate",
        validationPlanId: "plan-1",
        validationDigestHex: "cafe",
      }),
    ),
  );
});
