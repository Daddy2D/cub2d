import { test, expect } from "@playwright/test";

test("3D view opens with a canvas", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Заголовок/).fill("3D");
  await page.getByRole("button", { name: /создать/i }).click();
  await page.getByRole("button", { name: /Кубик 2/ }).click();
  await page.locator("[data-cell='2-2']").click();
  await page.getByRole("button", { name: /Кубик 11/ }).click();
  await page.locator("[data-cell='3-2']").click();
  await page.getByRole("button", { name: "3D" }).click();
  const canvas = page.getByTestId("view3d-canvas");
  await expect(canvas).toBeVisible();
  await page.getByRole("button", { name: "Играть" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/3d.png", fullPage: true });
});
