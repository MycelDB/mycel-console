import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { AutomationInvocationSummaryInfo } from "../../../types/automations";
import {
  ContextualIntelligenceLink,
  DetailCard,
  DetailList,
  DetailRow,
  Metric,
  RecentInvocations,
  formatTargetLabel,
  formatTimestamp,
  shortInlineId,
} from "./SpaceDetailPrimitives";

test("ContextualIntelligenceLink renders copy and target route", () => {
  render(
    <MemoryRouter>
      <ContextualIntelligenceLink
        title="Automations"
        description="Manage automations for this space."
        to="/intelligence/automations"
      />
    </MemoryRouter>,
  );

  expect(
    screen.getByRole("heading", { name: "Automations" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Open Intelligence view" }),
  ).toHaveAttribute("href", "/intelligence/automations");
});

test("Detail primitives and metric render labels and values", () => {
  render(
    <DetailCard title="Identity">
      <DetailRow label="Space" value="Knowledge" />
      <DetailList label="Owners" values={[]} />
      <Metric label="Pending" value={3} tone="warning" />
    </DetailCard>,
  );

  expect(screen.getByRole("heading", { name: "Identity" })).toBeInTheDocument();
  expect(screen.getByText("Knowledge")).toBeInTheDocument();
  expect(screen.getByText("Not reported")).toBeInTheDocument();
  expect(screen.getByText("3")).toBeInTheDocument();
});

test("format helpers preserve compact display behavior", () => {
  expect(shortInlineId()).toBe("—");
  expect(shortInlineId("short-id")).toBe("short-id");
  expect(shortInlineId("abcdefghijklmnopqrstuvwxyz0123456789")).toBe(
    "abcdefghij…23456789",
  );
  expect(
    formatTargetLabel("abcdefghijklmnopqrstuvwxyz0123456789", "domain_1"),
  ).toBe("abcdefghij…23456789 / domain_1");
  expect(formatTimestamp()).toBe("Not reported");
  expect(formatTimestamp("not-a-number")).toBe("not-a-number");
  expect(formatTimestamp("1700000000")).toContain("2023");
});

test("RecentInvocations renders empty and action states", async () => {
  const user = userEvent.setup();
  const onShowRun = jest.fn();
  const { rerender } = render(
    <RecentInvocations domainId="domain_1" items={[]} onShowRun={onShowRun} />,
  );
  expect(screen.getByText("No recent invocations.")).toBeInTheDocument();

  rerender(
    <RecentInvocations
      domainId="domain_1"
      items={[
        {
          id: "run_1",
          status: "completed",
          changedElementId: "node_1",
          skipReason: "",
        } as AutomationInvocationSummaryInfo,
      ]}
      onShowRun={onShowRun}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Run detail" }));
  expect(onShowRun).toHaveBeenCalledWith("domain_1", "run_1");
});
