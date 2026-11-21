import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("student builds, starts, and sees the score", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Мост");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 11/ }).click();
  await page.locator("[data-cell='1-1']").click();
  await page.getByRole("button", { name: "Старт", exact: true }).click();
  await expect(page.getByText(/счёт/i).first()).toBeVisible();
  await expect(page.getByTestId("workspace-status")).toHaveText(/не работает/i);
});

test("editor has no serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("Доступность");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 2/ }).click();
  await page.locator("[data-cell='1-1']").click();
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
