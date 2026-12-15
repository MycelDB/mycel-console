import { expect, test } from "@playwright/test";
import { installPhase13Fixtures } from "./phase13Fixtures";

test.beforeEach(async ({ page }) => {
  await installPhase13Fixtures(page);
  await page.goto("/?e2e=phase13");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("renders only the Phase 13 replacement navigation surfaces", async ({ page }) => {
  for (const name of [
    "Spaces",
    "Retrieval",
    "Profile Retrieval",
    "Models",
    "Access",
    "Indexes",
    "Embedding sets",
    "Search Profiles",
    "Retrieval Storage",
  ]) {
    await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  }

  for (const removed of ["Semantic", "Semantic Rules", "Lexical Search", "Semantic Maintenance"]) {
    await expect(page.getByRole("link", { name: removed, exact: true })).toHaveCount(0);
  }

  const calls = await page.evaluate(() => (window as Window & { __MYCEL_PHASE13_E2E_CALLS__?: string[] }).__MYCEL_PHASE13_E2E_CALLS__ ?? []);
  expect(calls).toContain("admin_whoami");
  expect(calls).toContain("admin_get_my_access");
  expect(calls.some((command) => command.startsWith("admin_semantic") || command.startsWith("admin_lexical"))).toBe(false);
});

test("keeps the fixture transport active across router navigation and logout", async ({ page }) => {
  await page.getByRole("link", { name: "Search Profiles", exact: true }).click();
  await expect(page).toHaveURL(/\/intelligence\/search-profiles$/);
  await expect(page.getByRole("heading", { name: "Search Profiles" })).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.getByRole("button", { name: "Login" })).toBeVisible();

  const calls = await page.evaluate(() => (window as Window & { __MYCEL_PHASE13_E2E_CALLS__?: string[] }).__MYCEL_PHASE13_E2E_CALLS__ ?? []);
  expect(calls).toContain("admin_list_search_profiles");
  expect(calls).toContain("admin_logout");
});
